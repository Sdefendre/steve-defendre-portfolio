import '@testing-library/jest-dom';

// Node 25+ defines its own localStorage global, which is undefined without a
// backing file and hides the jsdom one. Put the jsdom storage back.
const { jsdom } = globalThis as unknown as { jsdom?: { window: Window } };
if (jsdom && !globalThis.localStorage) {
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: jsdom.window.localStorage,
  });
}
