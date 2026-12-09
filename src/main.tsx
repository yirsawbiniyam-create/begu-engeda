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

if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    if ((import.meta as unknown as { env?: { PROD?: boolean } }).env?.PROD) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
  });
}
