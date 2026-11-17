import { useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { getTheme, saveTheme } from '../theme.js';

// Switches between light and dark and remembers the choice.
export default function ThemeToggle() {
  const [theme, setTheme] = useState(getTheme);
  const next = theme === 'dark' ? 'light' : 'dark';

  function toggle() {
    saveTheme(next);
    setTheme(next);
  }

  return (
    <button type="button" className="btn btn-ghost btn-icon" aria-label={`Switch to ${next} theme`}
      title={`Switch to ${next} theme`} onClick={toggle}>
      {theme === 'dark' ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
    </button>
  );
}
