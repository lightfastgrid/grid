export async function resolve(specifier, context, nextResolve) {
  if (specifier.endsWith('.css')) {
    return {
      shortCircuit: true,
      url: new URL('./css-empty.mjs', import.meta.url).href,
    };
  }
  return nextResolve(specifier, context);
}
