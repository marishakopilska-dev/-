import * as THREE from 'three';
import {
  drawItemSprite,
  drawLoreSprite,
  drawMonsterSprite,
  drawSurvivorSprite,
} from './pixelSprites';
import {
  ChapterId,
  FloorInteractableKind,
  FloorObstacle,
  ItemType,
  LoreKind,
  MonsterType,
  SurvivorRole,
} from './types';

function makePixelCanvasTexture(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  draw(ctx, width, height);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export function createCabinWallTexture(): THREE.CanvasTexture {
  return makePixelCanvasTexture(64, 64, (ctx, w, h) => {
    ctx.fillStyle = '#333d31';
    ctx.fillRect(0, 0, w, 40);
    ctx.fillStyle = '#2d3134';
    ctx.fillRect(0, 40, w, 24);
    ctx.fillStyle = '#1b1d1f';
    ctx.fillRect(0, 39, w, 2);

    for (let x = 0; x < w; x += 16) {
      ctx.fillStyle = '#212720';
      ctx.fillRect(x, 0, 2, h);
      ctx.fillStyle = '#424d40';
      ctx.fillRect(x + 2, 0, 1, 39);
      ctx.fillStyle = '#484d52';
      ctx.fillRect(x + 2, 41, 1, 23);

      ctx.fillStyle = '#5a6358';
      ctx.fillRect(x + 4, 4, 2, 2);
      ctx.fillRect(x + 12, 4, 2, 2);
      ctx.fillRect(x + 4, h - 8, 2, 2);
      ctx.fillRect(x + 12, h - 8, 2, 2);
    }

    for (let i = 0; i < 42; i++) {
      const rx = (i * 17 + 5) % w;
      const ry = (i * 23 + 3) % h;
      ctx.fillStyle = i % 4 === 0 ? '#4d2b1f' : i % 3 === 0 ? '#232822' : '#4a5248';
      ctx.fillRect(rx, ry, i % 5 === 0 ? 4 : 2, 2);
    }

    ctx.fillStyle = '#17191b';
    ctx.fillRect(0, h - 7, w, 7);
    for (let x = 0; x < w; x += 8) {
      ctx.fillStyle = x % 16 === 0 ? '#78350f' : '#262626';
      ctx.fillRect(x, h - 6, 4, 2);
    }
  });
}

export function createCabinFloorTexture(): THREE.CanvasTexture {
  return makePixelCanvasTexture(
    32,
    32,
    (ctx, w, h) => {
      ctx.fillStyle = '#1e2022';
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 4) {
        for (let x = 0; x < w; x += 4) {
          ctx.fillStyle = (x + y) % 8 === 0 ? '#2d3136' : '#17181a';
          ctx.fillRect(x, y, 2, 2);
        }
      }
      ctx.fillStyle = '#3b2c24';
      ctx.fillRect(6, 10, 4, 3);
      ctx.fillRect(20, 22, 5, 2);
    },
    3,
    3
  );
}

export function createPlaqueTexture(kind: 'weight' | 'rules'): THREE.CanvasTexture {
  return makePixelCanvasTexture(128, 80, (ctx, w, h) => {
    ctx.fillStyle = kind === 'weight' ? '#3f1d1d' : '#1e242b';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#9ca3af';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, w - 4, h - 4);
    ctx.textAlign = 'center';
    ctx.fillStyle = kind === 'weight' ? '#fef08a' : '#e2e8f0';
    ctx.font = 'bold 15px monospace';
    if (kind === 'weight') {
      ctx.fillText('ГРУЗ 500 КГ', w / 2, 26);
      ctx.fillStyle = '#fca5a5';
      ctx.font = 'bold 13px monospace';
      ctx.fillText('ДОМ №17 · ШАХТА 2', w / 2, 48);
      ctx.fillText('1978 ГОД', w / 2, 66);
    } else {
      ctx.fillText('ЗАПРЕТ', w / 2, 24);
      ctx.fillStyle = '#fca5a5';
      ctx.font = 'bold 12px monospace';
      ctx.fillText('НА 13-М ЭТАЖЕ', w / 2, 46);
      ctx.fillText('НЕ ОТКРЫВАТЬ!', w / 2, 64);
    }
  });
}

