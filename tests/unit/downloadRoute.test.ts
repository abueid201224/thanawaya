import test from 'node:test';
import assert from 'node:assert/strict';
import { startEmbeddedServer } from '../../server/app';

test('Express /downloads endpoint blocks traversal and is disabled in loopbackOnly desktop mode', async (t) => {
  const desktopServer = await startEmbeddedServer({
    host: '127.0.0.1',
    preferredPort: 48200,
    loopbackOnly: true
  });
  t.after(async () => {
    await desktopServer.close();
  });

  const desktopRes = await fetch(`${desktopServer.url}/downloads`);
  assert.equal(desktopRes.status, 404);

  const previewServer = await startEmbeddedServer({
    host: '127.0.0.1',
    preferredPort: 48210,
    loopbackOnly: false
  });
  t.after(async () => {
    await previewServer.close();
  });

  const listRes = await fetch(`${previewServer.url}/downloads`);
  assert.equal(listRes.status, 200);
  const listJson = (await listRes.json()) as { ok: boolean; files: Array<{ name: string }> };
  assert.equal(listJson.ok, true);
  assert.equal(Array.isArray(listJson.files), true);

  const traversalRes = await fetch(`${previewServer.url}/downloads/..%2Fpackage.json`);
  assert.equal(traversalRes.status, 404);

  const arbitraryRes = await fetch(`${previewServer.url}/downloads/evil.exe`);
  assert.equal(arbitraryRes.status, 404);
});
