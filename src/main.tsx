import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter';
import './index.css';
import App from './App';
import { ToastProvider } from './components/ui';
import { ChybovaHranice } from './components/ChybovaHranice';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ChybovaHranice>
      <ToastProvider>
        <App />
      </ToastProvider>
    </ChybovaHranice>
  </StrictMode>,
);
