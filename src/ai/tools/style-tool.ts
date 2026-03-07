'use server';

/**
 * @fileOverview A tool for the AI assistant to suggest fashion styles based on a user's text query.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const StyleSuggestionInput = z.object({
  query: z.string().describe('The user\'s request for a style or outfit, e.g., "what to wear for a summer wedding" or "business casual outfit"'),
});

const StyleSuggestionOutput = z.object({
  styleDescription: z.string(),
  suggestedItems: z.array(z.string()),
});

const prompt = ai.definePrompt({
  name: 'styleSuggestionPrompt',
  input: {schema: StyleSuggestionInput},
  output: {schema: StyleSuggestionOutput},
  prompt: `You are a helpful fashion assistant. Based on the user's query, provide a style description and a list of suggested clothing items.

  User query: {{{query}}}
  
  Provide a description of the style and a list of specific items that would make a complete outfit.`,
});

export const getStyleSuggestions = ai.defineTool(
  {
    name: 'getStyleSuggestions',
    description: 'Get a fashion style suggestion based on a user\'s textual description of their needs.',
    inputSchema: StyleSuggestionInput,
    outputSchema: StyleSuggestionOutput,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
