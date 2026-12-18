import { drawPixelRect } from './pixelSprites';

export function renderTitleBackdrop(
  canvas: HTMLCanvasElement,
  time: number
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const W = 320;
  const H = 180;
  if (canvas.width !== W || canvas.height !== H) {
    canvas.width = W;
    canvas.height = H;
  }
  ctx.imageSmoothingEnabled = false;

  // Deep dark shaft / corridor background
  drawPixelRect(ctx, 0, 0, W, H, '#060509');

  const pulse = 0.4 + Math.max(0, Math.sin(time * 2.4)) * 0.6;
  const doorCenterX = Math.round(W * 0.7);
  const doorY = 20;
  const doorW = 104;
  const doorH = 148;

  // Red emergency beacon glow radiating into the corridor & cabin interior
  const glow = ctx.createRadialGradient(doorCenterX, 58, 8, doorCenterX, 86, 155);
  glow.addColorStop(0, `rgba(220, 38, 38, ${(0.55 * pulse).toFixed(2)})`);
  glow.addColorStop(0.55, `rgba(153, 27, 27, ${(0.22 * pulse).toFixed(2)})`);
  glow.addColorStop(1, 'rgba(6, 5, 9, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // First-person Soviet olive-green & grey cabin walls perspective around the right focal doorway
  drawPixelRect(ctx, doorCenterX - 96, 8, 192, 164, '#1b211a');
  // Ribbed steel wall panels
  for (let wx = doorCenterX - 92; wx <= doorCenterX + 92; wx += 14) {
    drawPixelRect(ctx, wx, 8, 1, 164, '#273026');
  }
  // Cabin floor grate perspective
  drawPixelRect(ctx, 0, 164, W, 16, '#0d0e0f');
  drawPixelRect(ctx, 0, 164, W, 2, '#2d332d');

  // Elevator doorway frame
  drawPixelRect(ctx, doorCenterX - doorW / 2 - 6, doorY - 6, doorW + 12, doorH + 6, '#282e27');
  drawPixelRect(ctx, doorCenterX - doorW / 2, doorY, doorW, doorH, '#050408');

  // Dark corridor depth inside doorway gap
  const slitWidth = 22 + Math.sin(time * 0.9) * 3;
  drawPixelRect(ctx, doorCenterX - 18, doorY + 12, 36, 134, '#09070c');
  // Corridor ceiling lamp far away
  const lampOn = Math.sin(time * 13) > -0.65;
  if (lampOn) {
    drawPixelRect(ctx, doorCenterX - 6, doorY + 26, 12, 2, '#fde68a');
  }

  // Looming creature silhouette & glowing eyes in the corridor gap
  drawPixelRect(ctx, doorCenterX - 10, doorY + 42, 20, 62, '#120a0d');
  const eyeFlicker = Math.sin(time * 9) > -0.75 ? 1 : 0.2;
  if (eyeFlicker > 0.5) {
    drawPixelRect(ctx, doorCenterX - 5, doorY + 54, 3, 2, '#ef4444');
    drawPixelRect(ctx, doorCenterX + 2, doorY + 54, 3, 2, '#ef4444');
  }

  // Claws gripping the left door edge
  drawPixelRect(ctx, doorCenterX - slitWidth / 2 - 2, doorY + 86, 5, 2, '#a1a1aa');
  drawPixelRect(ctx, doorCenterX - slitWidth / 2 - 2, doorY + 91, 6, 2, '#a1a1aa');
  drawPixelRect(ctx, doorCenterX - slitWidth / 2 - 2, doorY + 96, 5, 2, '#a1a1aa');

  // Left & right sliding steel elevator doors (partially open)
  const leftDoorW = Math.round((doorW - slitWidth) / 2);
  const rightDoorW = doorW - slitWidth - leftDoorW;
  drawPixelRect(ctx, doorCenterX - doorW / 2, doorY, leftDoorW, doorH, '#313830');
  drawPixelRect(ctx, doorCenterX + doorW / 2 - rightDoorW, doorY, rightDoorW, doorH, '#313830');

  // Recessed panels & wire-mesh window slits
  drawPixelRect(ctx, doorCenterX - doorW / 2 + 4, doorY + 4, leftDoorW - 6, doorH - 8, '#232823');
  drawPixelRect(
    ctx,
    doorCenterX + doorW / 2 - rightDoorW + 2,
    doorY + 4,
    rightDoorW - 6,
    doorH - 8,
    '#232823'
  );
  if (leftDoorW > 18) {
    drawPixelRect(ctx, doorCenterX - doorW / 2 + 10, doorY + 18, 12, 30, '#0c0b10');
  }
  if (rightDoorW > 18) {
    drawPixelRect(ctx, doorCenterX + doorW / 2 - rightDoorW + 8, doorY + 18, 12, 30, '#0c0b10');
  }

  // Claw scratches across steel door
  drawPixelRect(ctx, doorCenterX - 28, doorY + 74, 16, 1, '#7f1d1d');
  drawPixelRect(ctx, doorCenterX - 26, doorY + 77, 18, 1, '#991b1b');
  drawPixelRect(ctx, doorCenterX - 24, doorY + 80, 14, 1, '#7f1d1d');

  // Emergency beacon & LED floor display ("20") above doorway
  drawPixelRect(ctx, doorCenterX - 18, doorY - 12, 36, 10, '#18181b');
  drawPixelRect(ctx, doorCenterX - 8, doorY - 10, 16, 6, '#dc2626');
  drawPixelRect(ctx, doorCenterX - 30, doorY - 11, 8, 7, pulse > 0.6 ? '#ef4444' : '#7f1d1d');

  // Right-wall button panel silhouette
  const panelX = doorCenterX + doorW / 2 + 10;
  drawPixelRect(ctx, panelX, doorY + 28, 22, 62, '#18161d');
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 2; col++) {
      drawPixelRect(
        ctx,
        panelX + 4 + col * 8,
        doorY + 34 + row * 9,
        5,
        5,
        row === 0 && col === 0 ? '#f59e0b' : '#3f3f46'
      );
    }
  }
}
