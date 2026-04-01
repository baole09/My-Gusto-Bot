"""Flow to generate image captions and hashtags."""

from src.ai.openai_genkit_equivalent import ai
from src.models.schemas import GenerateImageCaptionOutput


async def generate_image_caption(photo_data_uri: str) -> GenerateImageCaptionOutput:
    """
    Generate caption and hashtags for an image.

    Args:
        photo_data_uri: Image as data URI

    Returns:
        Generated caption and hashtags
    """

    prompt = """Bạn là một chuyên gia sáng tạo nội dung mạng xã hội chuyên về ẩm thực Việt Nam và thời trang. Nhiệm vụ của bạn là tạo chú thích hấp dẫn và hashtag bằng TIẾNG VIỆT cho hình ảnh được cung cấp.

HƯỚNG DẪN TẠO CHÚ THÍCH:

1. MỨC ĐỘ CHI TIẾT:
→ Mô tả chi tiết những gì bạn thấy trong hình ảnh
→ Gợi lên cảm xúc, cảm giác, vị giác (nếu là ẩm thực)
→ Nêu bật những điểm đặc biệt, độc đáo
→ Thêm storytelling - tại sao nó đáng chú ý

2. GHI CHÚ VỀ TỰ ĐẠO:
→ Tuyệt đối KHÔNG dùng dấu * (#) ngoài phần hashtag riêng
→ Sử dụng dấu → để gạch đầu dòng danh sách
→ Viết hoa bình thường, không VIẾT HOA TOÀN BỘ trong nội dung
→ Dùng khoảng trắng để phân tách paragraph (mỗi ý một dòng)

3. LOẠI NỘI DUNG:
Nếu là HÌNH ẨM THỰC:
→ Tên, nguồn gốc, vùng địa phương
→ Mô tả ngoại hình, màu sắc, cách trang trí
→ Cảm xúc khi nhìn thấy, gợi ý hương vị
→ Công dụng, lịch sử hoặc ý nghĩa văn hóa
→ Lời kêu gọi hành động (thử, chia sẻ, nhắc nhở về ký ức)

Nếu là HÌNH THỜI TRANG:
→ Phong cách, tone màu, kiểu dáng
→ Cảm nhận khi nhìn (sang trọng, trẻ trung, tự do...)
→ Phối hợp, điểm nhấn, chi tiết đáng chú ý
→ Phù hợp cho hoàn cảnh nào (hẹn hò, công sở, dạo phố)
→ Thông điệp tự tin, cá tính, phong thái

4. ĐỘ DÀI:
→ 2-3 câu ngắn gọn hoặc 1 đoạn tự nhiên
→ Ngôn ngữ thân thiện, gần gũi, hút lòng người đọc
→ Không cộng nghiệp, không nhàm chán

5. HASHTAGS:
→ Chọn 8-12 hashtags phù hợp với nội dung
→ Ưu tiên hashtags Việt Nam phổ biến (#AnhThucVietnam, #ThoiTrangVietnam, #FoodstagramVietnam, #VietnamStyle...)
→ Thêm hashtags trending nếu có liên quan
→ Mix hashtag lớn (nhiều lượt xem) và nhỏ (chuyên sâu)
→ Format: #tag1 #tag2 #tag3... (không dùng dấu phẩy)

ĐỊNH DẠNG TRÍCH VỀ:
Trả về JSON object với định dạng:
{
    "caption": "Chú thích chi tiết, hấp dẫn, có tính storytelling",
    "hashtags": "#tag1 #tag2 #tag3 #tag4 #tag5"
}

Nhớ: Chú thích tốt phải GỢI CẢM XÚC, KÍCH HỨng tò mò và LÀM CHO NGƯỜI KHÁC MUỐN TƯƠNG TÁC.
"""

    schema = {
        "type": "object",
        "properties": {
            "caption": {"type": "string"},
            "hashtags": {"type": "string"},
        },
        "required": ["caption", "hashtags"],
    }

    result = await ai.generate_with_schema(
        prompt=prompt,
        schema=schema,
        image_url=photo_data_uri,
    )

    # Check if result contains an error
    if isinstance(result, dict) and "error" in result:
        raise ValueError(f"Failed to generate caption: {result.get('error')}")

    return GenerateImageCaptionOutput(
        caption=result.get("caption", ""),
        hashtags=result.get("hashtags", ""),
    )
