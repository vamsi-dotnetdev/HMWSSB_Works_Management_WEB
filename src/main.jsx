// Entry point: mounts the React app into index.html (#root).
// Wrapped in: StyledEngineProvider (MUI styles load first, so styles/theme.css can fine-tune them),
// ThemeProvider (colours and fonts from theme/theme.js), CssBaseline (MUI's base page styles)
// AuthProvider (login token and user, see context/AuthContext.jsx) and StoreProvider (app-wide state, loaded from the API).
import React from 'react';
import { createRoot } from 'react-dom/client';
import './styles/theme.css';
// Telugu and Urdu fonts bundled with the app (work without internet)
import '@fontsource/noto-sans-telugu/telugu-400.css';
import '@fontsource/noto-sans-telugu/telugu-600.css';
import '@fontsource/noto-naskh-arabic/arabic-400.css';
import '@fontsource/noto-naskh-arabic/arabic-600.css';
import App from './App.jsx';
import { StoreProvider } from './state/store.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { CssBaseline, ThemeProvider } from '@mui/material';
import { StyledEngineProvider } from '@mui/material/styles';
import theme from './theme/theme.js';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <StyledEngineProvider injectFirst>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <AuthProvider>
          <StoreProvider>
            <App />
          </StoreProvider>
        </AuthProvider>
      </ThemeProvider>
    </StyledEngineProvider>
  </React.StrictMode>
);
