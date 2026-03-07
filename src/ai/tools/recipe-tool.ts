'use server';

/**
 * @fileOverview A tool for the AI assistant to suggest recipes based on a user's text query.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const RecipeSuggestionInput = z.object({
  query: z.string().describe('The user\'s request for a recipe, e.g., "healthy chicken dinner" or "chocolate chip cookies"'),
});

const RecipeSuggestionOutput = z.object({
  recipeName: z.string(),
  ingredients: z.array(z.string()),
  instructions: z.string(),
});

const prompt = ai.definePrompt({
  name: 'recipeSuggestionPrompt',
  input: {schema: RecipeSuggestionInput},
  output: {schema: RecipeSuggestionOutput},
  prompt: `You are a helpful recipe assistant. Based on the user's query, provide a single recipe.

  User query: {{{query}}}

  Provide the recipe name, a list of ingredients, and step-by-step instructions.`,
});

export const getRecipeSuggestions = ai.defineTool(
  {
    name: 'getRecipeSuggestions',
    description: 'Get a recipe suggestion based on a user\'s textual description of what they want to cook.',
    inputSchema: RecipeSuggestionInput,
    outputSchema: RecipeSuggestionOutput,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
