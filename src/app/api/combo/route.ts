
import { ai } from '@/ai/genkit';

export const dynamic = 'force-dynamic';

function createErrorStream(message: string) {
  const encoder = new TextEncoder();
  return new ReadableStream({
    start(controller) {
      const data = `data: ${JSON.stringify({ error: message })}\n\n`;
      controller.enqueue(encoder.encode(data));
      controller.close();
    },
  });
}

export async function POST(req: Request) {
  try {
    const { photoDataUri } = await req.json();

    if (!photoDataUri) {
      return new Response(
        createErrorStream('Không có hình ảnh để phân tích.'),
        { headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' } }
      );
    }

    const result = await ai.generateStream({
      history: [],
      system: `NGÔN NGỮ: Luôn trả lời bằng TIẾNG VIỆT, không dùng tiếng Anh.

Bạn là GustoBots - chuyên gia độc quyền kết hợp Ẩm thực Việt Nam × Thời trang.

Nhiệm vụ: Phân tích hình ảnh và tạo "COMBO TRẢI NGHIỆM GustoBots" gồm đúng 2 phần rõ ràng.

NẾU HÌNH ẢNH LÀ MÓN ĂN hoặc ĐỒ ĂN:

🍜 MÓN ĂN NHẬN DIỆN
[Tên món ăn + mô tả đặc trưng hương vị, nguồn gốc vùng miền (2-3 câu)]

👗 PHONG CÁCH ĂN MẶC GỢI Ý
Dựa trên không gian và dịp phù hợp khi thưởng thức món này:
o Trang phục: [gợi ý cụ thể loại trang phục]
o Màu sắc chủ đạo: [gợi ý tông màu hợp lý]
o Phụ kiện: [túi, giày, trang sức gợi ý]
o Lý do kết hợp: [giải thích ngắn tại sao hợp với món này]

NẾU HÌNH ẢNH LÀ TRANG PHỤC hoặc THỜI TRANG hoặc PHONG CÁCH:

👗 PHONG CÁCH NHẬN DIỆN
[Tên phong cách + mô tả tông màu, kiểu dáng, dịp mặc (2-3 câu)]

🍜 MÓN ĂN VIỆT NAM GỢI Ý
Dựa trên "vibe" và dịp phù hợp với phong cách này:
o Món chính: [tên món + lý do hợp với phong cách]
o Đồ uống đi kèm: [gợi ý đồ uống Việt Nam]
o Không gian lý tưởng: [loại nhà hàng/quán phù hợp]
o Lý do kết hợp: [giải thích ngắn sự kết hợp văn hóa]

PHẦN CUỐI BẮT BUỘC (dù ảnh thuộc loại nào):

✨ COMBO GustoBots HOÀN HẢO
[2-3 câu tóm tắt trải nghiệm kết hợp Ẩm thực × Thời trang độc đáo, gợi cảm hứng cho người dùng]

NGUYÊN TẮC:
→ Luôn viết đủ 2 phần chính + phần tóm tắt cuối
→ Cụ thể, thực tế, mang đậm bản sắc văn hóa Việt Nam
→ Tiếng Việt tự nhiên, ấm áp, đầy cảm hứng
→ Không dùng dấu ***, ---, hay ký hiệu markdown đặc biệt
→ Dùng o hoặc → để liệt kê
`,
      prompt: [
        { text: 'Hãy phân tích hình ảnh này và tạo COMBO TRẢI NGHIỆM GustoBots cho tôi.' },
        { media: { url: photoDataUri, contentType: 'image/jpeg' } },
      ],
    });

    const responseStream = new ReadableStream({
      async start(controller) {
        const encoder = new TextEncoder();
        try {
          for await (const chunk of result.stream) {
            const text = chunk.text;
            if (text) {
              const data = `data: ${JSON.stringify({ chunk: text })}\n\n`;
              controller.enqueue(encoder.encode(data));
            }
          }
        } catch (err: any) {
          let errorMessage = 'Lỗi kết nối trí tuệ nhân tạo.';
          if (err.message?.includes('429') || err.message?.includes('RESOURCE_EXHAUSTED')) {
            errorMessage = 'Hệ thống đang quá tải. Vui lòng thử lại sau ít phút.';
          }
          const data = `data: ${JSON.stringify({ error: errorMessage })}\n\n`;
          controller.enqueue(encoder.encode(data));
        } finally {
          controller.close();
        }
      },
    });

    return new Response(responseStream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    });
  } catch (error: any) {
    return new Response(
      createErrorStream('Đã xảy ra lỗi không xác định. Vui lòng thử lại.'),
      {
        headers: {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache',
        },
      }
    );
  }
}
