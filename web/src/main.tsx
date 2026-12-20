import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { ThemeProvider } from './theme';
import { AuthProvider } from './auth';
import { ErrorBoundary } from './ErrorBoundary';
import App from './App';
createRoot(document.getElementById('root')!).render(
  <StrictMode><ErrorBoundary><ThemeProvider><AuthProvider><App /></AuthProvider></ThemeProvider></ErrorBoundary></StrictMode>,
);