export function createFuseBoxTexture(blown: boolean): THREE.CanvasTexture {
  return makePixelCanvasTexture(48, 64, (ctx, w, h) => {
    ctx.fillStyle = '#272b2f';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#525860';
    ctx.lineWidth = 2;
    ctx.strokeRect(2, 2, w - 4, h - 4);
    // Fuse slots
    ctx.fillStyle = '#111315';
    ctx.fillRect(8, 12, w - 16, 28);
    ctx.fillStyle = blown ? '#dc2626' : '#f59e0b';
    ctx.fillRect(12, 18, 8, 14);
    ctx.fillRect(28, 18, 8, 14);
    // Status lamp
    ctx.fillStyle = blown ? '#ef4444' : '#22c55e';
    ctx.fillRect(18, 46, 12, 6);
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 7px monospace';
    ctx.fillText('ЩИТОК', 11, 10);
  });
}

export function createLightSwitchTexture(on: boolean): THREE.CanvasTexture {
  return makePixelCanvasTexture(32, 32, (ctx, w, h) => {
    ctx.fillStyle = '#1f2326';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#64748b';
    ctx.strokeRect(2, 2, w - 4, h - 4);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(10, 8, 12, 16);
    ctx.fillStyle = on ? '#fbbf24' : '#475569';
    ctx.fillRect(12, on ? 9 : 16, 8, 6);
  });
}

export function createRadioTexture(on: boolean, channel: number): THREE.CanvasTexture {
  return makePixelCanvasTexture(48, 36, (ctx, w, h) => {
    ctx.fillStyle = '#3b2419';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1c1917';
    ctx.fillRect(4, 4, w - 8, 14);
    // Speaker grille
    for (let x = 6; x < w - 6; x += 3) {
      ctx.fillStyle = '#44403c';
      ctx.fillRect(x, 6, 1, 10);
    }
    // Illuminated dial
    ctx.fillStyle = on ? '#f59e0b' : '#1e293b';
    ctx.fillRect(6, 21, w - 12, 9);
    ctx.fillStyle = on ? '#dc2626' : '#64748b';
    ctx.fillRect(8 + channel * 8, 22, 2, 7);
  });
}

export function createCrtMonitorTexture(glitch: boolean): THREE.CanvasTexture {
  return makePixelCanvasTexture(48, 36, (ctx, w, h) => {
    ctx.fillStyle = '#1e2428';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = glitch ? '#1e0b0d' : '#051b14';
    ctx.fillRect(4, 4, w - 8, h - 8);
    if (glitch) {
      // Uncanny back-view silhouette inside empty cabin!
      ctx.fillStyle = '#fca5a5';
      ctx.fillRect(19, 10, 10, 10);
      ctx.fillRect(15, 20, 18, 12);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(6, 8, 10, 2);
      ctx.fillRect(30, 14, 12, 2);
    } else {
      ctx.fillStyle = '#10b981';
      ctx.fillRect(8, 8, 14, 2);
      ctx.fillRect(8, 14, 22, 1);
      ctx.fillRect(8, 20, 18, 1);
    }
  });
}

