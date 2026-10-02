// Isolated installed-package consumer: jsdom is not a workspace dependency here.
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-expect-error
import { JSDOM } from 'jsdom';

export function installDom(): JSDOM {
  const dom = new JSDOM(
    '<!DOCTYPE html><html><head></head><body><app-root></app-root></body></html>',
    {
      url: 'http://localhost/',
      pretendToBeVisual: true,
    },
  );
  const window = dom.window;
  Object.defineProperty(globalThis, 'window', {
    value: window,
    configurable: true,
    writable: true,
  });
  Object.defineProperty(globalThis, 'document', {
    value: window.document,
    configurable: true,
    writable: true,
  });
  Object.defineProperty(globalThis, 'navigator', {
    value: window.navigator,
    configurable: true,
    writable: true,
  });
  Object.defineProperty(globalThis, 'location', {
    value: window.location,
    configurable: true,
    writable: true,
  });
  Object.defineProperty(globalThis, 'HTMLElement', {
    value: window.HTMLElement,
    configurable: true,
    writable: true,
  });
  Object.defineProperty(globalThis, 'HTMLButtonElement', {
    value: window.HTMLButtonElement,
    configurable: true,
    writable: true,
  });
  Object.defineProperty(globalThis, 'HTMLDivElement', {
    value: window.HTMLDivElement,
    configurable: true,
    writable: true,
  });
  Object.defineProperty(globalThis, 'Node', {
    value: window.Node,
    configurable: true,
    writable: true,
  });
  Object.defineProperty(globalThis, 'Event', {
    value: window.Event,
    configurable: true,
  });
  Object.defineProperty(globalThis, 'MouseEvent', {
    value: window.MouseEvent,
    configurable: true,
  });
  Object.defineProperty(globalThis, 'KeyboardEvent', {
    value: window.KeyboardEvent,
    configurable: true,
  });
  Object.defineProperty(globalThis, 'CustomEvent', {
    value: window.CustomEvent,
    configurable: true,
  });
  Object.defineProperty(globalThis, 'MutationObserver', {
    value: window.MutationObserver,
    configurable: true,
  });
  Object.defineProperty(globalThis, 'getComputedStyle', {
    value: window.getComputedStyle.bind(window),
    configurable: true,
  });
  Object.defineProperty(globalThis, 'requestAnimationFrame', {
    value: (cb: FrameRequestCallback) =>
      window.setTimeout(() => cb(Date.now()), 16),
    configurable: true,
  });
  Object.defineProperty(globalThis, 'cancelAnimationFrame', {
    value: (id: number) => window.clearTimeout(id),
    configurable: true,
  });
  class ResizeObserverStub {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  }
  Object.defineProperty(globalThis, 'ResizeObserver', {
    value: ResizeObserverStub,
    configurable: true,
  });
  return dom;
}
