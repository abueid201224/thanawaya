import * as fs from 'node:fs';
import * as path from 'node:path';
import * as crypto from 'node:crypto';
import * as http from 'node:http';
import { pathToFileURL } from 'node:url';

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token.startsWith('--')) {
      const key = token.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith('--')) {
        args[key] = 'true';
      } else {
        args[key] = next;
        i += 1;
      }
    }
  }
  return args;
}

export function parseLatestYml(content) {
  const lines = content.split(/\r?\n/);
  const result = { files: [] };
  let currentFile = null;

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;

    if (trimmed.startsWith('- url:')) {
      if (currentFile) result.files.push(currentFile);
      currentFile = { url: trimmed.slice('- url:'.length).trim().replace(/^['"]|['"]$/g, '') };
      continue;
    }

    if (currentFile && rawLine.startsWith('    ')) {
      const idx = trimmed.indexOf(':');
      if (idx > 0) {
        const key = trimmed.slice(0, idx).trim();
        const val = trimmed.slice(idx + 1).trim().replace(/^['"]|['"]$/g, '');
        currentFile[key] = key === 'size' ? Number(val) : val;
      }
      continue;
    }

    if (currentFile && !rawLine.startsWith('  ')) {
      result.files.push(currentFile);
      currentFile = null;
    }

    const idx = trimmed.indexOf(':');
    if (idx > 0) {
      const key = trimmed.slice(0, idx).trim();
      const val = trimmed.slice(idx + 1).trim().replace(/^['"]|['"]$/g, '');
      if (key !== 'files') {
        result[key] = val;
      }
    }
  }

  if (currentFile) result.files.push(currentFile);
  return result;
}

export function computeSha512Base64(filePath) {
  const data = fs.readFileSync(filePath);
  return crypto.createHash('sha512').update(data).digest('base64');
}

function compareSemver(a, b) {
  const pa = String(a).replace(/^v/, '').split('.').map((n) => Number(n) || 0);
  const pb = String(b).replace(/^v/, '').split('.').map((n) => Number(n) || 0);
  for (let i = 0; i < 3; i += 1) {
    if ((pa[i] ?? 0) !== (pb[i] ?? 0)) {
      return (pa[i] ?? 0) - (pb[i] ?? 0);
    }
  }
  return 0;
}

export function verifyReleaseArtifacts(dir, expectedVersion) {
  const absDir = path.resolve(dir);
  const errors = [];

  if (!fs.existsSync(absDir)) {
    throw new Error(`Release directory not found: ${absDir}`);
  }

  const latestYmlPath = path.join(absDir, 'latest.yml');
  const setupName = `ThanaweyaAmmaMathCopilot-Setup-${expectedVersion}.exe`;
  const blockmapName = `${setupName}.blockmap`;
  const portableName = `ThanaweyaAmmaMathCopilot-Portable-${expectedVersion}.exe`;

  const setupPath = path.join(absDir, setupName);
  const blockmapPath = path.join(absDir, blockmapName);
  const portablePath = path.join(absDir, portableName);

  for (const [label, filePath] of [
    ['latest.yml', latestYmlPath],
    ['NSIS installer', setupPath],
    ['NSIS blockmap', blockmapPath],
    ['Portable executable', portablePath]
  ]) {
    if (!fs.existsSync(filePath)) {
      errors.push(`Missing ${label}: ${path.basename(filePath)}`);
    }
  }

  if (errors.length > 0) {
    throw new Error(`Artifact verification failed for ${expectedVersion}:\n- ${errors.join('\n- ')}`);
  }

  const ymlRaw = fs.readFileSync(latestYmlPath, 'utf-8');
  const parsed = parseLatestYml(ymlRaw);

  if (parsed.version !== expectedVersion) {
    errors.push(`latest.yml version mismatch: expected ${expectedVersion}, got ${parsed.version}`);
  }

  if (parsed.path !== setupName) {
    errors.push(`latest.yml must point to NSIS Setup (${setupName}), got ${parsed.path}`);
  }

  if (String(parsed.path || '').toLowerCase().includes('portable')) {
    errors.push(`latest.yml must NEVER point to a portable executable: ${parsed.path}`);
  }

  const actualSha512 = computeSha512Base64(setupPath);
  if (!parsed.sha512) {
    errors.push('latest.yml is missing sha512 integrity hash');
  } else if (parsed.sha512 !== actualSha512) {
    errors.push(`latest.yml sha512 mismatch for ${setupName}`);
  }

  if (errors.length > 0) {
    throw new Error(`latest.yml validation failed for ${expectedVersion}:\n- ${errors.join('\n- ')}`);
  }

  return {
    version: parsed.version,
    setupName,
    portableName,
    blockmapName,
    setupSize: fs.statSync(setupPath).size,
    portableSize: fs.statSync(portablePath).size,
    sha512: actualSha512
  };
}

export async function runStagedFeedCheck({ v1Dir, v2Dir, fromVersion, toVersion }) {
  const fromInfo = verifyReleaseArtifacts(v1Dir, fromVersion);
  const toInfo = verifyReleaseArtifacts(v2Dir, toVersion);

  if (compareSemver(toInfo.version, fromInfo.version) <= 0) {
    throw new Error(`Target version (${toInfo.version}) must be strictly greater than source version (${fromInfo.version})`);
  }

  const absV2Dir = path.resolve(v2Dir);
  const server = http.createServer((req, res) => {
    const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
    const safeName = path.basename(decodeURIComponent(reqUrl.pathname));
    const filePath = path.join(absV2Dir, safeName);

    if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }

    const stat = fs.statSync(filePath);
    res.writeHead(200, {
      'Content-Type': safeName.endsWith('.yml') ? 'application/x-yaml' : 'application/octet-stream',
      'Content-Length': stat.size
    });
    fs.createReadStream(filePath).pipe(res);
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  try {
    const latestRes = await fetch(`${baseUrl}/latest.yml`);
    if (!latestRes.ok) {
      throw new Error(`Failed to fetch staged latest.yml: HTTP ${latestRes.status}`);
    }
    const latestText = await latestRes.text();
    const feedMeta = parseLatestYml(latestText);
    if (feedMeta.version !== toVersion || feedMeta.path !== toInfo.setupName) {
      throw new Error(`Staged feed served unexpected metadata: ${JSON.stringify(feedMeta)}`);
    }

    const binRes = await fetch(`${baseUrl}/${encodeURIComponent(toInfo.setupName)}`);
    if (!binRes.ok) {
      throw new Error(`Failed to download staged installer: HTTP ${binRes.status}`);
    }
    const buffer = Buffer.from(await binRes.arrayBuffer());
    const downloadedSha512 = crypto.createHash('sha512').update(buffer).digest('base64');
    if (downloadedSha512 !== feedMeta.sha512) {
      throw new Error('Downloaded installer SHA-512 integrity check failed!');
    }

    return {
      fromVersion: fromInfo.version,
      toVersion: toInfo.version,
      feedUrl: `${baseUrl}/latest.yml`,
      downloadedBytes: buffer.length,
      sha512Verified: true
    };
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

async function main() {
  const [command, ...rest] = process.argv.slice(2);
  const args = parseArgs(rest);

  if (command === 'verify-artifacts') {
    const dir = args.dir || 'release';
    const version = args.version;
    if (!version) {
      throw new Error('Usage: node scripts/verify-staged-release.mjs verify-artifacts --dir <dir> --version <semver>');
    }
    const summary = verifyReleaseArtifacts(dir, version);
    console.log('✅ Verified release artifacts:', JSON.stringify(summary, null, 2));
    return;
  }

  if (command === 'stage-feed') {
    const v1Dir = args['v1-dir'];
    const v2Dir = args['v2-dir'];
    const fromVersion = args['from-version'] || '1.0.0';
    const toVersion = args['to-version'] || '1.0.1';
    if (!v1Dir || !v2Dir) {
      throw new Error('Usage: node scripts/verify-staged-release.mjs stage-feed --v1-dir <dir> --v2-dir <dir> --from-version 1.0.0 --to-version 1.0.1');
    }
    const summary = await runStagedFeedCheck({ v1Dir, v2Dir, fromVersion, toVersion });
    console.log('✅ Staged update feed verified:', JSON.stringify(summary, null, 2));
    return;
  }

  throw new Error(`Unknown command "${command}". Expected "verify-artifacts" or "stage-feed".`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch((err) => {
    console.error('❌ Staged release verification failed:', err.message);
    process.exit(1);
  });
}