export function createFloorInteractableTexture(
  kind: FloorInteractableKind,
  resolved: boolean
): THREE.CanvasTexture {
  return makePixelCanvasTexture(48, 64, (ctx, w, h) => {
    if (kind === 'locked_door') {
      ctx.fillStyle = resolved ? '#1e293b' : '#33221d';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 3;
      ctx.strokeRect(2, 2, w - 4, h - 4);
      ctx.fillStyle = resolved ? '#22c55e' : '#ef4444';
      ctx.fillRect(18, 26, 12, 14);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(21, 21, 6, 5);
    } else if (kind === 'cabinet') {
      ctx.fillStyle = '#2c3237';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#4b5563';
      ctx.strokeRect(2, 2, w - 4, h - 4);
      ctx.fillStyle = '#181a1d';
      ctx.fillRect(6, 8, w - 12, 20);
      ctx.fillRect(6, 34, w - 12, 22);
      ctx.fillStyle = resolved ? '#475569' : '#f59e0b';
      ctx.fillRect(w - 12, 16, 4, 3);
      ctx.fillRect(w - 12, 42, 4, 3);
    } else if (kind === 'altar_13') {
      ctx.fillStyle = '#1c1216';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = resolved ? '#10b981' : '#dc2626';
      ctx.fillRect(8, 12, w - 16, 18);
      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 10px monospace';
      ctx.fillText('1989', 12, 46);
    } else {
      // breaker_box
      ctx.fillStyle = '#25292e';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#525860';
      ctx.lineWidth = 2;
      ctx.strokeRect(2, 2, w - 4, h - 4);
      ctx.fillStyle = resolved ? '#22c55e' : '#ef4444';
      ctx.fillRect(14, 14, 20, 12);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(20, 32, 8, 16);
    }
  });
}

export function createObstacleTexture(kind: FloorObstacle['kind']): THREE.CanvasTexture {
  return makePixelCanvasTexture(32, 32, (ctx, w, h) => {
    if (kind === 'gurney') {
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(2, 4, w - 4, 10);
      ctx.fillStyle = '#7f1d1d';
      ctx.fillRect(8, 6, 8, 5);
    } else if (kind === 'rack') {
      ctx.fillStyle = '#15181e';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(6, 6, 3, 2);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(14, 12, 3, 2);
    } else {
      ctx.fillStyle = '#3b2820';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#1f140f';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, w - 2, h - 2);
      ctx.fillStyle = '#5c4033';
      ctx.fillRect(4, 12, w - 8, 4);
    }
  });
}

export function createMirrorTexture(hasShadow: boolean): THREE.CanvasTexture {
  return makePixelCanvasTexture(48, 64, (ctx, w, h) => {
    ctx.fillStyle = '#26292c';
    ctx.fillRect(0, 0, w, h);
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#4d585c');
    grad.addColorStop(0.5, '#353e42');
    grad.addColorStop(1, '#252b2e');
    ctx.fillStyle = grad;
    ctx.fillRect(3, 3, w - 6, h - 6);
    ctx.fillStyle = 'rgba(226, 232, 240, 0.14)';
    for (let i = 0; i < 20; i++) ctx.fillRect(8 + i, 10 + i * 2, 8, 2);
    ctx.fillStyle = '#0f1314';
    ctx.fillRect(32, 10, 1, 14);
    ctx.fillRect(33, 24, 2, 10);

    if (hasShadow) {
      ctx.fillStyle = '#09090d';
      ctx.fillRect(16, 16, 16, 40);
      ctx.fillRect(19, 8, 10, 9);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(21, 11, 2, 2);
      ctx.fillRect(26, 11, 2, 2);
    }
  });
}

export function createInnerGrilleTexture(): THREE.CanvasTexture {
  return makePixelCanvasTexture(48, 96, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#272a2e';
    ctx.fillRect(0, 0, w, 4);
    ctx.fillRect(0, h - 4, w, 4);
    for (let x = 2; x < w; x += 8) {
      ctx.fillStyle = '#3f454c';
      ctx.fillRect(x, 4, 2, h - 8);
      ctx.fillStyle = '#1f2326';
      ctx.fillRect(x + 2, 4, 1, h - 8);
    }
    for (let y = 14; y < h - 10; y += 22) {
      ctx.fillStyle = '#525860';
      ctx.fillRect(0, y, w, 2);
    }
  });
}

