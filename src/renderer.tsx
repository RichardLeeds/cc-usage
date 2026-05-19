import React from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';
import { LocaleProvider } from './i18n/LocaleContext';

const root = createRoot(document.getElementById('root')!);
root.render(
  <LocaleProvider>
    <App />
  </LocaleProvider>,
);
