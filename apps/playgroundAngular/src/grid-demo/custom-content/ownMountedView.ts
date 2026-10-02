/** Attaches one app-owned view and returns exactly-once cleanup, including failed initial detection. */
export function ownMountedView<V>(
  view: V,
  application: { attachView(view: V): void; detachView(view: V): void },
  detect: () => void,
  destroy: () => void,
): () => void {
  let attached = false;
  let disposed = false;
  const dispose = (): void => {
    if (disposed) return;
    disposed = true;
    try {
      if (attached) application.detachView(view);
    } finally {
      destroy();
    }
  };
  try {
    application.attachView(view);
    attached = true;
    detect();
    return dispose;
  } catch (error) {
    dispose();
    throw error;
  }
}