export function createDoorLeafTexture(scratches: number): THREE.CanvasTexture {
  return makePixelCanvasTexture(48, 96, (ctx, w, h) => {
    ctx.fillStyle = '#353d34';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#262b26';
    ctx.fillRect(3, 3, w - 6, h - 6);
    ctx.fillStyle = '#4b524a';
    ctx.fillRect(0, 0, w, 2);
    ctx.fillRect(0, h - 2, w, 2);
    ctx.clearRect(10, 14, w - 20, 26);
    ctx.fillStyle = '#525866';
    for (let gx = 14; gx < w - 12; gx += 5) ctx.fillRect(gx, 14, 1, 26);
    for (let gy = 18; gy < 40; gy += 6) ctx.fillRect(10, gy, w - 20, 1);

    ctx.fillStyle = '#4d2b1f';
    ctx.fillRect(6, 78, 9, 4);
    for (let i = 0; i < scratches; i++) {
      const sy = 44 + ((i * 11) % 42);
      const sx = 6 + ((i * 7) % 20);
      ctx.fillStyle = '#991b1b';
      ctx.fillRect(sx, sy, 18, 1);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(sx + 1, sy + 1, 16, 1);
    }
  });
}

export function createCorridorWallTexture(
  hasBlood: boolean,
  chapter: ChapterId = 1
): THREE.CanvasTexture {
  return makePixelCanvasTexture(
    64,
    64,
    (ctx, w, h) => {
      if (chapter === 1) {
        ctx.fillStyle = '#292924';
        ctx.fillRect(0, 0, w, 34);
        ctx.fillStyle = '#181a17';
        ctx.fillRect(0, 34, w, 2);
        ctx.fillStyle = '#1f2d24';
        ctx.fillRect(0, 36, w, 28);
      } else if (chapter === 2) {
        ctx.fillStyle = '#22262b';
        ctx.fillRect(0, 0, w, h);
        for (let y = 0; y < h; y += 16) {
          ctx.fillStyle = '#16191d';
          ctx.fillRect(0, y, w, 1);
          for (let x = y % 32 === 0 ? 0 : 8; x < w; x += 16) ctx.fillRect(x, y, 1, 16);
        }
        ctx.fillStyle = '#5c4d26';
        ctx.fillRect(0, 28, w, 3);
      } else if (chapter === 3) {
        ctx.fillStyle = '#2f3532';
        ctx.fillRect(0, 0, w, 30);
        ctx.fillStyle = '#1b3a3a';
        ctx.fillRect(0, 30, w, 34);
        ctx.fillStyle = '#132828';
        for (let y = 30; y < h; y += 8) ctx.fillRect(0, y, w, 1);
        for (let x = 0; x < w; x += 8) ctx.fillRect(x, 30, 1, 34);
      } else if (chapter === 4) {
        ctx.fillStyle = '#24272b';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#191b1e';
        ctx.fillRect(0, 0, 6, h);
        ctx.fillRect(32, 0, 6, h);
        ctx.fillStyle = '#78350f';
        for (let x = 0; x < w; x += 8) ctx.fillRect(x, h - 10, 4, 4);
      } else {
        ctx.fillStyle = '#171b22';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#262d38';
        ctx.fillRect(2, 2, 28, h - 4);
        ctx.fillRect(34, 2, 28, h - 4);
        ctx.fillStyle = '#7f1d1d';
        ctx.fillRect(0, 32, w, 3);
      }

      for (let i = 0; i < 26; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(12,12,14,0.45)' : 'rgba(42,38,32,0.3)';
        ctx.fillRect((i * 19) % w, (i * 13) % h, 3, 3);
      }

      if (hasBlood) {
        ctx.fillStyle = '#681016';
        ctx.fillRect(14, 28, 10, 5);
        ctx.fillRect(18, 33, 3, 14);
        ctx.fillRect(42, 40, 6, 4);
      }
    },
    6,
    1
  );
}

