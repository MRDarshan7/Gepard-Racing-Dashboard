import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export default function ThemeToggle() {
  const { isDark, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-xs transition-all duration-300 ease-out hover:border-[#111111] hover:bg-slate-50 active:scale-95 sm:h-11 sm:w-11 dark:border-slate-700 dark:bg-[#14171D] dark:text-slate-200 dark:hover:border-slate-500 dark:hover:bg-[#1B1F27]"
    >
      {isDark ? (
        <Sun className="h-4 w-4 text-amber-400 transition-transform duration-300" />
      ) : (
        <Moon className="h-4 w-4 text-slate-600 transition-transform duration-300" />
      )}
    </button>
  );
}
