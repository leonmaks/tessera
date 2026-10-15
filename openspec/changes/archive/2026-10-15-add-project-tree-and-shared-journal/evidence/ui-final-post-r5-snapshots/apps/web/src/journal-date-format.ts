// D1/D6 (add-journal-date-display-format): presentation of a journal day title is derived, never
// stored. The registry is closed by contract (no free-form patterns), the month names are data in
// this module so rendering stays deterministic across engine locales (Intl was measured in the red
// phase and appended «г.»), and any value that does not parse as canonical ISO passes through
// verbatim — presentation never eats or rewrites stored text. Pinned by tests/unit/journal-date-format.test.ts.

export const JOURNAL_DATE_FORMATS = ['YYYY-MM-DD', 'DD.MM.YYYY', 'D MMMM YYYY'] as const;
export type JournalDateFormat = (typeof JOURNAL_DATE_FORMATS)[number];
export const DEFAULT_JOURNAL_DATE_FORMAT: JournalDateFormat = 'YYYY-MM-DD';

const MONTHS_RU_GENITIVE = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];

export function isJournalDateFormat(value: unknown): value is JournalDateFormat {
  return typeof value === 'string' && (JOURNAL_DATE_FORMATS as readonly string[]).includes(value);
}

export function formatJournalDate(date: string, format: JournalDateFormat): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  const month = match ? Number(match[2]) : 0;
  const day = match ? Number(match[3]) : 0;
  if (!match || month < 1 || month > 12 || day < 1 || day > 31) return date;
  if (format === 'DD.MM.YYYY') return `${String(day).padStart(2, '0')}.${String(month).padStart(2, '0')}.${match[1]!}`;
  if (format === 'D MMMM YYYY') return `${day} ${MONTHS_RU_GENITIVE[month - 1]!} ${match[1]!}`;
  return date;
}
