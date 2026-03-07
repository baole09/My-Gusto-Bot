'use server';

/**
 * @fileOverview Phân loại hình ảnh tải lên là Ẩm thực (Món ăn) hay Thời trang (Trang phục).
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ClassifyImageContentInputSchema = z.object({
  photoDataUri: z
    .string()
    .describe(
      'A photo, as a data URI.'
    ),
});

export type ClassifyImageContentInput = z.infer<typeof ClassifyImageContentInputSchema>;

const ClassifyImageContentOutputSchema = z.object({
  contentType: z.enum(['food', 'fashion', 'unknown']).describe('Loại nội dung của hình ảnh.'),
});

export type ClassifyImageContentOutput = z.infer<typeof ClassifyImageContentOutputSchema>;

export async function classifyImageContent(
  input: ClassifyImageContentInput
): Promise<ClassifyImageContentOutput> {
  return classifyImageContentFlow(input);
}

const classifyImageContentPrompt = ai.definePrompt({
  name: 'classifyImageContentPrompt',
  input: {schema: ClassifyImageContentInputSchema},
  output: {schema: ClassifyImageContentOutputSchema},
  prompt: `Bạn là một chuyên gia phân loại hình ảnh. Nhiệm vụ của bạn là xác định xem hình ảnh được cung cấp thuộc về lĩnh vực ẨM THỰC (đồ ăn, thức uống, nguyên liệu nấu ăn) hay THỜI TRANG (quần áo, phụ kiện, người mẫu mặc đồ).

QUY TẮC:
1. Trả về 'food' nếu ảnh là món ăn hoặc liên quan đến ẩm thực.
2. Trả về 'fashion' nếu ảnh là trang phục hoặc liên quan đến thời trang.
3. Trả về 'unknown' nếu không thể xác định rõ ràng.

Hình ảnh: {{media url=photoDataUri}}
  `,
});

const classifyImageContentFlow = ai.defineFlow(
  {
    name: 'classifyImageContentFlow',
    inputSchema: ClassifyImageContentInputSchema,
    outputSchema: ClassifyImageContentOutputSchema,
  },
  async input => {
    const {output} = await classifyImageContentPrompt(input);
    return output!;
  }
);
