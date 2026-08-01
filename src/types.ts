export type EventType =
  | 'Exam'
  | 'Assignment'
  | 'Lecture'
  | 'Project'
  | 'Reading'
  | 'Other';

export interface SyllabusEvent {
  id: string;
  title: string;
  type: EventType;
  startDate: string; // ISO 8601
  endDate: string; // ISO 8601
  description: string;
  selected: boolean;
}

export interface CourseMeta {
  courseCode: string;
  timezone: string;
  termYear: string;
}

export interface DailyTask {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  done: boolean;
}

export interface ParsedFile {
  name: string;
  size: number;
  type: string;
  text: string;
  images: { data: string; mimeType: string }[];
}
