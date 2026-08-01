import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Moon, Sun, LogOut, CalendarPlus, Check, Settings } from 'lucide-react';
import { Logo } from './Logo';
import { useTheme } from '@/hooks/useTheme';
import { initGoogle, isGoogleConfigured, isSignedIn, signIn, signOut } from '@/lib/googleCalendar';

interface Props {
  googleConnected: boolean;
  onGoogleChange: (connected: boolean) => void;
  onOpenGoogleSetup: () => void;
}

export function Navbar({ googleConnected, onGoogleChange, onOpenGoogleSetup }: Props) {
  const [theme, toggleTheme] = useTheme();
  const [busy, setBusy] = useState(false);

  const handleGoogle = async () => {
    if (googleConnected) {
      signOut();
      onGoogleChange(false);
      return;
    }
    // If not configured, open the setup modal instead of trying to sign in
    if (!isGoogleConfigured()) {
      onOpenGoogleSetup();
      return;
    }
    setBusy(true);
    try {
      await initGoogle();
      await signIn();
      onGoogleChange(isSignedIn());
    } catch (e) {
      alert((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (!isGoogleConfigured()) return;
    initGoogle().catch(() => {});
  }, []);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/60 bg-white/80 backdrop-blur-xl dark:border-slate-800/60 dark:bg-slate-950/80">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-2.5">
          <Logo className="h-8 w-8" />
          <span className="font-display text-lg font-bold tracking-tight">Syllabus2Cal</span>
        </div>

        <div className="flex items-center gap-2">
          <button onClick={toggleTheme} className="btn-ghost" aria-label="Toggle theme">
            <AnimatePresence mode="wait" initial={false}>
              {theme === 'dark' ? (
                <motion.span key="sun" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }}>
                  <Sun className="h-4.5 w-4.5" />
                </motion.span>
              ) : (
                <motion.span key="moon" initial={{ rotate: 90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: -90, opacity: 0 }}>
                  <Moon className="h-4.5 w-4.5" />
                </motion.span>
              )}
            </AnimatePresence>
          </button>

          <button onClick={onOpenGoogleSetup} className="btn-ghost" aria-label="Google Calendar settings">
            <Settings className="h-4.5 w-4.5" />
            <span className="hidden sm:inline">Google Setup</span>
          </button>

          <button onClick={handleGoogle} disabled={busy} className="btn-outline">
            {googleConnected ? (
              <>
                <Check className="h-4 w-4 text-emerald-500" />
                <span className="hidden sm:inline">Connected</span>
                <LogOut className="h-3.5 w-3.5 sm:hidden" />
              </>
            ) : (
              <>
                <CalendarPlus className="h-4 w-4" />
                <span className="hidden sm:inline">Connect Google Calendar</span>
                <span className="sm:hidden">Connect</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
