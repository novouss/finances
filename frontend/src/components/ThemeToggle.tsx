import { useEffect, useState } from 'react';
import type { Theme } from '../lib/theme';
import { applyTheme, getPreferredTheme, persistTheme } from '../lib/theme';
import { Icon } from './Icon';

export function ThemeToggle() {
    const [theme, setTheme] = useState<Theme>(() => getPreferredTheme());

    useEffect(() => {
        applyTheme(theme);
    }, [theme]);

    const toggleTheme = () => {
        setTheme((current) => {
            const next: Theme = current === 'light' ? 'dark' : 'light';
            persistTheme(next);
            return next;
        });
    };

    return (
        <button
            className="theme-toggle"
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
        >
            <Icon name={theme === 'light' ? 'moon' : 'sun'} size={17} />
            <span>{theme === 'light' ? 'Light mode' : 'Dark mode'}</span>
        </button>
    );
}
