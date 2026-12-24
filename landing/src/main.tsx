import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/space-grotesk/500.css';
import '@fontsource/space-grotesk/700.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import './styles.css';
import { App } from './App';
import { startAnalytics } from './lib/analytics';

if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
window.scrollTo(0, 0);
startAnalytics();

const root = createRoot(document.getElementById('root')!);
if (import.meta.env.DEV && new URLSearchParams(location.search).has('portrait')) {
  // Dev-only render of the robot portrait used for the logo.
  import('./dev/Portrait').then(({ Portrait }) => root.render(<Portrait />));
} else if (import.meta.env.DEV && new URLSearchParams(location.search).has('kit')) {
  // Dev-only contact sheet of the space kit models.
  import('./dev/KitViewer').then(({ KitViewer }) => root.render(<KitViewer />));
} else {
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
