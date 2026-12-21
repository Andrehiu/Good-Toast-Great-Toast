// PreToolUse hook (Bash): before `git commit`, run the privacy scan; exit 2 blocks the call.
import { spawnSync } from 'node:child_process';
let input = '';
process.stdin.on('data', (d) => (input += d));
process.stdin.on('end', () => {
  let cmd = '';
  try { cmd = JSON.parse(input).tool_input?.command ?? ''; } catch {}
  if (!/git\s+commit/.test(cmd)) process.exit(0);
  const r = spawnSync('node', [new URL('./privacy.mjs', import.meta.url).pathname], { encoding: 'utf8' });
  if (r.status === 0) process.exit(0);
  console.error('Commit blocked by privacy scan:\n' + (r.stderr || r.stdout).trim());
  process.exit(2);
});
