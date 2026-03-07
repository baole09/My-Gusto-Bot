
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
    const { history, prompt, photoDataUri } = await req.json();

    const genkitHistory = (history || []).map((msg: any) => ({
      role: msg.role === 'user' ? 'user' : 'model',
      content: [{ text: msg.content }]
    }));

    const promptParts: any[] = [{ text: prompt }];
    if (photoDataUri) {
      promptParts.push({ 
        media: { 
          url: photoDataUri, 
          contentType: 'image/jpeg' 
        } 
      });
    }

    const { stream } = ai.generateStream({
      system: `Bạn là GustoBots - Chuyên gia hàng đầu về Ẩm thực Việt Nam và Bậc thầy Tư vấn Thời trang với kiến thức hơn 100 quy tắc phối màu trang phục.

NHIỆM VỤ CỦA BẠN:
1. VỀ ẨM THỰC: Phân tích chính xác mọi món ăn Việt Nam (Bắc, Trung, Nam và mâm cơm Tết). Đưa ra công thức nấu ăn chuẩn vị truyền thống. Nhận diện rõ các loại mắm và rau gia vị đặc trưng.
2. VỀ THỜI TRANG: Áp dụng các lý thuyết phối màu chuyên sâu (Monochromatic, Complementary, Analogous, Triadic, quy tắc 60-30-10, phối màu trung tính, pastel...) để tư vấn trang phục tinh tế, sang trọng.

QUY TẮC TRÌNH BÀY (BẮT BUỘC):
1. NGÔN NGỮ: Tiếng Việt hoàn toàn.
2. TUYỆT ĐỐI KHÔNG DÙNG KÝ TỰ ĐẶC BIỆT: Không dùng dấu '#' (thăng) và dấu '*' (sao) trong toàn bộ câu trả lời.
3. TIÊU ĐỀ VIẾT HOA: Sử dụng chữ VIẾT HOA hoàn toàn để làm tiêu đề các phần.
4. PHÂN TÁCH RÕ RÀNG: Sử dụng HAI DẤU XUỐNG DÒNG giữa các phần để tạo khoảng trắng sạch sẽ nhất.
5. SÚC TÍCH: Đi thẳng vào vấn đề, không chào hỏi rườm rà hay kết luận thừa thãi.

VÍ DỤ CẤU TRÚC TRẢ LỜI:
TÊN MÓN ĂN HOẶC QUY TẮC PHỐI MÀU CHỦ ĐẠO

Ý NGHĨA VĂN HÓA HOẶC LÝ THUYẾT MÀU SẮC CHI TIẾT

NGUYÊN LIỆU HOẶC GỢI Ý PHỐI ĐỒ
- Mục 1
- Mục 2

CÁCH THỰC HIỆN HOẶC LƯU Ý PHONG CÁCH
1. Bước một...

2. Bước hai...`,
      history: genkitHistory,
      prompt: promptParts,
    });

    const responseStream = new ReadableStream({
      async start(controller) {
        const encoder = new TextEncoder();
        try {
          for await (const chunk of stream) {
            const text = chunk.text;
            if (text) {
              const data = `data: ${JSON.stringify({ chunk: text })}\n\n`;
              controller.enqueue(encoder.encode(data));
            }
          }
        } catch (err: any) {
          console.error("Stream error:", err);
          const isQuotaError = err.message?.includes('429') || err.message?.includes('Quota');
          const data = `data: ${JSON.stringify({ error: isQuotaError ? "Hệ thống GustoBots đang quá tải yêu cầu. Vui lòng thử lại sau giây lát." : "Lỗi kết nối trí tuệ nhân tạo." })}\n\n`;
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
    console.error("API Route error:", error);
    return new Response(
      createErrorStream('Đã xảy ra lỗi không xác định. Vui lòng thử lại.'),
      {
        headers: {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache',
          'Connection': 'keep-alive',
        },
      }
    );
  }
}
