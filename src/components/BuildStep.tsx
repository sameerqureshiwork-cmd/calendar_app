import { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Trash2, CheckSquare, Square, CalendarPlus, UploadCloud, FileText, X, ClipboardPaste, Loader2, ScanLine, Sparkles } from 'lucide-react';
import type { CourseMeta, ParsedFile, SyllabusEvent } from '@/types';
import { parseFile, formatFileSize } from '@/lib/fileParser';
import { scanSyllabus } from '@/lib/syllabusScanner';
import { TIMEZONES, TERM_YEARS } from '@/lib/timezones';
import { useToast } from '@/components/ToastProvider';
import { TypeBadge, TYPE_OPTIONS } from './TypeBadge';

interface Props {
  meta: CourseMeta;
  onMetaChange: (m: CourseMeta) => void;
  events: SyllabusEvent[];
  onEvents: (e: SyllabusEvent[]) => void;
}

const ACCEPT = '.pdf,.png,.jpg,.jpeg,.docx,.xlsx,.csv,.txt';

export function BuildStep({ meta, onMetaChange, events, onEvents }: Props) {
  const { notify } = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [parsedFile, setParsedFile] = useState<ParsedFile | null>(null);
  const [rawText, setRawText] = useState('');

  const update = (id: string, patch: Partial<SyllabusEvent>) =>
    onEvents(events.map((e) => (e.id === id ? { ...e, ...patch } : e)));

  const remove = (id: string) => onEvents(events.filter((e) => e.id !== id));

  const addManual = () => {
    const now = new Date();
    const date = now.toISOString().slice(0, 10);
    onEvents([
      ...events,
      {
        id: `manual-${Date.now()}`,
        title: meta.courseCode ? `${meta.courseCode} ` : 'New Event',
        type: 'Lecture',
        startDate: `${date}T09:00:00`,
        endDate: `${date}T10:00:00`,
        description: '',
        selected: true,
      },
    ]);
  };

  const toggleAll = (sel: boolean) => onEvents(events.map((e) => ({ ...e, selected: sel })));
  const allSelected = events.length > 0 && events.every((e) => e.selected);

  const handleFile = async (file: File) => {
    setParsing(true);
    try {
      const parsed = await parseFile(file);
      setParsedFile(parsed);
      if (parsed.text.trim()) {
        setRawText(parsed.text);
      }
      notify(`Loaded ${file.name}`, 'success');
    } catch (e) {
      notify((e as Error).message, 'error');
    } finally {
      setParsing(false);
    }
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  const handleScan = () => {
    const source = rawText.trim();
    if (!source) {
      notify('Upload a file or paste syllabus text first.', 'error');
      return;
    }
    setScanning(true);
    // Simulate brief processing for UX feedback
    setTimeout(() => {
      try {
        const scanned = scanSyllabus(source, meta);
        if (scanned.length === 0) {
          notify('No dates found. Try pasting the syllabus text or adding events manually.', 'error');
        } else {
          onEvents([...events, ...scanned]);
          notify(`Found ${scanned.length} event${scanned.length === 1 ? '' : 's'} from your syllabus.`, 'success');
        }
      } catch (e) {
        notify((e as Error).message, 'error');
      } finally {
        setScanning(false);
      }
    }, 600);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      {/* Left: upload + metadata */}
      <div className="lg:col-span-2 space-y-4">
        {/* Upload zone */}
        <div
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          onClick={() => inputRef.current?.click()}
          className={`card relative flex cursor-pointer flex-col items-center justify-center px-5 py-8 text-center transition-all ${
            dragging ? 'border-brand-500 ring-4 ring-brand-500/20' : ''
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPT}
            className="hidden"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ''; }}
          />
          <motion.div
            animate={{ y: dragging ? -4 : 0 }}
            className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-violet-500 text-white shadow-lg shadow-brand-500/30"
          >
            {parsing ? <Loader2 className="h-6 w-6 animate-spin" /> : <UploadCloud className="h-6 w-6" />}
          </motion.div>
          <h3 className="mt-4 font-display text-base font-bold">
            {parsing ? 'Reading your file…' : 'Upload your syllabus'}
          </h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            PDF, Word, Excel, image, or text
          </p>
        </div>

        {/* File status */}
        <AnimatePresence>
          {parsedFile && !parsing && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="card flex items-center gap-3 p-3"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-100 text-brand-600 dark:bg-brand-900/40 dark:text-brand-300">
                <FileText className="h-4.5 w-4.5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{parsedFile.name}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {formatFileSize(parsedFile.size)} · {parsedFile.images.length > 0 ? `${parsedFile.images.length} image(s)` : 'Text ready'}
                </p>
              </div>
              <button
                onClick={(e) => { e.stopPropagation(); setParsedFile(null); setRawText(''); }}
                className="btn-ghost p-1.5"
              >
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Text paste */}
        <div>
          <label className="label flex items-center gap-1.5">
            <ClipboardPaste className="h-3.5 w-3.5" />
            Or paste / edit syllabus text
          </label>
          <textarea
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            rows={5}
            placeholder="Paste your syllabus schedule here…"
            className="input resize-y text-xs"
          />
        </div>

        {/* Metadata */}
        <div className="card p-5">
          <h3 className="font-display text-base font-bold">Course Details</h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Used to label events and infer the year.
          </p>
          <div className="mt-4 space-y-3.5">
            <div>
              <label className="label">Default Course Code</label>
              <input
                value={meta.courseCode}
                onChange={(e) => onMetaChange({ ...meta, courseCode: e.target.value })}
                placeholder="e.g. COMP 201"
                className="input"
              />
            </div>
            <div>
              <label className="label">Timezone</label>
              <select
                value={meta.timezone}
                onChange={(e) => onMetaChange({ ...meta, timezone: e.target.value })}
                className="input"
              >
                {TIMEZONES.map((tz) => (
                  <option key={tz} value={tz}>{tz}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Academic Term Year</label>
              <select
                value={meta.termYear}
                onChange={(e) => onMetaChange({ ...meta, termYear: e.target.value })}
                className="input"
              >
                {TERM_YEARS.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Right: events table */}
      <div className="lg:col-span-3 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold">Your Course Events</h2>
            <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
              Scan your syllabus or add events manually.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={addManual} className="btn-outline">
              <Plus className="h-4 w-4" />
              Add Event
            </button>
            <button onClick={handleScan} disabled={scanning || !rawText.trim()} className="btn-primary">
              {scanning ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Scanning…
                </>
              ) : (
                <>
                  <ScanLine className="h-4 w-4" />
                  Scan Syllabus
                </>
              )}
            </button>
          </div>
        </div>

        {scanning && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="card flex items-center gap-4 p-5">
            <div className="relative">
              <Loader2 className="h-7 w-7 animate-spin text-brand-500" />
              <span className="absolute inset-0 animate-ping rounded-full bg-brand-500/20" />
            </div>
            <div>
              <p className="font-semibold text-sm">Scanning for dates and events…</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Finding exams, assignments, and deadlines.</p>
            </div>
          </motion.div>
        )}

        {events.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="card overflow-hidden">
            <div className="flex items-center gap-3 border-b border-slate-200 bg-slate-50/80 px-4 py-3 dark:border-slate-800 dark:bg-slate-800/40">
              <button onClick={() => toggleAll(!allSelected)} className="shrink-0 text-brand-600 dark:text-brand-400">
                {allSelected ? <CheckSquare className="h-5 w-5" /> : <Square className="h-5 w-5" />}
              </button>
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                {events.filter((e) => e.selected).length} of {events.length} selected
              </span>
            </div>

            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-400 dark:border-slate-800">
                    <th className="w-10 px-4 py-2.5"></th>
                    <th className="px-2 py-2.5 font-semibold">Title</th>
                    <th className="px-2 py-2.5 font-semibold">Type</th>
                    <th className="px-2 py-2.5 font-semibold">Start</th>
                    <th className="px-2 py-2.5 font-semibold">End</th>
                    <th className="px-2 py-2.5 font-semibold">Description</th>
                    <th className="w-10 px-2 py-2.5"></th>
                  </tr>
                </thead>
                <tbody>
                  {events.map((ev) => (
                    <tr key={ev.id} className="border-b border-slate-100 last:border-0 dark:border-slate-800/60">
                      <td className="px-4 py-2">
                        <button onClick={() => update(ev.id, { selected: !ev.selected })} className={ev.selected ? 'text-brand-600 dark:text-brand-400' : 'text-slate-300 dark:text-slate-600'}>
                          {ev.selected ? <CheckSquare className="h-5 w-5" /> : <Square className="h-5 w-5" />}
                        </button>
                      </td>
                      <td className="px-2 py-2">
                        <input
                          value={ev.title}
                          onChange={(e) => update(ev.id, { title: e.target.value })}
                          className="w-full rounded-md border border-transparent bg-transparent px-2 py-1 font-medium outline-none focus:border-brand-400 focus:bg-white dark:focus:bg-slate-800"
                        />
                      </td>
                      <td className="px-2 py-2">
                        <select
                          value={ev.type}
                          onChange={(e) => update(ev.id, { type: e.target.value as SyllabusEvent['type'] })}
                          className="rounded-md border border-transparent bg-transparent px-1.5 py-1 text-xs font-semibold outline-none focus:border-brand-400 focus:bg-white dark:focus:bg-slate-800"
                        >
                          {TYPE_OPTIONS.map((t) => (
                            <option key={t} value={t}>{t}</option>
                          ))}
                        </select>
                      </td>
                      <td className="px-2 py-2">
                        <input
                          type="datetime-local"
                          value={ev.startDate.slice(0, 16)}
                          onChange={(e) => update(ev.id, { startDate: e.target.value + (ev.startDate.slice(16) || ':00') })}
                          className="rounded-md border border-transparent bg-transparent px-1.5 py-1 text-xs outline-none focus:border-brand-400 focus:bg-white dark:focus:bg-slate-800 dark:[color-scheme:dark]"
                        />
                      </td>
                      <td className="px-2 py-2">
                        <input
                          type="datetime-local"
                          value={ev.endDate.slice(0, 16)}
                          onChange={(e) => update(ev.id, { endDate: e.target.value + (ev.endDate.slice(16) || ':00') })}
                          className="rounded-md border border-transparent bg-transparent px-1.5 py-1 text-xs outline-none focus:border-brand-400 focus:bg-white dark:focus:bg-slate-800 dark:[color-scheme:dark]"
                        />
                      </td>
                      <td className="px-2 py-2">
                        <input
                          value={ev.description}
                          onChange={(e) => update(ev.id, { description: e.target.value })}
                          placeholder="—"
                          className="w-full rounded-md border border-transparent bg-transparent px-2 py-1 text-xs text-slate-500 outline-none focus:border-brand-400 focus:bg-white dark:text-slate-400 dark:focus:bg-slate-800"
                        />
                      </td>
                      <td className="px-2 py-2">
                        <button onClick={() => remove(ev.id)} className="btn-ghost p-1 text-slate-400 hover:text-rose-500">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="divide-y divide-slate-100 dark:divide-slate-800/60 md:hidden">
              {events.map((ev) => (
                <div key={ev.id} className="p-4">
                  <div className="flex items-start gap-3">
                    <button onClick={() => update(ev.id, { selected: !ev.selected })} className={ev.selected ? 'text-brand-600 dark:text-brand-400' : 'text-slate-300 dark:text-slate-600'}>
                      {ev.selected ? <CheckSquare className="h-5 w-5" /> : <Square className="h-5 w-5" />}
                    </button>
                    <div className="min-w-0 flex-1 space-y-2">
                      <input
                        value={ev.title}
                        onChange={(e) => update(ev.id, { title: e.target.value })}
                        className="w-full rounded-md border border-slate-200 bg-transparent px-2 py-1 font-medium outline-none focus:border-brand-400 dark:border-slate-700"
                      />
                      <TypeBadge type={ev.type} />
                      <div className="grid grid-cols-2 gap-2">
                        <input type="datetime-local" value={ev.startDate.slice(0, 16)} onChange={(e) => update(ev.id, { startDate: e.target.value + ':00' })} className="input text-xs dark:[color-scheme:dark]" />
                        <input type="datetime-local" value={ev.endDate.slice(0, 16)} onChange={(e) => update(ev.id, { endDate: e.target.value + ':00' })} className="input text-xs dark:[color-scheme:dark]" />
                      </div>
                      <input value={ev.description} onChange={(e) => update(ev.id, { description: e.target.value })} placeholder="Description" className="input text-xs" />
                      <button onClick={() => remove(ev.id)} className="btn-ghost text-xs text-rose-500">
                        <Trash2 className="h-3.5 w-3.5" /> Remove
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {events.length === 0 && !scanning && (
          <div className="card flex flex-col items-center justify-center py-16 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800">
              <Sparkles className="h-6 w-6" />
            </div>
            <p className="mt-4 font-semibold">No events yet</p>
            <p className="mt-1 max-w-xs text-sm text-slate-500 dark:text-slate-400">
              Upload your syllabus PDF and click "Scan Syllabus" to auto-find dates, or add events manually.
            </p>
            <div className="mt-5 flex gap-2">
              <button onClick={() => inputRef.current?.click()} className="btn-outline">
                <UploadCloud className="h-4 w-4" /> Upload
              </button>
              <button onClick={addManual} className="btn-primary">
                <Plus className="h-4 w-4" /> Add Event
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
