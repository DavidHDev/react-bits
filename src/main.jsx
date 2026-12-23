import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './styles.css';

import { Provider } from './components/setup/provider';
import { initInputModeTracking, preventFocusZoom } from './utils/inputMode';
import { initActivityReporting } from './utils/activityReporting';
import BootReady from './components/common/BootReady';

initInputModeTracking();
preventFocusZoom();
initActivityReporting();

const root = document.getElementById('root');
const app = (
  <Provider>
    <App />
    <BootReady />
  </Provider>
);

if (window.location.pathname === '/' && root.querySelector('.rb-intro')) {
  root.querySelector('.rb-static')?.remove();
  ReactDOM.hydrateRoot(root, app);
} else {
  ReactDOM.createRoot(root).render(app);
}
