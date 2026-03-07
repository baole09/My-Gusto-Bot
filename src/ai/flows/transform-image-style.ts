'use server';

/**
 * @fileOverview Transforms an image to a specified style using a generative AI model.
 *
 * - transformImageStyle - A function that handles the image transformation process.
 * - TransformImageStyleInput - The input type for the transformImageStyle function.
 * - TransformImageStyleOutput - The return type for the transformImageStyle function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import Replicate from 'replicate';

const replicate = new Replicate({
  auth: process.env.REPLICATE_API_TOKEN,
});

const TransformImageStyleInputSchema = z.object({
  photoDataUri: z
    .string()
    .describe(
      "A photo to be transformed, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
  style: z
    .string()
    .describe('The desired artistic style to apply to the image (e.g., anime, vintage, oil painting).'),
});
export type TransformImageStyleInput = z.infer<typeof TransformImageStyleInputSchema>;

const TransformImageStyleOutputSchema = z.object({
  transformedPhotoDataUri: z.string().describe('The transformed photo as a data URI.'),
});
export type TransformImageStyleOutput = z.infer<typeof TransformImageStyleOutputSchema>;

export async function transformImageStyle(
  input: TransformImageStyleInput
): Promise<TransformImageStyleOutput> {
  return transformImageStyleFlow(input);
}

const transformImageStyleFlow = ai.defineFlow(
  {
    name: 'transformImageStyleFlow',
    inputSchema: TransformImageStyleInputSchema,
    outputSchema: TransformImageStyleOutputSchema,
  },
  async input => {
    const output = await replicate.run(
      'stability-ai/sdxl:39ed52f2a78e934b3ba6e2a89f5b1c712de7dfea535525255b1aa35c5565e08b',
      {
        input: {
          image: input.photoDataUri,
          prompt: `A photo in ${input.style} style`,
        },
      }
    );

    return {transformedPhotoDataUri: (output as string[])[0]};
  }
);
