"""OpenAI-first AI provider integration for GustoBot backend."""

from __future__ import annotations

import base64
import json
import mimetypes
import os
import re
from pathlib import Path
from typing import Optional
from urllib.parse import urlparse

from dotenv import load_dotenv
from openai import AsyncOpenAI, OpenAI

from src.ai.gemini_fallback import (
    GeminiAI,
    _decode_data_uri,
    _extract_retry_delay_seconds,
    _is_non_retryable_quota_error,
    _normalize_json_schema,
    _read_uri_payload,
    _resolve_google_api_key,
)


BACKEND_ENV_PATH = Path(__file__).resolve().parents[2] / ".env"
load_dotenv(BACKEND_ENV_PATH)

DEFAULT_OPENAI_MODEL_NAME = "gpt-4.1-mini"
DEFAULT_GEMINI_MODEL_NAME = "gemini-2.5-flash-lite"


def _resolve_model_name(env_name: str, default: str) -> str:
    """Resolve the model name from env with a safe default."""
    return os.getenv(env_name, "").strip() or default


def _resolve_openai_api_key() -> tuple[str, str]:
    """Resolve the active OpenAI API key and remember which env var provided it."""
    value = os.getenv("OPENAI_API_KEY", "")
    if value and not value.startswith("your_"):
        return value, "OPENAI_API_KEY"
    return "", ""


def _resolve_primary_provider() -> str:
    """Resolve which provider should be tried first."""
    configured = os.getenv("PRIMARY_AI_PROVIDER", "").strip().lower()
    if configured in {"openai", "gemini"}:
        return configured

    openai_api_key, _ = _resolve_openai_api_key()
    return "openai" if openai_api_key else "gemini"


def _is_openai_quota_error(message: str) -> bool:
    """Detect quota / rate limit style failures for OpenAI."""
    lower_message = message.lower()
    markers = (
        "429",
        "quota",
        "rate limit",
        "rate_limit",
        "insufficient_quota",
        "billing",
        "credit balance is too low",
    )
    return any(marker in lower_message for marker in markers)


def _summarize_openai_error(message: str) -> str:
    """Convert large OpenAI upstream errors into short, actionable messages."""
    lower_message = message.lower()

    if _is_openai_quota_error(message):
        retry_after = _extract_retry_delay_seconds(message)
        if retry_after and not _is_non_retryable_quota_error(message):
            return f"429 RATE_LIMIT: OpenAI retry after {retry_after}s"
        return "429 RATE_LIMIT: OpenAI quota exhausted or unavailable"

    auth_markers = (
        "api key",
        "authentication",
        "incorrect api key",
        "invalid api key",
        "invalid_api_key",
        "unauthorized",
        "unauthenticated",
    )
    if any(marker in lower_message for marker in auth_markers):
        return "401 UNAUTHORIZED: OpenAI API key is invalid or missing"

    compact_message = re.sub(r"\s+", " ", message).strip()
    return compact_message[:240] or "OpenAI request failed"


def _infer_filename(mime_type: str, uri: str) -> str:
    """Infer a filename from mime type or URL."""
    if uri.startswith("http://") or uri.startswith("https://"):
        candidate = Path(urlparse(uri).path).name
        if candidate:
            return candidate

    extension = mimetypes.guess_extension(mime_type) or ""
    if extension == ".jpe":
        extension = ".jpg"
    return f"attachment{extension}"


def _build_openai_content_block(uri: str) -> dict:
    """Convert a URI into an OpenAI chat content block."""
    if uri.startswith("data:image/"):
        return {"type": "image_url", "image_url": {"url": uri, "detail": "auto"}}

    if uri.startswith("http://") or uri.startswith("https://"):
        mime_type, payload = _read_uri_payload(uri)
    else:
        mime_type, payload = _decode_data_uri(uri)

    if mime_type.startswith("image/"):
        image_data = base64.b64encode(payload).decode("ascii")
        return {
            "type": "image_url",
            "image_url": {"url": f"data:{mime_type};base64,{image_data}", "detail": "auto"},
        }

    return {
        "type": "file",
        "file": {
            "filename": _infer_filename(mime_type, uri),
            "file_data": base64.b64encode(payload).decode("ascii"),
        },
    }


def _extract_text_from_delta(delta_content) -> str:
    """Extract text from streamed OpenAI delta payloads."""
    if isinstance(delta_content, str):
        return delta_content
    if isinstance(delta_content, list):
        parts = []
        for part in delta_content:
            text = part.get("text") if isinstance(part, dict) else getattr(part, "text", None)
            if text:
                parts.append(text)
        return "".join(parts)
    return ""


