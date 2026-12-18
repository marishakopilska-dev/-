import { ItemType, LoreKind, MonsterType, SurvivorRole } from './types';

export function drawPixelRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export function drawSurvivorSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  role: SurvivorRole,
  facing: 1 | -1,
  walkCycle: number
): void {
  const px = Math.round(x);
  const py = Math.round(y);
  const step = Math.sin(walkCycle * 2.2) * 2;
  const isChild = role === 'child';

  ctx.save();
  ctx.translate(px, py);
  ctx.scale(facing, 1);

  drawPixelRect(ctx, -6, -2, 12, 2, 'rgba(0,0,0,0.5)');

  const palette: Record<SurvivorRole, { coat: string; accent: string; hat: string }> = {
    guard: { coat: '#1e3a5f', accent: '#60a5fa', hat: '#172554' },
    nurse: { coat: '#e2e8f0', accent: '#dc2626', hat: '#f8fafc' },
    engineer: { coat: '#78350f', accent: '#fbbf24', hat: '#f59e0b' },
    child: { coat: '#7f1d1d', accent: '#fca5a5', hat: '#451a03' },
    resident: { coat: '#475569', accent: '#94a3b8', hat: '#334155' },
  };

  const c = palette[role];
  const hScale = isChild ? 0.78 : 1;
  ctx.scale(1, hScale);

  drawPixelRect(ctx, -4, -9 + (step > 0 ? -1 : 0), 3, 9, '#1f2937');
  drawPixelRect(ctx, 1, -9 + (step < 0 ? -1 : 0), 3, 9, '#1f2937');

  drawPixelRect(ctx, -5, -21, 10, 12, c.coat);
  if (role === 'nurse') {
    drawPixelRect(ctx, -1, -18, 3, 1, '#dc2626');
    drawPixelRect(ctx, 0, -19, 1, 3, '#dc2626');
  } else if (role === 'guard') {
    drawPixelRect(ctx, 1, -19, 2, 2, '#facc15');
    drawPixelRect(ctx, 5, -17, 5, 2, '#4b5563');
  } else if (role === 'engineer') {
    drawPixelRect(ctx, -5, -16, 10, 2, '#f59e0b');
  }

  drawPixelRect(ctx, -4, -30, 8, 9, '#d8b49a');
  drawPixelRect(ctx, 1, -27, 2, 2, '#18181b');

  if (role === 'engineer') {
    drawPixelRect(ctx, -5, -33, 11, 4, '#f59e0b');
  } else if (role === 'guard') {
    drawPixelRect(ctx, -5, -33, 10, 3, '#172554');
    drawPixelRect(ctx, 3, -31, 4, 1, '#0f172a');
  } else if (role === 'nurse') {
    drawPixelRect(ctx, -4, -33, 8, 3, '#f8fafc');
    drawPixelRect(ctx, -1, -32, 2, 1, '#dc2626');
  } else {
    drawPixelRect(ctx, -4, -32, 8, 3, c.hat);
  }

  ctx.restore();
}

