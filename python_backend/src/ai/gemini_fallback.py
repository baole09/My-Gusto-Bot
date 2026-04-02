"""Shared Gemini fallback utilities for the Python backend."""

from __future__ import annotations

import base64
import json
import os
import re
import time
from pathlib import Path
from typing import Optional

import google.genai as genai
import httpx
from dotenv import dotenv_values, load_dotenv


BACKEND_ENV_PATH = Path(__file__).resolve().parents[2] / ".env"
load_dotenv(BACKEND_ENV_PATH)

DEFAULT_GEMINI_MODEL_NAME = "gemini-2.5-flash-lite"


def _resolve_model_name(env_name: str, default: str) -> str:
    """Resolve the model name from env with a safe default."""
    return os.getenv(env_name, "").strip() or default


def _resolve_google_api_key() -> tuple[str, str]:
    """Resolve the active Gemini API key and remember which env var provided it."""
    for env_name in ("GOOGLE_GENAI_API_KEY", "GEMINI_API_KEY", "GOOGLE_API_KEY"):
        value = os.getenv(env_name, "")
        if value and not value.startswith("your_"):
            return value, env_name
    return "", ""


def _resolve_all_google_api_keys() -> list[str]:
    """Collect all available Gemini API keys from environment variables.

    Supports:
      GOOGLE_GENAI_API_KEY, GEMINI_API_KEY, GOOGLE_API_KEY   (primary)
      GOOGLE_GENAI_API_KEY_2 … _10                           (extra keys)

    Reads directly from the .env file via dotenv_values so that keys added
    after process start (or keys that load_dotenv skipped) are not missed.
    """
    file_env = dotenv_values(BACKEND_ENV_PATH)
    seen: set[str] = set()
    keys: list[str] = []

    def _add(value: str) -> None:
        v = (value or "").strip()
        if v and not v.startswith("your_") and v not in seen:
            seen.add(v)
            keys.append(v)

    def _get(key_name: str) -> str:
        return os.getenv(key_name) or file_env.get(key_name, "")

    for env_name in ("GOOGLE_GENAI_API_KEY", "GEMINI_API_KEY", "GOOGLE_API_KEY"):
        _add(_get(env_name))

    for i in range(2, 11):
        for prefix in ("GOOGLE_GENAI_API_KEY", "GEMINI_API_KEY", "GOOGLE_API_KEY"):
            _add(_get(f"{prefix}_{i}"))

    return keys


def _extract_retry_delay_seconds(message: str) -> Optional[int]:
    """Extract retry delay seconds from provider error messages when present."""
    patterns = [
        r"Please retry in\s+(\d+(?:\.\d+)?)s",
        r"'retryDelay':\s*'(\d+)s'",
        r'"retryDelay":\s*"(\d+)s"',
        r"retry after\s+(\d+(?:\.\d+)?)s",
        r"after\s+(\d+(?:\.\d+)?)s",
    ]
    for pattern in patterns:
        match = re.search(pattern, message, re.IGNORECASE)
        if match:
            try:
                return max(1, int(float(match.group(1))))
            except ValueError:
                return None
    return None


def _is_quota_error(message: str) -> bool:
    """Detect quota / rate-limit style failures across providers."""
    lower_message = message.lower()
    quota_markers = (
        "429",
        "529",
        "resource_exhausted",
        "quota",
        "rate limit",
        "rate_limit",
        "credit balance is too low",
        "overloaded",
    )
    return any(marker in lower_message for marker in quota_markers)


def _is_non_retryable_quota_error(message: str) -> bool:
    """Detect quota failures that will not recover by retrying soon."""
    lower_message = message.lower()
    non_retryable_markers = (
        "perday",
        "daily",
        "generaterequestsperday",
        "limit: 0",
        "quota exceeded for metric",
        "credit balance is too low",
    )
    return any(marker in lower_message for marker in non_retryable_markers)


def _summarize_client_error(message: str, provider_name: str) -> str:
    """Convert large upstream errors into short, actionable messages."""
    lower_message = message.lower()

    if _is_quota_error(message):
        retry_after = _extract_retry_delay_seconds(message)
        if retry_after and not _is_non_retryable_quota_error(message):
            return f"429 RATE_LIMIT: {provider_name} retry after {retry_after}s"
        return f"429 RATE_LIMIT: {provider_name} quota exhausted or unavailable"

    auth_markers = (
        "api key",
        "authentication",
        "invalid x-api-key",
        "permission_denied",
        "unauthenticated",
        "unauthorized",
    )
    if any(marker in lower_message for marker in auth_markers):
        return f"401 UNAUTHORIZED: {provider_name} API key is invalid or missing"

    compact_message = re.sub(r"\s+", " ", message).strip()
    return compact_message[:240] or f"{provider_name} request failed"


