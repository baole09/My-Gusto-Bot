'use server';

/**
 * @fileOverview A flow to generate image captions and suggested hashtags in Vietnamese.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateImageCaptionInputSchema = z.object({
  photoDataUri: z
    .string()
    .describe(
      'A photo, as a data URI that must include a MIME type and use Base64 encoding.'
    ),
});

export type GenerateImageCaptionInput = z.infer<typeof GenerateImageCaptionInputSchema>;

const GenerateImageCaptionOutputSchema = z.object({
  caption: z.string().describe('A relevant caption for the image in Vietnamese.'),
  hashtags: z.string().describe('Suggested hashtags for social media.'),
});

export type GenerateImageCaptionOutput = z.infer<typeof GenerateImageCaptionOutputSchema>;

export async function generateImageCaption(
  input: GenerateImageCaptionInput
): Promise<GenerateImageCaptionOutput> {
  return generateImageCaptionFlow(input);
}

const generateImageCaptionPrompt = ai.definePrompt({
  name: 'generateImageCaptionPrompt',
  input: {schema: GenerateImageCaptionInputSchema},
  output: {schema: GenerateImageCaptionOutputSchema},
  prompt: `Bạn là một chuyên gia sáng tạo nội dung mạng xã hội. Nhiệm vụ của bạn là tạo chú thích và hashtag bằng TIẾNG VIỆT cho hình ảnh được cung cấp.

QUY TẮC TRÌNH BÀY (BẮT BUỘC):
1. NGÔN NGỮ: Sử dụng tiếng Việt hoàn toàn.
2. KHÔNG DÙNG KÝ TỰ ĐẶC BIỆT: Tuyệt đối không dùng dấu '#' (ngoại trừ trong phần hashtag) và dấu '*'.
3. TIÊU ĐỀ VIẾT HOA: Sử dụng chữ VIẾT HOA để làm tiêu đề nếu cần.
4. PHÂN TÁCH RÕ RÀNG: Sử dụng xuống dòng để nội dung dễ đọc.

Hình ảnh: {{media url=photoDataUri}}
  `,
});

const generateImageCaptionFlow = ai.defineFlow(
  {
    name: 'generateImageCaptionFlow',
    inputSchema: GenerateImageCaptionInputSchema,
    outputSchema: GenerateImageCaptionOutputSchema,
  },
  async input => {
    const {output} = await generateImageCaptionPrompt(input);
    return output!;
  }
);
