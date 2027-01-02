import { ITEMS } from '../data/items';
import { PORTAL_SAFE_RADIUS } from '../data/maps';
import { MONSTERS } from '../data/monsters';
import { getQuestDef, isQuestReadyToTurnIn } from '../data/quests';
import type {
  BossTelegraph,
  ChestEntity,
  FloatingText,
  FloorDrop,
  MapDef,
  MonsterEntity,
  NpcDef,
  Particle,
  PlayerState,
  Projectile,
  QuestProgress,
  SpellEffect,
  TargetRef,
} from '../types/game';
import { HALF_H, HALF_W, isFacingLeft, worldToScreen } from './iso';
import {
  getChestSprite,
  getHeroSprite,
  getMonsterSprite,
  getNpcSprite,
  getPropSprite,
  getTileSprite,
} from './sprites';
import {
  getMonsterSpriteConfig,
  getMonsterSpriteSheet,
  type MonsterAnimName,
} from './monsterSpriteSheets';
import { getNpcSpriteSheet } from './npcSpriteSheets';
import { getClassSpriteConfig, getEquippedSpriteSheet, type SpriteAnimName } from './spriteSheets';

export interface RenderContextState {
  map: MapDef;
  player: PlayerState;
  monsters: MonsterEntity[];
  chests: ChestEntity[];
  drops: FloorDrop[];
  projectiles: Projectile[];
  bossTelegraphs?: BossTelegraph[];
  effects: SpellEffect[];
  particles: Particle[];
  floatingTexts: FloatingText[];
  quests: QuestProgress[];
  camX: number;
  camY: number;
  zoom?: number;
  time: number;
  selectedTarget: TargetRef | null;
  hoveredTarget: TargetRef | null;
  hoverWorld: { x: number; y: number } | null;
  awakenedMode?: boolean;
  riftCountdown?: {
    seconds: number;
    nextFloor: number;
    nextMinLvl: number;
    nextMaxLvl: number;
  } | null;
}

interface DrawableItem {
  depth: number;
  draw: () => void;
}

const floorItemSpriteCache = new Map<string, HTMLImageElement>();

function getFloorItemSpriteImage(url: string): HTMLImageElement | null {
  const existing = floorItemSpriteCache.get(url);
  if (existing) {
    return existing.complete && existing.naturalWidth > 0 ? existing : null;
  }
  const img = new Image();
  img.decoding = 'async';
  img.src = url;
  floorItemSpriteCache.set(url, img);
  return null;
}