export function createCorridorFloorTexture(chapter: ChapterId = 1): THREE.CanvasTexture {
  return makePixelCanvasTexture(
    32,
    32,
    (ctx, w, h) => {
      if (chapter === 2) {
        ctx.fillStyle = '#1c1e22';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#272a30';
        ctx.fillRect(0, 0, 15, 15);
        ctx.fillRect(16, 16, 15, 15);
        ctx.fillStyle = '#a16207';
        ctx.fillRect(0, 0, 3, h);
      } else if (chapter === 3) {
        ctx.fillStyle = '#1b2625';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#253533';
        ctx.fillRect(0, 0, 15, 15);
        ctx.fillRect(16, 16, 15, 15);
      } else if (chapter === 4 || chapter === 5) {
        ctx.fillStyle = '#14171c';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#21262e';
        ctx.fillRect(1, 1, 14, 30);
        ctx.fillRect(17, 1, 14, 30);
      } else {
        ctx.fillStyle = '#19171c';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#221f26';
        ctx.fillRect(0, 0, 15, 15);
        ctx.fillRect(16, 16, 15, 15);
      }
    },
    2,
    14
  );
}

export function createShaftTexture(): THREE.CanvasTexture {
  return makePixelCanvasTexture(
    32,
    64,
    (ctx, w, h) => {
      ctx.fillStyle = '#0c0b0f';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#1b1922';
      ctx.fillRect(0, 0, w, 6);
      ctx.fillRect(0, 32, w, 4);
      ctx.fillStyle = '#2b2833';
      ctx.fillRect(4, 0, 3, h);
      ctx.fillRect(w - 7, 0, 3, h);
    },
    2,
    6
  );
}

export function createApartmentDoorTexture(label: string): THREE.CanvasTexture {
  return makePixelCanvasTexture(32, 64, (ctx, w, h) => {
    ctx.fillStyle = '#120f12';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#33241f';
    ctx.fillRect(3, 3, w - 6, h - 3);
    ctx.fillStyle = '#47332b';
    ctx.fillRect(6, 7, w - 12, 20);
    ctx.fillRect(6, 32, w - 12, 24);
    ctx.fillStyle = '#d4d4d8';
    ctx.fillRect(w - 7, 32, 3, 2);
    ctx.font = 'bold 7px monospace';
    ctx.fillText(label, 9, 19);
  });
}

export function createMetroCarTexture(): THREE.CanvasTexture {
  return makePixelCanvasTexture(128, 64, (ctx, w, h) => {
    ctx.fillStyle = '#1d3b54';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#15293b';
    ctx.fillRect(0, 0, w, 8);
    ctx.fillRect(0, h - 10, w, 10);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, 30, w, 4);
    for (let x = 8; x < w - 12; x += 26) {
      ctx.fillStyle = '#0a0e14';
      ctx.fillRect(x, 12, 16, 15);
      ctx.fillStyle = '#244866';
      ctx.fillRect(x + 2, 14, 12, 2);
    }
    ctx.fillStyle = '#122433';
    ctx.fillRect(54, 10, 20, h - 20);
  });
}

export function createServerRackTexture(): THREE.CanvasTexture {
  return makePixelCanvasTexture(48, 96, (ctx, w, h) => {
    ctx.fillStyle = '#15181e';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#334155';
    ctx.strokeRect(2, 2, w - 4, h - 4);
    for (let y = 8; y < h - 8; y += 10) {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(6, y, w - 12, 7);
      ctx.fillStyle = y % 20 === 8 ? '#22c55e' : '#ef4444';
      ctx.fillRect(9, y + 2, 3, 2);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(15, y + 2, 2, 2);
    }
  });
}

export function createExitGateTexture(): THREE.CanvasTexture {
  return makePixelCanvasTexture(64, 64, (ctx, w, h) => {
    ctx.fillStyle = '#0b1e23';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(4, 12, w - 8, h - 12);
    ctx.fillStyle = '#064e3b';
    ctx.fillRect(10, 20, w - 20, 20);
    ctx.fillStyle = '#34d399';
    ctx.fillRect(14, 24, 18, 3);
    ctx.fillRect(14, 30, 26, 2);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(42, 24, 8, 8);
    ctx.fillStyle = '#065f46';
    ctx.fillRect(10, 2, w - 20, 10);
    ctx.fillStyle = '#d1fae5';
    ctx.font = 'bold 8px monospace';
    ctx.fillText('ЯДРО-0', 16, 10);
  });
}

