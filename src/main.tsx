import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/barlow-condensed/latin-500.css';
import '@fontsource/barlow-condensed/latin-600.css';
import '@fontsource/barlow-condensed/latin-700.css';
import '@fontsource/dm-sans/latin-400.css';
import '@fontsource/dm-sans/latin-500.css';
import '@fontsource/dm-sans/latin-700.css';
import './ui/styles/tokens.css';
import './ui/styles/app.css';
import { requestPersistentStorage } from './db/persist';
import { App } from './ui/App';
import { RestTimerProvider } from './ui/components/RestTimer';
import { ToastProvider } from './ui/components/Toast';

void requestPersistentStorage();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ToastProvider>
      <RestTimerProvider>
        <App />
      </RestTimerProvider>
    </ToastProvider>
  </StrictMode>,
);
