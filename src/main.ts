import './styles/main.css';
import { GameEngine } from './engine/gameEngine';
import { preloadMonsterSpriteSheets } from './engine/monsterSpriteSheets';
import { preloadNpcSpriteSheets } from './engine/npcSpriteSheets';
import { preloadClassSpriteSheets } from './engine/spriteSheets';
import { UIManager } from './ui/uiManager';

preloadClassSpriteSheets();
preloadMonsterSpriteSheets();
preloadNpcSpriteSheets();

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