export function createButtonTexture(
  text: string,
  state:
    | 'normal'
    | 'current'
    | 'target'
    | 'hovered'
    | 'pressed'
    | 'danger'
    | 'exit'
    | 'locked'
    | 'broken'
): THREE.CanvasTexture {
  return makePixelCanvasTexture(48, 48, (ctx, w, h) => {
    ctx.fillStyle = '#17191a';
    ctx.fillRect(0, 0, w, h);

    const ringColor =
      state === 'pressed'
        ? '#facc15'
        : state === 'hovered'
        ? '#fde68a'
        : state === 'target'
        ? '#ef4444'
        : state === 'current'
        ? '#f59e0b'
        : state === 'exit'
        ? '#10b981'
        : state === 'danger'
        ? '#b91c1c'
        : state === 'broken'
        ? '#7f1d1d'
        : state === 'locked'
        ? '#27272a'
        : '#525860';

    ctx.fillStyle = ringColor;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 21, 0, Math.PI * 2);
    ctx.fill();

    const innerBg =
      state === 'pressed'
        ? '#f59e0b'
        : state === 'hovered'
        ? '#3f444a'
        : state === 'target'
        ? '#7f1d1d'
        : state === 'current'
        ? '#78350f'
        : state === 'danger'
        ? '#450a0a'
        : state === 'exit'
        ? '#064e3b'
        : state === 'locked'
        ? '#121316'
        : state === 'broken'
        ? '#280a0a'
        : '#242729';

    ctx.fillStyle = innerBg;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 17, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(15, 11, 18, 2);

    ctx.fillStyle =
      state === 'pressed'
        ? '#09090b'
        : state === 'locked'
        ? '#52525b'
        : state === 'broken'
        ? '#ef4444'
        : '#f4efe6';
    ctx.font = text.length > 2 ? 'bold 11px monospace' : 'bold 17px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, h / 2 + 1);
  });
}

export function createSpriteTextureFromPixelArt(
  drawFn: (ctx: CanvasRenderingContext2D) => void,
  w = 64,
  h = 64
): THREE.CanvasTexture {
  return makePixelCanvasTexture(w, h, (ctx) => {
    ctx.clearRect(0, 0, w, h);
    drawFn(ctx);
  });
}

export function createMonsterSpriteTexture(
  type: MonsterType,
  windup: boolean,
  hitFlash: boolean,
  stepPhase: number,
  distorted = false
): THREE.CanvasTexture {
  return createSpriteTextureFromPixelArt((ctx) => {
    drawMonsterSprite(ctx, 32, 62, type, 1, stepPhase, hitFlash, windup, stepPhase, distorted);
  }, 64, 64);
}

export function createSurvivorSpriteTexture(
  role: SurvivorRole,
  stepPhase: number
): THREE.CanvasTexture {
  return createSpriteTextureFromPixelArt((ctx) => {
    drawSurvivorSprite(ctx, 32, 62, role, 1, stepPhase);
  }, 64, 64);
}

export function createItemSpriteTexture(type: ItemType): THREE.CanvasTexture {
  return createSpriteTextureFromPixelArt((ctx) => {
    drawItemSprite(ctx, 16, 26, type, 0);
  }, 32, 32);
}

export function createLoreSpriteTexture(kind: LoreKind): THREE.CanvasTexture {
  return createSpriteTextureFromPixelArt((ctx) => {
    drawLoreSprite(ctx, 16, 26, kind);
  }, 32, 32);
}

export function createLedDisplayTexture(
  displayText: string,
  jammed: boolean,
  moving: boolean
): THREE.CanvasTexture {
  return makePixelCanvasTexture(72, 30, (ctx, w, h) => {
    ctx.fillStyle = '#181a1b';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#09090b';
    ctx.fillRect(3, 3, w - 6, h - 6);
    ctx.strokeStyle = '#525860';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, w - 2, h - 2);

    ctx.fillStyle = jammed ? '#ef4444' : '#f59e0b';
    ctx.font = 'bold 16px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const arrow = moving ? '▼ ' : '';
    ctx.fillText(`${arrow}${displayText}`, w / 2, h / 2 + 1);
  });
}
