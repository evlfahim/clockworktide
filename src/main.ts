import './style.css';
import { createGame } from './engine';

const game = createGame();
document.querySelector<HTMLDivElement>('#app')!.innerHTML = `
  <main class="app">
    <h1>ClockworkTide</h1>
    <p>Gears and tide cycles drive movement. Engine v${game.version} — status: ${game.status}.</p>
  </main>
`;
