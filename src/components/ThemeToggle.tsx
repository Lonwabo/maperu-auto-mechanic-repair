import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';

type ThemeMode = 'light' | 'dark';

function readTheme(): ThemeMode {
  if (typeof document === 'undefined') return 'light';
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}

export default function ThemeToggle() {
  const [theme, setTheme] = useState<ThemeMode>('light');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setTheme(readTheme());

    const syncTheme = () => setTheme(readTheme());
    window.addEventListener('maperu-theme-change', syncTheme);
    document.addEventListener('astro:after-swap', syncTheme);

    return () => {
      window.removeEventListener('maperu-theme-change', syncTheme);
      document.removeEventListener('astro:after-swap', syncTheme);
    };
  }, []);

  const toggleTheme = () => {
    const next: ThemeMode = theme === 'dark' ? 'light' : 'dark';
    const isDark = next === 'dark';

    document.documentElement.classList.toggle('dark', isDark);
    document.documentElement.style.colorScheme = next;

    try {
      localStorage.setItem('maperu-theme', next);
    } catch {
      // Ignore storage restrictions
    }

    setTheme(next);
    window.dispatchEvent(new CustomEvent('maperu-theme-change', { detail: { theme: next } }));
  };

  const isDark = mounted && theme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      aria-pressed={isDark}
      title={isDark ? 'Light mode' : 'Dark mode'}
      className="group relative inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center overflow-hidden border border-[#DCE4E8] bg-[#F4F7F8] text-[#1A2930] transition-colors duration-200 hover:border-[#009AB4] hover:text-[#007A8F] dark:border-[#263B45] dark:bg-[#16242B] dark:text-[#F4F7F8] dark:hover:border-[#009AB4] dark:hover:text-[#2AC2DC]"
    >
      <span
        aria-hidden="true"
        className={`absolute inset-0 flex items-center justify-center transition-all duration-300 motion-reduce:transition-none ${
          isDark
            ? 'rotate-90 scale-50 opacity-0'
            : 'rotate-0 scale-100 opacity-100'
        }`}
      >
        <Moon className="h-[18px] w-[18px]" strokeWidth={2} />
      </span>
      <span
        aria-hidden="true"
        className={`absolute inset-0 flex items-center justify-center transition-all duration-300 motion-reduce:transition-none ${
          isDark
            ? 'rotate-0 scale-100 opacity-100'
            : '-rotate-90 scale-50 opacity-0'
        }`}
      >
        <Sun className="h-[18px] w-[18px]" strokeWidth={2} />
      </span>
    </button>
  );
}
