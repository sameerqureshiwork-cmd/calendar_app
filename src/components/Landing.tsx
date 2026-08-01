import { motion } from 'framer-motion';
import { ArrowRight, Sparkles, CalendarCheck2, FileText, ListChecks } from 'lucide-react';
import { Logo } from './Logo';

export function Landing({ onGetStarted }: { onGetStarted: () => void }) {
  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 -z-10">
        <div className="absolute -top-40 -left-40 h-[500px] w-[500px] rounded-full bg-brand-400/30 blur-[120px] dark:bg-brand-600/20" />
        <div className="absolute top-1/3 -right-40 h-[500px] w-[500px] rounded-full bg-violet-400/30 blur-[120px] dark:bg-violet-700/20" />
        <div className="absolute bottom-0 left-1/3 h-[400px] w-[400px] rounded-full bg-fuchsia-300/20 blur-[120px] dark:bg-fuchsia-800/10" />
      </div>

      <div className="relative mx-auto flex min-h-screen max-w-5xl flex-col items-center justify-center px-6 py-20 text-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.5, rotate: -10 }}
          animate={{ opacity: 1, scale: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 200, damping: 18 }}
          className="animate-float"
        >
          <Logo className="h-20 w-20 drop-shadow-[0_8px_30px_rgba(99,102,241,0.4)]" />
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="mt-8 font-display text-5xl font-extrabold tracking-tight sm:text-7xl"
        >
          <span className="bg-gradient-to-r from-brand-600 via-violet-600 to-fuchsia-600 bg-clip-text text-transparent dark:from-brand-400 dark:via-violet-400 dark:to-fuchsia-400">
            Syllabus2Cal
          </span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="mt-5 max-w-2xl text-lg text-slate-600 dark:text-slate-300 sm:text-xl"
        >
          Bringing your entire syllabus into your calendar effortlessly.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
          className="mt-10"
        >
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.96 }}
            onClick={onGetStarted}
            className="btn-primary px-8 py-3.5 text-base shadow-xl shadow-brand-600/30"
          >
            Get Started
            <ArrowRight className="h-5 w-5" />
          </motion.button>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="mt-20 grid w-full max-w-3xl grid-cols-1 gap-4 sm:grid-cols-3"
        >
          {[
            { icon: FileText, title: 'Upload', desc: 'PDFs, Word, Excel, images, or pasted text' },
            { icon: Sparkles, title: 'Extract', desc: 'AI finds every exam, due date & lecture' },
            { icon: CalendarCheck2, title: 'Sync', desc: 'Push events to Google Calendar or .ics' },
          ].map((f) => (
            <div key={f.title} className="card p-5 text-left">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-violet-500 text-white shadow-lg shadow-brand-500/30">
                <f.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-display text-lg font-bold">{f.title}</h3>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{f.desc}</p>
            </div>
          ))}
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7 }}
          className="mt-16 flex items-center gap-2 text-sm text-slate-400"
        >
          <ListChecks className="h-4 w-4" />
          Plus a daily planner to keep your week on track
        </motion.div>
      </div>
    </div>
  );
}
