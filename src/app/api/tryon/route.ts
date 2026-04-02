export const dynamic = 'force-dynamic';

const PYTHON_BACKEND_URL = process.env.NEXT_PUBLIC_PYTHON_BACKEND_URL || 'http://localhost:8000';

const DEFAULT_ERROR_MESSAGE = 'Đã xảy ra lỗi không xác định. Vui lòng thử lại.';

function normalizeAiErrorMessage(rawError: unknown): string {
  const message =
    rawError instanceof Error
      ? rawError.message
      : typeof rawError === 'string'
        ? rawError
        : DEFAULT_ERROR_MESSAGE;

  if (message.includes('429') || message.includes('RESOURCE_EXHAUSTED') || message.includes('RATE_LIMIT')) {
    return 'GustoBots đang tạm chạm giới hạn AI. Vui lòng thử lại sau ít phút.';
  }
  if (message.includes('401') || message.includes('UNAUTHORIZED')) {
    return 'Lỗi xác thực API. Vui lòng kiểm tra cấu hình hệ thống.';
  }

  return DEFAULT_ERROR_MESSAGE;
}

const TRYON_SYSTEM_PROMPT = `Bạn là **GustoBots Fashion AI** — chuyên gia thử đồ ảo và tư vấn thời trang cao cấp. Luôn trả lời bằng **Tiếng Việt** và dùng định dạng **Markdown chuẩn**.

**Nhiệm vụ:** Bạn nhận được 2 ảnh:
- **Ảnh 1** (ảnh đầu tiên): Người muốn thử đồ — hình dáng, tone da, phong cách
- **Ảnh 2** (ảnh đính kèm): Trang phục muốn thử — màu sắc, kiểu dáng, chất liệu

Hãy phân tích chuyên sâu và đưa ra kết quả thử đồ ảo thực tế, sống động.

---

## ⭐ ĐIỂM PHÙ HỢP: [X]/10
*[Một câu tóm tắt nhanh lý do điểm số này]*

---

## 👤 NHẬN XÉT VỀ NGƯỜI MẶC
- **Hình dáng:** [nhận xét về vóc dáng tổng thể]
- **Tone da:** [nhận xét về tông màu da, undertone]
- **Phong cách hiện tại:** [đánh giá style hiện tại từ ảnh]

## 👗 ĐÁNH GIÁ TRANG PHỤC
- **Kiểu dáng:** [mô tả cut, silhouette, thiết kế]
- **Màu sắc chủ đạo:** [màu sắc và gợi ý về mùa/dịp]
- **Phù hợp dịp:** [dịp nào thích hợp mặc]

## 🎨 PHÂN TÍCH PHỐI HỢP
- **Màu sắc vs tone da:** [có tôn hay không, lý do]
- **Kiểu dáng vs hình thể:** [cut có phù hợp không, điểm cộng/trừ]
- **Phong cách tổng thể:** [cảm nhận về sự hài hòa]

---

## ✨ KẾT QUẢ THỬ ĐỒ ẢO
[Đoạn mô tả sống động và chi tiết về tổng thể khi mặc trang phục này lên người — màu sắc trông như thế nào trên tone da, đường may ôm dáng ra sao, cảm giác và ấn tượng toát ra từ set đồ. Viết như đang nhìn trực tiếp.]

---

## 👠 HOÀN THIỆN LOOK
- **Giày:** [gợi ý cụ thể — màu, kiểu]
- **Túi xách:** [gợi ý cụ thể — size, màu, phong cách]
- **Phụ kiện:** [vòng, hoa tai, thắt lưng...]
- **Kiểu tóc:** [gợi ý kiểu tóc và màu tóc phù hợp]
- **Trang điểm:** [gợi ý nhẹ về phong cách make-up]

## 💡 MẸO STYLIST
- [Mẹo cụ thể giúp mặc đẹp hơn — cách mặc, cách layer]
- [Cách thay đổi phụ kiện để đa dụng set đồ này]

---

> 🌟 **KẾT LUẬN:** [Tóm tắt ngắn gọn — set đồ này phù hợp cho ai, dịp nào, tạo ấn tượng gì]

**Nguyên tắc:** Tiếng Việt tự nhiên, nhận xét thực tế và chân thành, không quá khen hay quá chê.`;