export function renderGameFrame(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewH: number,
  state: RenderContextState
): void {
  ctx.imageSmoothingEnabled = false;
  const zoom = state.zoom ?? 1;

  // Biome-themed atmospheric backdrop filling full viewport regardless of zoom
  const grad = ctx.createLinearGradient(0, 0, 0, viewH);
  if (state.map.biome === 'fire') {
    grad.addColorStop(0, '#1c0c0a');
    grad.addColorStop(1, '#2d140f');
  } else if (state.map.biome === 'water') {
    grad.addColorStop(0, '#072b4d');
    grad.addColorStop(1, '#0d4a7a');
  } else if (state.map.biome === 'ice') {
    grad.addColorStop(0, '#0c1a2e');
    grad.addColorStop(1, '#1a324f');
  } else if (state.map.biome === 'air') {
    grad.addColorStop(0, '#1c1538');
    grad.addColorStop(1, '#2f2359');
  } else if (state.map.biome === 'rift') {
    grad.addColorStop(0, '#0b0417');
    grad.addColorStop(1, '#1e0b38');
  } else {
    grad.addColorStop(0, '#0d1b16');
    grad.addColorStop(1, '#152921');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, viewW, viewH);

  ctx.save();
  if (zoom !== 1) {
    ctx.translate(viewW / 2, viewH / 2);
    ctx.scale(zoom, zoom);
    ctx.translate(-viewW / 2, -viewH / 2);
  }

  const { map, camX, camY, time } = state;
  const waterFrame = Math.floor(time * 2.2) % 2;
  const padX = (viewW / Math.min(1, zoom) - viewW) / 2 + HALF_W * 2;
  const padY = (viewH / Math.min(1, zoom) - viewH) / 2 + HALF_H * 3;

  // 1. Render isometric ground tiles
  for (let y = 0; y < map.height; y++) {
    for (let x = 0; x < map.width; x++) {
      const pos = worldToScreen(x, y, camX, camY, viewW, viewH);
      if (pos.x < -padX || pos.x > viewW + padX || pos.y < -padY || pos.y > viewH + padY) {
        continue;
      }
      const tileType = map.tiles[y][x];
      const isAnimatedTile =
        tileType === 'water' ||
        tileType === 'lava' ||
        tileType === 'deep_abyss' ||
        tileType === 'shallow_water' ||
        tileType === 'ice_sheet' ||
        tileType === 'wind_stream';
      const variant = isAnimatedTile ? waterFrame : (x * 7 + y * 13) % 4;
      const sprite = getTileSprite(tileType, variant);
      ctx.drawImage(sprite, Math.round(pos.x - HALF_W), Math.round(pos.y - HALF_H));
    }
  }

  // 2. Hover tile indicator
  if (state.hoverWorld && !state.hoveredTarget) {
    const tx = Math.floor(state.hoverWorld.x);
    const ty = Math.floor(state.hoverWorld.y);
    const hoverTile = map.tiles[ty]?.[tx];
    if (tx >= 0 && ty >= 0 && tx < map.width && ty < map.height && hoverTile !== 'water' && hoverTile !== 'lava') {
      const pos = worldToScreen(tx + 0.5, ty + 0.5, camX, camY, viewW, viewH);
      drawGroundDiamond(ctx, pos.x, pos.y, 'rgba(255,255,255,0.12)', 'rgba(255,255,255,0.35)');
    }
  }

  // 3. Boss Telegraphed AoE Danger Zones (drawn directly on isometric ground before entities!)
  for (const tg of state.bossTelegraphs ?? []) {
    const pos = worldToScreen(tg.x, tg.y, camX, camY, viewW, viewH);
    const progress = Math.min(1, tg.age / Math.max(0.01, tg.duration));
    const rx = tg.radius * HALF_W;
    const ry = tg.radius * HALF_H;

    ctx.save();
    // Translucent danger zone fill
    ctx.fillStyle = 'rgba(220, 38, 38, 0.22)';
    ctx.beginPath();
    ctx.ellipse(pos.x, pos.y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();

    // Growing inner fill showing exact detonation timing (0% -> 100%)
    ctx.fillStyle = 'rgba(239, 68, 68, 0.34)';
    ctx.beginPath();
    ctx.ellipse(pos.x, pos.y, rx * progress, ry * progress, 0, 0, Math.PI * 2);
    ctx.fill();

    // Pulsing outer crimson warning border
    ctx.strokeStyle = progress > 0.78 ? '#fef08a' : '#ef4444';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(pos.x, pos.y, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Warning badge at center
    ctx.font = '800 13px "Inter", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fef08a';
    ctx.fillText(`⚠️ ${tg.label}`, pos.x, pos.y + 4);
    ctx.restore();
  }

  // 3b. Ground spell effects (click markers, AoE rings)
  for (const fx of state.effects) {
    const pos = worldToScreen(fx.x, fx.y, camX, camY, viewW, viewH);
    const progress = Math.min(1, fx.age / fx.duration);
    const alpha = 1 - progress;

    if (fx.kind === 'click_marker') {
      ctx.save();
      ctx.strokeStyle = fx.color;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 2;
      const r = 6 + progress * 14;
      ctx.beginPath();
      ctx.ellipse(pos.x, pos.y, r, r * 0.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      continue;
    }

    if (fx.kind === 'ring' || fx.kind === 'nova') {
      ctx.save();
      ctx.globalAlpha = alpha * 0.85;
      const rx = fx.radius * HALF_W * (0.4 + 0.6 * progress);
      const ry = fx.radius * HALF_H * (0.4 + 0.6 * progress);
      ctx.strokeStyle = fx.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(pos.x, pos.y, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = fx.secondaryColor;
      ctx.globalAlpha = alpha * 0.2;
      ctx.fill();
      ctx.restore();
      continue;
    }

    if (fx.kind === 'pillar') {
      ctx.save();
      ctx.globalAlpha = alpha * 0.85;
      const w = 26 * (1 - progress * 0.3);
      ctx.fillStyle = fx.color;
      ctx.fillRect(pos.x - w / 2, pos.y - 160, w, 160);
      ctx.fillStyle = fx.secondaryColor;
      ctx.fillRect(pos.x - w / 4, pos.y - 160, w / 2, 160);
      ctx.restore();
      continue;
    }

    if (fx.kind === 'heal') {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = fx.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(pos.x, pos.y - progress * 24, 18, 9, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      continue;
    }

    if (fx.kind === 'slash') {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = fx.color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y - 18, 22, -Math.PI * 0.8, Math.PI * 0.25);
      ctx.stroke();
      ctx.restore();
    }
  }

  // 3b. Portal safe-zone protective rings on the ground
  for (const portal of map.portals) {
    const pos = worldToScreen(portal.x, portal.y, camX, camY, viewW, viewH);
    const rx = PORTAL_SAFE_RADIUS * HALF_W;
    const ry = PORTAL_SAFE_RADIUS * HALF_H;
    const playerInside = Math.hypot(state.player.x - portal.x, state.player.y - portal.y) <= PORTAL_SAFE_RADIUS;
    const pulse = Math.sin(time * 2.5) * 0.04;
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(pos.x, pos.y + 4, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = playerInside ? `rgba(52, 211, 153, ${0.11 + pulse})` : `rgba(56, 189, 248, ${0.05 + pulse * 0.5})`;
    ctx.fill();
    ctx.setLineDash([6, 5]);
    ctx.lineWidth = playerInside ? 1.8 : 1.2;
    ctx.strokeStyle = playerInside ? 'rgba(74, 222, 128, 0.55)' : 'rgba(125, 211, 252, 0.28)';
    ctx.stroke();
    ctx.restore();
  }

  // 4. Collect depth-sorted drawables
  const drawables: DrawableItem[] = [];

  for (const prop of map.props) {
    drawables.push({
      depth: prop.x + prop.y,
      draw: () => {
        const pos = worldToScreen(prop.x, prop.y, camX, camY, viewW, viewH);
        const sprite = getPropSprite(prop.kind);
        ctx.drawImage(sprite, Math.round(pos.x - sprite.width / 2), Math.round(pos.y - sprite.height + 10));

        if (prop.kind === 'campfire' || prop.kind === 'brazier') {
          const glow = 26 + Math.sin(time * 9) * 4;
          const fireGrad = ctx.createRadialGradient(pos.x, pos.y - 10, 2, pos.x, pos.y - 10, glow);
          fireGrad.addColorStop(0, 'rgba(255, 190, 60, 0.48)');
          fireGrad.addColorStop(1, 'rgba(255, 100, 20, 0)');
          ctx.fillStyle = fireGrad;
          ctx.beginPath();
          ctx.arc(pos.x, pos.y - 10, glow, 0, Math.PI * 2);
          ctx.fill();
        }
      },
    });
  }

  // Interactive Portals (selection ring, pulsing aura & nameplate)
  for (const portal of map.portals) {
    drawables.push({
      depth: portal.x + portal.y + 0.25,
      draw: () => {
        const pos = worldToScreen(portal.x, portal.y, camX, camY, viewW, viewH);
        const isSelected = state.selectedTarget?.kind === 'portal' && state.selectedTarget.id === portal.id;
        const isHovered = state.hoveredTarget?.kind === 'portal' && state.hoveredTarget.id === portal.id;
        const pulse = Math.sin(time * 4.5) * 2;
        drawSelectionRing(
          ctx,
          pos.x,
          pos.y + 4,
          isHovered || isSelected ? 24 : 19,
          isHovered || isSelected ? 12 : 9.5,
          portal.accentColor,
          pulse
        );
        const label = portal.lockedByRoadmap ? `🔒 ${portal.name}` : `🌀 ${portal.name}`;
        drawNameplate(ctx, pos.x, pos.y - 68, label, portal.accentColor);
        const playerInside = Math.hypot(state.player.x - portal.x, state.player.y - portal.y) <= PORTAL_SAFE_RADIUS;
        if (playerInside) {
          drawNameplate(ctx, pos.x, pos.y - 50, '🛡️ Área Segura', '#4ade80');
        }
      },
    });
  }

  // NPCs
  for (const npc of map.npcs) {
    drawables.push({
      depth: npc.x + npc.y,
      draw: () => drawNpc(ctx, npc, state, viewW, viewH),
    });
  }

  // Chests
  for (const chest of state.chests) {
    drawables.push({
      depth: chest.x + chest.y,
      draw: () => drawChest(ctx, chest, state, viewW, viewH),
    });
  }

  // Floor drops
  for (const drop of state.drops) {
    drawables.push({
      depth: drop.x + drop.y,
      draw: () => drawFloorDrop(ctx, drop, state, viewW, viewH),
    });
  }

  // Monsters (including brief death-fall animation right after defeat)
  for (const monster of state.monsters) {
    if (!monster.alive && (monster.deathAnimTimer ?? 0) <= 0) continue;
    drawables.push({
      depth: monster.x + monster.y,
      draw: () => drawMonster(ctx, monster, state, viewW, viewH),
    });
  }

  // Player
  drawables.push({
    depth: state.player.x + state.player.y,
    draw: () => drawPlayer(ctx, state, viewW, viewH),
  });

  drawables.sort((a, b) => a.depth - b.depth);
  for (const item of drawables) {
    item.draw();
  }

  // 5. Projectiles
  for (const proj of state.projectiles) {
    const pos = worldToScreen(proj.x, proj.y, camX, camY, viewW, viewH);
    ctx.save();
    ctx.fillStyle = proj.color;
    ctx.shadowColor = proj.color;
    ctx.shadowBlur = 10;
    const radius = proj.style === 'fireball' ? 7 : proj.style === 'arrow' ? 4 : 5;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y - 18, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = proj.secondaryColor;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y - 18, radius * 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 6. Particles & Ambient Forest Fireflies
  for (const p of state.particles) {
    const pos = worldToScreen(p.x, p.y, camX, camY, viewW, viewH);
    const alpha = Math.max(0, 1 - p.age / p.maxAge);
    ctx.fillStyle = p.color;
    ctx.globalAlpha = alpha;
    ctx.fillRect(Math.round(pos.x), Math.round(pos.y - p.z), p.size, p.size);
  }
  ctx.globalAlpha = 1;

  drawAmbientParticles(ctx, viewW, viewH, time, map.biome);

  // 7. Floating combat & loot texts
  for (const ft of state.floatingTexts) {
    const pos = worldToScreen(ft.x, ft.y, camX, camY, viewW, viewH);
    const progress = ft.age / ft.maxAge;
    const alpha = Math.max(0, 1 - progress * progress);
    const rise = progress * 34;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `700 ${Math.round(13 * ft.scale)}px "Inter", sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(0,0,0,0.85)';
    ctx.strokeText(ft.text, pos.x, pos.y - 42 - rise);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, pos.x, pos.y - 42 - rise);
    ctx.restore();
  }

  ctx.restore();

  // 8. Screen-space Pixel-Art 5s Rift Intermission Countdown (translucent, never blocks vision or clicks)
  if (state.riftCountdown && state.riftCountdown.seconds > 0) {
    drawRiftPixelCountdown(ctx, viewW, viewH, state.riftCountdown);
  }
}

const PIXEL_DIGITS_5X7: Record<string, string[]> = {
  '5': [
    '11111',
    '10000',
    '11110',
    '00001',
    '00001',
    '10001',
    '01110',
  ],
  '4': [
    '00010',
    '00110',
    '01010',
    '10010',
    '11111',
    '00010',
    '00010',
  ],
  '3': [
    '01110',
    '10001',
    '00001',
    '00110',
    '00001',
    '10001',
    '01110',
  ],
  '2': [
    '01110',
    '10001',
    '00001',
    '00110',
    '01000',
    '10000',
    '11111',
  ],
  '1': [
    '00100',
    '01100',
    '00100',
    '00100',
    '00100',
    '00100',
    '01110',
  ],
};

function drawRiftPixelCountdown(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewH: number,
  countdown: NonNullable<RenderContextState['riftCountdown']>
): void {
  const secInt = Math.max(1, Math.min(5, Math.ceil(countdown.seconds)));
  const frac = countdown.seconds - Math.floor(countdown.seconds); // 1 -> 0 within each second
  const popScale = 1 + Math.pow(frac, 2.2) * 0.16;
  const grid = PIXEL_DIGITS_5X7[String(secInt)];
  if (!grid) return;

  const basePx = Math.max(16, Math.min(24, Math.floor(Math.min(viewW, viewH) / 36)));
  const px = Math.round(basePx * popScale);
  const cols = 5;
  const rows = 7;
  const totalW = cols * px;
  const totalH = rows * px;
  const startX = Math.round((viewW - totalW) / 2);
  const startY = Math.round(viewH * 0.34 - totalH / 2);

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha = 0.62 + frac * 0.14;

  // Pixelated dark crimson shadow/outline (crisp 1-cell offset)
  const border = Math.max(3, Math.round(px * 0.22));
  ctx.shadowColor = 'rgba(239, 68, 68, 0.72)';
  ctx.shadowBlur = 22;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] !== '1') continue;
      const x = startX + c * px;
      const y = startY + r * px;
      ctx.fillStyle = '#450a0a';
      ctx.fillRect(x - border, y - border, px + border * 2, px + border * 2);
    }
  }

  // Main bright crimson pixel blocks + top-left pixel highlight + bottom bevel
  ctx.shadowBlur = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] !== '1') continue;
      const x = startX + c * px;
      const y = startY + r * px;
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(x, y, px, px);
      ctx.fillStyle = '#fca5a5';
      ctx.fillRect(x, y, px, Math.max(2, Math.round(px * 0.22)));
      ctx.fillStyle = '#b91c1c';
      ctx.fillRect(x, y + px - Math.max(2, Math.round(px * 0.22)), px, Math.max(2, Math.round(px * 0.22)));
    }
  }

  // Subtle retro subtitle under the big pixel digit
  ctx.globalAlpha = 0.78;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  const labelY = startY + totalH + 18;
  const titleText = `PRÓXIMO ANDAR • ANDAR ${countdown.nextFloor} (Nv.${countdown.nextMinLvl}–${countdown.nextMaxLvl})`;
  ctx.font = '800 15px "JetBrains Mono", monospace';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.9)';
  ctx.strokeText(titleText, viewW / 2, labelY);
  ctx.fillStyle = '#fecaca';
  ctx.fillText(titleText, viewW / 2, labelY);

  const hintText = 'ESPAÇO: catar todo o loot por raridade';
  ctx.font = '600 11.5px "Inter", sans-serif';
  ctx.strokeText(hintText, viewW / 2, labelY + 22);
  ctx.fillStyle = '#fde68a';
  ctx.fillText(hintText, viewW / 2, labelY + 22);

  ctx.restore();
}

function drawGroundDiamond(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  fill: string,
  stroke: string
): void {
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cx, cy - HALF_H);
  ctx.lineTo(cx + HALF_W, cy);
  ctx.lineTo(cx, cy + HALF_H);
  ctx.lineTo(cx - HALF_W, cy);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawSelectionRing(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  color: string,
  pulse: number
): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(x, y, rx + pulse, ry + pulse * 0.5, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.16;
  ctx.fill();
  ctx.restore();
}

function drawGroundedShadow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  outerAlpha = 0.28,
  coreAlpha = 0.42
): void {
  // Soft outer isometric ambient shadow
  ctx.fillStyle = `rgba(0, 0, 0, ${outerAlpha})`;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tight darker contact occlusion directly under soles/base
  ctx.fillStyle = `rgba(0, 0, 0, ${coreAlpha})`;
  ctx.beginPath();
  ctx.ellipse(x, y - 0.5, rx * 0.68, ry * 0.52, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawNameplate(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  color: string
): void {
  ctx.save();
  ctx.font = '600 11px "Inter", sans-serif';
  ctx.textAlign = 'center';
  const width = ctx.measureText(text).width + 12;
  ctx.fillStyle = 'rgba(10, 14, 18, 0.78)';
  ctx.fillRect(Math.round(x - width / 2), Math.round(y - 13), Math.round(width), 16);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y - 1);
  ctx.restore();
}

function drawPlayer(
  ctx: CanvasRenderingContext2D,
  state: RenderContextState,
  viewW: number,
  viewH: number
): void {
  const { player, camX, camY, time } = state;
  const pos = worldToScreen(player.x, player.y, camX, camY, viewW, viewH);

  // Buff auras
  if (player.buffs.shieldTimer > 0) {
    drawSelectionRing(ctx, pos.x, pos.y + 2, 20, 10, '#60a5fa', Math.sin(time * 6) * 2);
  }
  if (player.buffs.regenTimer > 0) {
    drawSelectionRing(ctx, pos.x, pos.y + 2, 22, 11, '#4ade80', Math.sin(time * 5) * 2);
  }

  const flip = isFacingLeft(player.facing);
  const isDead = player.deadTimer > 0;

  // Use modular external spritesheet if configured for this class (with live equipment recoloring)
  const desiredAnim: SpriteAnimName = isDead
    ? 'death'
    : player.attackAnimTimer > 0
      ? player.attackAnimKind
      : player.hitFlash > 0.08
        ? 'hurt'
        : player.isMoving
          ? 'run'
          : 'idle';
  const sheetConfig = getClassSpriteConfig(player.classId);
  const sheetPack =
    getEquippedSpriteSheet(player.classId, desiredAnim, player.equipment, player.gender) ??
    (sheetConfig ? getEquippedSpriteSheet(player.classId, 'idle', player.equipment, player.gender) : null);

  if (sheetConfig && !sheetPack) {
    drawGroundedShadow(ctx, pos.x, pos.y + 2, 14, 6.4, 0.28, 0.44);
    drawNameplate(ctx, pos.x, pos.y - 54, `${player.name} (Nv.${player.level})`, '#f8fafc');
    return;
  }

  if (sheetPack) {
    const { canvas: sheet, config, anim } = sheetPack;
    drawGroundedShadow(ctx, pos.x, pos.y + 2, isDead ? 18 : 14, isDead ? 7 : 6.4, 0.28, 0.44);

    let frameIdx = 0;
    if (desiredAnim === 'death') {
      const deadElapsed = Math.max(0, 3.0 - player.deadTimer);
      frameIdx = Math.min(anim.frames - 1, Math.floor(deadElapsed * anim.fps));
    } else if (
      desiredAnim === 'attack1' ||
      desiredAnim === 'attack2' ||
      desiredAnim === 'attack3' ||
      desiredAnim === 'block'
    ) {
      const dur = Math.max(0.1, player.attackAnimDuration || 0.44);
      const progress = Math.max(0, Math.min(0.999, 1 - player.attackAnimTimer / dur));
      frameIdx = Math.floor(progress * anim.frames);
    } else if (desiredAnim === 'run') {
      frameIdx = Math.floor(player.animTime * anim.fps) % anim.frames;
    } else {
      frameIdx = Math.floor(time * anim.fps) % anim.frames;
    }

    const sx = frameIdx * config.frameWidth;
    const drawW = Math.round(config.frameWidth * config.worldScale);
    const drawH = Math.round(config.frameHeight * config.worldScale);
    const anchorDrawX = -Math.round(config.anchorX * config.worldScale);
    const anchorDrawY = -Math.round(config.feetY * config.worldScale) + 2;

    ctx.save();
    if (player.buffs.stealthTimer > 0 && !isDead) {
      ctx.globalAlpha = 0.45;
    }
    ctx.translate(Math.round(pos.x), Math.round(pos.y));
    if (flip) ctx.scale(-1, 1);
    ctx.drawImage(
      sheet,
      sx,
      0,
      config.frameWidth,
      config.frameHeight,
      anchorDrawX,
      anchorDrawY,
      drawW,
      drawH
    );
    ctx.restore();

    // Floating runic accessory aura sparks when alive and an accessory/ring is equipped
    const accVis = !isDead && player.equipment.accessory ? ITEMS[player.equipment.accessory]?.visual : undefined;
    if (accVis) {
      const orbit1 = Math.sin(time * 4) * 16;
      const orbit2 = Math.cos(time * 4) * 8;
      ctx.fillStyle = accVis.glow ?? accVis.primary;
      ctx.fillRect(Math.round(pos.x + orbit1 - 2), Math.round(pos.y - 26 + orbit2 * 0.5), 4, 4);
      ctx.fillStyle = accVis.primary;
      ctx.fillRect(Math.round(pos.x - orbit1 - 2), Math.round(pos.y - 34 - orbit2 * 0.5), 3, 3);
    }

    if (isDead) {
      drawNameplate(ctx, pos.x, pos.y - 36, `💀 Revivendo em ${Math.ceil(player.deadTimer)}s`, '#fca5a5');
    } else {
      drawNameplate(ctx, pos.x, pos.y - 54, `${player.name} (Nv.${player.level})`, '#f8fafc');
    }
    return;
  }

  const stepFrame = !isDead && player.isMoving ? Math.floor(player.animTime * 7) % 2 : 0;
  // Keep feet planted while idle; add subtle stride lift only while walking
  const stepLift = !isDead && player.isMoving ? Math.abs(Math.sin(player.animTime * 11)) * 1.8 : 0;
  const shadowScale = 1 - stepLift * 0.04;
  drawGroundedShadow(ctx, pos.x, pos.y + 2, (isDead ? 17 : 13) * shadowScale, 6 * shadowScale, 0.28, 0.44);

  const sprite = getHeroSprite(player.classId, player.gender, stepFrame, player.equipment);
  // Hero sprite boots end at y=48 inside the 60px canvas (12px bottom padding)
  const spriteOffsetY = -48 + 3;

  ctx.save();
  if (isDead) {
    ctx.globalAlpha = 0.7;
    ctx.translate(Math.round(pos.x), Math.round(pos.y + 2));
    ctx.rotate(flip ? -Math.PI / 2 : Math.PI / 2);
    ctx.drawImage(sprite, -sprite.width / 2, spriteOffsetY + 14);
  } else {
    if (player.buffs.stealthTimer > 0) {
      ctx.globalAlpha = 0.45;
    }
    ctx.translate(Math.round(pos.x), Math.round(pos.y - stepLift));
    if (flip) ctx.scale(-1, 1);
    ctx.drawImage(sprite, -sprite.width / 2, spriteOffsetY);
    if (player.hitFlash > 0) {
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = 'rgba(255,80,80,0.6)';
      ctx.fillRect(-sprite.width / 2, spriteOffsetY, sprite.width, sprite.height);
    }
  }
  ctx.restore();

  if (isDead) {
    drawNameplate(ctx, pos.x, pos.y - 32, `💀 Revivendo em ${Math.ceil(player.deadTimer)}s`, '#fca5a5');
  } else {
    drawNameplate(ctx, pos.x, pos.y - 47, `${player.name} (Nv.${player.level})`, '#f8fafc');
  }
}

function drawNpc(
  ctx: CanvasRenderingContext2D,
  npc: NpcDef,
  state: RenderContextState,
  viewW: number,
  viewH: number
): void {
  const pos = worldToScreen(npc.x, npc.y, state.camX, state.camY, viewW, viewH);
  const isSelected = state.selectedTarget?.kind === 'npc' && state.selectedTarget.id === npc.id;
  const isHovered = state.hoveredTarget?.kind === 'npc' && state.hoveredTarget.id === npc.id;

  if (isSelected || isHovered) {
    drawSelectionRing(ctx, pos.x, pos.y + 2, 18, 9, '#fbbf24', Math.sin(state.time * 6) * 1.5);
  }

  drawGroundedShadow(ctx, pos.x, pos.y + 2, 12.5, 5.8, 0.28, 0.44);

  const npcSheet = getNpcSpriteSheet(npc.spriteKey);
  if (npcSheet) {
    const { image, config } = npcSheet;
    const frameIdx = Math.floor(state.time * config.fps + npc.x) % config.frames;
    const sx = frameIdx * config.frameWidth;
    const drawW = Math.round(config.frameWidth * config.worldScale);
    const drawH = Math.round(config.frameHeight * config.worldScale);
    const anchorDrawX = Math.round(config.anchorX * config.worldScale);
    const feetDrawY = Math.round(config.feetY * config.worldScale);
    ctx.drawImage(
      image,
      sx,
      0,
      config.frameWidth,
      config.frameHeight,
      Math.round(pos.x - anchorDrawX),
      Math.round(pos.y + 2 - feetDrawY),
      drawW,
      drawH
    );
  } else {
    const fallbackKey: 'elder' | 'merchant' | 'smith' | 'fire_merchant' =
      npc.spriteKey === 'elder' ||
      npc.spriteKey === 'merchant' ||
      npc.spriteKey === 'smith' ||
      npc.spriteKey === 'fire_merchant'
        ? npc.spriteKey
        : npc.role === 'merchant'
          ? 'merchant'
          : 'elder';
    const sprite = getNpcSprite(fallbackKey);
    ctx.drawImage(sprite, Math.round(pos.x - sprite.width / 2), Math.round(pos.y - 44 + 3));
  }

  // Quest or Shop indicator above head (Priority: Ready '?' green > Available '!' yellow > Active '?' blue > Merchant '🪙')
  const badgeY = pos.y - 52 - Math.sin(state.time * 4) * 2.5;
  const isHeroic = Boolean(state.awakenedMode);
  const airBossDone = state.quests.some((q) => q.questId === 'quest_air_boss' && q.status === 'completed');
  const npcQuests = state.quests.filter((qp) => getQuestDef(qp.questId, isHeroic)?.giverNpcId === npc.id);
  const hasReady = npcQuests.some((qp) => {
    const def = getQuestDef(qp.questId, isHeroic);
    return def ? isQuestReadyToTurnIn(def, qp) : false;
  });
  const hasAvailable = npcQuests.some(
    (qp) => qp.status === 'available' && (qp.questId !== 'quest_final_nulivoro' || airBossDone)
  );
  const hasActive = npcQuests.some((qp) => qp.status === 'active');

  if (hasReady || hasAvailable || hasActive) {
    const symbol = hasReady ? '?' : hasAvailable ? '!' : '?';
    const color = hasReady ? '#4ade80' : hasAvailable ? '#facc15' : '#38bdf8';
    ctx.font = '800 16px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#000';
    ctx.fillText(symbol, pos.x + 1, badgeY + 1);
    ctx.fillText(symbol, pos.x - 1, badgeY + 1);
    ctx.fillStyle = color;
    ctx.fillText(symbol, pos.x, badgeY);
  } else if (npc.role === 'merchant') {
    ctx.font = '700 13px "Inter", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fbbf24';
    ctx.fillText('🪙', pos.x, badgeY);
  }

  drawNameplate(ctx, pos.x, pos.y - 40, npc.name, '#fde047');
}

function drawChest(
  ctx: CanvasRenderingContext2D,
  chest: ChestEntity,
  state: RenderContextState,
  viewW: number,
  viewH: number
): void {
  const pos = worldToScreen(chest.x, chest.y, state.camX, state.camY, viewW, viewH);

  if (chest.opened) {
    // Opened chests stay on the map as clearly looted, dimmed, non-interactive scenery
    drawGroundedShadow(ctx, pos.x, pos.y + 2, 13, 6, 0.14, 0.22);
    const sprite = getChestSprite(chest.tier, true);
    ctx.save();
    ctx.globalAlpha = 0.48;
    ctx.drawImage(sprite, Math.round(pos.x - sprite.width / 2), Math.round(pos.y - 30 + 3));
    ctx.restore();

    ctx.save();
    ctx.font = '600 9.5px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.fillText('✓ Aberto', Math.round(pos.x) + 1, Math.round(pos.y - 23) + 1);
    ctx.fillStyle = 'rgba(148, 163, 184, 0.75)';
    ctx.fillText('✓ Aberto', Math.round(pos.x), Math.round(pos.y - 23));
    ctx.restore();
    return;
  }

  const isSelected = state.selectedTarget?.kind === 'chest' && state.selectedTarget.id === chest.id;
  const isHovered = state.hoveredTarget?.kind === 'chest' && state.hoveredTarget.id === chest.id;

  if (isSelected || isHovered) {
    drawSelectionRing(ctx, pos.x, pos.y + 2, 18, 9, '#f59e0b', Math.sin(state.time * 6) * 1.5);
  }

  drawGroundedShadow(ctx, pos.x, pos.y + 2, 14, 6.5, 0.28, 0.42);

  const sprite = getChestSprite(chest.tier, false);
  // Chest base ends at y=30 inside the 36px canvas
  ctx.drawImage(sprite, Math.round(pos.x - sprite.width / 2), Math.round(pos.y - 30 + 3));

  const sparkle = Math.sin(state.time * 5 + chest.x) > 0.3;
  if (sparkle) {
    ctx.fillStyle = chest.tier === 'runic' ? '#67e8f9' : '#fef08a';
    ctx.fillRect(Math.round(pos.x - 10), Math.round(pos.y - 18), 3, 3);
    ctx.fillRect(Math.round(pos.x + 8), Math.round(pos.y - 12), 3, 3);
  }

  drawNameplate(ctx, pos.x, pos.y - 26, chest.name, '#fbbf24');
}

function drawFloorDrop(
  ctx: CanvasRenderingContext2D,
  drop: FloorDrop,
  state: RenderContextState,
  viewW: number,
  viewH: number
): void {
  const pos = worldToScreen(drop.x, drop.y, state.camX, state.camY, viewW, viewH);
  const isSelected = state.selectedTarget?.kind === 'drop' && state.selectedTarget.id === drop.uid;
  const isHovered = state.hoveredTarget?.kind === 'drop' && state.hoveredTarget.id === drop.uid;

  // Classic despawn warning blink during the final 10 seconds before disappearing
  let dropAlpha = 1;
  if (!drop.isInitial && drop.maxAge !== undefined) {
    const remaining = drop.maxAge - (drop.age ?? 0);
    if (remaining <= 10) {
      const freq = remaining <= 4 ? 14 : 7;
      dropAlpha = Math.sin(state.time * freq) > -0.25 ? 1 : 0.25;
    }
  }

  ctx.save();
  ctx.globalAlpha = dropAlpha;

  if (isSelected || isHovered) {
    drawSelectionRing(ctx, pos.x, pos.y + 1, 14, 7, '#4ade80', Math.sin(state.time * 7) * 1.5);
  }

  // Subtle vertical loot beacon
  const beamGrad = ctx.createLinearGradient(pos.x, pos.y - 34, pos.x, pos.y);
  beamGrad.addColorStop(0, 'rgba(255,255,255,0)');
  beamGrad.addColorStop(1, `${drop.color}55`);
  ctx.fillStyle = beamGrad;
  ctx.fillRect(pos.x - 4, pos.y - 34, 8, 34);

  const bob = Math.sin(state.time * 4 + drop.bobOffset) * 3;
  const dropItem = drop.itemId ? ITEMS[drop.itemId] : undefined;
  const spriteImg = dropItem?.spriteUrl ? getFloorItemSpriteImage(dropItem.spriteUrl) : null;
  if (spriteImg) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(spriteImg, Math.round(pos.x - 13), Math.round(pos.y - 24 - bob), 26, 26);
    drawNameplate(ctx, pos.x, pos.y - 29 - bob, drop.label, drop.color);
    ctx.restore();
    return;
  }

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(Math.round(pos.x - 7), Math.round(pos.y - 13 - bob), 14, 14);
  ctx.fillStyle = drop.color;
  ctx.fillRect(Math.round(pos.x - 5), Math.round(pos.y - 11 - bob), 10, 10);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(Math.round(pos.x - 3), Math.round(pos.y - 9 - bob), 3, 3);

  drawNameplate(ctx, pos.x, pos.y - 22 - bob, drop.label, drop.color);
  ctx.restore();
}

function drawMonster(
  ctx: CanvasRenderingContext2D,
  monster: MonsterEntity,
  state: RenderContextState,
  viewW: number,
  viewH: number
): void {
  const def = MONSTERS[monster.defId];
  const pos = worldToScreen(monster.x, monster.y, state.camX, state.camY, viewW, viewH);
  const isDying = !monster.alive;
  const isSelected = !isDying && state.selectedTarget?.kind === 'monster' && state.selectedTarget.id === monster.uid;
  const isHovered = !isDying && state.hoveredTarget?.kind === 'monster' && state.hoveredTarget.id === monster.uid;

  if (isSelected || isHovered) {
    drawSelectionRing(
      ctx,
      pos.x,
      pos.y + 2,
      18 * def.scale,
      9 * def.scale,
      isSelected ? '#ef4444' : '#fb923c',
      Math.sin(state.time * 7) * 1.5
    );
  }

  const mConfig = getMonsterSpriteConfig(monster.defId);
  const isFlying = Boolean(mConfig?.isFlying || monster.defId === 'vesparco');
  const hoverBob = isFlying && !isDying ? 7 + Math.sin(state.time * 6 + monster.x) * 3.0 : 0;

  // Dramatic glowing aura ring beneath Guardian Bosses & Final Boss
  if (def.isBoss && !isDying) {
    const auraColor = monster.isPacified
      ? '#38bdf8'
      : monster.bossEnraged || monster.isAwakened
        ? '#ef4444'
        : def.isFinalBoss
          ? '#c084fc'
          : '#facc15';
    drawSelectionRing(
      ctx,
      pos.x,
      pos.y + 2,
      26 * def.scale,
      12 * def.scale,
      auraColor,
      Math.sin(state.time * (monster.bossEnraged ? 9 : monster.isPacified ? 2.2 : 4.5)) * 2.4
    );
  }

  // Use modular external monster spritesheet if configured for this species
  const desiredAnim: MonsterAnimName = isDying
    ? 'death'
    : (monster.attackAnimTimer ?? 0) > 0
      ? 'attack'
      : monster.hitFlash > 0.05
        ? 'hurt'
        : monster.isMoving
          ? 'walk'
          : 'idle';
  const mPack =
    getMonsterSpriteSheet(monster.defId, desiredAnim) ??
    (mConfig ? getMonsterSpriteSheet(monster.defId, 'idle') : null);

  let topOfSpriteY: number;

  if (mPack) {
    const { image, config, anim } = mPack;
    const drawW = Math.round(config.frameWidth * config.worldScale);
    const drawH = Math.round(config.frameHeight * config.worldScale);
    const shadowScale = isFlying && !isDying ? 0.78 - (hoverBob - 7) * 0.02 : 1;

    drawGroundedShadow(
      ctx,
      pos.x,
      pos.y + 2,
      16 * def.scale * shadowScale,
      7.2 * def.scale * shadowScale,
      isDying ? 0.16 : isFlying ? 0.22 : 0.3,
      isDying ? 0.18 : isFlying ? 0.2 : 0.44
    );

    let frameIdx = 0;
    if (desiredAnim === 'death') {
      const progress = Math.max(0, Math.min(0.999, 1 - (monster.deathAnimTimer ?? 0) / 0.65));
      frameIdx = Math.floor(progress * anim.frames);
    } else if (desiredAnim === 'attack') {
      const progress = Math.max(0, Math.min(0.999, 1 - (monster.attackAnimTimer ?? 0) / 0.42));
      frameIdx = Math.floor(progress * anim.frames);
    } else if (desiredAnim === 'hurt') {
      const progress = Math.max(0, Math.min(0.999, 1 - monster.hitFlash / 0.18));
      frameIdx = Math.floor(progress * anim.frames);
    } else {
      frameIdx = Math.floor(monster.animTime * anim.fps) % anim.frames;
    }

    const sx = frameIdx * config.frameWidth;
    const anchorDrawX = Math.round(config.anchorX * config.worldScale);
    const feetDrawY = Math.round(config.feetY * config.worldScale);

    ctx.save();
    if (monster.isPacified) ctx.globalAlpha = 0.62;
    ctx.translate(Math.round(pos.x), Math.round(pos.y + 2 - hoverBob));
    if (isFacingLeft(monster.facing)) ctx.scale(-1, 1);
    ctx.drawImage(
      image,
      sx,
      0,
      config.frameWidth,
      config.frameHeight,
      -anchorDrawX,
      -feetDrawY,
      drawW,
      drawH
    );
    ctx.restore();

    topOfSpriteY = pos.y + 2 - hoverBob - feetDrawY + Math.round(drawH * 0.12);
  } else {
    const frame = Math.floor(monster.animTime * 5) % 2;
    const sprite = getMonsterSprite(monster.defId, frame);
    const drawW = Math.round(sprite.width * def.scale);
    const drawH = Math.round(sprite.height * def.scale);

    // Flying creatures cast a softer, smaller shadow; ground creatures sit directly on a 2-layer contact shadow
    const shadowScale = isFlying ? 0.78 - (hoverBob - 7) * 0.02 : 1;
    drawGroundedShadow(
      ctx,
      pos.x,
      pos.y + 2,
      16 * def.scale * shadowScale,
      7.2 * def.scale * shadowScale,
      isFlying ? 0.22 : 0.3,
      isFlying ? 0.2 : 0.44
    );

    // Grounded monster paws/feet end at y=42 inside the 56px canvas (0.75 of sprite height)
    const drawOffsetY = isFlying ? -drawH + 10 : -Math.round(drawH * 0.75) + 3;

    ctx.save();
    ctx.translate(Math.round(pos.x), Math.round(pos.y - hoverBob));
    if (isFacingLeft(monster.facing)) ctx.scale(-1, 1);
    ctx.drawImage(sprite, -drawW / 2, drawOffsetY, drawW, drawH);
    ctx.restore();

    topOfSpriteY = pos.y - hoverBob + drawOffsetY + Math.round(drawH * 0.14);

    if (monster.hitFlash > 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.arc(pos.x, pos.y - 16 * def.scale - hoverBob, 14 * def.scale, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (isDying) return;

  if (monster.isPacified) {
    drawNameplate(ctx, pos.x, Math.round(topOfSpriteY - 8), `✨ ${def.name} (Superado)`, '#7dd3fc');
    return;
  }

  // Status badges
  if (monster.stunTimer > 0) {
    ctx.font = '700 12px "Inter", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fde047';
    ctx.fillText('💫', pos.x, topOfSpriteY - 10);
  } else if (monster.poisonTimer > 0) {
    ctx.font = '700 12px "Inter", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#4ade80';
    ctx.fillText('☠️', pos.x, topOfSpriteY - 10);
  }

  // Health bar above monster
  if (monster.hp < monster.maxHp || isSelected || isHovered) {
    const barW = 44;
    const barH = 5;
    const bx = Math.round(pos.x - barW / 2);
    const by = Math.round(topOfSpriteY - 6);
    ctx.fillStyle = 'rgba(0,0,0,0.8)';
    ctx.fillRect(bx - 1, by - 1, barW + 2, barH + 2);
    const ratio = Math.max(0, monster.hp / monster.maxHp);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(bx, by, Math.round(barW * ratio), barH);
    if (isHovered || isSelected || def.isBoss) {
      const displayLvl = monster.heroicLevel ?? monster.riftLevel ?? def.level;
      const prefix = def.isBoss
        ? monster.bossEnraged
          ? '💢👑 '
          : monster.isAwakened
            ? '🔥👑 '
            : '👑 '
        : monster.isAwakened
          ? '🔥 '
          : '';
      drawNameplate(
        ctx,
        pos.x,
        by - 4,
        `${prefix}${def.name} Nv.${displayLvl}`,
        monster.bossEnraged ? '#f87171' : def.isBoss ? '#fef08a' : '#fca5a5'
      );
    }
  }
}

function drawAmbientParticles(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewH: number,
  time: number,
  biome: MapDef['biome']
): void {
  ctx.save();
  if (biome === 'fire') {
    for (let i = 0; i < 24; i++) {
      const x = ((i * 181 + Math.sin(time * 0.9 + i) * 35 + time * 18) % (viewW + 40)) - 20;
      const rawY = viewH - ((i * 113 + time * (26 + (i % 5) * 6)) % (viewH + 40));
      const glow = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(time * 5 + i * 2.1));
      ctx.globalAlpha = glow;
      ctx.fillStyle = i % 3 === 0 ? '#fde047' : i % 2 === 0 ? '#f97316' : '#ef4444';
      const sz = i % 4 === 0 ? 4 : 3;
      ctx.fillRect(Math.round(x), Math.round(rawY), sz, sz);
    }
    ctx.restore();
    return;
  }
  if (biome === 'water') {
    for (let i = 0; i < 22; i++) {
      const x = ((i * 173 + Math.sin(time * 1.1 + i) * 30) % (viewW + 40)) - 20;
      const rawY = viewH - ((i * 97 + time * (18 + (i % 4) * 6)) % (viewH + 40));
      ctx.globalAlpha = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(time * 4 + i));
      ctx.fillStyle = i % 3 === 0 ? '#a5f3fc' : '#38bdf8';
      ctx.fillRect(Math.round(x), Math.round(rawY), 3, 3);
    }
    ctx.restore();
    return;
  }
  if (biome === 'ice') {
    for (let i = 0; i < 28; i++) {
      const x = ((i * 163 + Math.sin(time * 0.8 + i) * 45 + time * 14) % (viewW + 40)) - 20;
      const y = ((i * 107 + time * (24 + (i % 5) * 6)) % (viewH + 40)) - 20;
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = i % 3 === 0 ? '#ffffff' : '#bae6fd';
      ctx.fillRect(Math.round(x), Math.round(y), 3, 3);
    }
    ctx.restore();
    return;
  }
  if (biome === 'air') {
    for (let i = 0; i < 22; i++) {
      const x = ((i * 191 + time * (42 + (i % 4) * 10)) % (viewW + 40)) - 20;
      const y = ((i * 127 + Math.sin(time * 2.2 + i) * 24) % (viewH + 40)) - 20;
      ctx.globalAlpha = 0.45 + 0.4 * Math.sin(time * 4 + i);
      ctx.fillStyle = i % 2 === 0 ? '#fef08a' : '#e9d5ff';
      ctx.fillRect(Math.round(x), Math.round(y), 4, 2);
    }
    ctx.restore();
    return;
  }
  if (biome === 'rift') {
    for (let i = 0; i < 26; i++) {
      const x = ((i * 157 + Math.cos(time * 0.9 + i) * 50) % (viewW + 40)) - 20;
      const y = ((i * 139 + Math.sin(time * 1.1 + i) * 50) % (viewH + 40)) - 20;
      ctx.globalAlpha = 0.4 + 0.5 * (0.5 + 0.5 * Math.sin(time * 5 + i));
      ctx.fillStyle = ['#c084fc', '#38bdf8', '#fde047', '#f97316', '#4ade80'][i % 5];
      ctx.fillRect(Math.round(x), Math.round(y), 3, 3);
    }
    ctx.restore();
    return;
  }
  for (let i = 0; i < 18; i++) {
    const x = ((i * 197 + Math.sin(time * 0.4 + i) * 60 + time * 12) % (viewW + 40)) - 20;
    const y = ((i * 131 + Math.cos(time * 0.55 + i * 2) * 40) % (viewH + 40)) - 20;
    const glow = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(time * 3 + i * 1.7));
    ctx.globalAlpha = glow;
    ctx.fillStyle = i % 3 === 0 ? '#a7f3d0' : '#fef08a';
    ctx.fillRect(Math.round(x), Math.round(y), 3, 3);
  }
  ctx.restore();
}
