import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { environment } from './store-env.mjs';
const fixture = process.argv.includes('--fixture');
const profile = process.argv.includes('--testflight') ? 'testflight' : 'production';
const env = environment(profile, fixture);
if (fixture)
  console.log(
    `Local ${profile} export with test identifiers only. No provider access, signing or upload.`,
  );
if (
  !fixture &&
  (env.EXPO_PUBLIC_GOLF_PROJECT === 'pinhunter-build-check' ||
    env.EXPO_PUBLIC_GOLF_API_KEY === 'offline-config-check')
)
  throw Error('Use --fixture for synthetic inputs');
for (const args of [
  [
    resolve('node_modules/expo/bin/cli'),
    'export',
    '--platform',
    'ios',
    '--output-dir',
    '.expo/iphone-preview',
    '--dump-assetmap',
  ],
  ['tools/verify-ios.mjs'],
]) {
  const result = spawnSync(process.execPath, args, { env, stdio: 'inherit' });
  if (result.status !== 0) process.exit(result.status ?? 1);
}