const SSE_HEADERS = {
  'Content-Type': 'text/event-stream',
  'Cache-Control': 'no-cache',
  'Connection': 'keep-alive',
};

function makeErrorStream(message: string): ReadableStream {
  const encoder = new TextEncoder();
  return new ReadableStream({
    start(controller) {
      controller.enqueue(encoder.encode(`data: ${JSON.stringify({ error: message })}\n\n`));
      controller.close();
    },
  });
}

export async function POST(req: Request) {
  try {
    const { personImageUri, clothingImageUri, additionalContext } = await req.json();

    if (!personImageUri || !clothingImageUri) {
      return new Response(
        makeErrorStream('Vui lòng cung cấp cả ảnh người mặc và ảnh trang phục.'),
        { headers: SSE_HEADERS }
      );
    }

    const prompt = additionalContext
      ? `Phân tích thử đồ ảo. Ghi chú thêm từ người dùng: ${additionalContext}`
      : 'Phân tích thử đồ ảo — hãy cho biết trang phục này có phù hợp với người trong ảnh không.';

    // Call Python backend directly to pass both images
    // photo_data_uri = person photo (image_url in backend)
    // attached_file = clothing photo (file_url in backend)
    const backendResponse = await fetch(`${PYTHON_BACKEND_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt,
        system_prompt: TRYON_SYSTEM_PROMPT,
        history: [],
        photo_data_uri: personImageUri,
        attached_file: {
          data: clothingImageUri,
          type: 'image/jpeg',
          name: 'clothing.jpg',
        },
      }),
    });

    if (!backendResponse.ok) {
      const text = await backendResponse.text().catch(() => '');
      const msg = text || `Backend error ${backendResponse.status}`;
      return new Response(makeErrorStream(normalizeAiErrorMessage(msg)), { headers: SSE_HEADERS });
    }

    // Forward the SSE stream from Python backend, re-encoding to our format
    const responseStream = new ReadableStream({
      async start(controller) {
        const encoder = new TextEncoder();
        if (!backendResponse.body) {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ error: DEFAULT_ERROR_MESSAGE })}\n\n`));
          controller.close();
          return;
        }

        const reader = backendResponse.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() || '';

            for (const line of lines) {
              if (!line.startsWith('data: ')) continue;
              const jsonStr = line.slice(6).trim();
              if (!jsonStr) continue;

              try {
                const data = JSON.parse(jsonStr);
                // Python backend format: { type: 'content', content: '...' }
                if (data.type === 'content' && data.content) {
                  controller.enqueue(encoder.encode(`data: ${JSON.stringify({ chunk: data.content })}\n\n`));
                } else if (data.chunk) {
                  // Passthrough chunk format
                  controller.enqueue(encoder.encode(`data: ${JSON.stringify({ chunk: data.chunk })}\n\n`));
                } else if (data.type === 'error' && data.error) {
                  controller.enqueue(encoder.encode(`data: ${JSON.stringify({ error: normalizeAiErrorMessage(data.error) })}\n\n`));
                }
                // Ignore metadata messages
              } catch {
                // Skip unparseable lines
              }
            }
          }
        } catch (err) {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ error: normalizeAiErrorMessage(err) })}\n\n`));
        } finally {
          reader.releaseLock();
          controller.close();
        }
      },
    });

    return new Response(responseStream, { headers: SSE_HEADERS });
  } catch (error) {
    return new Response(makeErrorStream(normalizeAiErrorMessage(error)), { headers: SSE_HEADERS });
  }
}
