"""Virtual try-on image generation using Replicate REST API (no SDK — Python 3.14 compatible)."""

from __future__ import annotations

import asyncio
import base64
import io
import os
import time
from pathlib import Path

import httpx
from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parents[3] / ".env")

REPLICATE_API_TOKEN = os.getenv("REPLICATE_API_TOKEN", "")
REPLICATE_API_BASE = "https://api.replicate.com/v1"
IDMVTON_MODEL = "cuuupid/idm-vton"


def _data_uri_to_bytes(data_uri: str) -> tuple[bytes, str]:
    """Convert a data URI to (raw bytes, mime_type)."""
    if "," in data_uri:
        header, data = data_uri.split(",", 1)
        mime_type = header.split(":")[1].split(";")[0] if ":" in header else "image/jpeg"
        return base64.b64decode(data), mime_type
    return base64.b64decode(data_uri), "image/jpeg"


async def _upload_image(client: httpx.AsyncClient, data_uri: str, filename: str) -> str:
    """Upload an image to the Replicate Files API and return the file URL."""
    raw_bytes, mime_type = _data_uri_to_bytes(data_uri)

    resp = await client.post(
        f"{REPLICATE_API_BASE}/files",
        content=raw_bytes,
        headers={
            "Content-Type": mime_type,
            "Content-Disposition": f'attachment; filename="{filename}"',
        },
    )
    resp.raise_for_status()
    data = resp.json()
    # Return the public CDN URL
    return data["urls"]["get"]


async def _create_prediction(client: httpx.AsyncClient, human_url: str, garm_url: str, garment_des: str) -> str:
    """Create a Replicate prediction and return its ID."""
    resp = await client.post(
        f"{REPLICATE_API_BASE}/models/{IDMVTON_MODEL}/predictions",
        json={
            "input": {
                "human_img": human_url,
                "garm_img": garm_url,
                "garment_des": garment_des or "a piece of clothing",
                "is_checked": True,
                "is_checked_crop": False,
                "denoise_steps": 30,
                "seed": 42,
            }
        },
    )
    resp.raise_for_status()
    return resp.json()["id"]


async def _poll_prediction(client: httpx.AsyncClient, prediction_id: str, timeout: float = 180.0) -> str:
    """Poll until the prediction succeeds or fails. Returns the output image URL."""
    deadline = time.monotonic() + timeout
    delay = 3.0

    while time.monotonic() < deadline:
        resp = await client.get(f"{REPLICATE_API_BASE}/predictions/{prediction_id}")
        resp.raise_for_status()
        data = resp.json()
        status = data.get("status", "")

        if status == "succeeded":
            output = data.get("output")
            if isinstance(output, list) and output:
                return str(output[0])
            if isinstance(output, str):
                return output
            raise RuntimeError(f"Unexpected output format: {output}")

        if status in ("failed", "canceled"):
            error = data.get("error") or status
            raise RuntimeError(f"Replicate prediction {status}: {error}")

        await asyncio.sleep(delay)
        delay = min(delay * 1.4, 10.0)  # back off slowly up to 10s

    raise TimeoutError(f"Replicate prediction timed out after {timeout}s")


async def virtual_tryon_generate(
    person_data_uri: str,
    clothing_data_uri: str,
    garment_description: str = "a piece of clothing",
) -> str:
    """
    Generate a virtual try-on composite image via Replicate REST API.

    Returns a data URI of the generated composite image.
    """
    if not REPLICATE_API_TOKEN:
        raise ValueError("REPLICATE_API_TOKEN is not set in .env")

    headers = {
        "Authorization": f"Bearer {REPLICATE_API_TOKEN}",
        "Prefer": "wait",  # ask Replicate to hold the connection if fast
    }

    async with httpx.AsyncClient(
        base_url=REPLICATE_API_BASE,
        headers=headers,
        timeout=30.0,
    ) as client:
        # 1. Upload both images to Replicate Files API
        print("Uploading images to Replicate...")
        human_url, garm_url = await asyncio.gather(
            _upload_image(client, person_data_uri, "person.jpg"),
            _upload_image(client, clothing_data_uri, "garment.jpg"),
        )
        print(f"Uploaded: person={human_url[:60]}... garment={garm_url[:60]}...")

        # 2. Create prediction
        prediction_id = await _create_prediction(client, human_url, garm_url, garment_description)
        print(f"Replicate prediction created: {prediction_id}")

        # 3. Poll until done
        image_url = await _poll_prediction(client, prediction_id, timeout=180.0)
        print(f"Replicate prediction succeeded: {image_url[:80]}")

    # 4. Download result and return as data URI
    async with httpx.AsyncClient(timeout=60.0, follow_redirects=True) as dl:
        resp = await dl.get(image_url)
        resp.raise_for_status()
        mime = resp.headers.get("content-type", "image/jpeg").split(";")[0].strip()
        b64 = base64.b64encode(resp.content).decode()
        return f"data:{mime};base64,{b64}"
