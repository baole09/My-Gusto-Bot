"""Style suggestion tool for AI assistant."""

from src.ai.openai_genkit_equivalent import ai


class StyleSuggestion:
    """Style suggestion result."""

    def __init__(self, style_description: str, suggested_items: list):
        self.style_description = style_description
        self.suggested_items = suggested_items


async def get_style_suggestions(query: str) -> StyleSuggestion:
    """
    Get style suggestions based on text query.

    Args:
        query: User's fashion/style request

    Returns:
        Style description and suggested items
    """

    prompt = f"""Bạn là một chuyên gia tư vấn thời trang. Dựa trên yêu cầu của người dùng, hãy cung cấp gợi ý thời trang chi tiết.

Yêu cầu: {query}

Trả về JSON object với định dạng:
{{
    "style_description": "Mô tả về phong cách",
    "suggested_items": ["Mục 1", "Mục 2", "Mục 3"]
}}"""

    schema = {
        "type": "object",
        "properties": {
            "style_description": {"type": "string"},
            "suggested_items": {
                "type": "array",
                "items": {"type": "string"},
            },
        },
        "required": ["style_description", "suggested_items"],
    }

    result = await ai.generate_with_schema(prompt=prompt, schema=schema)

    return StyleSuggestion(
        style_description=result.get("style_description", ""),
        suggested_items=result.get("suggested_items", []),
    )
