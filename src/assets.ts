// The standalone build carries blob URLs. On a server the browser can cache each asset.
export function asset(path: string) {
  const embedded = (globalThis as { festivalAssets?: Record<string, string> }).festivalAssets
  return embedded?.[path] ?? './' + path
}
