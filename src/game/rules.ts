import { buildInitialFloors } from './floors';
import {
  buildInitialQuests,
  completeQuest,
  KEY_LABELS_RU,
  markQuestActive,
  RADIO_CHANNELS,
} from './quests';
import {
  CABIN_BANTER_LINES,
  CHAPTER_INFO,
  DISPATCHER_LINES,
  LORE_ENTRIES,
  SURVIVOR_DIALOGUES,
} from './storyData';
import {
  CABIN_HALF_D,
  CABIN_HALF_W,
  ChapterId,
  CORRIDOR_END_Z,
  CORRIDOR_HALF_W,
  DOOR_Z,
  EndingType,
  FloorObstacle,
  FloorRuntimeState,
  GameSettings,
  GameWorld,
  ItemType,
  KeyId,
  LogEntry,
  LoreEntry,
  MAX_PASSENGERS,
  MonsterEntity,
  MonsterType,
  SAVE_STORAGE_KEY,
  SETTINGS_STORAGE_KEY,
  SavedGameSnapshot,
  SurvivorEntity,
} from './types';

export interface PlayerInput {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  sprint?: boolean;
  crouchToggleJustPressed?: boolean;
  flashlightToggleJustPressed?: boolean;
  listenDoorJustPressed?: boolean;
  useMedkitJustPressed?: boolean;
  yawDelta: number;
  pitchDelta: number;
  interactJustPressed: boolean;
  closeDoorJustPressed: boolean;
}

export type SimEvent =
  | { type: 'door_open' }
  | { type: 'door_close' }
  | { type: 'door_slam'; x: number; z: number; heavy: boolean }
  | { type: 'door_break' }
  | { type: 'button_click'; key: string }
  | { type: 'elevator_start'; target: number }
  | { type: 'elevator_arrive'; floor: number }
  | { type: 'elevator_jam' }
  | { type: 'blackout' }
  | { type: 'screamer'; monsterType: MonsterType }
  | { type: 'player_hurt'; amount: number }
  | { type: 'monster_hit'; x: number; z: number }
  | { type: 'monster_kill'; x: number; z: number }
  | { type: 'monster_screech'; monsterType: MonsterType }
  | { type: 'survivor_board'; name: string }
  | { type: 'survivor_refuse'; name: string }
  | { type: 'survivor_cry' }
  | { type: 'pickup'; itemType: ItemType; x: number; z: number }
  | { type: 'lore_collect'; loreId: string; kind: LoreEntry['kind'] }
  | { type: 'phone_ring' }
  | { type: 'anomaly'; kind: string }
  | { type: 'dispatcher' }
  | { type: 'chapter_change'; chapter: ChapterId }
  | { type: 'guard_shot'; x: number; z: number }
  | { type: 'spark'; x: number; z: number }
  | { type: 'flashlight_click'; on: boolean }
  | { type: 'door_breath' }
  | { type: 'wall_knock' }
  | { type: 'radio_tune'; channel: number }
  | { type: 'breaker_switch' }
  | { type: 'quest_complete'; questId: string }
  | { type: 'victory'; ending: EndingType }
  | { type: 'defeat'; reason: string };

export const DEFAULT_SETTINGS: GameSettings = {
  soundEnabled: true,
  volume: 0.72,
  scanlines: true,
  mouseSensitivity: 1.0,
};

const ROLE_LABELS_RU: Record<SurvivorEntity['role'], string> = {
  guard: 'Охранник',
  nurse: 'Врач',
  engineer: 'Инженер',
  child: 'Выжившая',
  resident: 'Жилец',
};

export function chapterFromFloor(floor: number): ChapterId {
  if (floor >= 16) return 1;
  if (floor >= 12) return 2;
  if (floor >= 8) return 3;
  if (floor >= 4) return 4;
  return 5;
}

export function createNewWorld(seedOffset = 0): GameWorld {
  const floors = buildInitialFloors(seedOffset);
  return {
    screen: 'playing',
    outcome: null,
    endingType: null,
    defeatReason: '',
    chapter: 1,
    currentFloor: 20,
    targetFloor: null,
    floorProgress: 20,
    elevatorState: 'idle',
    emergencyMode: false,
    emergencyTimer: 0,
    doorState: 'closed',
    doorOpenAmount: 0,
    doorIntegrity: 100,
    doorShake: 0,
    doorScratches: 0,
    power: 100,
    maxPassengers: MAX_PASSENGERS,
    player: {
      x: -0.1,
      z: 0.35,
      yaw: 0,
      pitch: 0,
      vx: 0,
      vz: 0,
      hp: 100,
      maxHp: 100,
      walkCycle: 0,
      hurtTimer: 0,
      headBob: 0,
      noiseLevel: 0,
      flashlightOn: true,
      crouching: false,
      stamina: 100,
      fuses: 1,
      batteries: 1,
      medkits: 1,
      keys: [],
    },
    subsystems: {
      cabinLightOn: true,
      fuseIntegrity: 100,
      blownFuse: false,
      brokenButtons: [],
      radioOn: false,
      radioChannel: 1,
      systemsModalTab: null,
      listeningAtDoor: false,
      doorListenText: null,
      doorListenDanger: false,
      crtGlitchTimer: 0,
      cabinKnockTimer: 22,
      unlockedMinFloor: 16,
      floor13PullDone: false,
      floor13ForbiddenWarned: true,
      cabinStowawayAlerted: false,
    },
    quests: buildInitialQuests(),
    consequences: {
      refusedSurvivorNames: [],
      deadSurvivorNames: [],
      openedFloor13: false,
      mimicInfiltrated: false,
      noiseTriggeredHunts: 0,
      powerBlackoutStrands: 0,
      dispatcherExposed: false,
      memoryRestored: false,
    },
    passengers: [],
    floors,
    logs: [
      {
        id: 1,
        floor: 20,
        text: 'Октябрь 1998. Диспетчер приказал осмотреть лифт дома №17. Запрет: НЕ открывать двери на 13-м этаже.',
        severity: 'info',
        timestamp: '00:00',
      },
      {
        id: 2,
        floor: 20,
        text: 'Задача: осмотрите этаж, затем спуститесь к 18-му, чтобы восстановить питание шахты.',
        severity: 'warning',
        timestamp: '00:00',
      },
    ],
    nextLogId: 3,
    elapsedSeconds: 0,
    floorsTraveled: 0,
    monstersRepelled: 0,
    panelOpen: false,
    journalOpen: false,
    endingChoiceOpen: false,
    lookTarget: null,
    activePrompt: null,
    activeDialogue: null,
    activeLore: null,
    activeBranchDialogue: null,
    collectedLore: [],
    talkedSurvivorIds: [],
    secretCluesCount: 0,
    moralScore: 0,
    anomaly: {
      phantomPassengerTimer: 0,
      mirrorShadowTimer: 0,
      negativeFloorText: null,
      negativeFloorTimer: 0,
      dispatcherLine: null,
      dispatcherTimer: 0,
      doorGhostTimer: 0,
      echoVoiceTimer: 0,
      lastTurnYaw: 0,
    },
    passengerBanterTimer: 18,
    cameraShake: 0,
    hitstopTimer: 0,
    blackoutTimer: 0,
    screamerTimer: 0,
    screamerCooldown: 8,
    jamRepairProgress: 0,
    evacuationTriggered: false,
    lastSavedAt: Date.now(),
    pressedButtonFlash: null,
  };
}

