import React from 'react';
import { createRoot } from 'react-dom/client';
import AtsChecker from './AtsChecker.jsx';

const el = document.getElementById('ats-tool');
if (el) createRoot(el).render(<AtsChecker />);
