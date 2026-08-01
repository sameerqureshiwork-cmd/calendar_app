import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CalendarPlus, Download, KanbanSquare, Table2, Check } from 'lucide-react';
import { ToastProvider, useToast } from '@/components/ToastProvider';
import { Landing } from '@/components/Landing';
import { Navbar } from '@/components/Navbar';
import { BuildStep } from '@/components/BuildStep';
import { ExportStep } from '@/components/ExportStep';
import { TaskBoard } from '@/components/TaskBoard';
import { GoogleSetupModal } from '@/components/GoogleSetupModal';
import { setGoogleCredentials, isGoogleConfigured } from '@/lib/googleCalendar';
import type { CourseMeta, DailyTask, SyllabusEvent } from '@/types';

type View = 'convert' | 'planner';
type Step = 0 | 1;

const STEPS = [
  { icon: CalendarPlus, label: 'Build Events' },
  { icon: Download, label: 'Export' },
];

function AppInner() {
  const { notify } = useToast();
  const [entered, setEntered] = useState(false);
  const [view, setView] = useState<View>('convert');
  const [step, setStep] = useState<Step>(0);

  const [googleConnected, setGoogleConnected] = useState(false);
  const [googleSetupOpen, setGoogleSetupOpen] = useState(false);

  const [meta, setMeta] = useState<CourseMeta>({
    courseCode: '',
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
    termYear: String(new Date().getFullYear()),
  });
  const [events, setEvents] = useState<SyllabusEvent[]>(() => {
    try { return JSON.parse(localStorage.getItem('s2c-events') || '[]'); } catch { return []; }
  });

  const [tasks, setTasks] = useState<DailyTask[]>(() => {
    try { return JSON.parse(localStorage.getItem('s2c-tasks') || '[]'); } catch { return []; }
  });

  useEffect(() => { localStorage.setItem('s2c-events', JSON.stringify(events)); }, [events]);
  useEffect(() => { localStorage.setItem('s2c-tasks', JSON.stringify(tasks)); }, [tasks]);

  const requireGoogle = () => setGoogleSetupOpen(true);

  const handleSaveGoogle = (clientId: string, apiKey: string) => {
    setGoogleCredentials(clientId, apiKey);
    notify('Google credentials saved! Click "Connect Google Calendar" to sign in.', 'success');
  };

  if (!entered) {
    return <Landing onGetStarted={() => setEntered(true)} />;
  }

  return (
    <div className="min-h-screen">
      <Navbar
        googleConnected={googleConnected}
        onGoogleChange={setGoogleConnected}
        onOpenGoogleSetup={() => setGoogleSetupOpen(true)}
      />

      <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6">
        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
          <button
            onClick={() => setView('convert')}
            className={`btn ${view === 'convert' ? 'bg-gradient-to-r from-brand-600 to-violet-600 text-white shadow' : 'text-slate-600 dark:text-slate-300'}`}
          >
            <KanbanSquare className="h-4 w-4" /> Syllabus Converter
          </button>
          <button
            onClick={() => setView('planner')}
            className={`btn ${view === 'planner' ? 'bg-gradient-to-r from-brand-600 to-violet-600 text-white shadow' : 'text-slate-600 dark:text-slate-300'}`}
          >
            <Table2 className="h-4 w-4" /> Task Board
          </button>
        </div>
      </div>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <AnimatePresence mode="wait">
          {view === 'convert' ? (
            <motion.div key="convert" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.25 }}>
              <div className="mb-6 flex items-center gap-2 sm:gap-4">
                {STEPS.map((s, i) => (
                  <div key={s.label} className="flex flex-1 items-center">
                    <button onClick={() => setStep(i as Step)} className="flex items-center gap-2.5">
                      <div className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold transition ${
                        step === i
                          ? 'bg-gradient-to-br from-brand-600 to-violet-600 text-white shadow-lg shadow-brand-500/30'
                          : i < step
                          ? 'bg-emerald-500 text-white'
                          : 'bg-slate-200 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                      }`}>
                        {i < step ? <Check className="h-4 w-4" /> : <s.icon className="h-4 w-4" />}
                      </div>
                      <span className={`hidden text-sm font-semibold sm:inline ${step === i ? 'text-slate-900 dark:text-white' : 'text-slate-400'}`}>
                        {s.label}
                      </span>
                    </button>
                    {i < STEPS.length - 1 && (
                      <div className={`mx-2 h-0.5 flex-1 rounded-full sm:mx-4 ${i < step ? 'bg-emerald-500' : 'bg-slate-200 dark:bg-slate-800'}`} />
                    )}
                  </div>
                ))}
              </div>

              <div className="mt-6">
                {step === 0 && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                    <BuildStep
                      meta={meta}
                      onMetaChange={setMeta}
                      events={events}
                      onEvents={setEvents}
                    />
                    <div className="mt-6 flex justify-end">
                      <button onClick={() => setStep(1)} disabled={events.length === 0} className="btn-primary">
                        Continue to Export
                      </button>
                    </div>
                  </motion.div>
                )}

                {step === 1 && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                    <ExportStep
                      events={events}
                      googleConnected={googleConnected}
                      onRequireGoogle={requireGoogle}
                      onOpenSetup={() => setGoogleSetupOpen(true)}
                    />
                    <div className="mt-6 flex justify-between">
                      <button onClick={() => setStep(0)} className="btn-ghost">Back</button>
                      <button onClick={() => setView('planner')} className="btn-outline">
                        <KanbanSquare className="h-4 w-4" /> Open Task Board
                      </button>
                    </div>
                  </motion.div>
                )}
              </div>
            </motion.div>
          ) : (
            <motion.div key="planner" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.25 }}>
              <TaskBoard tasks={tasks} onTasks={setTasks} events={events} />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <footer className="mx-auto max-w-7xl px-6 py-10 text-center text-xs text-slate-400">
        Syllabus2Cal · Your syllabus, effortlessly on your calendar.
      </footer>

      <GoogleSetupModal
        open={googleSetupOpen}
        onClose={() => setGoogleSetupOpen(false)}
        clientId={''}
        apiKey={''}
        onSave={handleSaveGoogle}
      />
    </div>
  );
}

function App() {
  return (
    <ToastProvider>
      <AppInner />
    </ToastProvider>
  );
}

export default App;
