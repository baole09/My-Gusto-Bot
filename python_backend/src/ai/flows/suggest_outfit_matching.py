"""Flow to suggest outfit matching with advanced color theory."""

from src.ai.openai_genkit_equivalent import ai
from src.models.schemas import SuggestOutfitMatchingOutput


async def suggest_outfit_matching(
    outfit_photo_data_uri: str,
) -> SuggestOutfitMatchingOutput:
    """
    Suggest outfit matching based on color theory and fashion rules.

    Args:
        outfit_photo_data_uri: Image of outfit as data URI

    Returns:
        Suggested matching items and style description
    """

    prompt = """Bạn là chuyên gia tư vấn thời trang của GustoBots, bậc thầu am hiểu hơn 100 quy tắc phối màu trang phục.

Nhiệm vụ của bạn là phân tích ảnh trang phục và đưa ra gợi ý phối đồ tinh tế dựa trên các lý thuyết màu sắc (Complementary, Analogous, Triadic, Monochromatic, Split-Complementary, Square, Rectangle, và quy tắc 60-30-10).

QUY TẮC TRÌNH BÀY (BẮT BUỘC):
1. NGÔN NGỮ: Sử dụng tiếng Việt hoàn toàn.
2. TUYỆT ĐỐI KHÔNG DÙNG KÝ TỰ ĐẶC BIỆT: Không dùng dấu '#' và dấu '*'.
3. TIÊU ĐỀ VIẾT HOA: Sử dụng chữ VIẾT HOA hoàn toàn để làm tiêu đề các phần.
4. PHÂN TÁCH RÕ RÀNG: Sử dụng HAI DẤU XUỐNG DÒNG giữa các phần để tạo khoảng trắng sạch sẽ nhất.
5. KIẾN THỨC MÀU SẮC: Phân tích sâu về cách phối màu dựa trên vòng tròn màu sắc và tâm lý học màu sắc.

Trả về JSON object với định dạng:
{
    "suggested_matches": ["Gợi ý 1", "Gợi ý 2", "Gợi ý 3"],
    "style_description": "Mô tả phong cách và lý thuyết phối màu"
}"""

    schema = {
        "type": "object",
        "properties": {
            "suggested_matches": {
                "type": "array",
                "items": {"type": "string"},
            },
            "style_description": {"type": "string"},
        },
        "required": ["suggested_matches", "style_description"],
    }

    result = await ai.generate_with_schema(
        prompt=prompt,
        schema=schema,
        image_url=outfit_photo_data_uri,
    )

    # Check if result contains an error
    if isinstance(result, dict) and "error" in result:
        raise ValueError(f"Failed to suggest outfit: {result.get('error')}")

    return SuggestOutfitMatchingOutput(
        suggested_matches=result.get("suggested_matches", []),
        style_description=result.get("style_description", ""),
    )
