/** Opaque fractional positions allocated only inside the authoritative worker. */
export function workspaceOrderBetween(left = '', right?: string): string {
  const alphabet = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
  if (right !== undefined && left >= right) throw new Error('INVALID_PROJECT_ORDER_BOUNDS');
  let prefix = '';
  for (let i = 0; i < 1024; i++) {
    const low = i < left.length ? alphabet.indexOf(left[i]!) : 0;
    const high = right === undefined || i >= right.length ? alphabet.length - 1 : alphabet.indexOf(right[i]!);
    if (low < 0 || high < 0) throw new Error('INVALID_PROJECT_ORDER_TOKEN');
    if (high - low > 1) return prefix + alphabet[Math.floor((low + high) / 2)];
    prefix += alphabet[low];
    if (low < high) right = undefined;
  }
  throw new Error('PROJECT_ORDER_LIMIT');
}
