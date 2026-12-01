import React from 'react';
import ReactDOM from 'react-dom/client';
import { enforceStorageVersion } from './utils/storageVersion.js';
import './i18n.js';
import App from './App.jsx';
import './index.css';

enforceStorageVersion();

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// Register PWA Service Worker for offline resilience & push notifications
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((err) => {
      console.warn('PWA service worker registration failed:', err);
    });
  });
}
