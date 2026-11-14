import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import {ThemeProvider} from 'next-themes';
import App from './App.tsx';
import './index.css';

window.addEventListener('unhandledrejection', (event) => {
  if (event.reason && event.reason.message === 'Failed to fetch') {
    event.preventDefault(); // Suppress 'Failed to fetch' globally since app has fallbacks
    console.warn('Caught unhandled Failed to fetch. Fallback logic should take over.');
  }
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem storageKey="sovra-theme">
      <App />
    </ThemeProvider>
  </StrictMode>,
);