export function drawMonsterSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  type: MonsterType,
  facing: 1 | -1,
  walkCycle: number,
  hitFlash: boolean,
  windup: boolean,
  time: number,
  distorted = false
): void {
  const px = Math.round(x);
  const py = Math.round(y);
  const step = Math.sin(walkCycle * 2.8) * 3;

  ctx.save();
  ctx.translate(px, py);
  ctx.scale(facing, 1);

  if (type === 'neighbor') {
    // СОСЕД: calm coat resident until disguise breaks -> grotesque elongated limbs & hollow jaw
    drawPixelRect(ctx, -7, -2, 14, 2, 'rgba(0,0,0,0.6)');
    if (!distorted) {
      drawPixelRect(ctx, -4, -10, 3, 10, '#1e293b');
      drawPixelRect(ctx, 1, -10, 3, 10, '#1e293b');
      drawPixelRect(ctx, -6, -24, 12, 14, hitFlash ? '#ffffff' : '#3f4b41');
      drawPixelRect(ctx, -4, -34, 8, 9, '#c7a48a');
      drawPixelRect(ctx, -5, -37, 10, 4, '#27272a');
      // Uncanny wide pale grin
      drawPixelRect(ctx, -2, -28, 5, 1, '#f8fafc');
      drawPixelRect(ctx, -2, -31, 1, 2, '#09090b');
      drawPixelRect(ctx, 2, -31, 1, 2, '#09090b');
    } else {
      const coat = hitFlash ? '#ffffff' : windup ? '#7f1d1d' : '#2d3730';
      drawPixelRect(ctx, -5, -13 + step, 3, 13, '#18181b');
      drawPixelRect(ctx, 2, -13 - step, 3, 13, '#18181b');
      drawPixelRect(ctx, -7, -30, 14, 17, coat);
      // Unnaturally long hanging arms with claws
      drawPixelRect(ctx, -10, -28, 3, 21, '#9ca3af');
      drawPixelRect(ctx, 7, windup ? -34 : -28, 3, 22, '#9ca3af');
      // Stretched distorted head + wide gaping black mouth
      drawPixelRect(ctx, -4, -44, 8, 14, '#cbd5e1');
      drawPixelRect(ctx, -3, -38, 6, 7, '#09090b');
      drawPixelRect(ctx, -3, -42, 2, 2, '#ef4444');
      drawPixelRect(ctx, 1, -42, 2, 2, '#ef4444');
    }
  } else if (type === 'listener') {
    // СЛУШАТЕЛЬ: blind eyeless pale stalker with oversized twisted ear-flaps & crimson veins
    const shiver = Math.round(Math.sin(time * 22) * 1);
    drawPixelRect(ctx, -7, -2, 14, 2, 'rgba(0,0,0,0.6)');
    const flesh = hitFlash ? '#ffffff' : windup ? '#991b1b' : '#94a3b8';
    const stain = hitFlash ? '#fecaca' : '#7f1d1d';
    drawPixelRect(ctx, -4, -12 + step, 2, 12, '#64748b');
    drawPixelRect(ctx, 2, -12 - step, 2, 12, '#64748b');
    drawPixelRect(ctx, -6 + shiver, -30, 12, 18, flesh);
    drawPixelRect(ctx, -3 + shiver, -26, 5, 9, stain);
    // Outstretched hunting claws
    drawPixelRect(ctx, 6, windup ? -32 : -24, 8, 2, '#cbd5e1');
    drawPixelRect(ctx, -11, windup ? -30 : -24, 5, 2, '#cbd5e1');
    // Eyeless head + giant flared acoustic ear-folds
    drawPixelRect(ctx, -4 + shiver, -41, 8, 11, '#cbd5e1');
    drawPixelRect(ctx, -9 + shiver, -40, 5, 7, stain);
    drawPixelRect(ctx, 4 + shiver, -40, 5, 7, stain);
    // Gaping vertical mouth slit (no eyes!)
    drawPixelRect(ctx, -1 + shiver, -37, 2, 5, '#09090b');
  } else if (type === 'mimic') {
    // ПОДРАЖАТЕЛЬ: fractured figure mimicking survivor silhouette with cracked face
    const twitch = Math.sin(time * 26) > 0.2 ? 1 : -1;
    drawPixelRect(ctx, -7, -2, 14, 2, 'rgba(0,0,0,0.6)');
    const body = hitFlash ? '#ffffff' : windup ? '#991b1b' : '#2e2532';
    drawPixelRect(ctx, -4, -11 + step, 3, 11, '#18181b');
    drawPixelRect(ctx, 1, -11 - step, 3, 11, '#18181b');
    drawPixelRect(ctx, -6, -27, 12, 16, body);
    drawPixelRect(ctx, -4, -22, 8, 5, '#7f1d1d');
    // Tilted split mask-face
    drawPixelRect(ctx, -5 + twitch, -39, 10, 11, '#e2e8f0');
    drawPixelRect(ctx, 0 + twitch, -39, 1, 11, '#09090b');
    drawPixelRect(ctx, -3 + twitch, -35, 2, 2, '#ef4444');
    drawPixelRect(ctx, 2 + twitch, -34, 2, 2, '#ef4444');
  } else if (type === 'anomaly_passenger') {
    // ПАССАЖИР: uncanny motionless stowaway facing wall / staring blankly
    drawPixelRect(ctx, -6, -2, 12, 2, 'rgba(0,0,0,0.55)');
    drawPixelRect(ctx, -4, -11, 3, 11, '#111827');
    drawPixelRect(ctx, 1, -11, 3, 11, '#111827');
    drawPixelRect(ctx, -5, -27, 10, 16, hitFlash ? '#ffffff' : '#1e2028');
    drawPixelRect(ctx, -4, -37, 8, 10, '#121318');
    drawPixelRect(ctx, -2, -34, 1, 2, '#fef08a');
    drawPixelRect(ctx, 2, -34, 1, 2, '#fef08a');
  } else if (type === 'breaker') {
    drawPixelRect(ctx, -14, -3, 28, 3, 'rgba(0,0,0,0.7)');
    const hide = hitFlash ? '#ffffff' : windup ? '#7f1d1d' : '#261a1d';
    const muscle = hitFlash ? '#fca5a5' : '#4a252a';
    drawPixelRect(ctx, -10, -15 + (step > 0 ? -1 : 0), 7, 15, hide);
    drawPixelRect(ctx, 3, -15 + (step < 0 ? -1 : 0), 7, 15, hide);
    drawPixelRect(ctx, -14, -38, 28, 23, hide);
    drawPixelRect(ctx, -11, -35, 22, 16, muscle);
    drawPixelRect(ctx, -6, -32, 2, 8, '#ef4444');
    drawPixelRect(ctx, 3, -29, 3, 6, '#dc2626');
    const armY = windup ? -39 : -24;
    drawPixelRect(ctx, 10, armY, 8, 12, muscle);
    drawPixelRect(ctx, 12, armY + 9, 6, 5, '#52525b');
    drawPixelRect(ctx, -4, -44, 10, 7, hide);
    drawPixelRect(ctx, 2, -42, 3, 2, '#ff3b3b');
  } else {
    // WATCHER
    const flicker = Math.sin(time * 18) > 0.3 ? 1 : 0;
    drawPixelRect(ctx, -6, -2, 12, 2, 'rgba(0,0,0,0.55)');
    const voidCol = hitFlash ? '#e2e8f0' : '#09090d';
    drawPixelRect(ctx, -4, -45, 8, 44, voidCol);
    drawPixelRect(ctx, -6, -38, 12, 16, voidCol);
    drawPixelRect(ctx, -7 + flicker, -26, 2, 18, '#14141c');
    drawPixelRect(ctx, 5 - flicker, -28, 2, 20, '#14141c');
    drawPixelRect(ctx, -3, -40, 2, 2, '#f8fafc');
    drawPixelRect(ctx, 1, -40, 2, 2, '#f8fafc');
    drawPixelRect(ctx, -2, -40, 1, 1, '#ef4444');
    drawPixelRect(ctx, 2, -40, 1, 1, '#ef4444');
  }

  ctx.restore();
}