export function formatTimer(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function addLog(
  world: GameWorld,
  text: string,
  severity: LogEntry['severity'] = 'info'
): void {
  const entry: LogEntry = {
    id: world.nextLogId++,
    floor: world.currentFloor,
    text,
    severity,
    timestamp: formatTimer(world.elapsedSeconds),
  };
  world.logs = [entry, ...world.logs].slice(0, 16);
}

export function hasRoleAboard(world: GameWorld, role: SurvivorEntity['role']): boolean {
  return world.passengers.some((p) => p.role === role && p.hp > 0);
}

export function grantKey(world: GameWorld, keyId: KeyId): void {
  if (!world.player.keys.includes(keyId)) {
    world.player.keys.push(keyId);
    addLog(world, `Получен доступ: ${KEY_LABELS_RU[keyId]}.`, 'success');
  }
}

export function clampPlayerPosition3D(
  prevX: number,
  prevZ: number,
  nextX: number,
  nextZ: number,
  doorsPassable: boolean,
  obstacles: FloorObstacle[] = []
): { x: number; z: number } {
  const isWalkable = (x: number, z: number): boolean => {
    const margin = 0.32;
    let inZone = false;

    if (
      x >= -CABIN_HALF_W + margin &&
      x <= CABIN_HALF_W - margin &&
      z >= DOOR_Z + margin &&
      z <= CABIN_HALF_D - margin
    ) {
      inZone = true;
    } else if (
      doorsPassable &&
      x >= -0.72 &&
      x <= 0.72 &&
      z >= DOOR_Z - 0.45 &&
      z <= DOOR_Z + 0.4
    ) {
      inZone = true;
    } else if (
      doorsPassable &&
      x >= -CORRIDOR_HALF_W + margin &&
      x <= CORRIDOR_HALF_W - margin &&
      z >= CORRIDOR_END_Z + 0.8 &&
      z <= DOOR_Z - 0.25
    ) {
      inZone = true;
    } else if (doorsPassable) {
      const sideRooms: { side: -1 | 1; zMin: number; zMax: number }[] = [
        { side: -1, zMin: -8.5, zMax: -5.2 },
        { side: 1, zMin: -15.5, zMax: -12.3 },
        { side: -1, zMin: -21.5, zMax: -18.2 },
      ];
      for (const room of sideRooms) {
        const xMin = room.side === -1 ? -3.65 : CORRIDOR_HALF_W - margin;
        const xMax = room.side === -1 ? -CORRIDOR_HALF_W + margin : 3.65;
        if (x >= xMin && x <= xMax && z >= room.zMin && z <= room.zMax) {
          inZone = true;
          break;
        }
      }
    }

    if (!inZone) return false;

    // Obstacle AABB check
    if (z < DOOR_Z - 0.3) {
      const pR = 0.24;
      for (const ob of obstacles) {
        if (
          Math.abs(x - ob.x) < ob.halfW + pR &&
          Math.abs(z - ob.z) < ob.halfD + pR
        ) {
          return false;
        }
      }
    }

    return true;
  };

  if (isWalkable(nextX, nextZ)) return { x: nextX, z: nextZ };
  if (isWalkable(nextX, prevZ)) return { x: nextX, z: prevZ };
  if (isWalkable(prevX, nextZ)) return { x: prevX, z: nextZ };
  return { x: prevX, z: prevZ };
}

export function openDoors(world: GameWorld, events: SimEvent[]): boolean {
  if (world.elevatorState !== 'idle') {
    addLog(world, 'Нельзя открыть двери во время движения.', 'warning');
    return false;
  }
  if (world.doorIntegrity <= 0) {
    addLog(world, 'Двери выломаны и не поддаются управлению!', 'danger');
    return false;
  }
  if (world.doorState === 'open' || world.doorState === 'opening') {
    return false;
  }
  world.doorState = 'opening';
  world.subsystems.listeningAtDoor = false;
  world.subsystems.doorListenText = null;
  events.push({ type: 'door_open' });

  if (world.currentFloor === 13 && !world.consequences.openedFloor13) {
    world.consequences.openedFloor13 = true;
    world.consequences.dispatcherExposed = true;
    addLog(
      world,
      'ВЫ НАРУШИЛИ ПРИКАЗ ДИСПЕТЧЕРА! Двери 13-го этажа открылись — воздух обжигает холодом.',
      'danger'
    );
  }

  if (world.anomaly.doorGhostTimer > 0) {
    world.anomaly.doorGhostTimer = 0;
    addLog(world, 'Фигура за стеклом мгновенно исчезла, как только створки разошлись...', 'warning');
  }
  return true;
}

export function closeDoors(world: GameWorld, events: SimEvent[]): boolean {
  if (world.doorIntegrity <= 0) {
    addLog(world, 'Створки сорваны с петель — двери не закрываются!', 'danger');
    return false;
  }
  if (world.doorState === 'closed' || world.doorState === 'closing') {
    return false;
  }
  if (world.player.z < DOOR_Z - 0.8) {
    addLog(world, 'Вернитесь в кабину лифта, чтобы закрыть двери!', 'warning');
    return false;
  }
  if (world.player.z < DOOR_Z + 0.24) {
    world.player.z = DOOR_Z + 0.28;
  }
  world.doorState = 'closing';
  events.push({ type: 'door_close' });
  return true;
}

export function toggleDoors(world: GameWorld, events: SimEvent[]): boolean {
  if (world.doorState === 'open' || world.doorState === 'opening') {
    return closeDoors(world, events);
  }
  return openDoors(world, events);
}

export function toggleCabinLight(world: GameWorld, events: SimEvent[]): void {
  world.subsystems.cabinLightOn = !world.subsystems.cabinLightOn;
  events.push({ type: 'flashlight_click', on: world.subsystems.cabinLightOn });
  addLog(
    world,
    world.subsystems.cabinLightOn
      ? 'Свет в кабине включён. Видимость лучше, но вас легче заметить.'
      : 'Свет в кабине выключен. Расход энергии снижен, монстры хуже видят кабину.',
    'info'
  );
}

export function togglePlayerFlashlight(world: GameWorld, events: SimEvent[]): void {
  world.player.flashlightOn = !world.player.flashlightOn;
  events.push({ type: 'flashlight_click', on: world.player.flashlightOn });
}

export function useMedkit(world: GameWorld, events: SimEvent[]): boolean {
  if (world.player.medkits <= 0 || world.player.hp >= world.player.maxHp) {
    return false;
  }
  world.player.medkits--;
  world.player.hp = Math.min(world.player.maxHp, world.player.hp + 38);
  addLog(world, `Аптечка использована (+38 ОЗ). Осталось аптечек: ${world.player.medkits}.`, 'success');
  events.push({ type: 'pickup', itemType: 'medkit', x: world.player.x, z: world.player.z });
  return true;
}

export function repairCabinFuse(world: GameWorld, events: SimEvent[]): boolean {
  if (!world.subsystems.blownFuse && world.subsystems.fuseIntegrity >= 95) {
    addLog(world, 'Предохранитель в электрощите кабины исправен.', 'info');
    return false;
  }
  if (world.player.fuses <= 0) {
    addLog(world, 'Нет запасного предохранителя! Ищите предохранители на этажах.', 'danger');
    return false;
  }
  world.player.fuses--;
  world.subsystems.blownFuse = false;
  world.subsystems.fuseIntegrity = 100;
  if (world.blackoutTimer > 0) world.blackoutTimer = 0;
  events.push({ type: 'breaker_switch' });
  events.push({ type: 'spark', x: -1.1, z: -0.7 });
  addLog(world, 'Новый предохранитель установлен в щиток кабины!', 'success');
  return true;
}

export function repairBrokenButton(world: GameWorld, floor: number, events: SimEvent[]): boolean {
  const idx = world.subsystems.brokenButtons.indexOf(floor);
  if (idx === -1) return false;
  world.subsystems.brokenButtons.splice(idx, 1);
  events.push({ type: 'breaker_switch' });
  addLog(world, `Реле кнопки ${floor}-го этажа восстановлено!`, 'success');
  return true;
}

export function setRadioChannel(
  world: GameWorld,
  channel: 1 | 2 | 3,
  events: SimEvent[]
): void {
  world.subsystems.radioOn = true;
  world.subsystems.radioChannel = channel;
  const info = RADIO_CHANNELS.find((c) => c.channel === channel);
  events.push({ type: 'radio_tune', channel });
  if (info) {
    const msg = info.getMessage(world);
    addLog(world, `Радио [${info.freq}]: ${msg}`, channel === 3 ? 'danger' : 'warning');
  }
}

export function inspectDoorListening(world: GameWorld, events: SimEvent[]): string {
  const floorState = world.floors[world.currentFloor];
  world.subsystems.listeningAtDoor = !world.subsystems.listeningAtDoor;
  if (!world.subsystems.listeningAtDoor) {
    world.subsystems.doorListenText = null;
    return '';
  }

  if (!floorState || world.elevatorState !== 'idle') {
    world.subsystems.doorListenText = 'За дверями гудит стальная шахта и ветер тросов.';
    world.subsystems.doorListenDanger = false;
    return world.subsystems.doorListenText;
  }

  const nearMonsters = floorState.monsters.filter(
    (m) => m.state !== 'dead' && m.state !== 'vanished' && Math.abs(m.z - DOOR_Z) < 16
  );
  const mimic = nearMonsters.find((m) => m.type === 'mimic');
  const listener = nearMonsters.find((m) => m.type === 'listener');
  const neighbor = nearMonsters.find((m) => m.type === 'neighbor');
  const breaker = nearMonsters.find((m) => m.type === 'breaker');

  if (mimic) {
    world.subsystems.doorListenText =
      'Кто-то зовёт человеческим голосом прямо в упор к двери... но звука дыхания НЕТ.';
    world.subsystems.doorListenDanger = true;
  } else if (neighbor) {
    world.subsystems.doorListenText =
      'Вежливый стук и тихое: «Сосед, пустите...» — сквозь щель тянет сырым железом.';
    world.subsystems.doorListenDanger = true;
  } else if (listener) {
    world.subsystems.doorListenText =
      'Слышно прерывистое принюхивание и тихие щелчки когтей по полу коридора.';
    world.subsystems.doorListenDanger = true;
  } else if (breaker) {
    world.subsystems.doorListenText = 'Тяжёлые гулкие шаги и сопение приближаются по этажу!';
    world.subsystems.doorListenDanger = true;
  } else if (floorState.survivors.some((s) => s.state === 'waiting' && !s.isMimicTrap)) {
    world.subsystems.doorListenText = 'Слышно прерывистое человеческое дыхание и тихий шёпот о помощи.';
    world.subsystems.doorListenDanger = false;
  } else {
    world.subsystems.doorListenText = 'Тишина... слышен только дальний гул лампы.';
    world.subsystems.doorListenDanger = false;
  }

  events.push({ type: 'door_breath' });
  addLog(world, `Слух у двери: ${world.subsystems.doorListenText}`, world.subsystems.doorListenDanger ? 'warning' : 'info');
  return world.subsystems.doorListenText;
}

export function startElevatorToFloor(
  world: GameWorld,
  targetFloor: number,
  events: SimEvent[]
): boolean {
  if (targetFloor < 0 || targetFloor > 20) return false;
  if (targetFloor === world.currentFloor && world.elevatorState === 'idle') {
    addLog(world, `Лифт уже на ${targetFloor} этаже.`, 'info');
    return false;
  }
  if (world.subsystems.blownFuse) {
    addLog(world, 'Перегорел предохранитель кабины! Откройте щиток слева и замените его.', 'danger');
    return false;
  }
  if (world.subsystems.brokenButtons.includes(targetFloor)) {
    addLog(world, `Кнопка ${targetFloor}-го этажа не срабатывает! Проверьте щиток кабины.`, 'danger');
    return false;
  }
  if (targetFloor < world.subsystems.unlockedMinFloor) {
    const reqText =
      world.subsystems.unlockedMinFloor === 16
        ? 'Спуск заблокирован! Почините щиток на 18 эт. (или откройте подвал на 16 эт.).'
        : world.subsystems.unlockedMinFloor === 12
        ? 'Дальнейший спуск перекрыт! Запустите реле на 13-м или шлюз на 12-м этаже.'
        : world.subsystems.unlockedMinFloor === 8
        ? 'Нет допуска к бункеру! Откройте архив больницы на 9-м этаже.'
        : 'Шлюз лаборатории обесточен! Введите шифр на серверном щите 5-го этажа.';
    addLog(world, reqText, 'warning');
    return false;
  }
  if (world.elevatorState === 'jammed') {
    addLog(world, 'Лифт заклинило! Нажмите Аварийный режим или используйте щиток.', 'danger');
    return false;
  }
  if (world.player.z < DOOR_Z - 0.7) {
    addLog(world, 'Вернитесь в кабину перед отправкой лифта!', 'warning');
    return false;
  }
  if (world.player.z < DOOR_Z + 0.24) {
    world.player.z = DOOR_Z + 0.28;
  }
  if (world.power <= 0 && !world.emergencyMode) {
    if (world.player.batteries > 0) {
      world.player.batteries--;
      world.power = 35;
      addLog(world, 'Автоматически подключена резервная батарея (+35% энергии).', 'warning');
    } else {
      world.consequences.powerBlackoutStrands++;
      addLog(world, 'Нет электричества! Нажмите Аварийный режим или вставьте предохранитель.', 'danger');
      return false;
    }
  }

  world.targetFloor = targetFloor;
  world.panelOpen = false;
  world.pressedButtonFlash = { key: `floor_${targetFloor}`, timer: 0.35 };
  world.player.noiseLevel = Math.min(1, world.player.noiseLevel + 0.35);
  events.push({ type: 'button_click', key: `floor_${targetFloor}` });

  if (world.doorState === 'open' || world.doorState === 'opening') {
    if (world.doorIntegrity > 0) {
      world.doorState = 'closing';
      events.push({ type: 'door_close' });
    } else {
      world.elevatorState = 'moving';
      events.push({ type: 'elevator_start', target: targetFloor });
    }
  } else {
    world.elevatorState = 'moving';
    events.push({ type: 'elevator_start', target: targetFloor });
  }

  addLog(world, `Выбран ${targetFloor} этаж. Начинается ход кабины.`, 'info');
  return true;
}

export function triggerEmergencyMode(world: GameWorld, events: SimEvent[]): boolean {
  world.pressedButtonFlash = { key: 'emergency', timer: 0.35 };
  events.push({ type: 'button_click', key: 'emergency' });

  if (world.emergencyTimer > 0) {
    addLog(
      world,
      `Аварийный конденсатор заряжается (${Math.ceil(world.emergencyTimer)}с).`,
      'warning'
    );
    return false;
  }

  world.emergencyMode = true;
  world.emergencyTimer = 16;

  if (world.subsystems.blownFuse) {
    world.subsystems.blownFuse = false;
    world.subsystems.fuseIntegrity = Math.max(40, world.subsystems.fuseIntegrity);
    addLog(world, 'Аварийная перемычка временно восстановила цепь кабины!', 'warning');
  }

  if (world.elevatorState === 'jammed') {
    world.elevatorState = world.targetFloor !== null ? 'moving' : 'idle';
    world.jamRepairProgress = 0;
    addLog(world, 'Аварийный привод разблокировал тормоза!', 'success');
    events.push({ type: 'spark', x: 1.2, z: -0.55 });
  }

  if (world.blackoutTimer > 0) {
    world.blackoutTimer = 0;
    addLog(world, 'Включено резервное красное освещение кабины.', 'warning');
  }

  if (world.power < 18) {
    world.power = Math.min(100, world.power + 20);
    addLog(world, 'Резервный конденсатор подал +20% энергии.', 'warning');
  }

  const floorState = world.floors[world.currentFloor];
  if (floorState) {
    let shocked = 0;
    for (const m of floorState.monsters) {
      if (m.state !== 'dead' && m.state !== 'vanished' && m.z > DOOR_Z - 3.6) {
        m.staggerTimer = 2.6;
        m.z -= 2.2;
        m.hp -= 24;
        m.hitFlash = 0.25;
        shocked++;
        events.push({ type: 'spark', x: m.x, z: m.z });
        if (m.hp <= 0) {
          m.state = 'dead';
          world.monstersRepelled++;
          events.push({ type: 'monster_kill', x: m.x, z: m.z });
        }
      }
    }
    if (shocked > 0) {
      world.subsystems.cabinStowawayAlerted = false;
      addLog(world, 'Электрический разряд отбросил угрозу от кабины!', 'success');
    }
  }

  return true;
}

export function triggerLookInteraction(world: GameWorld, events: SimEvent[]): boolean {
  const target = world.lookTarget;
  if (!target) return false;

  if (target.kind === 'button_floor') {
    return startElevatorToFloor(world, target.floor, events);
  }
  if (target.kind === 'button_open') {
    world.pressedButtonFlash = { key: 'open', timer: 0.3 };
    events.push({ type: 'button_click', key: 'open' });
    return openDoors(world, events);
  }
  if (target.kind === 'button_close') {
    world.pressedButtonFlash = { key: 'close', timer: 0.3 };
    events.push({ type: 'button_click', key: 'close' });
    return closeDoors(world, events);
  }
  if (target.kind === 'button_emergency') {
    return triggerEmergencyMode(world, events);
  }
  if (target.kind === 'cabin_lightswitch') {
    toggleCabinLight(world, events);
    return true;
  }
  if (target.kind === 'cabin_fusebox') {
    world.subsystems.systemsModalTab = 'fusebox';
    return true;
  }
  if (target.kind === 'cabin_radio') {
    world.subsystems.systemsModalTab = 'radio';
    return true;
  }
  if (target.kind === 'cabin_crt') {
    world.subsystems.crtGlitchTimer = 3.2;
    events.push({ type: 'anomaly', kind: 'crt_backview' });
    addLog(
      world,
      'Монитор замерцал: камера показывает ВАШУ спину в кабине — хотя внутри нет ни одной камеры!',
      'danger'
    );
    return true;
  }
  if (target.kind === 'cabin_peephole') {
    inspectDoorListening(world, events);
    return true;
  }

  const floorState = world.floors[world.currentFloor];
  if (target.kind === 'exit_gate') {
    world.endingChoiceOpen = true;
    return true;
  }

  if (target.kind === 'floor_interactable' && floorState) {
    const obj = floorState.interactables.find((o) => o.id === target.id && !o.resolved);
    if (!obj) return false;
    return resolveFloorInteractable(world, floorState, obj.id, events);
  }

  if (target.kind === 'item' && floorState) {
    const item = floorState.items.find((i) => i.id === target.id && !i.collected);
    if (item) {
      collectItem(world, item, events);
      return true;
    }
  }

  if (target.kind === 'lore' && floorState) {
    const loreSpot = floorState.loreItems.find((l) => l.id === target.id && !l.collected);
    if (loreSpot) {
      loreSpot.collected = true;
      const entry = LORE_ENTRIES[loreSpot.loreId];
      if (entry) {
        if (!world.collectedLore.some((x) => x.id === entry.id)) {
          world.collectedLore.push(entry);
          if (entry.isSecretTruth) {
            world.secretCluesCount++;
          }
          if (entry.id === 'ch2_floor13_tape' || entry.id === 'ch5_secret_truth') {
            world.consequences.memoryRestored = true;
            world.consequences.dispatcherExposed = true;
          }
        }
        world.activeLore = entry;
        events.push({ type: 'lore_collect', loreId: entry.id, kind: entry.kind });
        if (entry.kind === 'phone') events.push({ type: 'phone_ring' });
        addLog(world, `Изучено: ${entry.title}`, 'info');
        return true;
      }
    }
  }

  if (target.kind === 'monster_anomaly' && floorState) {
    const anom = floorState.monsters.find(
      (m) => m.id === target.id && m.type === 'anomaly_passenger' && m.state !== 'dead'
    );
    if (anom) {
      anom.state = 'dead';
      world.monstersRepelled++;
      world.subsystems.cabinStowawayAlerted = false;
      events.push({ type: 'spark', x: anom.x, z: anom.z });
      addLog(world, 'Вы ослепили безбилетного Пассажира лучом фонаря — тень рассыпалась в прах!', 'success');
      return true;
    }
  }

  if (target.kind === 'survivor') {
    const inCorridor = floorState?.survivors.find((s) => s.id === target.id);
    if (inCorridor && inCorridor.state === 'waiting') {
      const tree = SURVIVOR_DIALOGUES[inCorridor.id];
      if (tree) {
        world.activeBranchDialogue = {
          survivorId: inCorridor.id,
          speaker: inCorridor.name,
          roleLabel: ROLE_LABELS_RU[inCorridor.role],
          text: tree.greeting,
          hint: tree.screeningHint,
          isScreening: true,
          choices: tree.choices,
          completed: false,
        };
      } else {
        inCorridor.state = 'running_to_lift';
      }
      return true;
    }

    const aboard = world.passengers.find((p) => p.id === target.id && p.hp > 0);
    if (aboard) {
      const tree = SURVIVOR_DIALOGUES[aboard.id];
      const alreadyTalked = world.talkedSurvivorIds.includes(aboard.id);
      if (tree && !alreadyTalked) {
        world.activeBranchDialogue = {
          survivorId: aboard.id,
          speaker: aboard.name,
          roleLabel: ROLE_LABELS_RU[aboard.role],
          text: tree.greeting,
          isScreening: false,
          choices: tree.choices.filter((c) => c.action === 'probe'),
          completed: false,
        };
      } else {
        aboard.quoteTimer = 4;
        world.activeDialogue = { speaker: aboard.name, text: aboard.quote, timer: 4 };
      }
      return true;
    }
  }

  return false;
}

export function resolveFloorInteractable(
  world: GameWorld,
  floorState: FloorRuntimeState,
  interactableId: string,
  events: SimEvent[]
): boolean {
  const obj = floorState.interactables.find((o) => o.id === interactableId && !o.resolved);
  if (!obj) return false;

  if (obj.kind === 'breaker_box' || obj.kind === 'altar_13') {
    if (obj.requiredKey && !world.player.keys.includes(obj.requiredKey)) {
      addLog(
        world,
        `Требуется ${KEY_LABELS_RU[obj.requiredKey]} для запуска «${obj.label}»!`,
        'warning'
      );
      return false;
    }
    if (obj.kind === 'breaker_box' && obj.id === 'brk_18') {
      if (world.player.fuses <= 0) {
        addLog(
          world,
          'В щите не хватает предохранителя! Обыщите шкаф в квартире №73 (левая комната 18 эт.).',
          'warning'
        );
        return false;
      }
      world.player.fuses--;
    }

    obj.resolved = true;
    floorState.powerRestored = true;
    events.push({ type: 'breaker_switch' });
    events.push({ type: 'spark', x: obj.x, z: obj.z });
    world.player.noiseLevel = Math.min(1, world.player.noiseLevel + 0.45);

    if (obj.unlocksFloor !== undefined) {
      world.subsystems.unlockedMinFloor = Math.min(
        world.subsystems.unlockedMinFloor,
        obj.unlocksFloor
      );
    }
    if (obj.questId) {
      completeQuest(world, obj.questId);
      events.push({ type: 'quest_complete', questId: obj.questId });
      if (obj.questId === 'q_power_18') markQuestActive(world, 'q_floor13_mystery');
      if (obj.questId === 'q_floor13_mystery') markQuestActive(world, 'q_hospital_key');
      if (obj.questId === 'q_bunker_relay') markQuestActive(world, 'q_core_truth');
    }
    if (obj.id === 'brk_13') {
      world.consequences.dispatcherExposed = true;
      world.consequences.memoryRestored = true;
      addLog(
        world,
        'Реле 13-го этажа замкнуто! Открыт спуск к Больнице (11–8), но диспетчер отключил связь.',
        'success'
      );
    } else {
      addLog(world, `${obj.label} запущен! Спуск разблокирован.`, 'success');
    }
    return true;
  }

  if (obj.kind === 'locked_door') {
    if (obj.requiredKey && !world.player.keys.includes(obj.requiredKey)) {
      addLog(world, `Дверь заперта! Нужен ключ: ${KEY_LABELS_RU[obj.requiredKey]}.`, 'warning');
      return false;
    }
    obj.resolved = true;
    events.push({ type: 'door_open' });
    if (obj.givesItem) {
      grantItemBenefit(world, obj.givesItem);
    }
    if (obj.givesKey) {
      grantKey(world, obj.givesKey);
    }
    if (obj.unlocksFloor !== undefined) {
      world.subsystems.unlockedMinFloor = Math.min(
        world.subsystems.unlockedMinFloor,
        obj.unlocksFloor
      );
    }
    if (obj.questId) {
      completeQuest(world, obj.questId);
      events.push({ type: 'quest_complete', questId: obj.questId });
      if (obj.questId === 'q_basement_16') markQuestActive(world, 'q_floor13_mystery');
      if (obj.questId === 'q_hospital_key') markQuestActive(world, 'q_bunker_relay');
      if (obj.questId === 'q_core_truth') world.secretCluesCount++;
    }
    addLog(world, `${obj.label} открыт!`, 'success');
    return true;
  }

  if (obj.kind === 'cabinet') {
    obj.resolved = true;
    if (obj.givesItem) {
      grantItemBenefit(world, obj.givesItem);
      events.push({ type: 'pickup', itemType: obj.givesItem, x: obj.x, z: obj.z });
    }
    if (obj.givesKey) {
      grantKey(world, obj.givesKey);
      events.push({ type: 'pickup', itemType: 'scrap', x: obj.x, z: obj.z });
    }
    addLog(world, `Обыскан: ${obj.label}.`, 'success');
    return true;
  }

  return false;
}

export function selectDialogueChoice(
  world: GameWorld,
  choiceId: string,
  events: SimEvent[]
): boolean {
  const dlg = world.activeBranchDialogue;
  if (!dlg) return false;
  const choice = dlg.choices.find((c) => c.id === choiceId);
  if (!choice) return false;

  // Handle Cabin Passenger Conflict mediation
  if (dlg.isConflict) {
    if (choice.trustDelta) world.moralScore += choice.trustDelta;
    addLog(world, `${dlg.speaker}: «${choice.reply}»`, 'info');
    world.activeBranchDialogue = {
      ...dlg,
      text: choice.reply,
      choices: [],
      completed: true,
    };
    return true;
  }

  if (!world.talkedSurvivorIds.includes(dlg.survivorId)) {
    world.talkedSurvivorIds.push(dlg.survivorId);
  }
  if (choice.trustDelta) world.moralScore += choice.trustDelta;
  if (choice.unlocksSecret) world.secretCluesCount++;
  if (choice.givesItem) {
    grantItemBenefit(world, choice.givesItem);
    events.push({ type: 'pickup', itemType: choice.givesItem, x: world.player.x, z: world.player.z });
  }
  if (choice.givesKey) {
    grantKey(world, choice.givesKey);
  }

  const floorState = world.floors[world.currentFloor];
  const corridorSurv = floorState?.survivors.find((s) => s.id === dlg.survivorId);

  if (corridorSurv) {
    corridorSurv.talkedTo = true;

    // Mimic trap check!
    if (corridorSurv.isMimicTrap) {
      if (choice.action === 'accept') {
        corridorSurv.state = 'dead';
        world.consequences.mimicInfiltrated = true;
        floorState?.monsters.push({
          id: `mimic_ambush_${Date.now()}`,
          type: 'mimic',
          x: corridorSurv.x,
          z: corridorSurv.z,
          homeX: corridorSurv.x,
          homeZ: corridorSurv.z,
          hp: 80,
          maxHp: 80,
          speed: 3.0,
          damageToDoor: 15,
          damageToPlayer: 24,
          state: 'chasing',
          stateTimer: 1,
          attackCooldown: 0.4,
          walkCycle: 0,
          hitFlash: 0,
          staggerTimer: 0,
          lastKnownX: world.player.x,
          lastKnownZ: world.player.z,
          alertness: 1,
          patrolDir: 1,
          disguiseBroken: true,
        });
        events.push({ type: 'screamer', monsterType: 'mimic' });
        addLog(world, 'ЭТО БЫЛ ПОДРАЖАТЕЛЬ! Тварь сбросила облик и бросилась на вас!', 'danger');
        world.activeBranchDialogue = { ...dlg, text: choice.reply, choices: [], completed: true };
        return true;
      } else if (choice.action === 'refuse' || choice.action === 'confront') {
        corridorSurv.state = 'dead';
        world.monstersRepelled++;
        addLog(world, 'Вы раскусили Подражателя — существо скрылось в темноте морга!', 'success');
        world.activeBranchDialogue = { ...dlg, text: choice.reply, choices: [], completed: true };
        return true;
      }
    }

    if (choice.action === 'accept') {
      if (world.passengers.length >= world.maxPassengers) {
        addLog(world, 'В кабине нет свободных мест!', 'warning');
      } else {
        corridorSurv.state = 'running_to_lift';
        corridorSurv.quote = choice.reply;
        addLog(world, `Вы пригласили ${corridorSurv.name} в кабину лифта.`, 'success');
      }
      world.activeBranchDialogue = { ...dlg, text: choice.reply, choices: [], completed: true };
      return true;
    }

    if (choice.action === 'refuse') {
      corridorSurv.state = 'refused';
      world.consequences.refusedSurvivorNames.push(corridorSurv.name);
      events.push({ type: 'survivor_refuse', name: corridorSurv.name });
      addLog(
        world,
        `Вы отказали ${corridorSurv.name} и оставили человека на ${world.currentFloor} этаже.`,
        'danger'
      );
      world.activeBranchDialogue = { ...dlg, text: choice.reply, choices: [], completed: true };
      return true;
    }

    // 'probe': update text and keep accept/refuse choices open!
    world.activeBranchDialogue = {
      ...dlg,
      text: choice.reply,
      choices: dlg.choices.filter((c) => c.id !== choice.id),
      completed: false,
    };
    return true;
  }

  const aboard = world.passengers.find((p) => p.id === dlg.survivorId);
  if (aboard) {
    aboard.talkedTo = true;
    aboard.quote = choice.reply;
  }

  world.activeBranchDialogue = {
    ...dlg,
    text: choice.reply,
    choices: [],
    completed: true,
  };
  return true;
}

export function closeBranchDialogue(world: GameWorld): void {
  world.activeBranchDialogue = null;
}

export function closeActiveLore(world: GameWorld): void {
  world.activeLore = null;
}

export function chooseEnding(
  world: GameWorld,
  choice: 'shutdown' | 'escape' | 'secret',
  events: SimEvent[]
): void {
  world.endingChoiceOpen = false;
  world.evacuationTriggered = true;
  world.screen = 'gameover';
  world.outcome = 'victory';

  const rescued = world.passengers.filter((p) => p.hp > 0).length;

  if (choice === 'secret' && world.secretCluesCount >= 3 && world.consequences.memoryRestored) {
    world.endingType = 'secret';
    addLog(world, 'СЕКРЕТНАЯ КОНЦОВКА: Петля 1978–1998 разорвана навсегда!', 'success');
  } else if (choice === 'shutdown' && (rescued >= 1 || world.moralScore >= 0)) {
    world.endingType = 'good';
    addLog(world, 'ХОРОШАЯ КОНЦОВКА: Контур остановлен, вы выбрались наружу!', 'success');
  } else if (choice === 'escape' && world.consequences.refusedSurvivorNames.length >= 2) {
    world.endingType = 'consumed';
    addLog(world, 'ТЁМНАЯ КОНЦОВКА: Лифт захлопнул двери — вы заняли место диспетчера.', 'danger');
  } else {
    world.endingType = 'bad';
    addLog(world, 'ПЛОХАЯ КОНЦОВКА: Контур остался активным под домом №17.', 'danger');
  }

  events.push({ type: 'victory', ending: world.endingType });
}

function announceFloorContents(
  world: GameWorld,
  floorState: FloorRuntimeState,
  events: SimEvent[]
): void {
  const newChapter = chapterFromFloor(floorState.config.floor);
  if (newChapter !== world.chapter) {
    world.chapter = newChapter;
    addLog(world, `${CHAPTER_INFO[newChapter].title}`, 'warning');
    addLog(world, CHAPTER_INFO[newChapter].introLog, 'info');
    events.push({ type: 'chapter_change', chapter: newChapter });
  }

  const waitingSurvivors = floorState.survivors.filter((s) => s.state === 'waiting');
  const activeMonsters = floorState.monsters.filter(
    (m) => m.state !== 'dead' && m.state !== 'vanished'
  );
  const phones = floorState.loreItems.filter((l) => !l.collected && l.kind === 'phone');

  if (floorState.config.floor === 0) {
    addLog(
      world,
      'Уровень 0! Впереди главный терминал «Ядро-0» и эвакуационный шлюз.',
      'success'
    );
    return;
  }

  if (phones.length > 0) {
    addLog(world, 'В коридоре звонит старый дисковый телефон...', 'warning');
    events.push({ type: 'phone_ring' });
  }

  if (waitingSurvivors.length > 0) {
    const first = waitingSurvivors[0];
    addLog(
      world,
      `На ${floorState.config.floor} этаже кто-то ждёт впереди (${first.name}). Подойдите и проверьте, прежде чем звать в лифт!`,
      'success'
    );
    events.push({ type: 'survivor_cry' });
  }

  if (activeMonsters.length > 0) {
    const m = activeMonsters[0];
    if (m.type === 'listener') {
      addLog(world, 'Впереди бродит слепой Слушатель! Нажмите [C] и гасите свет [L].', 'danger');
    } else if (m.type === 'mimic') {
      addLog(world, 'За стенами кто-то зовёт знакомым голосом... Остерегайтесь Подражателя!', 'danger');
    } else if (m.type === 'neighbor') {
      addLog(world, 'В конце коридора стоит «сосед» и просит открыть... не доверяйте внешности.', 'warning');
    } else if (m.type === 'breaker') {
      addLog(world, 'В темноте слышен тяжёлый шаг Ломателя!', 'danger');
    } else {
      addLog(world, 'В глубине коридора замер тёмный силуэт...', 'warning');
    }
    events.push({ type: 'monster_screech', monsterType: m.type });
  }
}

export function stepWorld(
  world: GameWorld,
  input: PlayerInput,
  rawDt: number,
  rng: () => number = Math.random
): SimEvent[] {
  const events: SimEvent[] = [];
  if (world.screen !== 'playing') return events;

  if (
    world.activeLore ||
    world.activeBranchDialogue ||
    world.journalOpen ||
    world.endingChoiceOpen ||
    world.subsystems.systemsModalTab !== null
  ) {
    return events;
  }

  const dt = Math.min(rawDt, 0.05);
  world.elapsedSeconds += dt;

  // Decay timers
  world.cameraShake = Math.max(0, world.cameraShake - dt * 2.4);
  world.doorShake = Math.max(0, world.doorShake - dt * 3.5);
  world.player.hurtTimer = Math.max(0, world.player.hurtTimer - dt);
  world.emergencyTimer = Math.max(0, world.emergencyTimer - dt);
  world.screamerTimer = Math.max(0, world.screamerTimer - dt);
  world.screamerCooldown = Math.max(0, world.screamerCooldown - dt);
  world.subsystems.crtGlitchTimer = Math.max(0, world.subsystems.crtGlitchTimer - dt);
  world.anomaly.phantomPassengerTimer = Math.max(0, world.anomaly.phantomPassengerTimer - dt);
  world.anomaly.mirrorShadowTimer = Math.max(0, world.anomaly.mirrorShadowTimer - dt);
  world.anomaly.negativeFloorTimer = Math.max(0, world.anomaly.negativeFloorTimer - dt);
  if (world.anomaly.negativeFloorTimer <= 0) world.anomaly.negativeFloorText = null;
  world.anomaly.dispatcherTimer = Math.max(0, world.anomaly.dispatcherTimer - dt);
  if (world.anomaly.dispatcherTimer <= 0) world.anomaly.dispatcherLine = null;
  world.anomaly.doorGhostTimer = Math.max(0, world.anomaly.doorGhostTimer - dt);
  world.anomaly.echoVoiceTimer = Math.max(0, world.anomaly.echoVoiceTimer - dt);

  if (world.emergencyTimer <= 10) world.emergencyMode = false;
  if (world.blackoutTimer > 0) world.blackoutTimer = Math.max(0, world.blackoutTimer - dt);
  if (world.pressedButtonFlash) {
    world.pressedButtonFlash.timer -= dt;
    if (world.pressedButtonFlash.timer <= 0) world.pressedButtonFlash = null;
  }
  if (world.activeDialogue) {
    world.activeDialogue.timer -= dt;
    if (world.activeDialogue.timer <= 0) world.activeDialogue = null;
  }

  // Psychological: Cabin wall knock countdown
  world.subsystems.cabinKnockTimer -= dt;
  if (world.subsystems.cabinKnockTimer <= 0) {
    world.subsystems.cabinKnockTimer = 24 + rng() * 20;
    if (world.currentFloor <= 18) {
      events.push({ type: 'wall_knock' });
      addLog(world, 'Глухой ритмичный стук раздался прямо изнутри обшивки кабины...', 'warning');
    }
  }

  // Toggle stealth crouch / flashlight / medkit / listen
  if (input.crouchToggleJustPressed) {
    world.player.crouching = !world.player.crouching;
  }
  if (input.flashlightToggleJustPressed) {
    togglePlayerFlashlight(world, events);
  }
  if (input.useMedkitJustPressed) {
    useMedkit(world, events);
  }
  if (input.listenDoorJustPressed) {
    inspectDoorListening(world, events);
  }

  // Camera look + detect significant turn for shifting hallway props!
  if (!world.panelOpen) {
    world.player.yaw += input.yawDelta;
    world.player.pitch = Math.max(
      -0.92,
      Math.min(0.88, world.player.pitch + input.pitchDelta)
    );
  }

  const floorState = world.floors[world.currentFloor];
  if (floorState?.movingProp && !floorState.movingProp.shifted && world.player.z < DOOR_Z - 1.5) {
    const yawDiff = Math.abs(world.player.yaw - world.anomaly.lastTurnYaw);
    if (yawDiff > 2.2) {
      floorState.movingProp.shifted = true;
      floorState.movingProp.x = floorState.movingProp.altX;
      floorState.movingProp.z = floorState.movingProp.altZ;
      floorState.movingProp.yaw += 1.4;
      events.push({ type: 'anomaly', kind: 'prop_shift' });
      addLog(world, 'Когда вы отвернулись, предмет в коридоре бесшумно сменил место...', 'warning');
    }
  } else {
    world.anomaly.lastTurnYaw = world.player.yaw;
  }

  if (world.hitstopTimer > 0) {
    world.hitstopTimer = Math.max(0, world.hitstopTimer - dt);
    return events;
  }

  if (input.closeDoorJustPressed && !world.panelOpen) {
    if (world.doorState === 'open' || world.doorState === 'opening') {
      closeDoors(world, events);
    }
  }

  if (input.interactJustPressed && !world.panelOpen) {
    triggerLookInteraction(world, events);
  }

  // First-person movement (stealth crouch vs walk vs sprint)
  let moveF = 0;
  let moveR = 0;
  if (!world.panelOpen) {
    if (input.forward) moveF += 1;
    if (input.backward) moveF -= 1;
    if (input.right) moveR += 1;
    if (input.left) moveR -= 1;
  }

  const moveLen = Math.hypot(moveF, moveR);
  const sprinting = Boolean(input.sprint && !world.player.crouching && world.player.stamina > 8 && moveLen > 0);
  const moveSpeed = world.player.crouching ? 1.45 : sprinting ? 3.85 : 2.65;

  if (sprinting) {
    world.player.stamina = Math.max(0, world.player.stamina - 22 * dt);
  } else {
    world.player.stamina = Math.min(100, world.player.stamina + 14 * dt);
  }

  if (moveLen > 0) {
    const nf = moveF / moveLen;
    const nr = moveR / moveLen;
    const sinY = Math.sin(world.player.yaw);
    const cosY = Math.cos(world.player.yaw);
    const worldVx = (-sinY * nf + cosY * nr) * moveSpeed;
    const worldVz = (-cosY * nf - sinY * nr) * moveSpeed;

    world.player.vx = worldVx;
    world.player.vz = worldVz;

    const doorsPassable =
      world.elevatorState === 'idle' &&
      (world.doorOpenAmount >= 0.72 || world.doorIntegrity <= 0);
    const clamped = clampPlayerPosition3D(
      world.player.x,
      world.player.z,
      world.player.x + worldVx * dt,
      world.player.z + worldVz * dt,
      doorsPassable,
      floorState?.obstacles ?? []
    );
    const distMoved = Math.hypot(clamped.x - world.player.x, clamped.z - world.player.z);
    world.player.x = clamped.x;
    world.player.z = clamped.z;
    world.player.walkCycle += distMoved * (world.player.crouching ? 3.2 : 4.2);
    world.player.headBob = Math.sin(world.player.walkCycle) * (world.player.crouching ? 0.018 : 0.036);

    // Noise scaling: crouch = ultra-quiet (<= 0.16), walk = 0.58, sprint = 0.98
    const targetNoise = world.player.crouching ? 0.14 : sprinting ? 0.98 : 0.56;
    world.player.noiseLevel += (targetNoise - world.player.noiseLevel) * Math.min(1, dt * 6);
  } else {
    world.player.vx = 0;
    world.player.vz = 0;
    world.player.headBob *= Math.max(0, 1 - dt * 10);
    world.player.noiseLevel = Math.max(0, world.player.noiseLevel - dt * 3.0);
  }

  // Slow battery drain when flashlight or cabin light is left on
  if (world.elevatorState === 'idle') {
    const drain =
      (world.player.flashlightOn ? 0.18 : 0) +
      (world.subsystems.cabinLightOn ? 0.12 : 0) +
      (world.subsystems.radioOn ? 0.08 : 0);
    world.power = Math.max(0, world.power - drain * dt);
  }

  // Door sliding animation
  const doorSpeed = 2.0;
  if (world.doorState === 'opening') {
    world.doorOpenAmount = Math.min(1, world.doorOpenAmount + doorSpeed * dt);
    if (world.doorOpenAmount >= 1) world.doorState = 'open';
  } else if (world.doorState === 'closing') {
    world.doorOpenAmount = Math.max(0, world.doorOpenAmount - doorSpeed * dt);
    if (world.doorOpenAmount <= 0) {
      world.doorState = 'closed';
      if (world.targetFloor !== null && world.targetFloor !== world.currentFloor) {
        world.elevatorState = 'moving';
        events.push({ type: 'elevator_start', target: world.targetFloor });
      }
    }
  }

  // Elevator descent + Floor 13 pull + Fuse degradation
  if (world.elevatorState === 'moving' && world.targetFloor !== null) {
    const engineerBoost = hasRoleAboard(world, 'engineer') ? 1.35 : 1.0;
    const travelSpeed = (world.emergencyMode ? 1.75 : 1.2) * engineerBoost;
    const prevFloorInt = Math.round(world.floorProgress);
    const diff = world.targetFloor - world.floorProgress;
    const step = Math.sign(diff) * Math.min(Math.abs(diff), travelSpeed * dt);
    world.floorProgress += step;

    const powerDrainRate =
      (hasRoleAboard(world, 'engineer') ? 0.95 : 1.35) *
      (world.subsystems.cabinLightOn ? 1.0 : 0.65);
    world.power = Math.max(0, world.power - powerDrainRate * dt);

    const newFloorInt = Math.round(world.floorProgress);
    if (newFloorInt !== prevFloorInt) {
      world.currentFloor = newFloorInt;
      world.floorsTraveled++;
      const ch = chapterFromFloor(newFloorInt);
      if (ch !== world.chapter) {
        world.chapter = ch;
        events.push({ type: 'chapter_change', chapter: ch });
      }

      // Narrative event: Lift pulls itself to Floor 13 on first trip near it!
      if (
        newFloorInt === 14 &&
        !world.subsystems.floor13PullDone &&
        world.targetFloor <= 12
      ) {
        world.subsystems.floor13PullDone = true;
        world.targetFloor = 13;
        world.anomaly.negativeFloorText = '13';
        world.anomaly.negativeFloorTimer = 4.0;
        addLog(
          world,
          'СБОЙ МАРШРУТА! Кабина сама переключилась на 13-й этаж вопреки приказу диспетчера!',
          'danger'
        );
        events.push({ type: 'anomaly', kind: 'floor_13_pull' });
      }

      const passingCfg = world.floors[newFloorInt]?.config;
      if (passingCfg && newFloorInt !== world.targetFloor) {
        if (rng() < passingCfg.blackoutChance * 0.36 && world.blackoutTimer <= 0) {
          world.blackoutTimer = 4.5;
          addLog(world, 'Перебой питания! Освещение погасло.', 'warning');
          events.push({ type: 'blackout' });
        }
        const jamResist = hasRoleAboard(world, 'engineer') ? 0.4 : 1.0;
        if (rng() < passingCfg.jamChance * 0.25 * jamResist && !world.emergencyMode) {
          world.elevatorState = 'jammed';
          world.cameraShake = 0.72;
          if (rng() < 0.45 && !world.subsystems.blownFuse) {
            world.subsystems.blownFuse = true;
            world.subsystems.fuseIntegrity = 0;
            addLog(world, 'КЗ в шахте! Перегорел предохранитель кабины — замените в щитке.', 'danger');
          } else {
            addLog(world, `Лифт заклинило около ${newFloorInt} эт.! Активируйте Аварийный режим.`, 'danger');
          }
          events.push({ type: 'elevator_jam' });
        }

        // Psychological anomalies
        const anomRoll = rng();
        if (anomRoll < 0.14 && !world.anomaly.negativeFloorText) {
          world.anomaly.negativeFloorText = rng() < 0.5 ? '-1' : '1978';
          world.anomaly.negativeFloorTimer = 2.6;
          events.push({ type: 'anomaly', kind: 'negative_floor' });
        } else if (anomRoll < 0.23 && world.anomaly.mirrorShadowTimer <= 0) {
          world.anomaly.mirrorShadowTimer = 2.6;
          addLog(world, 'В зеркале кабины на миг отразился лишний силуэт за вашей спиной...', 'warning');
          events.push({ type: 'anomaly', kind: 'mirror_shadow' });
        } else if (anomRoll < 0.32 && world.anomaly.dispatcherTimer <= 0) {
          const line = DISPATCHER_LINES[Math.floor(rng() * DISPATCHER_LINES.length)];
          world.anomaly.dispatcherLine = line;
          world.anomaly.dispatcherTimer = 5.0;
          addLog(world, line, 'warning');
          events.push({ type: 'dispatcher' });
        } else if (anomRoll < 0.4 && world.subsystems.crtGlitchTimer <= 0) {
          world.subsystems.crtGlitchTimer = 3.0;
          addLog(world, 'Экран слежения на мгновение показал вас со спины — в пустой кабине.', 'warning');
          events.push({ type: 'anomaly', kind: 'crt_backview' });
        }
      }
    }

    if (world.power <= 0 && !world.emergencyMode) {
      world.elevatorState = 'jammed';
      world.consequences.powerBlackoutStrands++;
      addLog(world, 'Энергия на нуле! Лифт встал в шахте — вставьте батарею или нажмите Аварийный режим.', 'danger');
      events.push({ type: 'blackout' });
    }

    if (Math.abs(world.targetFloor - world.floorProgress) < 0.001) {
      world.floorProgress = world.targetFloor;
      world.currentFloor = world.targetFloor;
      world.targetFloor = null;
      world.elevatorState = 'idle';

      const arrivedFloor = world.floors[world.currentFloor];
      if (arrivedFloor) arrivedFloor.visited = true;
      events.push({ type: 'elevator_arrive', floor: world.currentFloor });
      addLog(
        world,
        `Прибытие на ${world.currentFloor} эт. (${arrivedFloor?.config.name ?? ''}). Прислушайтесь к двери [Q] или откройте створки.`,
        'info'
      );

      // Chance for Anomaly Stowaway Passenger when arriving on deep floors in the dark
      if (
        world.currentFloor <= 12 &&
        world.currentFloor > 0 &&
        !world.subsystems.cabinStowawayAlerted &&
        rng() < 0.25 &&
        arrivedFloor &&
        !arrivedFloor.monsters.some((m) => m.type === 'anomaly_passenger')
      ) {
        world.subsystems.cabinStowawayAlerted = true;
        arrivedFloor.monsters.push({
          id: `anom_pax_${world.currentFloor}`,
          type: 'anomaly_passenger',
          x: -0.9,
          z: 0.9,
          homeX: -0.9,
          homeZ: 0.9,
          hp: 55,
          maxHp: 55,
          speed: 1.6,
          damageToDoor: 4,
          damageToPlayer: 18,
          state: 'inside_cabin',
          stateTimer: 5.0,
          attackCooldown: 1.8,
          walkCycle: 0,
          hitFlash: 0,
          staggerTimer: 0,
          lastKnownX: 0,
          lastKnownZ: 0,
          alertness: 0.5,
          patrolDir: 1,
          disguiseBroken: false,
          whisperLine: 'Тринадцатый... минус первый... мы едем не вниз...',
        });
        addLog(
          world,
          'В углу кабины оказался незнакомый ПАССАЖИР, смотрящий в стену... Осветите и нажмите [E] на нём!',
          'danger'
        );
        events.push({ type: 'anomaly', kind: 'stowaway' });
      }

      if (rng() < 0.22 && world.currentFloor < 19 && world.currentFloor > 0) {
        world.anomaly.doorGhostTimer = 2.4;
      }

      // Doors no longer force-open if a monster/mimic danger is right outside — player chooses or checks [Q] first, EXCEPT safe arrival on floor 20/0 or safe floors!
      if (world.doorIntegrity > 0 && (world.currentFloor === 20 || world.currentFloor === 0)) {
        world.doorState = 'opening';
        events.push({ type: 'door_open' });
      }
      if (arrivedFloor) announceFloorContents(world, arrivedFloor, events);
      applyPassengerFloorEffects(world);
    }
  }

  // Engineer companion gradually repairs jam
  if (world.elevatorState === 'jammed' && hasRoleAboard(world, 'engineer')) {
    world.jamRepairProgress += dt;
    if (world.jamRepairProgress >= 4.2) {
      world.jamRepairProgress = 0;
      world.elevatorState = world.targetFloor !== null ? 'moving' : 'idle';
      addLog(world, 'Сергей (инженер) перебрал контакты и снял блокировку!', 'success');
    }
  }

  // Cabin passenger banter / conflict mediation
  const alivePassengers = world.passengers.filter((p) => p.hp > 0);
  if (alivePassengers.length >= 2) {
    world.passengerBanterTimer -= dt;
    if (world.passengerBanterTimer <= 0) {
      world.passengerBanterTimer = 26 + rng() * 14;
      if (rng() < 0.35 && !world.activeBranchDialogue) {
        const p1 = alivePassengers[0];
        const p2 = alivePassengers[1];
        world.activeBranchDialogue = {
          survivorId: p1.id,
          speaker: `${p1.name} ↔ ${p2.name}`,
          roleLabel: 'Конфликт в кабине',
          text: `«Мы не выедем с таким грузом! Ты уверен, что никто из нас не заражён или не подменён?»`,
          isScreening: false,
          isConflict: true,
          choices: [
            {
              id: 'conflict_calm',
              text: 'Успокоить пассажиров: «Я отвечаю за каждого. Проверьте радио — все чисты.»',
              reply: 'Ладно... раз техник ручается, держимся вместе до нулевого уровня.',
              trustDelta: 1,
            },
            {
              id: 'conflict_strict',
              text: 'Приказать замолчать: «Лишний звук приманит Слушателя. Стойте смирно!»',
              reply: 'Хорошо... но мы запомним, как вы разговаривали с нами.',
              trustDelta: -1,
            },
          ],
          completed: false,
        };
      } else {
        const line = CABIN_BANTER_LINES[Math.floor(rng() * CABIN_BANTER_LINES.length)];
        addLog(world, line, 'info');
      }
    }
  }

  // Passive companion abilities
  for (const p of world.passengers) {
    if (p.hp <= 0) continue;
    p.quoteTimer = Math.max(0, p.quoteTimer - dt);
    p.actionCooldown = Math.max(0, p.actionCooldown - dt);

    if (p.role === 'engineer' && p.actionCooldown <= 0 && world.doorIntegrity < 100 && world.doorIntegrity > 0) {
      world.doorIntegrity = Math.min(100, world.doorIntegrity + 2.5);
      p.actionCooldown = 3.2;
      events.push({ type: 'spark', x: 0.7, z: DOOR_Z + 0.1 });
    }
    if (p.role === 'nurse' && p.actionCooldown <= 0) {
      let healed = false;
      if (world.player.hp < world.player.maxHp) {
        world.player.hp = Math.min(world.player.maxHp, world.player.hp + 4);
        healed = true;
      }
      if (healed) p.actionCooldown = 4.5;
    }
  }

  if (floorState && world.elevatorState === 'idle') {
    stepCurrentFloor(world, floorState, dt, events, rng);
  }

  stepBoardedPassengers(world, dt);

  const doorsPassable = world.doorOpenAmount >= 0.72 || world.doorIntegrity <= 0;
  if (
    world.currentFloor === 0 &&
    world.elevatorState === 'idle' &&
    doorsPassable &&
    !world.evacuationTriggered &&
    world.player.z <= -16.5
  ) {
    world.endingChoiceOpen = true;
  }

  if (world.player.hp <= 0 && world.screen === 'playing') {
    world.player.hp = 0;
    world.screen = 'gameover';
    world.outcome = 'defeat';
    world.defeatReason = 'Тварь настигла вас в шахте №17.';
    events.push({ type: 'defeat', reason: world.defeatReason });
  }

  return events;
}

function applyPassengerFloorEffects(world: GameWorld): void {
  const nurse = world.passengers.find((p) => p.role === 'nurse' && p.hp > 0);
  if (nurse && world.player.hp < world.player.maxHp) {
    world.player.hp = Math.min(world.player.maxHp, world.player.hp + 8);
    nurse.quote = 'Я обработала раны, держитесь.';
    nurse.quoteTimer = 3.5;
    world.activeDialogue = { speaker: nurse.name, text: nurse.quote, timer: 3.5 };
  }
}

function stepBoardedPassengers(world: GameWorld, dt: number): void {
  const slots: [number, number][] = [
    [-0.9, 0.72],
    [0.88, 0.72],
    [-0.92, -0.35],
    [-0.38, 0.96],
    [0.42, 0.96],
    [0.9, 0.25],
  ];
  world.passengers.forEach((p, idx) => {
    if (p.hp <= 0) return;
    const [tx, tz] = slots[idx % slots.length];
    const dx = tx - p.x;
    const dz = tz - p.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 0.06) {
      const step = Math.min(dist, p.speed * dt);
      p.x += (dx / dist) * step;
      p.z += (dz / dist) * step;
      p.walkCycle += step * 4.5;
    }
  });
}

