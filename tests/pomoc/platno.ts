/** Lažno platno: modeli naprav rišejo napise ob nastanku, preizkusi pa rabijo samo njihovo obliko. */
const kontekst: unknown = new Proxy(function () { /* prazno */ }, { get: (_t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'width' ? 10 : k === 'data' ? new Uint8ClampedArray(4) : kontekst), apply: () => kontekst, set: () => true });
export function laznoPlatno(): void {
  const g = globalThis as unknown as { document?: unknown };
  g.document ??= { createElement: () => ({ width: 1, height: 1, style: {}, getContext: () => kontekst, addEventListener: () => undefined, toDataURL: () => '' }), createElementNS: () => ({ style: {}, addEventListener: () => undefined }), fonts: { add: () => undefined, load: () => Promise.resolve([]), ready: Promise.resolve() } };
}
