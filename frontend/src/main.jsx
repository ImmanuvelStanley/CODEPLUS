import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import ErrorBoundary from './components/ErrorBoundary';
import './styles/base.css';
import './styles/workspace.css';
import './styles/dialogs.css';
import './styles/studio.css';
import './styles/motion.css';

try {
  if (localStorage.getItem('codeplus.motion') === 'reduced') {
    document.documentElement.dataset.motion = 'reduced';
  }
} catch { /* Follow the OS setting when storage is unavailable. */ }

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);