def get_runtime_info() -> dict:
    """Expose non-secret runtime info for debugging."""
    google_api_key, google_api_key_source = _resolve_google_api_key()
    openai_api_key, openai_api_key_source = _resolve_openai_api_key()
    primary_provider = _resolve_primary_provider()

    return {
        "primary_provider": primary_provider,
        "openai": {
            "api_key_source": openai_api_key_source or None,
            "api_key_suffix": openai_api_key[-4:] if openai_api_key else None,
            "model": _resolve_model_name("OPENAI_MODEL", DEFAULT_OPENAI_MODEL_NAME),
        },
        "gemini": {
            "api_key_source": google_api_key_source or None,
            "api_key_suffix": google_api_key[-4:] if google_api_key else None,
            "model": _resolve_model_name("GEMINI_MODEL", DEFAULT_GEMINI_MODEL_NAME),
        },
        "env_file": str(BACKEND_ENV_PATH),
    }


class OpenAIAI:
    """Wrapper around the OpenAI Chat Completions API."""

    def __init__(self, api_key: Optional[str] = None):
        resolved_key, key_source = _resolve_openai_api_key()
        key = api_key or resolved_key
        if not key:
            raise ValueError("OpenAI API key not found in environment or settings")

        key_suffix = key[-4:] if len(key) >= 4 else "unknown"
        source = "direct-argument" if api_key else (key_source or "unknown-env")
        print(f"OpenAIAI using {source} from {BACKEND_ENV_PATH.name} (key suffix: {key_suffix})")

        self.sync_client = OpenAI(api_key=key)
        self.async_client = AsyncOpenAI(api_key=key)
        self.model_name = _resolve_model_name("OPENAI_MODEL", DEFAULT_OPENAI_MODEL_NAME)

    def _build_messages(
        self,
        prompt: str,
        system_prompt: Optional[str] = None,
        history: Optional[list] = None,
        image_url: Optional[str] = None,
        file_url: Optional[str] = None,
    ) -> list[dict]:
        messages = []
        if system_prompt:
            messages.append({"role": "system", "content": system_prompt})
        if history:
            for msg in history:
                role = "user" if msg["role"] == "user" else "assistant"
                messages.append({"role": role, "content": msg["content"]})

        user_content = []
        if image_url:
            user_content.append(_build_openai_content_block(image_url))
        if file_url:
            user_content.append(_build_openai_content_block(file_url))
        user_content.append({"type": "text", "text": prompt})
        messages.append({"role": "user", "content": user_content})
        return messages

    def generate_text(
        self,
        prompt: str,
        system_prompt: Optional[str] = None,
        history: Optional[list] = None,
        image_url: Optional[str] = None,
        file_url: Optional[str] = None,
    ) -> str:
        try:
            response = self.sync_client.chat.completions.create(
                model=self.model_name,
                max_tokens=2048,
                messages=self._build_messages(prompt, system_prompt, history, image_url, file_url),
            )
            return response.choices[0].message.content or ""
        except Exception as exc:
            raise RuntimeError(_summarize_openai_error(str(exc))) from None

    async def generate_stream(
        self,
        prompt: str,
        system_prompt: Optional[str] = None,
        history: Optional[list] = None,
        image_url: Optional[str] = None,
        file_url: Optional[str] = None,
    ):
        try:
            stream = await self.async_client.chat.completions.create(
                model=self.model_name,
                max_tokens=2048,
                messages=self._build_messages(prompt, system_prompt, history, image_url, file_url),
                stream=True,
            )
            async for chunk in stream:
                if not chunk.choices:
                    continue
                text = _extract_text_from_delta(getattr(chunk.choices[0].delta, "content", None))
                if text:
                    yield text
        except Exception as exc:
            summarized_error = _summarize_openai_error(str(exc))
            print(f"OpenAI generate_stream failed: {summarized_error}")
            raise RuntimeError(summarized_error) from None

    async def generate_with_schema(
        self,
        prompt: str,
        schema: dict,
        system_prompt: Optional[str] = None,
        history: Optional[list] = None,
        image_url: Optional[str] = None,
        file_url: Optional[str] = None,
    ) -> dict:
        try:
            response = await self.async_client.chat.completions.create(
                model=self.model_name,
                max_tokens=1024,
                messages=self._build_messages(prompt, system_prompt, history, image_url, file_url),
                response_format={
                    "type": "json_schema",
                    "json_schema": {
                        "name": "gusto_schema",
                        "strict": True,
                        "schema": _normalize_json_schema(schema),
                    },
                },
            )
            message = response.choices[0].message
            if getattr(message, "refusal", None):
                return {"error": f"OpenAI refusal: {message.refusal}"}
            text = message.content or ""
            json_match = re.search(r"\{[\s\S]*\}", text)
            candidate = json_match.group() if json_match else text
            return json.loads(candidate)
        except json.JSONDecodeError as exc:
            print(f"OpenAI JSON parse error: {exc}")
            return {"error": "Failed to parse JSON response", "raw": text}
        except Exception as exc:
            error_msg = str(exc)
            summarized_error = _summarize_openai_error(error_msg)
            print(f"OpenAI generate_with_schema failed: {summarized_error}")
            return {"error": summarized_error, "is_quota_error": _is_openai_quota_error(error_msg)}


