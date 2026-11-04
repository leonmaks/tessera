/** Local presentation of persisted epoch milliseconds; never manufacture missing metadata. */
export function formatBlockTimestamp(value: number | undefined): string {
  if (value === undefined || !Number.isSafeInteger(value) || value < 0) return '—';
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '—';
  const two = (part: number) => String(part).padStart(2, '0');
  return `${two(date.getFullYear() % 100)}.${two(date.getMonth() + 1)}.${two(date.getDate())} ${two(date.getHours())}:${two(date.getMinutes())}`;
}
