import fs from 'node:fs';

const manifest = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const lock = JSON.parse(fs.readFileSync('package-lock.json', 'utf8'));
const errors = [];

function stableJson(value) {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${stableJson(value[key])}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

if (lock.lockfileVersion !== 3) {
  errors.push(`Expected lockfileVersion 3, found ${lock.lockfileVersion}.`);
}

for (const section of ['dependencies', 'devDependencies', 'optionalDependencies']) {
  const declared = manifest[section] ?? {};
  const locked = lock.packages?.['']?.[section] ?? {};
  if (stableJson(declared) !== stableJson(locked)) {
    errors.push(`package-lock.json root ${section} does not match package.json.`);
  }
}

const declaredPackages = {
  ...manifest.dependencies,
  ...manifest.devDependencies,
  ...manifest.optionalDependencies
};
for (const packageName of ['electron', 'electron-builder']) {
  if (!declaredPackages[packageName]) {
    errors.push(`${packageName} must be declared in package.json for Windows packaging.`);
    continue;
  }
  if (!lock.packages?.[`node_modules/${packageName}`]) {
    errors.push(`${packageName} is missing from package-lock.json.`);
  }
}

const legacyRebuilders = Object.keys(lock.packages ?? {})
  .filter((name) => /(^|\/)electron-rebuild$/.test(name));
if (legacyRebuilders.length) {
  errors.push(`Unexpected legacy electron-rebuild package(s): ${legacyRebuilders.join(', ')}.`);
}

for (const packageName of ['electron', '@electron/rebuild', 'electron-builder']) {
  const packageVersions = new Set(
    Object.entries(lock.packages ?? {})
      .filter(([name]) => name === `node_modules/${packageName}` || name.endsWith(`/node_modules/${packageName}`))
      .map(([, info]) => info.version)
  );
  if (packageVersions.size > 1) {
    errors.push(`Conflicting locked ${packageName} versions: ${[...packageVersions].join(', ')}.`);
  }
}
if (!lock.packages?.['node_modules/electron']) {
  errors.push('Electron is missing from package-lock.json.');
}

const nativeAddonPattern = /^(?:@[^/]+\/)?(?:better-sqlite3|sqlite3|sharp|canvas|node-sass|bcrypt|serialport|usb|ffi-napi)$/;
const nativeDependencies = Object.keys(declaredPackages).filter((name) => nativeAddonPattern.test(name));
if (nativeDependencies.length) {
  errors.push(
    `Native addon(s) require an explicit Electron ABI/rebuild review before packaging: ${nativeDependencies.join(', ')}.`
  );
}

const licenseProblems = Object.entries(lock.packages ?? {})
  .filter(([name, info]) => name && (
    !String(info.license ?? '').trim() ||
    /^(UNKNOWN|UNLICENSED)$/i.test(String(info.license).trim())
  ))
  .map(([name]) => name);
if (licenseProblems.length) {
  errors.push(`Missing or unusable license metadata in package-lock.json: ${licenseProblems.join(', ')}.`);
}

if (errors.length) {
  console.error('Preflight failed:');
  for (const error of errors) console.error(`::error::${error}`);
  process.exitCode = 1;
} else {
  console.log(
    `Preflight passed: lockfile v${lock.lockfileVersion}, ${Object.keys(declaredPackages).length} direct dependencies, ` +
    `Electron ${lock.packages['node_modules/electron'].version}, electron-builder ${lock.packages['node_modules/electron-builder'].version}; ` +
    'no legacy electron-rebuild, conflicting Electron/rebuilder versions, direct native add-ons, or missing license metadata.'
  );
}
