import { spawnSync } from 'node:child_process';

export function runCommand(command, args, cwd, options = {}) {
  const result = spawnSync(command, args, {
    cwd,
    encoding: 'utf8',
    env: options.env ?? process.env,
    maxBuffer: 20 * 1024 * 1024,
    stdio: options.stdio ?? ['ignore', 'pipe', 'pipe'],
  });
  return {
    command: [command, ...args].join(' '),
    cwd,
    status: result.status,
    signal: result.signal,
    stdout: result.stdout ?? '',
    stderr: result.stderr ?? '',
    error: result.error ? String(result.error) : null,
  };
}

export function runCommandOrThrow(command, args, cwd, options = {}) {
  const result = runCommand(command, args, cwd, options);
  if (result.status !== 0) {
    const details = [result.stderr, result.stdout, result.error]
      .filter(Boolean)
      .join('\n');
    throw new Error(
      `${result.command} in ${cwd} exited ${result.status}\n${details}`,
    );
  }
  return result;
}

export function captureCommand(command, args, cwd) {
  const result = runCommandOrThrow(command, args, cwd);
  return result.stdout.trim();
}