export function drawItemSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  type: ItemType,
  time: number
): void {
  const px = Math.round(x);
  const floatY = Math.round(y - 10 + Math.sin(time * 3.5 + x) * 1.5);
  drawPixelRect(ctx, px - 6, y - 2, 12, 2, 'rgba(0,0,0,0.45)');

  if (type === 'battery') {
    drawPixelRect(ctx, px - 5, floatY, 10, 10, '#1e293b');
    drawPixelRect(ctx, px - 3, floatY - 2, 2, 2, '#94a3b8');
    drawPixelRect(ctx, px + 1, floatY - 2, 2, 2, '#94a3b8');
    drawPixelRect(ctx, px - 4, floatY + 2, 8, 6, '#0ea5e9');
    drawPixelRect(ctx, px - 1, floatY + 3, 2, 4, '#e0f2fe');
  } else if (type === 'medkit') {
    drawPixelRect(ctx, px - 6, floatY + 1, 12, 9, '#f1f5f9');
    drawPixelRect(ctx, px - 2, floatY - 1, 4, 2, '#64748b');
    drawPixelRect(ctx, px - 3, floatY + 4, 6, 2, '#dc2626');
    drawPixelRect(ctx, px - 1, floatY + 2, 2, 6, '#dc2626');
  } else if (type === 'fuse') {
    // Soviet brass-capped glass fuse
    drawPixelRect(ctx, px - 5, floatY + 3, 10, 6, '#fbbf24');
    drawPixelRect(ctx, px - 3, floatY + 4, 6, 4, '#e0f2fe');
    drawPixelRect(ctx, px - 2, floatY + 5, 4, 2, '#f59e0b');
    drawPixelRect(ctx, px - 6, floatY + 4, 2, 4, '#b45309');
    drawPixelRect(ctx, px + 4, floatY + 4, 2, 4, '#b45309');
  } else {
    drawPixelRect(ctx, px - 6, floatY + 2, 12, 8, '#78350f');
    drawPixelRect(ctx, px - 5, floatY + 3, 10, 6, '#b45309');
    drawPixelRect(ctx, px - 2, floatY + 1, 4, 2, '#d97706');
    drawPixelRect(ctx, px - 4, floatY + 5, 8, 2, '#94a3b8');
  }
}

