import test from 'node:test';
import assert from 'node:assert/strict';
import { callGithubModels, resolveGithubModel, GithubModelsError, GITHUB_MODELS_URL, DEFAULT_GITHUB_MODEL } from '../../server/githubModels.ts';

test('resolveGithubModel accepts publisher/model ids only and falls back to the default', () => {
  assert.equal(resolveGithubModel('openai/gpt-4o'), 'openai/gpt-4o');
  assert.equal(resolveGithubModel('gemini-flash-latest', 'meta/Llama-3.3-70B-Instruct'), 'meta/Llama-3.3-70B-Instruct');
  assert.equal(resolveGithubModel('gemini-flash-latest'), DEFAULT_GITHUB_MODEL);
  assert.equal(resolveGithubModel('bad model/../x'), DEFAULT_GITHUB_MODEL);
});

test('callGithubModels sends bearer token + OpenAI-style body and returns trimmed content', async () => {
  let seen: any;
  const fetchImpl = (async (url: string, init: any) => {
    seen = { url, init };
    return new Response(JSON.stringify({ choices: [{ message: { content: '  مرحبا  ' } }] }), { status: 200 });
  }) as unknown as typeof fetch;
  const out = await callGithubModels({ token: 'ghp_test', model: 'openai/gpt-4o-mini', messages: [{ role: 'user', content: 'x' }], fetchImpl });
  assert.equal(out, 'مرحبا');
  assert.equal(seen.url, GITHUB_MODELS_URL);
  assert.equal(seen.init.headers.Authorization, 'Bearer ghp_test');
  const body = JSON.parse(seen.init.body);
  assert.equal(body.model, 'openai/gpt-4o-mini');
  assert.equal(body.messages[0].content, 'x');
});

test('callGithubModels surfaces HTTP status and handles empty choices', async () => {
  const bad = (async () => new Response('{}', { status: 429 })) as unknown as typeof fetch;
  await assert.rejects(callGithubModels({ token: 't', model: 'openai/gpt-4o', messages: [], fetchImpl: bad }), (e: any) => e instanceof GithubModelsError && e.status === 429);
  const empty = (async () => new Response(JSON.stringify({ choices: [] }), { status: 200 })) as unknown as typeof fetch;
  assert.equal(await callGithubModels({ token: 't', model: 'openai/gpt-4o', messages: [], fetchImpl: empty }), '');
});
