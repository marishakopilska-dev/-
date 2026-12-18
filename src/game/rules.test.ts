import test from 'node:test';
import assert from 'node:assert/strict';
import {
  chooseEnding,
  closeActiveLore,
  closeBranchDialogue,
  closeDoors,
  createNewWorld,
  inspectDoorListening,
  loadGameProgress,
  openDoors,
  PlayerInput,
  repairBrokenButton,
  repairCabinFuse,
  resolveFloorInteractable,
  saveGameProgress,
  selectDialogueChoice,
  setRadioChannel,
  SimEvent,
  startElevatorToFloor,
  stepWorld,
  toggleCabinLight,
  triggerEmergencyMode,
  triggerLookInteraction,
} from './rules';
import { DOOR_Z } from './types';

const NO_INPUT: PlayerInput = {
  forward: false,
  backward: false,
  left: false,
  right: false,
  sprint: false,
  yawDelta: 0,
  pitchDelta: 0,
  interactJustPressed: false,
  closeDoorJustPressed: false,
};

test('world initializes at floor 20 with chapter 1 quests and floor lock at 16', () => {
  const world = createNewWorld();
  assert.equal(world.currentFloor, 20);
  assert.equal(world.chapter, 1);
  assert.equal(world.doorState, 'closed');
  assert.equal(world.power, 100);
  assert.equal(world.doorIntegrity, 100);
  assert.equal(world.subsystems.unlockedMinFloor, 16);
  assert.ok(world.quests.some((q) => q.id === 'q_power_18' && q.status === 'active'));
  assert.ok(world.player.z > DOOR_Z);
  assert.equal(world.player.yaw, 0);
});

test('WASD movement stays inside closed cabin, crouches silently, and collides with corridor obstacles', () => {
  const world = createNewWorld();
  for (let i = 0; i < 40; i++) {
    stepWorld(world, { ...NO_INPUT, forward: true }, 0.05, () => 0.99);
  }
  assert.ok(world.player.z >= DOOR_Z + 0.3, `Expected z >= ${DOOR_Z + 0.3}, got ${world.player.z}`);

  // Toggle crouch stealth
  stepWorld(world, { ...NO_INPUT, crouchToggleJustPressed: true }, 0.05, () => 0.99);
  assert.equal(world.player.crouching, true);

  const events: SimEvent[] = [];
  openDoors(world, events);
  for (let i = 0; i < 20; i++) {
    stepWorld(world, NO_INPUT, 0.05, () => 0.99);
  }
  assert.equal(world.doorState, 'open');

  // Walk crouched forward into corridor: low noise!
  for (let i = 0; i < 30; i++) {
    stepWorld(world, { ...NO_INPUT, forward: true }, 0.05, () => 0.99);
  }
  assert.ok(world.player.z < DOOR_Z - 1.0);
  assert.ok(world.player.noiseLevel <= 0.25, `Expected low crouch noise, got ${world.player.noiseLevel}`);
});

test('progression locks below floor 16 until floor 18 breaker is fixed, then floor 13 pulls cabin', () => {
  const world = createNewWorld();
  const events: SimEvent[] = [];

  // Cannot go to floor 12 before unlocking
  const blocked = startElevatorToFloor(world, 12, events);
  assert.equal(blocked, false);
  assert.equal(world.targetFloor, null);

  // Move to floor 18, resolve fuse cabinet & breaker box
  world.currentFloor = 18;
  world.floorProgress = 18;
  const f18 = world.floors[18];
  assert.ok(resolveFloorInteractable(world, f18, 'cab_18_fuse', events));
  assert.ok(resolveFloorInteractable(world, f18, 'brk_18', events));
  assert.equal(world.subsystems.unlockedMinFloor, 12);
  assert.equal(world.quests.find((q) => q.id === 'q_power_18')?.status, 'completed');
  assert.equal(world.quests.find((q) => q.id === 'q_floor13_mystery')?.status, 'active');

  // Now ride from 18 to 12 -> elevator should pull itself to forbidden Floor 13 at 14!
  const started = startElevatorToFloor(world, 12, events);
  assert.equal(started, true);
  for (let i = 0; i < 200; i++) {
    stepWorld(world, NO_INPUT, 0.05, () => 0.99);
  }
  assert.equal(world.subsystems.floor13PullDone, true);
  assert.equal(world.currentFloor, 13);
  assert.equal(world.chapter, 2);
});

