const PYTHON_BACKEND_URL = process.env.NEXT_PUBLIC_PYTHON_BACKEND_URL || 'http://localhost:8000';

export type Recipe = { recipeName: string; ingredients: string[]; instructions: string };
export type SuggestRecipeFromImageOutput = { recipes: Recipe[] };

export async function suggestRecipeFromImage(input: { dishPhotoDataUri: string }): Promise<SuggestRecipeFromImageOutput> {
    try {
        const response = await fetch(`${PYTHON_BACKEND_URL}/api/recipe`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ photo_data_uri: input.dishPhotoDataUri }),
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json();
        const recipes: Recipe[] = (data.recipes ?? []).map((r: any) => ({
            recipeName: r.recipe_name ?? '',
            ingredients: r.ingredients ?? [],
            instructions: r.instructions ?? '',
        }));
        return { recipes };
    } catch (err) {
        throw err;
    }
}
