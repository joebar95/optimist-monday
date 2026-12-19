import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { StoreProvider } from './hooks/useStore';
import { ToastProvider, useToast } from './components/Toast';
import { registerServiceWorker } from './services/swRegister';
import './styles/index.css';

function Root() {
  const toast = useToast();
  return <StoreProvider onError={(msg) => toast(msg, 'error')}><App /></StoreProvider>;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ToastProvider><Root /></ToastProvider>
  </StrictMode>,
);

registerServiceWorker();
