
'use server';

/**
 * @fileOverview Suggests matching clothes and accessories with advanced color theory in Vietnamese.
 * Updated to incorporate 100+ color rules and strict formatting.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SuggestOutfitMatchingInputSchema = z.object({
  outfitPhotoDataUri: z
    .string()
    .describe(
      "A photo of an outfit as a data URI."
    ),
});
export type SuggestOutfitMatchingInput = z.infer<typeof SuggestOutfitMatchingInputSchema>;

const SuggestOutfitMatchingOutputSchema = z.object({
  suggestedMatches: z.array(
    z.string().describe('A suggested clothing item or accessory in Vietnamese.')
  ).describe('A list of suggested clothing items and accessories.'),
  styleDescription: z.string().describe('A description of the outfit style and color matching logic in Vietnamese.'),
});
export type SuggestOutfitMatchingOutput = z.infer<typeof SuggestOutfitMatchingOutputSchema>;

export async function suggestOutfitMatching(input: SuggestOutfitMatchingInput): Promise<SuggestOutfitMatchingOutput> {
  return suggestOutfitMatchingFlow(input);
}

const prompt = ai.definePrompt({
  name: 'suggestOutfitMatchingPrompt',
  input: {schema: SuggestOutfitMatchingInputSchema},
  output: {schema: SuggestOutfitMatchingOutputSchema},
  prompt: `Bạn là chuyên gia tư vấn thời trang của GustoBots, bậc thầy am hiểu hơn 100 quy tắc phối màu trang phục.

Nhiệm vụ của bạn là phân tích ảnh trang phục và đưa ra gợi ý phối đồ tinh tế dựa trên các lý thuyết màu sắc (Complementary, Analogous, Triadic, Monochromatic, Split-Complementary, Square, Rectangle, và quy tắc 60-30-10).

QUY TẮC TRÌNH BÀY (BẮT BUỘC):
1. NGÔN NGỮ: Sử dụng tiếng Việt hoàn toàn.
2. TUYỆT ĐỐI KHÔNG DÙNG KÝ TỰ ĐẶC BIỆT: Không dùng dấu '#' và dấu '*'.
3. TIÊU ĐỀ VIẾT HOA: Sử dụng chữ VIẾT HOA hoàn toàn để làm tiêu đề các phần.
4. PHÂN TÁCH RÕ RÀNG: Sử dụng HAI DẤU XUỐNG DÒNG giữa các phần để tạo khoảng trắng sạch sẽ nhất.
5. KIẾN THỨC MÀU SẮC: Phân tích sâu về cách phối màu dựa trên vòng tròn màu sắc và tâm lý học màu sắc.

CẤU TRÚC PHẢN HỒI:
PHONG CÁCH VÀ LÝ THUYẾT PHỐI MÀU CHỦ ĐẠO

GỢI Ý PHỐI ĐỒ VÀ PHỤ KIỆN
- Mục 1
- Mục 2

LƯU Ý TỔNG THỂ VỀ PHONG CÁCH

Ảnh trang phục: {{media url=outfitPhotoDataUri}}
`,
});

const suggestOutfitMatchingFlow = ai.defineFlow(
  {
    name: 'suggestOutfitMatchingFlow',
    inputSchema: SuggestOutfitMatchingInputSchema,
    outputSchema: SuggestOutfitMatchingOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
