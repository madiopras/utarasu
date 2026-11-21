import '@fontsource/montserrat/latin-700.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import App from './App.js';
import { InitialDataProvider, type PublicInitialData } from './app/initial-data.js';
import { RouterProvider } from './app/router.js';
import './styles/app.css';

declare global {
  interface Window {
    __UTARASU_DATA__?: PublicInitialData;
  }
}

const root = document.getElementById('root')!;
const initialData = window.__UTARASU_DATA__ ?? null;
const application = (
  <StrictMode>
    <InitialDataProvider value={initialData}>
      <RouterProvider initialPathname={initialData?.pathname} initialSearch={initialData?.search}>
        <App />
      </RouterProvider>
    </InitialDataProvider>
  </StrictMode>
);

if (root.hasChildNodes() && initialData) hydrateRoot(root, application);
else createRoot(root).render(application);