function hasLineOfSight(
  x1: number,
  z1: number,
  x2: number,
  z2: number,
  obstacles: FloorObstacle[]
): boolean {
  for (const ob of obstacles) {
    if (!ob.blocksSight) continue;
    const minZ = Math.min(z1, z2);
    const maxZ = Math.max(z1, z2);
    if (ob.z + ob.halfD >= minZ && ob.z - ob.halfD <= maxZ) {
      const t = (ob.z - z1) / ((z2 - z1) || 0.0001);
      if (t >= 0 && t <= 1) {
        const ix = x1 + (x2 - x1) * t;
        if (Math.abs(ix - ob.x) <= ob.halfW + 0.15) {
          return false;
        }
      }
    }
  }
  return true;
}

function moveTowards(m: MonsterEntity, gx: number, gz: number, speed: number, dt: number): void {
  const dx = gx - m.x;
  const dz = gz - m.z;
  const d = Math.hypot(dx, dz);
  if (d > 0.05) {
    const step = Math.min(d, speed * dt);
    m.x += (dx / d) * step;
    m.z += (dz / d) * step;
    m.walkCycle += step * 4.0;
  }
}

function stepCurrentFloor(
  world: GameWorld,
  floorState: FloorRuntimeState,
  dt: number,
  events: SimEvent[],
  rng: () => number
): void {
  const doorsOpen = world.doorOpenAmount >= 0.72 || world.doorIntegrity <= 0;

  // 1. Survivors only board when explicitly accepted by player (NO auto-boarding!)
  for (const s of floorState.survivors) {
    if (s.state === 'dead' || s.state === 'boarded' || s.state === 'refused') continue;
    s.quoteTimer = Math.max(0, s.quoteTimer - dt);

    if (s.state === 'running_to_lift') {
      if (!doorsOpen && s.z < DOOR_Z) {
        moveTowards({ ...s, homeX: 0, homeZ: 0, hp: 100, maxHp: 100, type: 'neighbor', damageToDoor: 0, damageToPlayer: 0, state: 'wandering', stateTimer: 0, actionCooldown: 0, attackCooldown: 0, hitFlash: 0, staggerTimer: 0, lastKnownX: 0, lastKnownZ: 0, alertness: 0, patrolDir: 1, disguiseBroken: false } as unknown as MonsterEntity, 0, DOOR_Z - 0.65, s.speed, dt);
        const dx = 0 - s.x;
        const dz = DOOR_Z - 0.65 - s.z;
        const d = Math.hypot(dx, dz);
        if (d > 0.1) {
          const step = Math.min(d, s.speed * dt);
          s.x += (dx / d) * step;
          s.z += (dz / d) * step;
          s.walkCycle += step * 4.5;
        }
      } else {
        const targetZ = 0.55;
        const targetX = -0.8 + (world.passengers.length % 2) * 1.5;
        const dx = targetX - s.x;
        const dz = targetZ - s.z;
        const dist = Math.hypot(dx, dz);
        if (dist <= 0.35) {
          s.state = 'boarded';
          s.x = targetX;
          s.z = targetZ;
          world.passengers.push(s);
          world.moralScore++;
          events.push({ type: 'survivor_board', name: s.name });
          addLog(world, `${s.name} вошёл в кабину! (Поговорите на [E])`, 'success');
        } else {
          const step = Math.min(dist, s.speed * dt);
          s.x += (dx / dist) * step;
          s.z += (dz / dist) * step;
          s.walkCycle += step * 4.5;
        }
      }
    }
  }

  // 2. Auto-pickup items within 0.85m
  for (const item of floorState.items) {
    if (item.collected) continue;
    if (Math.hypot(world.player.x - item.x, world.player.z - item.z) <= 0.85) {
      collectItem(world, item, events);
    }
  }

  // 3. Guard companion defends threshold
  const guard = world.passengers.find((p) => p.role === 'guard' && p.hp > 0);
  if (guard) {
    guard.actionCooldown = Math.max(0, guard.actionCooldown - dt);
    if (guard.actionCooldown <= 0) {
      const threat = floorState.monsters.find(
        (m) =>
          m.state !== 'dead' &&
          m.state !== 'vanished' &&
          (m.state === 'chasing' || m.state === 'attacking') &&
          m.z > DOOR_Z - 6.0
      );
      if (threat) {
        guard.actionCooldown = 2.0;
        threat.hp -= 24;
        threat.hitFlash = 0.22;
        threat.staggerTimer = 0.65;
        threat.z -= 0.7;
        events.push({ type: 'guard_shot', x: guard.x, z: guard.z });
        events.push({ type: 'monster_hit', x: threat.x, z: threat.z });
        if (threat.hp <= 0) {
          threat.state = 'dead';
          world.monstersRepelled++;
          addLog(world, `${guard.name} обезвредил существо у дверей!`, 'success');
          events.push({ type: 'monster_kill', x: threat.x, z: threat.z });
        }
      }
    }
  }

  // 4. Smart Multi-State Monster AI (wandering -> listening -> searching -> detected -> chasing -> attacking -> lost_trail -> returning)
  const playerInsideCabin = world.player.z >= DOOR_Z - 0.15;
  const doorClosed = world.doorIntegrity > 0 && world.doorOpenAmount < 0.72;
  const lightBoost =
    (world.player.flashlightOn ? 4.5 : 0) +
    (playerInsideCabin && world.subsystems.cabinLightOn ? 3.0 : 0);

  for (const m of floorState.monsters) {
    if (m.state === 'dead' || m.state === 'vanished') continue;

    m.hitFlash = Math.max(0, m.hitFlash - dt);
    m.attackCooldown = Math.max(0, m.attackCooldown - dt);
    if (m.staggerTimer > 0) {
      m.staggerTimer = Math.max(0, m.staggerTimer - dt);
      continue;
    }

    // Special Archetype: Anomaly Stowaway Passenger inside the cabin
    if (m.type === 'anomaly_passenger') {
      m.stateTimer -= dt;
      if (m.stateTimer <= 0) {
        m.stateTimer = 3.5;
        world.power = Math.max(0, world.power - 3);
        if (world.player.hp > 15 && m.attackCooldown <= 0) {
          m.attackCooldown = 4.2;
          world.player.hp = Math.max(0, world.player.hp - 10);
          world.player.hurtTimer = 0.35;
          events.push({ type: 'player_hurt', amount: 10 });
          addLog(world, 'Безбилетный Пассажир схватил вас за плечо! Осветите его и нажмите [E]!', 'danger');
        }
      }
      continue;
    }

    const distToPlayer = Math.hypot(world.player.x - m.x, world.player.z - m.z);
    const losClear =
      (!playerInsideCabin || !doorClosed) &&
      hasLineOfSight(m.x, m.z, world.player.x, world.player.z, floorState.obstacles);

    // Special Archetype: Watcher
    if (m.type === 'watcher') {
      if (m.state === 'wandering') {
        m.stateTimer -= dt;
        if (doorsOpen && distToPlayer < 4.4) {
          m.state = 'vanished';
          addLog(world, 'Тёмный силуэт растворился в пустом коридоре.', 'info');
          events.push({ type: 'screamer', monsterType: 'watcher' });
        } else if (m.stateTimer <= 0) {
          m.state = 'searching';
          m.stateTimer = 3.0;
        }
      } else if (m.state === 'searching') {
        moveTowards(m, 0, Math.min(DOOR_Z - 2.4, m.z + 1.2), m.speed, dt);
        if (distToPlayer < 3.6 && doorsOpen) {
          m.state = 'vanished';
          world.screamerTimer = 0.45;
          events.push({ type: 'screamer', monsterType: 'watcher' });
          addLog(world, 'Силуэт мелькнул перед вами и пропал!', 'warning');
        }
      }
      continue;
    }

    // Special Archetype: Neighbor (starts disguised calmly as resident, distorts when close or lit)
    if (m.type === 'neighbor' && !m.disguiseBroken) {
      if (!playerInsideCabin && distToPlayer < 6.0 && losClear) {
        m.state = 'searching';
        moveTowards(m, world.player.x, world.player.z, 1.05, dt);
        if (distToPlayer < 3.2 || (world.player.flashlightOn && distToPlayer < 4.6)) {
          m.disguiseBroken = true;
          m.state = 'detected';
          m.stateTimer = 0.55;
          m.lastKnownX = world.player.x;
          m.lastKnownZ = world.player.z;
          events.push({ type: 'monster_screech', monsterType: 'neighbor' });
          addLog(
            world,
            'ЛИЦО «СОСЕДА» ВЫТЯНУЛОСЬ И РАСКРЫЛО ПАСТЬ! Он бросается в погоню!',
            'danger'
          );
        }
      } else {
        m.x += Math.sin(world.elapsedSeconds * 0.9) * 0.2 * dt;
      }
      continue;
    }

    // Sensory perception for Listener, Mimic, Breaker, and revealed Neighbor
    const heardNoise =
      m.type === 'listener'
        ? world.player.noiseLevel > 0.24 && distToPlayer < 13.5
        : world.player.noiseLevel > 0.42 && distToPlayer < 11.0;

    const sightRange =
      m.type === 'listener'
        ? world.player.flashlightOn
          ? 3.8
          : 1.35 // blind unless very close or bright flashlight
        : (world.player.crouching ? 4.2 : 7.5) + lightBoost;

    const spottedPlayer = losClear && distToPlayer <= sightRange;

    if (spottedPlayer) {
      if (m.state === 'wandering' || m.state === 'returning' || m.state === 'lost_trail') {
        m.state = 'detected';
        m.stateTimer = 0.4;
        world.consequences.noiseTriggeredHunts++;
      } else if (m.state !== 'attacking') {
        m.state = 'chasing';
      }
      m.lastKnownX = world.player.x;
      m.lastKnownZ = world.player.z;
      m.alertness = 1;
    } else if (heardNoise && m.state !== 'chasing' && m.state !== 'attacking') {
      m.lastKnownX = world.player.x;
      m.lastKnownZ = world.player.z;
      if (m.state === 'wandering' || m.state === 'returning') {
        m.state = 'listening';
        m.stateTimer = 0.75;
        if (m.type === 'listener' && world.screamerCooldown <= 0) {
          world.screamerCooldown = 8;
          events.push({ type: 'monster_screech', monsterType: 'listener' });
          addLog(world, 'Слушатель замер и повернул голову на ваш шум!', 'warning');
        }
      }
    }

    // State Machine Execution
    if (m.state === 'wandering') {
      const patrolZ = m.homeZ + m.patrolDir * 2.2;
      moveTowards(m, m.homeX, patrolZ, m.speed * 0.42, dt);
      if (Math.abs(m.z - patrolZ) < 0.2) {
        m.patrolDir = m.patrolDir === 1 ? -1 : 1;
      }
    } else if (m.state === 'listening') {
      m.stateTimer -= dt;
      if (m.stateTimer <= 0) {
        m.state = world.player.noiseLevel > 0.22 ? 'chasing' : 'searching';
        m.stateTimer = 4.0;
      }
    } else if (m.state === 'searching') {
      moveTowards(m, m.lastKnownX, m.lastKnownZ, m.speed * 0.65, dt);
      m.stateTimer -= dt;
      if (Math.hypot(m.x - m.lastKnownX, m.z - m.lastKnownZ) < 0.45 || m.stateTimer <= 0) {
        m.state = 'lost_trail';
        m.stateTimer = 2.4;
      }
    } else if (m.state === 'detected') {
      m.stateTimer -= dt;
      if (m.stateTimer <= 0) {
        m.state = 'chasing';
      }
    } else if (m.state === 'lost_trail') {
      m.stateTimer -= dt;
      if (m.stateTimer <= 0) {
        m.state = 'returning';
      }
    } else if (m.state === 'returning') {
      moveTowards(m, m.homeX, m.homeZ, m.speed * 0.55, dt);
      if (Math.hypot(m.x - m.homeX, m.z - m.homeZ) < 0.35) {
        m.state = 'wandering';
        m.alertness = 0;
      }
    } else if (m.state === 'chasing' || m.state === 'attacking') {
      // If player ran back inside cabin and closed the doors
      if (playerInsideCabin && doorClosed) {
        const goalX = 0;
        const goalZ = DOOR_Z - 0.55;
        const distDoor = Math.hypot(goalX - m.x, goalZ - m.z);
        if (distDoor > 0.4) {
          m.state = 'chasing';
          moveTowards(m, goalX, goalZ, m.speed, dt);
        } else {
          // If player hid silently without cabin light, monster hits door a couple times then loses trail!
          if (m.attackCooldown <= 0) {
            m.state = 'attacking';
            m.attackCooldown = m.type === 'breaker' ? 1.5 : 1.15;
            world.doorIntegrity = Math.max(0, world.doorIntegrity - m.damageToDoor);
            world.doorShake = m.type === 'breaker' ? 1.0 : 0.58;
            world.cameraShake = Math.max(world.cameraShake, m.type === 'breaker' ? 0.75 : 0.35);
            world.doorScratches = Math.min(18, world.doorScratches + (m.type === 'breaker' ? 2 : 1));
            events.push({
              type: 'door_slam',
              x: m.x,
              z: DOOR_Z,
              heavy: m.type === 'breaker',
            });

            if (world.doorIntegrity <= 0) {
              world.doorState = 'open';
              world.doorOpenAmount = 0.88;
              world.hitstopTimer = 0.08;
              world.cameraShake = 1.0;
              world.screamerTimer = 0.75;
              events.push({ type: 'door_break' });
              addLog(world, 'ДВЕРИ КАБИНЫ ВЫЛОМАНЫ!', 'danger');
            } else if (!world.subsystems.cabinLightOn && world.player.noiseLevel < 0.2 && rng() < 0.45) {
              m.state = 'lost_trail';
              m.stateTimer = 2.6;
              addLog(world, 'Тварь не видит вас в тёмной кабине и теряет след...', 'info');
            }
          }
        }
      } else {
        if (distToPlayer > 0.95) {
          m.state = 'chasing';
          moveTowards(m, m.lastKnownX, m.lastKnownZ, m.speed, dt);
          // Lost line of sight & quiet player -> loses trail!
          if (!spottedPlayer && !heardNoise && Math.hypot(m.x - m.lastKnownX, m.z - m.lastKnownZ) < 0.5) {
            m.state = 'lost_trail';
            m.stateTimer = 2.5;
          }
        } else {
          m.state = 'attacking';
          if (m.attackCooldown <= 0) {
            m.attackCooldown = 1.25;
            world.player.hp = Math.max(0, world.player.hp - m.damageToPlayer);
            world.player.hurtTimer = 0.45;
            world.cameraShake = 0.82;
            world.hitstopTimer = 0.06;
            events.push({ type: 'player_hurt', amount: m.damageToPlayer });
            addLog(world, `Тварь ранила вас! Осталось ОЗ: ${Math.round(world.player.hp)}`, 'danger');
          }
        }
      }
    }
  }
}