export function drawLoreSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  kind: LoreKind
): void {
  const px = Math.round(x);
  const py = Math.round(y);
  drawPixelRect(ctx, px - 6, py - 1, 12, 2, 'rgba(0,0,0,0.45)');

  if (kind === 'phone') {
    drawPixelRect(ctx, px - 6, py - 13, 12, 11, '#1f2937');
    drawPixelRect(ctx, px - 7, py - 16, 14, 3, '#111827');
    drawPixelRect(ctx, px - 3, py - 9, 6, 6, '#e2e8f0');
    drawPixelRect(ctx, px - 1, py - 7, 2, 2, '#dc2626');
  } else if (kind === 'cassette') {
    drawPixelRect(ctx, px - 7, py - 10, 14, 9, '#27272a');
    drawPixelRect(ctx, px - 5, py - 9, 10, 4, '#d97706');
    drawPixelRect(ctx, px - 4, py - 7, 2, 2, '#f8fafc');
    drawPixelRect(ctx, px + 2, py - 7, 2, 2, '#f8fafc');
  } else if (kind === 'diary') {
    drawPixelRect(ctx, px - 6, py - 12, 12, 11, '#7c2d12');
    drawPixelRect(ctx, px - 5, py - 11, 10, 9, '#9a3412');
    drawPixelRect(ctx, px - 2, py - 9, 5, 2, '#fef3c7');
  } else if (kind === 'photo') {
    drawPixelRect(ctx, px - 6, py - 11, 12, 10, '#e5e7eb');
    drawPixelRect(ctx, px - 5, py - 10, 10, 7, '#374151');
    drawPixelRect(ctx, px - 2, py - 8, 4, 4, '#9ca3af');
  } else if (kind === 'document') {
    drawPixelRect(ctx, px - 6, py - 12, 12, 11, '#a16207');
    drawPixelRect(ctx, px - 5, py - 11, 10, 9, '#ca8a04');
    drawPixelRect(ctx, px - 3, py - 8, 6, 3, '#dc2626');
  } else {
    drawPixelRect(ctx, px - 5, py - 11, 10, 10, '#fef3c7');
    drawPixelRect(ctx, px - 3, py - 9, 6, 1, '#52525b');
    drawPixelRect(ctx, px - 3, py - 7, 6, 1, '#52525b');
    drawPixelRect(ctx, px - 3, py - 5, 4, 1, '#78350f');
  }
}
