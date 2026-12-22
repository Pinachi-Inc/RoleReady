import React from 'react';
import { createRoot } from 'react-dom/client';
import AtsChecker from './AtsChecker.jsx';
import KeywordFinder from './KeywordFinder.jsx';
import { purgeExpiredCarryover } from '../carryover.js';

// Drop a hand-off to the app that is past its 24 hours (src/carryover.js).
purgeExpiredCarryover();

const el = document.getElementById('ats-tool');
if (el) createRoot(el).render(<AtsChecker campaign={el.dataset.campaign} />);

const finder = document.getElementById('keyword-tool');
if (finder) createRoot(finder).render(<KeywordFinder />);