test('locked steel door on floor 16 requires basement_key from floor 17 cabinet', () => {
  const world = createNewWorld();
  const events: SimEvent[] = [];
  const f16 = world.floors[16];
  const f17 = world.floors[17];

  // Without key, door stays locked
  assert.equal(resolveFloorInteractable(world, f16, 'door_16_lock', events), false);

  // Collect key on floor 17
  assert.equal(resolveFloorInteractable(world, f17, 'cab_17_key', events), true);
  assert.ok(world.player.keys.includes('basement_key'));

  // Now floor 16 steel door opens & completes quest
  assert.equal(resolveFloorInteractable(world, f16, 'door_16_lock', events), true);
  assert.equal(world.quests.find((q) => q.id === 'q_basement_16')?.status, 'completed');
});

test('survivors do NOT auto-board; player must talk and accept or refuse', () => {
  const world = createNewWorld();
  const events: SimEvent[] = [];
  startElevatorToFloor(world, 19, events);
  for (let i = 0; i < 60; i++) {
    stepWorld(world, NO_INPUT, 0.05, () => 0.99);
  }
  assert.equal(world.currentFloor, 19);
  openDoors(world, events);
  for (let i = 0; i < 120; i++) {
    stepWorld(world, NO_INPUT, 0.05, () => 0.99);
  }
  // Still waiting in corridor — zero auto-boarding!
  assert.equal(world.passengers.length, 0);
  const surv = world.floors[19].survivors[0];
  assert.equal(surv.state, 'waiting');

  // Talk & accept Ivan
  world.lookTarget = { kind: 'survivor', id: surv.id, label: `Поговорить: ${surv.name}` };
  triggerLookInteraction(world, events);
  assert.ok(world.activeBranchDialogue);
  assert.equal(world.activeBranchDialogue.isScreening, true);

  selectDialogueChoice(world, 's19_accept', events);
  closeBranchDialogue(world);
  for (let i = 0; i < 200; i++) {
    stepWorld(world, NO_INPUT, 0.05, () => 0.99);
  }
  assert.equal(world.passengers.length, 1);
  assert.equal(world.passengers[0].name, 'Иван Егоров');

  // Refusing a survivor records consequence
  const wRefuse = createNewWorld();
  wRefuse.currentFloor = 14;
  wRefuse.lookTarget = { kind: 'survivor', id: 's_14', label: 'Сергей' };
  triggerLookInteraction(wRefuse, events);
  selectDialogueChoice(wRefuse, 's14_refuse', events);
  assert.equal(wRefuse.floors[14].survivors[0].state, 'refused');
  assert.ok(wRefuse.consequences.refusedSurvivorNames.includes('Сергей Петров'));
});

test('floor 8 mimic trap ambushes if accepted and flees if confronted', () => {
  const events: SimEvent[] = [];

  const wTrap = createNewWorld();
  wTrap.currentFloor = 8;
  wTrap.lookTarget = { kind: 'survivor', id: 's_8_mimic', label: 'Анна (?)' };
  triggerLookInteraction(wTrap, events);
  selectDialogueChoice(wTrap, 'mimic_accept', events);
  assert.equal(wTrap.consequences.mimicInfiltrated, true);
  assert.ok(wTrap.floors[8].monsters.some((m) => m.type === 'mimic' && m.state === 'chasing'));

  const wSpot = createNewWorld();
  wSpot.currentFloor = 8;
  wSpot.lookTarget = { kind: 'survivor', id: 's_8_mimic', label: 'Анна (?)' };
  triggerLookInteraction(wSpot, events);
  selectDialogueChoice(wSpot, 'mimic_probe', events);
  assert.equal(wSpot.consequences.mimicInfiltrated, false);
  assert.equal(wSpot.monstersRepelled, 1);
});

