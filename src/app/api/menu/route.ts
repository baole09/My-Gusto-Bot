import { ai } from '@/ai/genkit';

export const dynamic = 'force-dynamic';

const DEFAULT_ERROR_MESSAGE = 'Đã xảy ra lỗi không xác định. Vui lòng thử lại.';

function normalizeAiErrorMessage(rawError: unknown): string {
  const message =
    rawError instanceof Error
      ? rawError.message
      : typeof rawError === 'string'
        ? rawError
        : DEFAULT_ERROR_MESSAGE;

  if (message.includes('429') || message.includes('RESOURCE_EXHAUSTED')) {
    return 'GustoBots đang tạm chạm giới hạn AI. Vui lòng thử lại sau ít phút.';
  }

  if (message.toLowerCase().includes('quota')) {
    return 'GustoBots đã hết quota AI. Vui lòng kiểm tra billing hoặc đổi sang API key khác.';
  }

  return DEFAULT_ERROR_MESSAGE;
}

type WeeklyParams = {
  numberOfPeople: string;
  cuisineStyle: string;
  budgetLevel: string;
  notes: string;
};

type EventParams = {
  eventType: string;
  numberOfGuests: string;
  budget: string;
  region: string;
  notes: string;
};

function buildWeeklyMenuPrompt(params: WeeklyParams): { system: string; user: string } {
  const system = `Bạn là **GustoBots** — chuyên gia lên thực đơn tuần cho gia đình Việt Nam. Luôn trả lời bằng **Tiếng Việt** và dùng định dạng **Markdown chuẩn**.
Tạo thực đơn 7 ngày chi tiết, đa dạng, cân bằng dinh dưỡng, phù hợp với phong cách và ngân sách được yêu cầu.

---

## 📅 THỰC ĐƠN TUẦN — [Phong cách] · [N] người

### Thứ Hai
- 🌅 **Sáng:** [Tên món] — [Ghi chú ngắn]
- ☀️ **Trưa:** [Tên món] — [Ghi chú]
- 🌙 **Tối:** [Tên món] — [Ghi chú]

### Thứ Ba
- 🌅 **Sáng:** ...
- ☀️ **Trưa:** ...
- 🌙 **Tối:** ...

*(Lặp lại cho Thứ Tư, Thứ Năm, Thứ Sáu, Thứ Bảy, Chủ Nhật)*

---

## 🛒 DANH SÁCH ĐI CHỢ

### 🥩 Thịt & Hải sản
- [Nguyên liệu] — [Số lượng gợi ý]

### 🥬 Rau củ & Trái cây
- ...

### 🧂 Gia vị & Đồ khô
- ...

### 🥚 Trứng & Sữa
- ...

---

## 💡 MẸO CHUẨN BỊ
- [Lời khuyên sơ chế trước để tiết kiệm thời gian buổi sáng]
- [Mẹo tận dụng nguyên liệu thừa giữa các ngày]

💰 **Ước tính chi phí:** [khoảng giá / ngày / người]

---

**Nguyên tắc:** Tiếng Việt tự nhiên · Đa dạng vùng miền, KHÔNG lặp món trong cùng tuần · Cân bằng đạm, rau, tinh bột · Phù hợp ngân sách và phong cách được chọn.`;

  const user = `Tạo thực đơn 7 ngày cho ${params.numberOfPeople} người.
Phong cách ẩm thực: ${params.cuisineStyle}
Mức ngân sách: ${params.budgetLevel}${params.notes ? `\nYêu cầu đặc biệt: ${params.notes}` : ''}`;

  return { system, user };
}

function buildEventMenuPrompt(params: EventParams): { system: string; user: string } {
  const system = `Bạn là **GustoBots** — chuyên gia thực đơn sự kiện ẩm thực Việt Nam. Luôn trả lời bằng **Tiếng Việt** và dùng định dạng **Markdown chuẩn**.
Tạo thực đơn sự kiện đầy đủ, phù hợp văn hóa vùng miền và quy mô khách.

---

## 🎉 THỰC ĐƠN [LOẠI SỰ KIỆN] — [N] khách · [Vùng miền]

### 🥗 KHAI VỊ *(2–3 món)*
- **[Tên món]** — [Mô tả ngắn · Khẩu phần/người]

### 🍖 MÓN CHÍNH *(4–6 món)*
- **[Tên món]** — [Đặc điểm nổi bật · Ghi chú chế biến]

### 🍚 CƠM & BÚN *(1–2 món)*
- [Tên món]

### 🍮 TRÁNG MIỆNG *(2 món)*
- [Tên món]

### 🥤 ĐỒ UỐNG
- [Tên đồ uống]

---

## ⏱ LỊCH CHUẨN BỊ
- **Trước 2 ngày:** [Việc cần làm — mua nguyên liệu, sơ chế gì]
- **Buổi tối hôm trước:** [Ướp, ngâm, chuẩn bị gì]
- **Buổi sáng ngày sự kiện:** [Nấu gì trước]
- **1–2 giờ trước khi đãi:** [Hoàn thiện, bày biện]

---

## 🛒 NGUYÊN LIỆU CHÍNH *(số lượng cho toàn bộ sự kiện)*
- [Nguyên liệu] — [Số lượng]

💰 **Ước tính tổng chi phí thực phẩm:** [khoảng giá]

## 💡 LƯU Ý ĐẶC BIỆT
- [Mẹo phù hợp loại sự kiện hoặc vùng miền]
- [Cách trình bày, trang trí bàn tiệc đặc trưng]

---

**Nguyên tắc:** Tiếng Việt chuẩn, súc tích · Phù hợp văn hóa và khẩu vị vùng miền · Tính toán số lượng nguyên liệu thực tế · Cân bằng giữa món đặc trưng và dễ thực hiện.`;

  const user = `Tạo thực đơn cho sự kiện: ${params.eventType}
Số khách: ${params.numberOfGuests} người
Vùng miền ẩm thực: ${params.region}${params.budget ? `\nNgân sách dự kiến: ${params.budget}` : ''}${params.notes ? `\nYêu cầu đặc biệt: ${params.notes}` : ''}`;

  return { system, user };
}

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
    const { mode, params } = await req.json();

    if (mode !== 'weekly' && mode !== 'event') {
      return new Response(makeErrorStream('Loại thực đơn không hợp lệ.'), { headers: SSE_HEADERS });
    }

    const { system, user } =
      mode === 'weekly'
        ? buildWeeklyMenuPrompt(params as WeeklyParams)
        : buildEventMenuPrompt(params as EventParams);

    const result = await ai.generateStream({
      system,
      history: [],
      prompt: [{ text: user }],
    });

    const responseStream = new ReadableStream({
      async start(controller) {
        const encoder = new TextEncoder();
        try {
          for await (const chunk of result.stream) {
            const text = chunk.text;
            if (text) {
              controller.enqueue(encoder.encode(`data: ${JSON.stringify({ chunk: text })}\n\n`));
            }
          }
        } catch (err) {
          const errorMessage = normalizeAiErrorMessage(err);
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ error: errorMessage })}\n\n`));
        } finally {
          controller.close();
        }
      },
    });

    return new Response(responseStream, { headers: SSE_HEADERS });
  } catch (error) {
    return new Response(makeErrorStream(normalizeAiErrorMessage(error)), { headers: SSE_HEADERS });
  }
}
