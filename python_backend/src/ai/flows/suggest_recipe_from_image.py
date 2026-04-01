"""Flow to suggest Vietnamese recipes from images."""

from src.ai.openai_genkit_equivalent import ai
from src.models.schemas import SuggestRecipeFromImageOutput, Recipe


async def suggest_recipe_from_image(
    dish_photo_data_uri: str,
) -> SuggestRecipeFromImageOutput:
    """
    Suggest Vietnamese recipes based on a dish image.

    Args:
        dish_photo_data_uri: Image of dish as data URI

    Returns:
        Suggested recipes with ingredients and instructions
    """

    prompt = """Bạn là một đại đầu bếp am hiểu tường tận tinh hoa ẩm thực Việt Nam 3 miền và mâm cơm ngày Tết cổ truyền.

Nhiệm vụ của bạn:
1. Nhận diện chính xác món ăn qua hình ảnh (đặc biệt là các loại mắm, rau gia vị đặc trưng).
2. Cung cấp công thức chuẩn vị truyền thống vùng miền.

QUY TẮC CẤU TRÚC PHẢN HỒI (BẮT BUỘC):
- NGÔN NGỮ: Tiếng Việt hoàn toàn.
- Tuyệt đối KHÔNG sử dụng các ký tự Markdown như dấu '#' hay dấu '*'.
- TIÊU ĐỀ VIẾT HOA hoàn toàn cho các phần.
- Phần 'ingredients': Trả về mảng các chuỗi nguyên liệu rõ ràng.
- Phần 'instructions': Trình bày các bước nấu ăn. Sử dụng HAI DẤU XUỐNG DÒNG giữa các bước để tạo khoảng trắng. Đánh số thứ tự 1, 2, 3...

Trả về JSON object với định dạng:
{
    "recipes": [
        {
            "recipe_name": "Tên món ăn",
            "ingredients": ["Nguyên liệu 1", "Nguyên liệu 2"],
            "instructions": "1. Bước 1\\n\\n2. Bước 2"
        }
    ]
}

Nếu không nhận diện được món ăn Việt Nam, hãy trả về danh sách trống."""

    schema = {
        "type": "object",
        "properties": {
            "recipes": {
                "type": "array",
                "items": {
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
                },
            }
        },
        "required": ["recipes"],
    }

    result = await ai.generate_with_schema(
        prompt=prompt,
        schema=schema,
        image_url=dish_photo_data_uri,
    )

    # Check if result contains an error
    if isinstance(result, dict) and "error" in result:
        raise ValueError(f"Failed to suggest recipe: {result.get('error')}")

    recipes = []
    for recipe_data in result.get("recipes", []):
        recipes.append(
            Recipe(
                recipe_name=recipe_data.get("recipe_name", ""),
                ingredients=recipe_data.get("ingredients", []),
                instructions=recipe_data.get("instructions", ""),
            )
        )

    return SuggestRecipeFromImageOutput(recipes=recipes)