function grantItemBenefit(world: GameWorld, type: ItemType): void {
  if (type === 'battery') {
    world.player.batteries++;
    world.power = Math.min(100, world.power + 25);
    addLog(world, 'Подобрана батарея (+25% энергии и +1 резерв).', 'success');
  } else if (type === 'medkit') {
    world.player.medkits++;
    if (world.player.hp < 85) {
      world.player.hp = Math.min(world.player.maxHp, world.player.hp + 25);
    }
    addLog(world, `Подобрана аптечка (в сумке: ${world.player.medkits}, [H]).`, 'success');
  } else if (type === 'scrap') {
    world.doorIntegrity = Math.min(100, world.doorIntegrity + 25);
    addLog(world, 'Установлен ремкомплект: +25% прочности дверей.', 'success');
  } else if (type === 'fuse') {
    world.player.fuses++;
    addLog(world, `Найден предохранитель (в сумке: ${world.player.fuses})!`, 'success');
  }
}

function collectItem(
  world: GameWorld,
  item: FloorRuntimeState['items'][number],
  events: SimEvent[]
): void {
  item.collected = true;
  grantItemBenefit(world, item.type);
  events.push({ type: 'pickup', itemType: item.type, x: item.x, z: item.z });
}

export function triggerVictory(
  world: GameWorld,
  events: SimEvent[],
  ending: EndingType = 'good'
): void {
  world.evacuationTriggered = true;
  world.endingType = ending;
  world.screen = 'gameover';
  world.outcome = 'victory';
  addLog(world, 'Вы достигли 0-го этажа и завершили спуск!', 'success');
  events.push({ type: 'victory', ending });
}

