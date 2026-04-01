// Python backend API client
const PYTHON_BACKEND_URL = process.env.NEXT_PUBLIC_PYTHON_BACKEND_URL || 'http://localhost:8000';

interface Message {
    role: 'user' | 'model';
    content: Array<{ text: string } | { media?: { url: string; contentType: string } }>;
}

interface GenerateStreamRequest {
    system: string;
    history: Message[];
    prompt: Array<{ text: string } | { media?: { url: string; contentType: string } }>;
}

function getMediaUrl(part: { text: string } | { media?: { url: string; contentType: string } }): string | undefined {
    return 'media' in part ? part.media?.url : undefined;
}

function extractRetryDelaySeconds(message: string): number | null {
    const match = message.match(/retry in\s+(\d+(?:\.\d+)?)s/i);
    if (!match) return null;

    const seconds = Math.ceil(Number(match[1]));
    return Number.isFinite(seconds) ? seconds : null;
}

function normalizeStreamError(rawError: unknown): string {
    const message =
        rawError instanceof Error
            ? rawError.message
            : typeof rawError === 'string'
                ? rawError
                : 'Unknown AI stream error';

    const lowerMessage = message.toLowerCase();
    const retrySeconds = extractRetryDelaySeconds(message);

    if (message.includes('429') || message.includes('RESOURCE_EXHAUSTED') || lowerMessage.includes('quota')) {
        if (retrySeconds) {
            return `429 RESOURCE_EXHAUSTED: retry after ${retrySeconds}s`;
        }

        return '429 RESOURCE_EXHAUSTED: Gemini quota exceeded';
    }

    if (lowerMessage.includes('api key') || lowerMessage.includes('unauthenticated') || lowerMessage.includes('permission_denied')) {
        return '401 UNAUTHORIZED: Gemini API key is invalid or missing';
    }

    return message.replace(/\s+/g, ' ').trim().slice(0, 200);
}

async function extractBackendError(response: Response): Promise<string> {
    try {
        const contentType = response.headers.get('content-type') || '';

        if (contentType.includes('application/json')) {
            const json = await response.json();
            if (typeof json?.detail === 'string') return json.detail;
            if (typeof json?.error === 'string') return json.error;
        }

        const text = await response.text();
        return text || response.statusText;
    } catch {
        return response.statusText || `HTTP ${response.status}`;
    }
}

async function* streamFromResponse(response: Response) {
    if (!response.body) {
        throw new Error('No response body');
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    try {
        while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');

            // Keep the last incomplete line in the buffer
            buffer = lines.pop() || '';

            for (const line of lines) {
                if (line.startsWith('data: ')) {
                    try {
                        const json = JSON.parse(line.slice(6));
                        // Handle Python backend StreamMessage format
                        if (json.type === 'content' && json.content) {
                            yield { text: json.content };
                        }
                        // Handle simple chunk format
                        else if (json.chunk) {
                            yield { text: json.chunk };
                        }
                        // Handle error messages
                        if (json.type === 'error' && json.error) {
                            throw new Error(normalizeStreamError(json.error));
                        }
                    } catch (e) {
                        if (e instanceof Error && e.message.startsWith('data:')) {
                            // Not a JSON line, skip
                        } else {
                            // Actual parsing error or error message
                            if (e instanceof Error && !e.message.startsWith('{')) {
                                throw e;
                            }
                        }
                    }
                }
            }
        }

        // Process any remaining data in the buffer
        if (buffer && buffer.startsWith('data: ')) {
            try {
                const json = JSON.parse(buffer.slice(6));
                if (json.type === 'content' && json.content) {
                    yield { text: json.content };
                } else if (json.chunk) {
                    yield { text: json.chunk };
                }
                if (json.type === 'error' && json.error) {
                    throw new Error(normalizeStreamError(json.error));
                }
            } catch (e) {
                if (e instanceof Error && !e.message.startsWith('{')) {
                    throw e;
                }
            }
        }
    } finally {
        reader.releaseLock();
    }
}

export const ai = {
    generateStream: async function (request: GenerateStreamRequest) {
        // Convert Genkit format to Python backend format
        const pythonHistory = request.history.map(msg => ({
            role: msg.role,
            content: msg.content
                .map(part => {
                    if ('text' in part) return part.text;
                    if ('media' in part && part.media) return part.media.url;
                    return '';
                })
                .join('')
        }));

        const pythonPrompt = request.prompt
            .map(part => {
                if ('text' in part) return part.text;
                if ('media' in part && part.media) return part.media.url;
                return '';
            })
            .join('');

        const firstMediaUrl = request.prompt
            .map(getMediaUrl)
            .find((url): url is string => Boolean(url));

        const response = await fetch(`${PYTHON_BACKEND_URL}/api/chat`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                prompt: pythonPrompt,
                system_prompt: request.system,
                history: pythonHistory,
                photo_data_uri: firstMediaUrl,
            }),
        });

        if (!response.ok) {
            const backendError = await extractBackendError(response);
            throw new Error(`Python backend error (${response.status}): ${backendError}`);
        }

        return {
            stream: streamFromResponse(response),
        };
    },

    generate: async function () {
        return { text: '' };
    }
};
