import './styles/main.css';
import { GameEngine } from './engine/gameEngine';
import { preloadMonsterSpriteSheets } from './engine/monsterSpriteSheets';
import { preloadNpcSpriteSheets } from './engine/npcSpriteSheets';
import { preloadClassSpriteSheets } from './engine/spriteSheets';
import { UIManager } from './ui/uiManager';

preloadClassSpriteSheets();
preloadMonsterSpriteSheets();
preloadNpcSpriteSheets();

// Detect actual mobile/touch devices so narrow Desktop browser windows never trigger mobile HUD or rotate overlay
function detectMobileDevice(): boolean {
  const nav = navigator as Navigator & { userAgentData?: { mobile?: boolean } };
  if (nav.userAgentData?.mobile === true) return true;

  const ua = navigator.userAgent || '';
  if (/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua)) return true;

  // iPadOS Safari reports MacIntel while exposing multi-touch capability
  if (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) return true;

  return (
    window.matchMedia('(pointer: coarse)').matches &&
    window.matchMedia('(hover: none)').matches &&
    navigator.maxTouchPoints > 0
  );
}

function syncMobileDeviceClass(): void {
  document.documentElement.classList.toggle('is-mobile-device', detectMobileDevice());
}

syncMobileDeviceClass();
window.addEventListener('resize', syncMobileDeviceClass);
window.addEventListener('orientationchange', syncMobileDeviceClass);

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const uiRoot = document.getElementById('ui-root') as HTMLElement;

let ui: UIManager;
const engine = new GameEngine(canvas, (snap) => {
  ui?.updateHud(snap);
});

ui = new UIManager(uiRoot, engine);
ui.showStartup();

window.addEventListener('keydown', (e) => engine.handleKeyDown(e));
window.addEventListener('keyup', (e) => engine.handleKeyUp(e));

canvas.addEventListener('mousemove', (e) => engine.handlePointerMove(e.clientX, e.clientY));
canvas.addEventListener('mousedown', (e) => {
  if (e.button !== 0) return;
  engine.handlePointerClick(e.clientX, e.clientY);
});
canvas.addEventListener('wheel', (e) => engine.handleWheel(e), { passive: false });
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

// Mobile portrait rotate overlay: attempt native fullscreen + landscape lock on tap, or allow dismissal
const rotateOverlay = document.getElementById('mobile-rotate-overlay');
const forceLandscapeBtn = document.getElementById('btn-mobile-force-landscape');
const dismissRotateBtn = document.getElementById('btn-mobile-dismiss-rotate');

forceLandscapeBtn?.addEventListener('click', async () => {
  try {
    if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
      await document.documentElement.requestFullscreen();
    }
    const orientation = screen.orientation as ScreenOrientation & {
      lock?: (orientation: 'landscape' | 'portrait') => Promise<void>;
    };
    if (orientation?.lock) {
      await orientation.lock('landscape');
    }
  } catch {
    // Some mobile browsers (e.g. iOS Safari) require physical rotation; keep guidance visible
    if (forceLandscapeBtn) {
      forceLandscapeBtn.textContent = '↻ Gire o aparelho fisicamente';
    }
  }
});

dismissRotateBtn?.addEventListener('click', () => {
  rotateOverlay?.classList.add('dismissed');
});