def _decode_data_uri(data_uri: str) -> tuple[str, bytes]:
    """Decode a data URI into mime type and bytes."""
    if not data_uri.startswith("data:"):
        raise ValueError("Expected a data URI")

    header, data = data_uri.split(",", 1)
    mime_type = header.split(":")[1].split(";")[0] or "application/octet-stream"

    if ";base64" in header:
        return mime_type, base64.b64decode(data)

    return mime_type, data.encode("utf-8")


def _download_remote_asset(uri: str) -> tuple[str, bytes]:
    """Download a remote asset and return mime type with raw bytes."""
    response = httpx.get(uri, timeout=20.0, follow_redirects=True)
    response.raise_for_status()
    content_type = response.headers.get("content-type", "application/octet-stream")
    mime_type = content_type.split(";")[0].strip() or "application/octet-stream"
    return mime_type, response.content


def _read_uri_payload(uri: str) -> tuple[str, bytes]:
    """Read bytes from a data URI or remote URL."""
    if uri.startswith("data:"):
        return _decode_data_uri(uri)
    return _download_remote_asset(uri)


def _build_gemini_inline_part(uri: str) -> dict:
    """Convert a URI into Gemini inline data."""
    mime_type, payload = _read_uri_payload(uri)
    return {
        "inline_data": {
            "mime_type": mime_type,
            "data": base64.b64encode(payload).decode("ascii"),
        }
    }


def _normalize_json_schema(schema: dict) -> dict:
    """Add stricter object boundaries to schemas used for structured outputs."""
    if not isinstance(schema, dict):
        return schema

    normalized = dict(schema)
    schema_type = normalized.get("type")

    if schema_type == "object":
        properties = normalized.get("properties", {})
        normalized["properties"] = {
            key: _normalize_json_schema(value) for key, value in properties.items()
        }
        normalized.setdefault("additionalProperties", False)
    elif schema_type == "array" and isinstance(normalized.get("items"), dict):
        normalized["items"] = _normalize_json_schema(normalized["items"])

    return normalized


