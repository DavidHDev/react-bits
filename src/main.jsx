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

ReactDOM.createRoot(document.getElementById('root')).render(
  <Provider>
    <App />
    <BootReady />
  </Provider>
);
