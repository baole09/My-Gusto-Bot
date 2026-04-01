"""Flow to transform image style using Replicate API."""

import os
import base64
from pathlib import Path
from dotenv import load_dotenv

# Load environment variables
load_dotenv(Path(__file__).resolve().parents[3] / ".env")

from src.models.schemas import TransformImageStyleOutput

replicate_api_token = os.getenv("REPLICATE_API_TOKEN", "")


async def transform_image_style(
    photo_data_uri: str,
    style: str,
) -> TransformImageStyleOutput:
    """
    Transform image to a specified artistic style.

    Args:
        photo_data_uri: Image as data URI
        style: Artistic style to apply (e.g., 'anime', 'vintage', 'oil painting')

    Returns:
        Transformed image as data URI
    """

    try:
        import replicate
    except ImportError:
        raise ImportError(
            "Replicate SDK not installed. "
            "Run: pip install replicate"
        )

    if not replicate_api_token:
        raise ValueError("REPLICATE_API_TOKEN not found in environment")

    # Initialize Replicate client
    client = replicate.Client(api_token=replicate_api_token)

    # Convert data URI to URL or pass directly
    # For Replicate, we can pass the data URI or upload the image
    input_data = {
        "image": photo_data_uri,
        "prompt": f"A photo in {style} style",
    }

    # Run the Stability AI SDXL model
    output = await client.async_run(
        "stability-ai/sdxl:39ed52f2a78e934b3ba6e2a89f5b1c712de7dfea535525255b1aa35c5565e08b",
        input=input_data,
    )

    # The output is typically a list of image URLs
    transformed_url = output[0] if isinstance(output, list) else output

    # Convert URL back to data URI if needed
    # (In production, you might want to keep the URL or cache the image)
    transformed_data_uri = await _url_to_data_uri(transformed_url)

    return TransformImageStyleOutput(transformed_photo_data_uri=transformed_data_uri)


async def _url_to_data_uri(url: str) -> str:
    """
    Convert image URL to data URI.

    Args:
        url: Image URL

    Returns:
        Data URI string
    """
    import httpx

    async with httpx.AsyncClient() as client:
        response = await client.get(url)
        mime_type = response.headers.get("content-type", "image/jpeg")

        # Encode to base64
        image_b64 = base64.b64encode(response.content).decode("utf-8")
        return f"data:{mime_type};base64,{image_b64}"