class GeminiAI:
    """Wrapper around Google Gemini API."""

    def __init__(self, api_key: Optional[str] = None):
        """Initialize Gemini AI with API key."""
        resolved_key, key_source = _resolve_google_api_key()
        key = api_key or resolved_key
        if not key:
            raise ValueError("Google API key not found in environment or settings")

        key_suffix = key[-4:] if len(key) >= 4 else "unknown"
        source = "direct-argument" if api_key else (key_source or "unknown-env")
        print(
            f"GeminiAI using {source} from {BACKEND_ENV_PATH.name} "
            f"(key suffix: {key_suffix})"
        )

        self.client = genai.Client(api_key=key)
        self.model_name = _resolve_model_name("GEMINI_MODEL", DEFAULT_GEMINI_MODEL_NAME)

    def _build_messages(
        self,
        prompt: str,
        system_prompt: Optional[str] = None,
        history: Optional[list] = None,
        image_url: Optional[str] = None,
        file_url: Optional[str] = None,
    ) -> list[dict]:
        """Build Gemini-compatible message payloads."""
        messages = []

        if history:
            for msg in history:
                role = "user" if msg["role"] == "user" else "model"
                messages.append(
                    {
                        "role": role,
                        "parts": [{"text": msg["content"]}],
                    }
                )

        parts = []
        if system_prompt and not history:
            parts.append({"text": system_prompt})

        parts.append({"text": prompt})

        if image_url:
            try:
                parts.append(_build_gemini_inline_part(image_url))
            except Exception as exc:
                print(f"Warning: Could not process image for Gemini: {exc}")

        if file_url:
            try:
                parts.append(_build_gemini_inline_part(file_url))
            except Exception as exc:
                print(f"Warning: Could not process file for Gemini: {exc}")

        messages.append({"role": "user", "parts": parts})
        return messages

    def generate_text(
        self,
        prompt: str,
        system_prompt: Optional[str] = None,
        history: Optional[list] = None,
        image_url: Optional[str] = None,
        file_url: Optional[str] = None,
    ) -> str:
        """Generate text using Gemini API."""
        response = self.client.models.generate_content(
            model=self.model_name,
            contents=self._build_messages(
                prompt,
                system_prompt=system_prompt,
                history=history,
                image_url=image_url,
                file_url=file_url,
            ),
        )
        return response.text or ""

    async def generate_stream(
        self,
        prompt: str,
        system_prompt: Optional[str] = None,
        history: Optional[list] = None,
        image_url: Optional[str] = None,
        file_url: Optional[str] = None,
    ):
        """Generate streaming text response using Gemini API."""
        from google.genai.errors import ClientError

        max_retries = 2
        retry_delay = 5

        for attempt in range(max_retries):
            try:
                messages = self._build_messages(
                    prompt,
                    system_prompt=system_prompt,
                    history=history,
                    image_url=image_url,
                    file_url=file_url,
                )

                print(
                    f"Starting Gemini stream with {len(messages)} messages "
                    f"(attempt {attempt + 1}/{max_retries})"
                )

                response = self.client.models.generate_content_stream(
                    model=self.model_name,
                    contents=messages,
                )

                for chunk in response:
                    if hasattr(chunk, "text") and chunk.text:
                        yield chunk.text

                return

            except ClientError as exc:
                error_msg = str(exc)
                summarized_error = _summarize_client_error(error_msg, "Gemini")
                retry_after = _extract_retry_delay_seconds(error_msg)
                can_retry = (
                    _is_quota_error(error_msg)
                    and attempt < max_retries - 1
                    and not _is_non_retryable_quota_error(error_msg)
                )

                if can_retry:
                    wait_seconds = retry_after or retry_delay
                    print(
                        f"Gemini quota error (attempt {attempt + 1}/{max_retries}). "
                        f"Waiting {wait_seconds}s before retry..."
                    )
                    time.sleep(wait_seconds)
                    retry_delay = max(retry_delay * 2, wait_seconds * 2)
                else:
                    print(f"Gemini generate_stream failed: {summarized_error}")
                    raise RuntimeError(summarized_error) from None

            except Exception as exc:
                print(f"Unexpected Gemini generate_stream error: {exc}")
                raise

    async def generate_with_schema(
        self,
        prompt: str,
        schema: dict,
        system_prompt: Optional[str] = None,
        history: Optional[list] = None,
        image_url: Optional[str] = None,
        file_url: Optional[str] = None,
    ) -> dict:
        """Generate structured output following a JSON schema."""
        from google.genai.errors import ClientError

        max_retries = 2
        retry_delay = 5

        for attempt in range(max_retries):
            try:
                messages = []
                if history:
                    for msg in history:
                        role = "user" if msg["role"] == "user" else "model"
                        messages.append(
                            {
                                "role": role,
                                "parts": [{"text": msg["content"]}],
                            }
                        )

                schema_instruction = (
                    "You must respond with valid JSON matching this schema:\n"
                    f"{json.dumps(schema, ensure_ascii=False, indent=2)}\n\n"
                    "Only respond with the JSON object, no additional text."
                )

                full_system = (
                    f"{system_prompt}\n\n{schema_instruction}"
                    if system_prompt and not history
                    else schema_instruction
                )

                parts = [{"text": full_system}, {"text": prompt}]

                if image_url:
                    try:
                        parts.append(_build_gemini_inline_part(image_url))
                    except Exception as exc:
                        print(f"Warning: Could not process image for Gemini schema: {exc}")

                if file_url:
                    try:
                        parts.append(_build_gemini_inline_part(file_url))
                    except Exception as exc:
                        print(f"Warning: Could not process file for Gemini schema: {exc}")

                messages.append({"role": "user", "parts": parts})

                response = self.client.models.generate_content(
                    model=self.model_name,
                    contents=messages,
                )

                text = response.text or ""
                json_match = re.search(r"\{[\s\S]*\}", text)
                candidate = json_match.group() if json_match else text
                return json.loads(candidate)

            except json.JSONDecodeError as exc:
                print(f"Gemini JSON parse error: {exc}")
                return {"error": "Failed to parse JSON response", "raw": response.text}

            except ClientError as exc:
                error_msg = str(exc)
                summarized_error = _summarize_client_error(error_msg, "Gemini")
                retry_after = _extract_retry_delay_seconds(error_msg)
                can_retry = (
                    _is_quota_error(error_msg)
                    and attempt < max_retries - 1
                    and not _is_non_retryable_quota_error(error_msg)
                )

                if can_retry:
                    wait_seconds = retry_after or retry_delay
                    print(
                        f"Gemini quota error in generate_with_schema "
                        f"(attempt {attempt + 1}/{max_retries}). "
                        f"Waiting {wait_seconds}s before retry..."
                    )
                    time.sleep(wait_seconds)
                    retry_delay = max(retry_delay * 2, wait_seconds * 2)
                else:
                    print(f"Gemini generate_with_schema failed: {summarized_error}")
                    return {
                        "error": summarized_error,
                        "is_quota_error": _is_quota_error(error_msg),
                    }

            except Exception as exc:
                print(f"Unexpected Gemini generate_with_schema error: {exc}")
                return {"error": f"Unexpected error: {str(exc)[:200]}"}

        return {"error": "Failed after maximum retries"}