class LazyAI:
    """AI wrapper that uses a configurable primary provider."""

    def __init__(self):
        self._openai: Optional[OpenAIAI] = None
        self._gemini: Optional[GeminiAI] = None
        self._openai_tried = False
        self._gemini_tried = False

    def _get_openai(self) -> Optional[OpenAIAI]:
        if not self._openai_tried:
            self._openai_tried = True
            key, _ = _resolve_openai_api_key()
            if key:
                try:
                    self._openai = OpenAIAI(api_key=key)
                except Exception as exc:
                    print(f"OpenAIAI init failed: {exc}")
        return self._openai

    def _get_gemini(self) -> GeminiAI:
        if not self._gemini_tried:
            self._gemini_tried = True
            try:
                self._gemini = GeminiAI()
            except Exception as exc:
                print(f"GeminiAI init failed: {exc}")
        if self._gemini is None:
            raise RuntimeError("No AI provider available. Set OPENAI_API_KEY or GOOGLE_GENAI_API_KEY.")
        return self._gemini

    def _get_provider_order(self) -> tuple[str, str]:
        """Return primary and fallback provider names."""
        primary = _resolve_primary_provider()
        fallback = "openai" if primary == "gemini" else "gemini"
        return primary, fallback

    def _get_provider(self, provider_name: str):
        """Resolve a provider instance by name."""
        try:
            if provider_name == "gemini":
                return self._get_gemini()
            return self._get_openai()
        except RuntimeError as exc:
            print(f"{provider_name.title()} provider unavailable: {exc}")
            return None

    def generate_text(self, prompt: str, system_prompt: Optional[str] = None, history: Optional[list] = None) -> str:
        primary_name, fallback_name = self._get_provider_order()

        primary_client = self._get_provider(primary_name)
        if primary_client:
            try:
                return primary_client.generate_text(prompt, system_prompt=system_prompt, history=history)
            except Exception as exc:
                print(f"{primary_name.title()} generate_text failed ({exc}), falling back to {fallback_name.title()}")

        fallback_client = self._get_provider(fallback_name)
        if fallback_client:
            return fallback_client.generate_text(prompt, system_prompt=system_prompt, history=history)

        raise RuntimeError("No AI provider available. Set OPENAI_API_KEY or GOOGLE_GENAI_API_KEY.")

    async def generate_stream(
        self,
        prompt: str,
        system_prompt: Optional[str] = None,
        history: Optional[list] = None,
        image_url: Optional[str] = None,
        file_url: Optional[str] = None,
    ):
        primary_name, fallback_name = self._get_provider_order()

        primary_client = self._get_provider(primary_name)
        if primary_client:
            try:
                async for chunk in primary_client.generate_stream(prompt, system_prompt, history, image_url, file_url):
                    yield chunk
                return
            except Exception as exc:
                print(f"{primary_name.title()} generate_stream failed ({exc}), falling back to {fallback_name.title()}")

        fallback_client = self._get_provider(fallback_name)
        if fallback_client:
            async for chunk in fallback_client.generate_stream(prompt, system_prompt, history, image_url, file_url):
                yield chunk
            return

        raise RuntimeError("No AI provider available. Set OPENAI_API_KEY or GOOGLE_GENAI_API_KEY.")

    async def generate_with_schema(
        self,
        prompt: str,
        schema: dict,
        system_prompt: Optional[str] = None,
        history: Optional[list] = None,
        image_url: Optional[str] = None,
        file_url: Optional[str] = None,
    ) -> dict:
        primary_name, fallback_name = self._get_provider_order()

        primary_client = self._get_provider(primary_name)
        if primary_client:
            result = await primary_client.generate_with_schema(prompt, schema, system_prompt, history, image_url, file_url)
            if "error" not in result:
                return result
            print(
                f"{primary_name.title()} generate_with_schema failed ({result.get('error')}), "
                f"falling back to {fallback_name.title()}"
            )

        fallback_client = self._get_provider(fallback_name)
        if fallback_client:
            return await fallback_client.generate_with_schema(prompt, schema, system_prompt, history, image_url, file_url)

        return {"error": "No AI provider available. Set OPENAI_API_KEY or GOOGLE_GENAI_API_KEY."}


ai = LazyAI()
