import type { CourseMeta, EventType, SyllabusEvent } from '@/types';

/**
 * Local syllabus date scanner — no external API.
 * Scans plain text for lines containing dates and event keywords,
 * then converts matches into calendar events.
 */

const MONTHS: Record<string, number> = {
  january: 1, jan: 1,
  february: 2, feb: 2,
  march: 3, mar: 3,
  april: 4, apr: 4,
  may: 5,
  june: 6, jun: 6,
  july: 7, jul: 7,
  august: 8, aug: 8,
  september: 9, sep: 9, sept: 9,
  october: 10, oct: 10,
  november: 11, nov: 11,
  december: 12, dec: 12,
};

const EXAM_KEYWORDS = ['exam', 'midterm', 'final', 'quiz', 'test'];
const ASSIGNMENT_KEYWORDS = ['assignment', 'essay', 'homework', 'hw', 'problem set', 'lab report', 'submission', 'due', 'deadline'];
const PROJECT_KEYWORDS = ['project', 'presentation', 'demo', 'milestone', 'deliverable'];
const READING_KEYWORDS = ['reading', 'read', 'chapter', 'textbook'];
const LECTURE_KEYWORDS = ['lecture', 'class', 'session', 'tutorial', 'seminar', 'lab'];

function classifyType(text: string): EventType {
  const lower = text.toLowerCase();
  if (EXAM_KEYWORDS.some((k) => lower.includes(k))) return 'Exam';
  if (PROJECT_KEYWORDS.some((k) => lower.includes(k))) return 'Project';
  if (ASSIGNMENT_KEYWORDS.some((k) => lower.includes(k))) return 'Assignment';
  if (READING_KEYWORDS.some((k) => lower.includes(k))) return 'Reading';
  if (LECTURE_KEYWORDS.some((k) => lower.includes(k))) return 'Lecture';
  return 'Other';
}

interface DateMatch {
  month: number;
  day: number;
  year?: number;
  /** index in the line where the date was found */
  index: number;
}

// Matches: "September 15", "Sept 15", "Sep 15, 2025", "15 September", "15 Sep 2025"
const DATE_RE = /\b(\d{1,2})\s*(?:\/|\-|\s)\s*(\d{1,2})(?:\s*(?:\/|\-|\s)\s*(\d{4}))?\b|\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+(\d{1,2})(?:,?\s*(\d{4}))?|\b(\d{1,2})\s+(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)(?:,?\s*(\d{4}))?/gi;

function findDatesInLine(line: string): DateMatch[] {
  const matches: DateMatch[] = [];
  let m: RegExpExecArray | null;
  DATE_RE.lastIndex = 0;
  while ((m = DATE_RE.exec(line)) !== null) {
    // Numeric format: M/D or M/D/Y or M-D
    if (m[1] && m[2]) {
      const month = parseInt(m[1], 10);
      const day = parseInt(m[2], 10);
      const year = m[3] ? parseInt(m[3], 10) : undefined;
      if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
        matches.push({ month, day, year, index: m.index });
      }
    }
    // Month name then day: "September 15"
    else if (m[4] && m[5]) {
      const month = MONTHS[m[4].toLowerCase()];
      const day = parseInt(m[5], 10);
      const year = m[6] ? parseInt(m[6], 10) : undefined;
      if (day >= 1 && day <= 31) {
        matches.push({ month, day, year, index: m.index });
      }
    }
    // Day then month name: "15 September"
    else if (m[7] && m[8]) {
      const day = parseInt(m[7], 10);
      const month = MONTHS[m[8].toLowerCase()];
      const year = m[9] ? parseInt(m[9], 10) : undefined;
      if (day >= 1 && day <= 31) {
        matches.push({ month, day, year, index: m.index });
      }
    }
  }
  return matches;
}

// Time pattern: "9:00", "9am", "9:30am", "14:00", "2:00 PM"
const TIME_RE = /\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b/gi;

function findTimeInLine(line: string): { hour: number; minute: number } | null {
  TIME_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = TIME_RE.exec(line)) !== null) {
    let hour = parseInt(m[1], 10);
    const minute = m[2] ? parseInt(m[2], 10) : 0;
    const meridiem = m[3]?.toLowerCase();
    if (meridiem === 'pm' && hour < 12) hour += 12;
    if (meridiem === 'am' && hour === 12) hour = 0;
    if (hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59) {
      return { hour, minute };
    }
  }
  return null;
}

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

function toISO(month: number, day: number, year: number, hour: number, minute: number): string {
  return `${year}-${pad(month)}-${pad(day)}T${pad(hour)}:${pad(minute)}:00`;
}

function cleanTitle(line: string): string {
  // Remove the date portion and common noise
  let title = line
    .replace(/\t/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
  // Truncate long lines
  if (title.length > 80) title = title.slice(0, 77) + '...';
  return title;
}

function dedupe(events: SyllabusEvent[]): SyllabusEvent[] {
  const seen = new Set<string>();
  return events.filter((e) => {
    const key = `${e.title}|${e.startDate}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function scanSyllabus(
  text: string,
  meta: CourseMeta,
): SyllabusEvent[] {
  if (!text.trim()) return [];

  const defaultYear = parseInt(meta.termYear, 10) || new Date().getFullYear();
  const lines = text.split(/\r?\n/);
  const events: SyllabusEvent[] = [];
  let eventIdx = 0;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (line.length < 3) continue;

    const dates = findDatesInLine(line);
    if (dates.length === 0) continue;

    // Skip lines that are clearly just dates with no event context (e.g. headers)
    const wordCount = line.split(/\s+/).length;
    if (wordCount < 2) continue;

    const type = classifyType(line);
    const time = findTimeInLine(line);

    for (const dm of dates) {
      const year = dm.year ?? defaultYear;
      let startHour = 9;
      let startMin = 0;
      let endHour = 10;
      let endMin = 0;

      if (type === 'Exam') {
        startHour = time?.hour ?? 9;
        startMin = time?.minute ?? 0;
        endHour = startHour + 2;
        endMin = startMin;
      } else if (type === 'Lecture') {
        startHour = time?.hour ?? 9;
        startMin = time?.minute ?? 0;
        endHour = startHour + 1;
        endMin = startMin + 15;
        if (endMin >= 60) { endHour += 1; endMin -= 60; }
      } else {
        // Assignments, projects, readings — default end of day
        startHour = time?.hour ?? 23;
        startMin = time?.minute ?? 59;
        endHour = 23;
        endMin = 59;
      }

      const startDate = toISO(dm.month, dm.day, year, startHour, startMin);
      const endDate = toISO(dm.month, dm.day, year, endHour, endMin);

      let title = cleanTitle(line);
      // Prefix with course code if available and not already present
      if (meta.courseCode && !title.toLowerCase().startsWith(meta.courseCode.toLowerCase())) {
        title = `${meta.courseCode} — ${title}`;
      }

      events.push({
        id: `scan-${Date.now()}-${eventIdx++}`,
        title,
        type,
        startDate,
        endDate,
        description: line,
        selected: true,
      });
    }
  }

  // Sort by date
  events.sort((a, b) => a.startDate.localeCompare(b.startDate));

  return dedupe(events);
}
