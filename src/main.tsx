import { StrictMode, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { ThemeProvider, useTheme } from 'next-themes';
import App from './App.tsx';
import './index.css';

function ThemeAttributeSync() {
  const { resolvedTheme } = useTheme();

  useEffect(() => {
    if (!resolvedTheme) return;
    const isDark = resolvedTheme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
  }, [resolvedTheme]);

  return null;
}

window.addEventListener('unhandledrejection', (event) => {
  if (event.reason && event.reason.message === 'Failed to fetch') {
    event.preventDefault(); // Suppress 'Failed to fetch' globally since app has fallbacks
    console.warn('Caught unhandled Failed to fetch. Fallback logic should take over.');
  }
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem storageKey="sovra-theme">
      <ThemeAttributeSync />
      <App />
    </ThemeProvider>
  </StrictMode>,
);
