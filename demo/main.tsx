import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import DemoApp from '../src/DemoApp';
import './demo.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <DemoApp />
  </StrictMode>,
);
