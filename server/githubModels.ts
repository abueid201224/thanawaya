/**
 * GitHub Models (free, rate-limited) as a fallback text LLM for the tutor.
 * The token (PAT with `models:read`) stays on the server process; it is never sent to the renderer.
 */
export const GITHUB_MODELS_URL = 'https://models.github.ai/inference/chat/completions';
export const DEFAULT_GITHUB_MODEL = 'openai/gpt-4o-mini';
const MODEL_ID = /^[A-Za-z0-9._\/-]{3,80}$/;

export interface ChatTurn { role: 'system' | 'user' | 'assistant'; content: string }

export class GithubModelsError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export function resolveGithubModel(requested?: string, envModel?: string): string {
  for (const m of [requested, envModel]) {
    const t = (m || '').trim();
    // GitHub Models ids look like "publisher/model"; Gemini ids from the app settings never match.
    if (t.includes('/') && MODEL_ID.test(t)) return t;
  }
  return DEFAULT_GITHUB_MODEL;
}

export async function callGithubModels(opts: {
  token: string;
  model: string;
  messages: ChatTurn[];
  temperature?: number;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}): Promise<string> {
  const f = opts.fetchImpl ?? fetch;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), opts.timeoutMs ?? 45_000);
  try {
    const res = await f(GITHUB_MODELS_URL, {
      method: 'POST',
      signal: ctrl.signal,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${opts.token}`,
        'X-GitHub-Api-Version': '2022-11-28'
      },
      body: JSON.stringify({ model: opts.model, messages: opts.messages, temperature: opts.temperature ?? 0.3 })
    });
    if (!res.ok) throw new GithubModelsError(`GitHub Models HTTP ${res.status}`, res.status);
    const data: any = await res.json();
    return String(data?.choices?.[0]?.message?.content ?? '').trim();
  } finally {
    clearTimeout(timer);
  }
}
