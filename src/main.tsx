import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter';
import './app.css';
import App from './App';

import { TEMPLATES } from './templates';

// ?solo=<template-id>&<field>=<value>… renders one template alone at 1:1 (for headless capture).
const q = new URLSearchParams(location.search);
const solo = TEMPLATES.find((t) => t.id === q.get('solo'));
let root = <App />;
if (solo) {
  const cfg: Record<string, unknown> = { ...solo.defaults };
  q.forEach((v, k) => {
    if (k === 'solo') return;
    const d = solo.defaults[k];
    cfg[k] = typeof d === 'number' ? Number(v) : typeof d === 'boolean' ? v === '1' || v === 'true' : v;
  });
  document.body.style.background = 'transparent';
  root = <div style={{ width: 'max-content' }} id="solo"><solo.Component c={cfg} /></div>;
}

createRoot(document.getElementById('root')!).render(root);
