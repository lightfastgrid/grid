import { spawnSync } from 'node:child_process';

export function runCommand(command, args, cwd, options = {}) {
  const result = spawnSync(command, args, {
    cwd,
    encoding: 'utf8',
    stdio: options.capture ? ['pipe', 'pipe', 'pipe'] : 'inherit',
    env: { ...process.env, ...options.env },
  });
  if (result.status !== 0) {
    const detail = options.capture
      ? `${result.stdout ?? ''}${result.stderr ?? ''}`
      : '';
    throw new Error(
      `${command} ${args.join(' ')} failed in ${cwd}${detail ? `\n${detail}` : ''}`,
    );
  }
  return result;
}

export function captureCommand(command, args, cwd) {
  const result = runCommand(command, args, cwd, { capture: true });
  return (result.stdout ?? '').trim();
}
