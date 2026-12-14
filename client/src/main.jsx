import '@fontsource-variable/dm-sans';
import '@fontsource-variable/lora';
import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { AuthProvider } from './context/AuthContext';
import { DemoProvider } from './context/DemoContext';
import { ToastProvider } from './context/ToastContext';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <ToastProvider>
        <DemoProvider>
          <AuthProvider>
            <App />
          </AuthProvider>
        </DemoProvider>
      </ToastProvider>
    </BrowserRouter>
  </React.StrictMode>
);
