import { createRoot } from 'react-dom/client';
import { AuthProvider } from './core/hooks';
import { App } from './App';
import './theme.css';

const mount = () => {
  const el = document.getElementById('sow-root');
  if (el) createRoot(el).render(<AuthProvider><App /></AuthProvider>);
};
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
else mount();
