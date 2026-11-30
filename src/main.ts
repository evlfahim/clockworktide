import './style.css';
import { ENGINE_VERSION } from './engine';

document.querySelector<HTMLDivElement>('#app')!.innerHTML = `
  <main class="app">
    <h1>ClockworkTide</h1>
    <p>Gears and tide cycles drive movement. Engine v${ENGINE_VERSION}.</p>
  </main>
`;
