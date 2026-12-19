import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import { initAppProtection } from './lib/antiInspect';
import App from './App.tsx';
import './index.css';

initAppProtection();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

if (typeof window !== 'undefined') {
  window.addEventListener('unhandledrejection', (event) => {
    const reason = event.reason as { name?: string; message?: string } | undefined;
    const name = String(reason?.name || '');
    const msg = String(reason?.message || reason || '');
    if (
      name === 'AbortError' ||
      msg.includes('AbortError') ||
      msg.includes('The operation was aborted') ||
      msg.includes('The user aborted a request') ||
      msg.includes('Internal error opening backing store for indexedDB.open') ||
      msg.includes('backing store for indexedDB')
    ) {
      event.preventDefault();
    }
  });

  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault();
    const win = window;
    try {
      const key = 'begu_preload_reload_at_v1';
      const last = Number(win.sessionStorage.getItem(key) || 0);
      if (Date.now() - last > 15_000) {
        win.sessionStorage.setItem(key, String(Date.now()));
        if (typeof win.caches !== 'undefined') {
          win.caches
            .keys()
            .then((keys) => Promise.all(keys.map((k) => win.caches.delete(k))))
            .finally(() => win.location.reload());
        } else {
          win.location.reload();
        }
      }
    } catch {
      win.location.reload();
    }
  });
}

if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    if ((import.meta as unknown as { env?: { PROD?: boolean } }).env?.PROD) {
      navigator.serviceWorker
        .register('/sw.js')
        .then((reg) => {
          reg.update().catch(() => {});
        })
        .catch(() => {});
    }
  });
}