export function saveGameProgress(world: GameWorld, storage?: Storage): void {
  try {
    const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
    if (!store) return;
    const snap: SavedGameSnapshot = {
      version: 3,
      savedAt: Date.now(),
      currentFloor: world.currentFloor,
      chapter: world.chapter,
      power: world.power,
      doorIntegrity: world.doorIntegrity,
      doorScratches: world.doorScratches,
      player: world.player,
      subsystems: world.subsystems,
      quests: world.quests,
      consequences: world.consequences,
      passengers: world.passengers,
      floors: world.floors,
      logs: world.logs.slice(0, 12),
      collectedLore: world.collectedLore,
      talkedSurvivorIds: world.talkedSurvivorIds,
      secretCluesCount: world.secretCluesCount,
      moralScore: world.moralScore,
      elapsedSeconds: world.elapsedSeconds,
      floorsTraveled: world.floorsTraveled,
      monstersRepelled: world.monstersRepelled,
    };
    store.setItem(SAVE_STORAGE_KEY, JSON.stringify(snap));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadGameProgress(storage?: Storage): GameWorld | null {
  try {
    const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
    if (!store) return null;
    const raw = store.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    const snap = JSON.parse(raw) as SavedGameSnapshot;
    if (!snap || snap.version !== 3) return null;

    const world = createNewWorld();
    world.currentFloor = snap.currentFloor;
    world.chapter = snap.chapter ?? chapterFromFloor(snap.currentFloor);
    world.floorProgress = snap.currentFloor;
    world.power = snap.power;
    world.doorIntegrity = snap.doorIntegrity;
    world.doorScratches = snap.doorScratches;
    world.player = { ...world.player, ...snap.player };
    world.subsystems = { ...world.subsystems, ...snap.subsystems };
    world.quests = snap.quests?.length ? snap.quests : world.quests;
    world.consequences = { ...world.consequences, ...snap.consequences };
    world.passengers = snap.passengers ?? [];
    world.floors = snap.floors ?? world.floors;
    world.logs = snap.logs?.length ? snap.logs : world.logs;
    world.collectedLore = snap.collectedLore ?? [];
    world.talkedSurvivorIds = snap.talkedSurvivorIds ?? [];
    world.secretCluesCount = snap.secretCluesCount ?? 0;
    world.moralScore = snap.moralScore ?? 0;
    world.elapsedSeconds = snap.elapsedSeconds ?? 0;
    world.floorsTraveled = snap.floorsTraveled ?? 0;
    world.monstersRepelled = snap.monstersRepelled ?? 0;
    return world;
  } catch {
    return null;
  }
}

export function clearSavedGame(storage?: Storage): void {
  try {
    const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
    store?.removeItem(SAVE_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export function loadSettings(storage?: Storage): GameSettings {
  try {
    const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
    if (!store) return { ...DEFAULT_SETTINGS };
    const raw = store.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: GameSettings, storage?: Storage): void {
  try {
    const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
    store?.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore
  }
}
