import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles.css';
import { unlockAudio } from './sound.js';

// Browsers only allow audio after a user gesture. Wake the audio engine on the
// very first interaction anywhere, so the first copy's pop is heard in full.
const wake = () => {
  unlockAudio();
  ['pointerdown', 'keydown', 'touchstart'].forEach((t) => window.removeEventListener(t, wake, true));
};
['pointerdown', 'keydown', 'touchstart'].forEach((t) => window.addEventListener(t, wake, { capture: true, passive: true }));

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
