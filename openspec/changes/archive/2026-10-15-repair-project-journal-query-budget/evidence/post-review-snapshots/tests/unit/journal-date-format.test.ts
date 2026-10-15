import { describe, expect, it } from "vitest";
import { JOURNAL_DATE_FORMATS, DEFAULT_JOURNAL_DATE_FORMAT, isJournalDateFormat, formatJournalDate } from "../../apps/web/src/journal-date-format.js";

// Red baseline for add-journal-date-display-format (tasks 1.3): apps/web/src/journal-date-format.ts
// does not exist yet, so this file MUST fail on module resolution — never on a weakened assertion.
// Pinned contract choices: a closed preset registry (no free-form patterns), ISO as the default,
// presentation is locale-stable by its own tokens (the long month names are data in this module),
// and a value that does not parse as canonical ISO is returned verbatim — never reformatted or eaten.

describe("journal date format registry", () => {
  it("offers exactly the pinned presets with ISO as the default", () => {
    expect(JOURNAL_DATE_FORMATS).toEqual(["YYYY-MM-DD", "DD.MM.YYYY", "D MMMM YYYY"]);
    expect(DEFAULT_JOURNAL_DATE_FORMAT).toBe("YYYY-MM-DD");
    expect(isJournalDateFormat("DD.MM.YYYY")).toBe(true);
    expect(isJournalDateFormat("D MMMM YYYY")).toBe(true);
    expect(isJournalDateFormat("MM/DD/YYYY")).toBe(false);
    expect(isJournalDateFormat(undefined)).toBe(false);
    expect(isJournalDateFormat(42)).toBe(false);
  });
});

describe("formatJournalDate", () => {
  it("keeps canonical ISO unchanged for the default preset", () => {
    expect(formatJournalDate("2026-09-14", "YYYY-MM-DD")).toBe("2026-09-14");
    expect(formatJournalDate("2026-12-01", "YYYY-MM-DD")).toBe("2026-12-01");
  });

  it("renders DD.MM.YYYY with zero padding", () => {
    expect(formatJournalDate("2026-09-14", "DD.MM.YYYY")).toBe("14.09.2026");
    expect(formatJournalDate("2026-12-01", "DD.MM.YYYY")).toBe("01.12.2026");
  });

  it("renders the localized long month without day padding", () => {
    expect(formatJournalDate("2026-09-14", "D MMMM YYYY")).toBe("14 сентября 2026");
    expect(formatJournalDate("2026-12-01", "D MMMM YYYY")).toBe("1 декабря 2026");
    expect(formatJournalDate("2026-01-08", "D MMMM YYYY")).toBe("8 января 2026");
  });

  it("returns a value that does not parse as canonical ISO verbatim", () => {
    expect(formatJournalDate("8 октября 2026 г.", "YYYY-MM-DD")).toBe("8 октября 2026 г.");
    expect(formatJournalDate("", "D MMMM YYYY")).toBe("");
  });
});
