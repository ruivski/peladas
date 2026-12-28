import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.tsx';
import { instalarSemRede } from './atualizar.ts';
import './estilo.css';

createRoot(document.getElementById('app')!).render(<StrictMode><App /></StrictMode>);
void instalarSemRede();
// Pede ao browser para não apagar os dados quando o telemóvel tiver pouco espaço.
void navigator.storage?.persist?.().catch(() => {});
