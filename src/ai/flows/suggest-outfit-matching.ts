const PYTHON_BACKEND_URL = process.env.NEXT_PUBLIC_PYTHON_BACKEND_URL || 'http://localhost:8000';

export type SuggestOutfitMatchingOutput = { suggestedMatches: string[]; styleDescription: string };

function normalizeFlowError(status: number, detail: string): string {
    const normalized = detail.toLowerCase();

    if (status === 429 || normalized.includes('resource_exhausted') || normalized.includes('quota')) {
        return 'HTTP 429: Gemini quota exceeded';
    }

    if (status === 401 || normalized.includes('api key') || normalized.includes('unauthenticated')) {
        return 'HTTP 401: Gemini API key is invalid or missing';
    }

    const compactDetail = detail.replace(/\s+/g, ' ').trim();
    return `HTTP ${status}: ${compactDetail.slice(0, 180)}`;
}

async function extractErrorMessage(response: Response): Promise<string> {
    try {
        const data = await response.json();
        if (typeof data?.detail === 'string') return data.detail;
        if (typeof data?.error === 'string') return data.error;
    } catch {
        // Ignore JSON parsing failures and fall back to status text.
    }

    return response.statusText || `HTTP ${response.status}`;
}

export async function suggestOutfitMatching(input: { outfitPhotoDataUri: string }): Promise<SuggestOutfitMatchingOutput> {
    try {
        const response = await fetch(`${PYTHON_BACKEND_URL}/api/outfit`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ photo_data_uri: input.outfitPhotoDataUri }),
        });

        if (!response.ok) {
            const detail = await extractErrorMessage(response);
            throw new Error(normalizeFlowError(response.status, detail));
        }

        const data = await response.json();
        return {
            suggestedMatches: data.suggested_matches ?? [],
            styleDescription: data.style_description ?? '',
        };
    } catch (err) {
        throw err;
    }
}
