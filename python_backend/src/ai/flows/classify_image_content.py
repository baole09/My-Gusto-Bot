"""Flow to classify images as food or fashion content."""

from src.ai.openai_genkit_equivalent import ai
from src.models.schemas import ClassifyImageContentOutput


async def classify_image_content(photo_data_uri: str) -> ClassifyImageContentOutput:
    """
    Classify an image as food or fashion content.

    Args:
        photo_data_uri: Image as data URI

    Returns:
        Classification result
    """

    prompt = """Bạn là một chuyên gia phân loại hình ảnh. Nhiệm vụ của bạn là xác định xem hình ảnh được cung cấp thuộc về lĩnh vực ẨM THỰC (đồ ăn, thức uống, nguyên liệu nấu ăn) hay THỜI TRANG (quần áo, phụ kiện, người mẫu mặc đồ).

QUY TẮC:
1. Trả về 'food' nếu ảnh là món ăn hoặc liên quan đến ẩm thực.
2. Trả về 'fashion' nếu ảnh là trang phục hoặc liên quan đến thời trang.
3. Trả về 'unknown' nếu không thể xác định rõ ràng.

Hãy trả về JSON object có format như sau:
{
    "content_type": "food" | "fashion" | "unknown"
}"""

    schema = {
        "type": "object",
        "properties": {
            "content_type": {
                "type": "string",
                "enum": ["food", "fashion", "unknown"],
            }
        },
        "required": ["content_type"],
    }

    result = await ai.generate_with_schema(
        prompt=prompt,
        schema=schema,
        image_url=photo_data_uri,
    )

    return ClassifyImageContentOutput(content_type=result.get("content_type", "unknown"))
