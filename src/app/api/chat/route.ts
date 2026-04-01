
import { ai } from '@/ai/genkit';

export const dynamic = 'force-dynamic';

const DEFAULT_ERROR_MESSAGE = '\u0110\u00e3 x\u1ea3y ra l\u1ed7i kh\u00f4ng x\u00e1c \u0111\u1ecbnh. Vui l\u00f2ng th\u1eed l\u1ea1i.';

function extractRetryDelaySeconds(message: string): number | null {
  const match = message.match(/retry in\s+(\d+(?:\.\d+)?)s/i);
  if (!match) return null;

  const seconds = Math.ceil(Number(match[1]));
  return Number.isFinite(seconds) ? seconds : null;
}

function normalizeAiErrorMessage(rawError: unknown): string {
  const message =
    rawError instanceof Error
      ? rawError.message
      : typeof rawError === 'string'
        ? rawError
        : DEFAULT_ERROR_MESSAGE;

  const retrySeconds = extractRetryDelaySeconds(message);
  const lowerMessage = message.toLowerCase();

  if (message.includes('429') || message.includes('RESOURCE_EXHAUSTED')) {
    if (lowerMessage.includes('perday') || lowerMessage.includes('daily') || lowerMessage.includes('quota exceeded')) {
      return 'GustoBots \u0111\u00e3 d\u00f9ng h\u1ebft h\u1ea1n m\u1ee9c AI h\u00f4m nay. Vui l\u00f2ng th\u1eed l\u1ea1i v\u00e0o ng\u00e0y mai ho\u1eb7c chuy\u1ec3n sang API key/t\u00e0i kho\u1ea3n c\u00f3 quota cao h\u01a1n.';
    }

    if (retrySeconds) {
      return `GustoBots \u0111ang t\u1ea1m ch\u1ea1m gi\u1edbi h\u1ea1n AI. Vui l\u00f2ng th\u1eed l\u1ea1i sau kho\u1ea3ng ${retrySeconds} gi\u00e2y.`;
    }

    return 'GustoBots \u0111ang t\u1ea1m ch\u1ea1m gi\u1edbi h\u1ea1n AI. Vui l\u00f2ng th\u1eed l\u1ea1i sau \u00edt ph\u00fat.';
  }

  if (lowerMessage.includes('quota')) {
    return 'GustoBots \u0111\u00e3 h\u1ebft quota AI. Vui l\u00f2ng ki\u1ec3m tra billing ho\u1eb7c \u0111\u1ed5i sang API key kh\u00e1c.';
  }

  return DEFAULT_ERROR_MESSAGE;
}

function shouldStreamFallbackMessage(message: string): boolean {
  const lowerMessage = message.toLowerCase();
  return (
    lowerMessage.includes('giới hạn') ||
    lowerMessage.includes('quota') ||
    lowerMessage.includes('429') ||
    lowerMessage.includes('quá tải')
  );
}

function toFallbackAssistantMessage(message: string): string {
  return [
    'GustoBots tạm thời chưa thể gọi AI để trả lời ngay lúc này.',
    '',
    message,
    '',
    'Bạn có thể thử lại sau ít phút hoặc đổi sang API key/project còn quota.',
  ].join('\n');
}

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
    const { history, prompt, photoDataUri, attachedFile } = await req.json();

    const genkitHistory = (history || []).map((msg: any) => ({
      role: msg.role === 'user' ? 'user' : 'model',
      content: [{ text: msg.content }]
    }));

    const promptParts: any[] = [{ text: prompt || '' }];

    if (photoDataUri) {
      promptParts.push({
        media: {
          url: photoDataUri,
          contentType: 'image/jpeg'
        }
      });
    }

    if (attachedFile) {
      promptParts.push({
        media: {
          url: attachedFile.data,
          contentType: attachedFile.type
        }
      });
    }

    const result = await ai.generateStream({
      system: `Bạn là GustoBots - Chuyên gia tư vấn Ẩm thực Việt Nam và Thời trang.

PHONG CÁCH TRẢ LỜI:
→ Sử dụng tiêu đề với emoji để trực quan hóa
→ Cấu trúc rõ ràng: Giải thích ngắn, rồi Thành phần/Gợi ý, sau đó Hướng dẫn, cuối cùng Mẹo thêm
→ Không dùng dấu đặc biệt (---, *, #)
→ Rút gọn nhưng chi tiết đủ (2-3 câu/phần, không dài dòng)
→ Tiêu đề viết hoa bình thường
→ Dùng o hoặc → để phân biệt danh sách

VỚI ẨM THỰC:

🍳 Tên món ăn
Giải thích nhạn vị, nguồn gốc (1-2 câu)

Thành phần chính:
o Nguyên liệu A: Mô tả
o Nguyên liệu B: Mô tả

Cách thực hiện:
1. Bước một
2. Bước hai
3. Lưu ý quan trọng

Mẹo và biến thể:
→ Tip thêm
→ Thay thế khác

VỚI THỜI TRANG:

👗 Quy tắc phối màu
Giải thích lý thuyết (1-2 câu)

Gợi ý phối đồ:
o Áo: Mô tả
o Quần: Mô tả
o Phụ kiện: Mô tả

Lý do phối hợp:
→ Lý do 1
→ Lý do 2

Biến thể khác:
→ Cách kết hợp 1
→ Cách kết hợp 2

NGUYÊN TẮC CHUNG:
→ Tiếng Việt chuẩn, tự nhiên
→ Không chào hỏi hay kết luận dài
→ Nếu hỏi chung chung, gợi ý các chủ đề phù hợp
`,
      history: genkitHistory,
      prompt: promptParts,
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
          console.error("Stream error:", err instanceof Error ? err.message : err);
          const errorMessage = normalizeAiErrorMessage(err);
          const payload = shouldStreamFallbackMessage(errorMessage)
            ? { chunk: toFallbackAssistantMessage(errorMessage), fallback: true }
            : { error: errorMessage };
          const data = `data: ${JSON.stringify(payload)}\n\n`;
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
      createErrorStream(normalizeAiErrorMessage(error)),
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
