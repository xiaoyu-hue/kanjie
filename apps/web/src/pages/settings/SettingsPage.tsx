import { Moon, Sun, SunMoon } from 'lucide-react';
import { useTheme, type ThemeMode } from '@/app/ThemeProvider';
import '../pages.css';

const themeOptions: Array<{ value: ThemeMode; label: string; icon: typeof Sun }> = [
  { value: 'system', label: '跟随系统', icon: SunMoon },
  { value: 'light', label: '浅色', icon: Sun },
  { value: 'dark', label: '深色', icon: Moon },
];

/** 设置：第 1 步先把主题切换从演示条迁入，第 4 步补强调色与玻璃档位。 */
export function SettingsPage(): React.ReactNode {
  const { theme, setTheme } = useTheme();
  return (
    <main className="kj-page">
      <header className="kj-page__header">
        <h1 className="kj-page__title">设置</h1>
      </header>
      <div className="kj-settings">
        <section className="kj-settings__group" aria-label="主题">
          <h2 className="kj-settings__label">主题</h2>
          <div className="kj-settings__row">
            {themeOptions.map(({ value, label, icon: Icon }) => (
              <button
                type="button"
                key={value}
                className="kj-settings__choice"
                data-active={theme === value}
                aria-pressed={theme === value}
                onClick={() => setTheme(value)}
              >
                <Icon size={18} aria-hidden="true" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
