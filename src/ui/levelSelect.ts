// Level select screen: ordered levels, lock state, star ratings.
import { LEVELS, isUnlocked, totalStars } from './levels';
import { loadBest } from './storage';

export function renderLevelSelect(container: HTMLElement, onPick: (index: number) => void) {
  const maxStars = LEVELS.length * 3;
  const earned = totalStars();
  container.innerHTML = `
    <div class="level-select">
      <h2>Levels</h2>
      <p class="level-select-total">${earned} / ${maxStars} ★</p>
      <ul class="level-list">
        ${LEVELS.map((lvl, i) => {
          const unlocked = isUnlocked(i);
          const best = loadBest(lvl.id);
          const stars = best?.bestStars ?? 0;
          const starsHtml = '★'.repeat(stars) + '☆'.repeat(3 - stars);
          return `<li>
            <button class="level-card ${unlocked ? '' : 'locked'}" data-index="${i}" ${unlocked ? '' : 'disabled'}>
              <span class="level-num">${i + 1}</span>
              <span class="level-info">
                <span class="level-name">${lvl.name}</span>
                <span class="level-meta">${unlocked ? (best ? `Best ${best.bestTime.toFixed(1)}s` : 'Not played') : 'Locked — win the previous level'}</span>
              </span>
              <span class="level-stars" aria-label="${stars} of 3 stars">${unlocked ? starsHtml : '🔒'}</span>
            </button>
          </li>`;
        }).join('')}
      </ul>
    </div>`;
  container.querySelectorAll<HTMLButtonElement>('.level-card:not(:disabled)').forEach((btn) => {
    btn.addEventListener('click', () => onPick(Number(btn.dataset.index)));
  });
}
