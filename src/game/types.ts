export type GameScreenState = 'title' | 'playing' | 'paused' | 'gameover';

export type GameOutcome = 'victory' | 'defeat' | null;

export type EndingType = 'good' | 'bad' | 'secret' | 'consumed';

export type ChapterId = 1 | 2 | 3 | 4 | 5;

export type DoorState = 'open' | 'opening' | 'closed' | 'closing';

export type ElevatorMoveState = 'idle' | 'moving' | 'jammed' | 'blackout';

export type MonsterType =
  | 'neighbor'
  | 'listener'
  | 'mimic'
  | 'anomaly_passenger'
  | 'breaker'
  | 'watcher';

export type MonsterAIState =
  | 'wandering'
  | 'searching'
  | 'listening'
  | 'detected'
  | 'chasing'
  | 'attacking'
  | 'lost_trail'
  | 'returning'
  | 'inside_cabin'
  | 'vanished'
  | 'dead';

export type SurvivorRole = 'guard' | 'nurse' | 'engineer' | 'child' | 'resident';

export type ItemType = 'battery' | 'medkit' | 'scrap' | 'fuse';

export type KeyId =
  | 'basement_key'
  | 'metro_key'
  | 'hospital_key'
  | 'bunker_code'
  | 'core_card';

export type LoreKind = 'note' | 'diary' | 'cassette' | 'photo' | 'document' | 'phone';

export interface LoreEntry {
  id: string;
  chapter: ChapterId;
  floor: number;
  kind: LoreKind;
  title: string;
  author: string;
  date: string;
  body: string;
  isSecretTruth?: boolean;
}

export interface FloorLoreItem {
  id: string;
  loreId: string;
  kind: LoreKind;
  x: number;
  z: number;
  collected: boolean;
}

export interface DialogueChoice {
  id: string;
  text: string;
  reply: string;
  trustDelta?: number;
  unlocksSecret?: boolean;
  givesItem?: ItemType;
  givesKey?: KeyId;
  action?: 'accept' | 'refuse' | 'probe' | 'confront' | 'mediate_keep' | 'mediate_calm';
  triggersLog?: string;
}

export interface DialogueTree {
  survivorId: string;
  greeting: string;
  screeningHint?: string;
  choices: DialogueChoice[];
}

export interface ActiveDialogueState {
  survivorId: string;
  speaker: string;
  roleLabel: string;
  text: string;
  hint?: string;
  isScreening: boolean;
  isConflict?: boolean;
  choices: DialogueChoice[];
  completed: boolean;
}

export interface QuestState {
  id: string;
  chapter: ChapterId;
  title: string;
  situation: string;
  objective: string;
  danger: string;
  reward: string;
  failureConsequence: string;
  status: 'pending' | 'active' | 'completed' | 'failed';
  targetFloor: number;
  progress: number;
  maxProgress: number;
}

export type FloorInteractableKind =
  | 'breaker_box'
  | 'locked_door'
  | 'cabinet'
  | 'switch'
  | 'altar_13';

export interface FloorInteractable {
  id: string;
  kind: FloorInteractableKind;
  label: string;
  x: number;
  z: number;
  resolved: boolean;
  requiredKey?: KeyId;
  givesKey?: KeyId;
  givesItem?: ItemType;
  unlocksFloor?: number;
  questId?: string;
  noteText?: string;
}

export interface FloorObstacle {
  id: string;
  kind: 'crate' | 'gurney' | 'pillar' | 'barricade' | 'rack';
  x: number;
  z: number;
  halfW: number;
  halfD: number;
  height: number;
  blocksSight: boolean;
}

export interface MovingPropState {
  id: string;
  kind: 'chair' | 'wheelchair' | 'mannequin';
  x: number;
  z: number;
  altX: number;
  altZ: number;
  yaw: number;
  shifted: boolean;
}

export interface PlayerState {
  x: number;
  z: number;
  yaw: number;
  pitch: number;
  vx: number;
  vz: number;
  hp: number;
  maxHp: number;
  walkCycle: number;
  hurtTimer: number;
  headBob: number;
  noiseLevel: number;
  flashlightOn: boolean;
  crouching: boolean;
  stamina: number;
  fuses: number;
  batteries: number;
  medkits: number;
  keys: KeyId[];
}

