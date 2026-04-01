"""Recipe suggestion tool for AI assistant."""

from src.ai.openai_genkit_equivalent import ai
from src.models.schemas import Recipe


async def get_recipe_suggestions(query: str) -> Recipe:
    """
    Get recipe suggestions based on text query.

    Args:
        query: User's recipe request

    Returns:
        Recipe with name, ingredients, and instructions
    """

    prompt = f"""Bạn là một chuyên gia đầu bếp. Dựa trên yêu cầu của người dùng, hãy cung cấp một công thức nấu ăn chi tiết.

Yêu cầu: {query}

Trả về JSON object với định dạng:
{{
    "recipe_name": "Tên công thức",
    "ingredients": ["Nguyên liệu 1", "Nguyên liệu 2"],
    "instructions": "1. Bước 1\\n\\n2. Bước 2"
}}"""

    schema = {
        "type": "object",
        "properties": {
            "recipe_name": {"type": "string"},
            "ingredients": {
                "type": "array",
                "items": {"type": "string"},
            },
            "instructions": {"type": "string"},
        },
        "required": ["recipe_name", "ingredients", "instructions"],
    }

    result = await ai.generate_with_schema(prompt=prompt, schema=schema)

    return Recipe(
        recipe_name=result.get("recipe_name", ""),
        ingredients=result.get("ingredients", []),
        instructions=result.get("instructions", ""),
    )
