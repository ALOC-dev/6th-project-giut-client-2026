// TestFlight 앱에 EAS Update를 보낸다.
// `eas update`는 eas.json의 env를 읽지 않으므로 testflight 빌드와 같은 값을 직접 넘긴다.
// EAS 서버의 production 환경에 같은 이름의 변수를 등록하면 그 값이 우선하니 주의한다.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';

// EAS CLI는 .env.local을 읽지 않아서 app.config.js에 필요한 키를 대신 읽어 준다.
const envFile = new URL('../.env.local', import.meta.url);
const localEnv = existsSync(envFile) ? parseEnv(readFileSync(envFile, 'utf8')) : {};
const KAKAO_NATIVE_APP_KEY = process.env.KAKAO_NATIVE_APP_KEY ?? localEnv.KAKAO_NATIVE_APP_KEY;
if (!KAKAO_NATIVE_APP_KEY) {
  console.error('.env.local에 KAKAO_NATIVE_APP_KEY를 설정해 주세요.');
  process.exit(1);
}

const { build } = JSON.parse(readFileSync(new URL('../eas.json', import.meta.url), 'utf8'));
const profile = { ...build[build.testflight.extends], ...build.testflight };

const command = [
  'npx eas-cli@latest update',
  `--channel ${profile.channel}`,
  `--environment ${profile.environment}`,
  '--platform ios',
].join(' ');

console.log(`API: ${profile.env.EXPO_PUBLIC_API_BASE_URL}`);
console.log(`> ${command}\n`);

const { status } = spawnSync(command, {
  stdio: 'inherit',
  shell: true,
  env: { ...process.env, KAKAO_NATIVE_APP_KEY, ...profile.env },
});

process.exit(status ?? 1);
