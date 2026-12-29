import type { FacingDir } from '../types/game';

export const TILE_W = 64;
export const TILE_H = 32;
export const HALF_W = TILE_W / 2;
export const HALF_H = TILE_H / 2;

export interface ScreenPoint {
  x: number;
  y: number;
}

export interface WorldPoint {
  x: number;
  y: number;
}

export function worldToScreen(
  wx: number,
  wy: number,
  camX: number,
  camY: number,
  viewW: number,
  viewH: number
): ScreenPoint {
  const isoX = (wx - wy) * HALF_W;
  const isoY = (wx + wy) * HALF_H;
  const camIsoX = (camX - camY) * HALF_W;
  const camIsoY = (camX + camY) * HALF_H;
  return {
    x: isoX - camIsoX + viewW / 2,
    y: isoY - camIsoY + viewH / 2,
  };
}

export function screenToWorld(
  sx: number,
  sy: number,
  camX: number,
  camY: number,
  viewW: number,
  viewH: number
): WorldPoint {
  const camIsoX = (camX - camY) * HALF_W;
  const camIsoY = (camX + camY) * HALF_H;
  const isoX = sx - viewW / 2 + camIsoX;
  const isoY = sy - viewH / 2 + camIsoY;

  const wx = (isoX / HALF_W + isoY / HALF_H) / 2;
  const wy = (isoY / HALF_H - isoX / HALF_W) / 2;
  return { x: wx, y: wy };
}

export function distance(ax: number, ay: number, bx: number, by: number): number {
  return Math.hypot(bx - ax, by - ay);
}

export function getFacing(dx: number, dy: number, fallback: FacingDir = 'se'): FacingDir {
  if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) return fallback;
  const screenDx = dx - dy;
  const screenDy = dx + dy;
  if (screenDx >= 0 && screenDy >= 0) return 'se';
  if (screenDx < 0 && screenDy >= 0) return 'sw';
  if (screenDx >= 0 && screenDy < 0) return 'ne';
  return 'nw';
}

export function isFacingLeft(facing: FacingDir): boolean {
  return facing === 'sw' || facing === 'nw';
}
