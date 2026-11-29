import '@testing-library/jest-dom/vitest';

class ResizeObserverMock {
  private readonly callback: ResizeObserverCallback;

  public constructor(callback: ResizeObserverCallback) {
    this.callback = callback;
  }

  public observe(target: Element): void {
    const entry = {
      target,
      contentRect: {
        width: 800,
        height: 320,
        top: 0,
        left: 0,
        bottom: 320,
        right: 800,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      },
      borderBoxSize: [{ inlineSize: 800, blockSize: 320 }],
      contentBoxSize: [{ inlineSize: 800, blockSize: 320 }],
      devicePixelContentBoxSize: [{ inlineSize: 800, blockSize: 320 }],
    } as unknown as ResizeObserverEntry;
    this.callback([entry], this);
  }

  public unobserve(): void {}
  public disconnect(): void {}
}

if (typeof window !== 'undefined') {
  Object.defineProperty(window, 'ResizeObserver', {
    writable: true,
    configurable: true,
    value: ResizeObserverMock,
  });

  // Provide deterministic non-zero layout metrics for Recharts containers in JSDOM
  const originalGetBoundingClientRect = Object.getOwnPropertyDescriptor(
    HTMLElement.prototype,
    'getBoundingClientRect'
  )?.value as ((this: HTMLElement) => DOMRect) | undefined;

  HTMLElement.prototype.getBoundingClientRect = function patchedGetBoundingClientRect(
    this: HTMLElement
  ): DOMRect {
    const rect = originalGetBoundingClientRect
      ? originalGetBoundingClientRect.call(this)
      : ({
          width: 0,
          height: 0,
          top: 0,
          left: 0,
          bottom: 0,
          right: 0,
          x: 0,
          y: 0,
          toJSON: () => ({}),
        } as DOMRect);

    if (
      rect.width === 0 &&
      rect.height === 0 &&
      this.classList.contains('recharts-responsive-container')
    ) {
      return {
        width: 800,
        height: 320,
        top: 0,
        left: 0,
        bottom: 320,
        right: 800,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      };
    }
    return rect;
  };
}
