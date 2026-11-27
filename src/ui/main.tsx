import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Fonts are bundled (OFL-1.1), never fetched from a CDN: the game ships offline.
import '@fontsource/im-fell-english-sc/latin-400.css';
import '@fontsource/im-fell-english/latin-400-italic.css';
import '@fontsource/alegreya-sans/latin-400.css';
import '@fontsource/alegreya-sans/latin-400-italic.css';
import '@fontsource/alegreya-sans/latin-500.css';
import '@fontsource/alegreya-sans/latin-700.css';
import '@fontsource/alegreya-sans/latin-800.css';
import { App } from './App';
import './styles.css';
import { factionColors, fonts, nodeColors, palette, rarityColors, surface, tierColors } from './theme';

// The theme file is the single source of colours; expose it to CSS as variables.
const root = document.documentElement;
for (const [k, v] of Object.entries(palette)) root.style.setProperty(`--${k}`, v);
for (const [k, v] of Object.entries(factionColors)) root.style.setProperty(`--faction-${k}`, v);
for (const [k, v] of Object.entries(nodeColors)) root.style.setProperty(`--node-${k}`, v);
for (const [k, v] of Object.entries(surface)) root.style.setProperty(`--surface-${k}`, v);
rarityColors.forEach((c, i) => root.style.setProperty(`--rarity-${i + 1}`, c));
tierColors.forEach((c, i) => root.style.setProperty(`--tier-${i + 1}`, c));
root.style.setProperty('--font-display', fonts.display);
root.style.setProperty('--font-body', fonts.body);
root.style.setProperty('--font-flavor', fonts.flavor);

const el = document.getElementById('root');
if (!el) throw new Error('missing #root');
createRoot(el).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
