// 정적 내보내기(out/)를 Cloudflare Pages와 같은 방식(public/_headers 적용)으로 띄웁니다. 사용: pnpm start -p 3210
// wrangler pages dev는 -p를 몰라서 --port로 바꿔 넘깁니다. 준비되면 wrangler가 "Ready on ..."을 출력합니다(Lighthouse가 이 글을 기다림).
import { spawn } from 'node:child_process';

const args = process.argv.slice(2);
const flag = args.findIndex((arg) => arg === '-p' || arg === '--port');
const port = flag >= 0 ? args[flag + 1] : '3000';

const child = spawn('npx', ['--yes', 'wrangler@4.161.0', 'pages', 'dev', 'out', '--port', port, '--show-interactive-dev-session=false'], {
  stdio: 'inherit',
});
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => child.kill(signal));
child.on('exit', (code) => process.exit(code ?? 0));