test('listener ignores quiet crouched dark player and triggers listening->chasing on sprint noise', () => {
  const world = createNewWorld();
  world.currentFloor = 17;
  world.floorProgress = 17;
  world.doorState = 'open';
  world.doorOpenAmount = 1;
  world.player.crouching = true;
  world.player.flashlightOn = false;
  world.player.z = DOOR_Z - 2.0;

  const listener = world.floors[17].monsters[0];
  assert.equal(listener.type, 'listener');
  listener.z = DOOR_Z - 9.0;

  // Quiet crouch without flashlight -> listener stays wandering
  for (let i = 0; i < 15; i++) {
    stepWorld(world, { ...NO_INPUT, forward: true }, 0.05, () => 0.99);
  }
  assert.equal(listener.state, 'wandering');

  // Stand up and sprint -> noise spikes and listener transitions to listening/chasing
  world.player.crouching = false;
  for (let i = 0; i < 30; i++) {
    stepWorld(world, { ...NO_INPUT, forward: true, sprint: true }, 0.05, () => 0.99);
  }
  const alertedState: string = listener.state;
  assert.ok(
    alertedState === 'listening' || alertedState === 'chasing' || alertedState === 'detected',
    `Expected alert state, got ${alertedState}`
  );
});

test('neighbor breaks disguise when approached with flashlight', () => {
  const world = createNewWorld();
  world.currentFloor = 16;
  world.floorProgress = 16;
  world.doorState = 'open';
  world.doorOpenAmount = 1;
  world.player.flashlightOn = true;
  world.player.z = DOOR_Z - 9.5;

  const neighbor = world.floors[16].monsters[0];
  assert.equal(neighbor.type, 'neighbor');
  assert.equal(neighbor.disguiseBroken, false);
  neighbor.z = DOOR_Z - 12.2;

  for (let i = 0; i < 15; i++) {
    stepWorld(world, NO_INPUT, 0.05, () => 0.99);
  }
  assert.equal(neighbor.disguiseBroken, true);
  assert.ok(neighbor.state === 'detected' || neighbor.state === 'chasing');
});

test('cabin subsystems: radio channels detect floor threats, fusebox repairs blown fuse, listening [Q] inspects door', () => {
  const world = createNewWorld();
  const events: SimEvent[] = [];

  // Radio detection on Floor 17 (Listener)
  world.currentFloor = 17;
  setRadioChannel(world, 2, events);
  assert.equal(world.subsystems.radioOn, true);
  assert.ok(world.logs[0].text.includes('Слушатель') || world.logs[0].text.includes('когтей'));

  // Door listening [Q]
  const heard = inspectDoorListening(world, events);
  assert.ok(heard.length > 0);
  assert.equal(world.subsystems.doorListenDanger, true);

  // Blown fuse blocks travel until replaced
  world.subsystems.blownFuse = true;
  assert.equal(startElevatorToFloor(world, 18, events), false);
  assert.equal(repairCabinFuse(world, events), true);
  assert.equal(world.subsystems.blownFuse, false);

  // Broken button repair
  world.subsystems.brokenButtons = [18];
  assert.equal(startElevatorToFloor(world, 18, events), false);
  assert.equal(repairBrokenButton(world, 18, events), true);
  assert.equal(world.subsystems.brokenButtons.length, 0);

  // Cabin light toggle
  const prevLight = world.subsystems.cabinLightOn;
  toggleCabinLight(world, events);
  assert.equal(world.subsystems.cabinLightOn, !prevLight);
});

test('moving prop shifts silently when player turns around in corridor', () => {
  const world = createNewWorld();
  world.currentFloor = 19;
  world.player.z = DOOR_Z - 3.0;
  const prop = world.floors[19].movingProp!;
  assert.equal(prop.shifted, false);

  stepWorld(world, { ...NO_INPUT, yawDelta: 2.5 }, 0.05, () => 0.99);
  assert.equal(prop.shifted, true);
  assert.equal(prop.x, prop.altX);
});

