const { spawnSync } = require('node:child_process');
function run(script, ...args) {
  const result = spawnSync(process.execPath, [script, ...args], { stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}
// Local builds include the browser smoke test when a system Chrome is available.
const { existsSync } = require('node:fs');
const localChrome =
  existsSync(process.env.ProgramFiles + '/Google/Chrome/Application/chrome.exe') ||
  existsSync('/usr/bin/google-chrome') ||
  existsSync('/Applications/Google Chrome.app');
const verify = process.argv.includes('--verify') || (localChrome && !process.argv.includes('--export-only'));
if (process.argv.includes('--accounts')) {
  // A separate export keeps the fixture API out of production artifacts.
  process.env.EXPO_PUBLIC_API_BASE = 'https://lingora.test';
  process.env.EXPO_PUBLIC_OFFLINE_MODE = 'false';
  run(
    'node_modules/expo/bin/cli',
    'export',
    '--platform',
    'web',
    '--max-workers',
    '1',
    '--output-dir',
    'dist-accounts',
  );
  run('scripts/verify-web.cjs', '--accounts');
  process.exit(0);
}

const platform = process.argv.includes('--android')
  ? 'android'
  : process.argv.includes('--ios')
    ? 'ios'
    : 'web';
run(
  'node_modules/expo/bin/cli',
  'export',
  '--platform',
  platform,
  '--max-workers',
  '1',
  '--output-dir',
  platform === 'web' ? 'dist' : 'dist-' + platform,
);
if (verify && platform === 'web')
  run('scripts/verify-web.cjs', ...process.argv.filter((arg) => ['--layouts', '--keyboard'].includes(arg)));