export interface SurvivorEntity {
  id: string;
  name: string;
  role: SurvivorRole;
  x: number;
  z: number;
  hp: number;
  maxHp: number;
  speed: number;
  state: 'waiting' | 'running_to_lift' | 'boarded' | 'refused' | 'dead';
  quote: string;
  quoteTimer: number;
  actionCooldown: number;
  walkCycle: number;
  floorFound: number;
  talkedTo?: boolean;
  isMimicTrap?: boolean;
  suspiciousNote?: string;
}

export interface MonsterEntity {
  id: string;
  type: MonsterType;
  x: number;
  z: number;
  homeX: number;
  homeZ: number;
  hp: number;
  maxHp: number;
  speed: number;
  damageToDoor: number;
  damageToPlayer: number;
  state: MonsterAIState;
  stateTimer: number;
  attackCooldown: number;
  walkCycle: number;
  hitFlash: number;
  staggerTimer: number;
  lastKnownX: number;
  lastKnownZ: number;
  alertness: number; // 0..1
  patrolDir: 1 | -1;
  disguiseBroken: boolean;
  mimicVoiceName?: string;
  whisperLine?: string;
}

export interface FloorItem {
  id: string;
  type: ItemType;
  x: number;
  z: number;
  collected: boolean;
}

export interface FloorConfig {
  floor: number;
  chapter: ChapterId;
  chapterTitle: string;
  name: string;
  subtitle: string;
  dangerTier: 'safe' | 'caution' | 'danger' | 'critical' | 'evacuation';
  lightLevel: number;
  flickerRate: number;
  blackoutChance: number;
  jamChance: number;
  hasBlood: boolean;
  hasSparks: boolean;
  description: string;
  roomLabels: [string, string, string];
  situationHint: string;
}

export interface FloorRuntimeState {
  config: FloorConfig;
  visited: boolean;
  cleared: boolean;
  powerRestored: boolean;
  survivors: SurvivorEntity[];
  monsters: MonsterEntity[];
  items: FloorItem[];
  loreItems: FloorLoreItem[];
  interactables: FloorInteractable[];
  obstacles: FloorObstacle[];
  movingProp?: MovingPropState;
  scratchesOnWalls: number;
}

export interface LogEntry {
  id: number;
  floor: number;
  text: string;
  severity: 'info' | 'warning' | 'danger' | 'success';
  timestamp: string;
}

export interface GameSettings {
  soundEnabled: boolean;
  volume: number;
  scanlines: boolean;
  mouseSensitivity: number;
}

export type LookTarget =
  | { kind: 'button_floor'; floor: number; label: string }
  | { kind: 'button_open'; label: string }
  | { kind: 'button_close'; label: string }
  | { kind: 'button_emergency'; label: string }
  | { kind: 'cabin_fusebox'; label: string }
  | { kind: 'cabin_lightswitch'; label: string }
  | { kind: 'cabin_radio'; label: string }
  | { kind: 'cabin_crt'; label: string }
  | { kind: 'cabin_peephole'; label: string }
  | { kind: 'floor_interactable'; id: string; interactKind: FloorInteractableKind; label: string }
  | { kind: 'item'; id: string; itemType: ItemType; label: string }
  | { kind: 'lore'; id: string; loreId: string; loreKind: LoreKind; label: string }
  | { kind: 'survivor'; id: string; label: string }
  | { kind: 'monster_anomaly'; id: string; label: string }
  | { kind: 'exit_gate'; label: string }
  | null;

export interface CabinSubsystems {
  cabinLightOn: boolean;
  fuseIntegrity: number; // 0..100
  blownFuse: boolean;
  brokenButtons: number[];
  radioOn: boolean;
  radioChannel: 1 | 2 | 3;
  systemsModalTab: 'radio' | 'fusebox' | null;
  listeningAtDoor: boolean;
  doorListenText: string | null;
  doorListenDanger: boolean;
  crtGlitchTimer: number;
  cabinKnockTimer: number;
  unlockedMinFloor: number; // 16 initially -> unlocks deeper as quests & keys progress
  floor13PullDone: boolean;
  floor13ForbiddenWarned: boolean;
  cabinStowawayAlerted: boolean;
}

