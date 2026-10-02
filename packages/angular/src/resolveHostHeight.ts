export function resolveHostHeight(height: number | string | undefined): string {
  if (height === undefined) {
    return '100%';
  }
  if (typeof height === 'number') {
    return `${height}px`;
  }
  return height;
}