test('monster slams closed doors and breaches at 0%', () => {
  const world = createNewWorld();
  world.currentFloor = 13;
  world.floorProgress = 13;
  world.doorState = 'closed';
  world.doorOpenAmount = 0;
  world.doorIntegrity = 15;
  const breaker = world.floors[13].monsters.find((m) => m.type === 'breaker')!;
  breaker.state = 'chasing';
  breaker.z = DOOR_Z - 0.55;
  breaker.x = 0;
  breaker.attackCooldown = 0;

  let sawSlam = false;
  let sawBreak = false;
  for (let i = 0; i < 60; i++) {
    const evs = stepWorld(world, NO_INPUT, 0.05, () => 0.99);
    if (evs.some((e) => e.type === 'door_slam')) sawSlam = true;
    if (evs.some((e) => e.type === 'door_break')) sawBreak = true;
  }
  assert.ok(sawSlam);
  assert.ok(sawBreak);
  assert.equal(world.doorIntegrity, 0);
});

test('collecting lore restores memory and unlocks secret ending alongside good, bad, and consumed endings', () => {
  const events: SimEvent[] = [];

  // Secret ending requires >=3 clues AND memoryRestored
  const wSecret = createNewWorld();
  wSecret.currentFloor = 13;
  const f13Lore = wSecret.floors[13].loreItems[0];
  wSecret.lookTarget = {
    kind: 'lore',
    id: f13Lore.id,
    loreId: f13Lore.loreId,
    loreKind: f13Lore.kind,
    label: 'Кассета',
  };
  triggerLookInteraction(wSecret, events);
  closeActiveLore(wSecret);
  assert.equal(wSecret.consequences.memoryRestored, true);
  wSecret.secretCluesCount = 3;
  chooseEnding(wSecret, 'secret', events);
  assert.equal(wSecret.endingType, 'secret');

  // Good ending
  const wGood = createNewWorld();
  wGood.moralScore = 1;
  chooseEnding(wGood, 'shutdown', events);
  assert.equal(wGood.endingType, 'good');

  // Consumed ending if escaping after refusing >= 2 survivors
  const wConsumed = createNewWorld();
  wConsumed.consequences.refusedSurvivorNames = ['Иван Егоров', 'Сергей Петров'];
  chooseEnding(wConsumed, 'escape', events);
  assert.equal(wConsumed.endingType, 'consumed');

  // Bad ending
  const wBad = createNewWorld();
  chooseEnding(wBad, 'escape', events);
  assert.equal(wBad.endingType, 'bad');
});

test('emergency mode clears jam and restores reserve power', () => {
  const world = createNewWorld();
  world.elevatorState = 'jammed';
  world.targetFloor = 16;
  world.power = 5;
  const events: SimEvent[] = [];
  triggerEmergencyMode(world, events);
  assert.equal(world.elevatorState, 'moving');
  assert.ok(world.power >= 20);
});

test('v3 saveGameProgress and loadGameProgress roundtrip quests, subsystems, and consequences', () => {
  const store = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  } as unknown as Storage;

  const world = createNewWorld();
  world.currentFloor = 14;
  world.chapter = 2;
  world.power = 72;
  world.secretCluesCount = 2;
  world.subsystems.unlockedMinFloor = 12;
  world.consequences.openedFloor13 = true;
  world.player.keys = ['basement_key'];
  saveGameProgress(world, mockStorage);

  const loaded = loadGameProgress(mockStorage);
  assert.ok(loaded);
  assert.equal(loaded.currentFloor, 14);
  assert.equal(loaded.chapter, 2);
  assert.equal(loaded.power, 72);
  assert.equal(loaded.secretCluesCount, 2);
  assert.equal(loaded.subsystems.unlockedMinFloor, 12);
  assert.equal(loaded.consequences.openedFloor13, true);
  assert.deepEqual(loaded.player.keys, ['basement_key']);
});

test('SPACE shortcut closes open doors inside cabin', () => {
  const world = createNewWorld();
  const events: SimEvent[] = [];
  openDoors(world, events);
  for (let i = 0; i < 20; i++) {
    stepWorld(world, NO_INPUT, 0.05, () => 0.99);
  }
  assert.equal(world.doorState, 'open');

  stepWorld(world, { ...NO_INPUT, closeDoorJustPressed: true }, 0.05);
  assert.equal(world.doorState, 'closing');
  closeDoors(world, events);
});
