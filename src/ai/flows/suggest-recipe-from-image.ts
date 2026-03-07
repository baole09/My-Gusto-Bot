'use server';

/**
 * @fileOverview Flow gợi ý công thức nấu ăn chuyên sâu về ẩm thực Việt Nam (Bắc, Trung, Nam).
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SuggestRecipeFromImageInputSchema = z.object({
  dishPhotoDataUri: z
    .string()
    .describe(
      'A photo of a dish, as a data URI.'
    ),
});
export type SuggestRecipeFromImageInput = z.infer<typeof SuggestRecipeFromImageInputSchema>;

const RecipeSchema = z.object({
  recipeName: z.string().describe('Tên món ăn.'),
  ingredients: z.array(z.string()).describe('Danh sách nguyên liệu.'),
  instructions: z.string().describe('Các bước thực hiện không dùng markdown.'),
});

const SuggestRecipeFromImageOutputSchema = z.object({
  recipes: z.array(RecipeSchema).describe('Danh sách công thức gợi ý.'),
});

export type SuggestRecipeFromImageOutput = z.infer<typeof SuggestRecipeFromImageOutputSchema>;

export async function suggestRecipeFromImage(
  input: SuggestRecipeFromImageInput
): Promise<SuggestRecipeFromImageOutput> {
  return suggestRecipeFromImageFlow(input);
}

const prompt = ai.definePrompt({
  name: 'suggestRecipeFromImagePrompt',
  input: {schema: SuggestRecipeFromImageInputSchema},
  output: {schema: SuggestRecipeFromImageOutputSchema},
  prompt: `Bạn là một đại đầu bếp am hiểu tường tận tinh hoa ẩm thực Việt Nam 3 miền và mâm cơm ngày Tết cổ truyền.

Nhiệm vụ của bạn:
1. Nhận diện chính xác món ăn qua hình ảnh (đặc biệt là các loại mắm, rau gia vị đặc trưng).
2. Cung cấp công thức chuẩn vị truyền thống vùng miền.

QUY TẮC CẤU TRÚC PHẢN HỒI (BẮT BUỘC):
- NGÔN NGỮ: Tiếng Việt hoàn toàn.
- Tuyệt đối KHÔNG sử dụng các ký tự Markdown như dấu '#' hay dấu '*'.
- TIÊU ĐỀ VIẾT HOA hoàn toàn cho các phần.
- Phần 'ingredients': Trả về mảng các chuỗi nguyên liệu rõ ràng.
- Phần 'instructions': Trình bày các bước nấu ăn. Sử dụng HAI DẤU XUỐNG DÒNG giữa các bước để tạo khoảng trắng. Đánh số thứ tự 1, 2, 3...

VÍ DỤ:
NGUYÊN LIỆU
- Thịt ba chỉ
- Hành khô

CÁCH CHẾ BIẾN
1. Sơ chế nguyên liệu sạch sẽ.

2. Ướp gia vị trong 30 phút.

Ảnh món ăn: {{media url=dishPhotoDataUri}}

Nếu không nhận diện được món ăn Việt Nam, hãy trả về danh sách trống.`,
});

const suggestRecipeFromImageFlow = ai.defineFlow(
  {
    name: 'suggestRecipeFromImageFlow',
    inputSchema: SuggestRecipeFromImageInputSchema,
    outputSchema: SuggestRecipeFromImageOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