export interface AnomalyState {
  phantomPassengerTimer: number;
  mirrorShadowTimer: number;
  negativeFloorText: string | null;
  negativeFloorTimer: number;
  dispatcherLine: string | null;
  dispatcherTimer: number;
  doorGhostTimer: number;
  echoVoiceTimer: number;
  lastTurnYaw: number;
}

export interface ConsequenceFlags {
  refusedSurvivorNames: string[];
  deadSurvivorNames: string[];
  openedFloor13: boolean;
  mimicInfiltrated: boolean;
  noiseTriggeredHunts: number;
  powerBlackoutStrands: number;
  dispatcherExposed: boolean;
  memoryRestored: boolean;
}

export interface GameWorld {
  screen: GameScreenState;
  outcome: GameOutcome;
  endingType: EndingType | null;
  defeatReason: string;
  chapter: ChapterId;
  currentFloor: number;
  targetFloor: number | null;
  floorProgress: number;
  elevatorState: ElevatorMoveState;
  emergencyMode: boolean;
  emergencyTimer: number;
  doorState: DoorState;
  doorOpenAmount: number; // 0 = closed, 1 = open
  doorIntegrity: number; // 0..100
  doorShake: number;
  doorScratches: number;
  power: number; // 0..100
  maxPassengers: number;
  player: PlayerState;
  subsystems: CabinSubsystems;
  quests: QuestState[];
  consequences: ConsequenceFlags;
  passengers: SurvivorEntity[];
  floors: Record<number, FloorRuntimeState>;
  logs: LogEntry[];
  nextLogId: number;
  elapsedSeconds: number;
  floorsTraveled: number;
  monstersRepelled: number;
  panelOpen: boolean;
  journalOpen: boolean;
  endingChoiceOpen: boolean;
  lookTarget: LookTarget;
  activePrompt: string | null;
  activeDialogue: { speaker: string; text: string; timer: number } | null;
  activeLore: LoreEntry | null;
  activeBranchDialogue: ActiveDialogueState | null;
  collectedLore: LoreEntry[];
  talkedSurvivorIds: string[];
  secretCluesCount: number;
  moralScore: number;
  anomaly: AnomalyState;
  passengerBanterTimer: number;
  cameraShake: number;
  hitstopTimer: number;
  blackoutTimer: number;
  screamerTimer: number;
  screamerCooldown: number;
  jamRepairProgress: number;
  evacuationTriggered: boolean;
  lastSavedAt: number;
  pressedButtonFlash: { key: string; timer: number } | null;
}

export interface SavedGameSnapshot {
  version: number;
  savedAt: number;
  currentFloor: number;
  chapter: ChapterId;
  power: number;
  doorIntegrity: number;
  doorScratches: number;
  player: PlayerState;
  subsystems: CabinSubsystems;
  quests: QuestState[];
  consequences: ConsequenceFlags;
  passengers: SurvivorEntity[];
  floors: Record<number, FloorRuntimeState>;
  logs: LogEntry[];
  collectedLore: LoreEntry[];
  talkedSurvivorIds: string[];
  secretCluesCount: number;
  moralScore: number;
  elapsedSeconds: number;
  floorsTraveled: number;
  monstersRepelled: number;
}

// 3D First-Person World Constants (meters, Y-up, -Z is forward out the elevator doors)
export const CABIN_HALF_W = 1.35;
export const CABIN_HALF_D = 1.45;
export const CABIN_HEIGHT = 2.55;
export const PLAYER_EYE_Y = 1.62;
export const PLAYER_CROUCH_EYE_Y = 1.12;
export const DOOR_Z = -1.45;
export const CORRIDOR_HALF_W = 1.55;
export const CORRIDOR_END_Z = -23.5;
export const CORRIDOR_HEIGHT = 2.65;
export const MAX_PASSENGERS = 6;
export const SAVE_STORAGE_KEY = 'last_lift_fps_save_v3';
export const SETTINGS_STORAGE_KEY = 'last_lift_fps_settings_v1';
