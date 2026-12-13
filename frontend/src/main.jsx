import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './hooks/useAuth.jsx';
import App from './App';
import './index.css';
import './motion/styles/motion.css';
import './motion/styles/design.css';
import './motion/styles/direction.css';
import './motion/styles/global.css';
import './motion/styles/pack.css';
import './utils/legendesIcones.js';
import { MotionProvider } from './motion/MotionProvider.jsx';

ReactDOM.createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <AuthProvider>
      <MotionProvider>
        <App />
      </MotionProvider>
    </AuthProvider>
  </BrowserRouter>
);
