import React from 'react';
import {
  BatteryCharging,
  Shield,
  Heart,
  Users,
  Volume2,
  VolumeX,
  Pause,
  SlidersHorizontal,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  RotateCcw,
  RotateCw,
  DoorClosed,
  DoorOpen,
  Hand,
  MousePointerClick,
  BookOpen,
  Radio,
  Flashlight,
  Ear,
  Zap,
  Cross,
  EyeOff,
} from 'lucide-react';
import { ChapterId, GameSettings, GameWorld } from '../game/types';

export interface HudSnapshot {
  chapter: ChapterId;
  chapterTitle: string;
  currentFloor: number;
  targetFloor: number | null;
  negativeFloorText: string | null;
  elevatorState: GameWorld['elevatorState'];
  doorState: GameWorld['doorState'];
  doorIntegrity: number;
  power: number;
  playerHp: number;
  noiseLevel: number;
  stamina: number;
  crouching: boolean;
  flashlightOn: boolean;
  cabinLightOn: boolean;
  blownFuse: boolean;
  medkits: number;
  fuses: number;
  keysCount: number;
  listeningAtDoor: boolean;
  doorListenText: string | null;
  doorListenDanger: boolean;
  activeQuestTitle: string | null;
  activeQuestObjective: string | null;
  unlockedMinFloor: number;
  passengerCount: number;
  maxPassengers: number;
  collectedLoreCount: number;
  secretCluesCount: number;
  logs: GameWorld['logs'];
  panelOpen: boolean;
  journalOpen: boolean;
  systemsOpen: boolean;
  modalBlocking: boolean;
  emergencyCooldown: number;
  blackout: boolean;
  floorName: string;
  activePrompt: string | null;
  activeDialogue: { speaker: string; text: string } | null;
  dispatcherLine: string | null;
  screamerActive: boolean;
  pointerLocked: boolean;
}

export type TouchAction =
  | 'forward'
  | 'backward'
  | 'left'
  | 'right'
  | 'lookLeft'
  | 'lookRight';

interface GameHUDProps {
  hud: HudSnapshot;
  settings: GameSettings;
  onTogglePanel: () => void;
  onToggleJournal: () => void;
  onOpenSystems: () => void;
  onToggleFlashlight: () => void;
  onToggleCrouch: () => void;
  onListenDoor: () => void;
  onUseMedkit: () => void;
  onTogglePointerLock: () => void;
  onToggleSound: () => void;
  onPause: () => void;
  onToggleDoors: () => void;
  onInteract: () => void;
  onTouchAction: (action: TouchAction, active: boolean) => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  hud,
  settings,
  onTogglePanel,
  onToggleJournal,
  onOpenSystems,
  onToggleFlashlight,
  onToggleCrouch,
  onListenDoor,
  onUseMedkit,
  onTogglePointerLock,
  onToggleSound,
  onPause,
  onToggleDoors,
  onInteract,
  onTouchAction,
}) => {
  const powerInt = Math.round(hud.power);
  const doorInt = Math.round(hud.doorIntegrity);
  const hpInt = Math.round(hud.playerHp);
  const noisePct = Math.round(Math.min(1, hud.noiseLevel) * 100);

  const bindTouch = (action: TouchAction) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.stopPropagation();
      onTouchAction(action, true);
    },
    onPointerUp: () => onTouchAction(action, false),
    onPointerLeave: () => onTouchAction(action, false),
    onPointerCancel: () => onTouchAction(action, false),
  });

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-2 sm:p-4">
      {/* Screamer red vignette flash */}
      {hud.screamerActive && (
        <div
          className="fixed inset-0 pointer-events-none z-10"
          style={{
            background:
              'radial-gradient(circle, rgba(220,38,38,0.12) 25%, rgba(127,29,29,0.72) 100%)',
          }}
        />
      )}

      {/* Center First-Person Reticle & Crosshair Interaction Prompt */}
      {!hud.modalBlocking && (
        <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none flex flex-col items-center">
          <div
            className={`w-2.5 h-2.5 border transition-colors ${
              hud.activePrompt
                ? 'border-[#fbbf24] bg-[#fbbf24]/80 scale-125'
                : hud.crouching
                ? 'border-[#86efac]/70 bg-transparent scale-75'
                : 'border-[#e4dfd5]/65 bg-transparent'
            }`}
          />
          {hud.activePrompt && (
            <div
              data-testid="hud-prompt"
              className="mt-3 px-2.5 py-1 bg-[#0b0a0f]/94 border border-[#f59e0b]/70 text-[#fde68a] font-hud text-xs whitespace-nowrap shadow-md"
            >
              {hud.activePrompt}
            </div>
          )}
        </div>
      )}

      {/* Top Industrial Elevator Status Strip + Active Quest Strip */}
      <header className="relative z-20 flex flex-col lg:flex-row lg:items-start justify-between gap-1.5 sm:gap-2">
        <div className="flex flex-col gap-1">
          <div className="pointer-events-auto flex flex-wrap lg:flex-nowrap items-center gap-2 bg-[#101210]/94 border border-[#343c32] px-2.5 py-1.5 shadow-lg">
            {/* Floor Indicator */}
            <div className="flex items-center gap-2 pr-2 border-r border-[#2b3129]">
              <div className="flex flex-col">
                <span className="text-[9px] uppercase tracking-wider text-[#9ca3af] font-hud whitespace-nowrap">
                  Гл.{hud.chapter} · Эт.
                </span>
                <div
                  className={`flex items-baseline gap-1 font-display text-base sm:text-xl leading-none ${
                    hud.negativeFloorText ? 'text-[#ef4444]' : 'text-[#f59e0b]'
                  }`}
                >
                  <span data-testid="hud-floor">
                    {hud.negativeFloorText ?? String(hud.currentFloor).padStart(2, '0')}
                  </span>
                  {hud.targetFloor !== null && (
                    <span className="text-[11px] font-hud text-[#fca5a5]">→ {hud.targetFloor}</span>
                  )}
                </div>
              </div>
              <div className="hidden xl:flex flex-col max-w-[140px]">
                <span className="text-[11px] font-hud text-[#e4dfd5] truncate">{hud.floorName}</span>
                <span className="text-[10px] font-hud text-[#94a3b8]">
                  {hud.elevatorState === 'moving'
                    ? 'Движение'
                    : hud.elevatorState === 'jammed'
                    ? 'ЗАКЛИНИЛО'
                    : hud.blownFuse
                    ? 'СГОРЕЛ ПРЕД.'
                    : hud.doorState === 'open'
                    ? 'Двери открыты'
                    : hud.doorState === 'opening'
                    ? 'Открываются...'
                    : hud.doorState === 'closing'
                    ? 'Закрываются...'
                    : 'Ожидание'}
                </span>
              </div>
            </div>

            {/* Power / Electricity */}
            <div className="flex items-center gap-1 min-w-[52px] sm:min-w-[60px]">
              <BatteryCharging
                className={`w-3.5 h-3.5 shrink-0 ${
                  powerInt <= 20 ? 'text-[#ef4444]' : 'text-[#38bdf8]'
                }`}
              />
              <div className="flex flex-col w-full">
                <div className="flex justify-between text-[9px] font-hud gap-1">
                  <span className="hidden sm:inline text-[#9ca3af]">Эн.</span>
                  <span
                    data-testid="hud-power"
                    className={powerInt <= 20 ? 'text-[#fca5a5]' : 'text-[#e4dfd5]'}
                  >
                    {powerInt}%
                  </span>
                </div>
                <div className="w-10 sm:w-12 h-1.5 bg-[#1f2937] mt-0.5">
                  <div
                    className={`h-full transition-all duration-150 ${
                      powerInt <= 20 ? 'bg-[#ef4444]' : 'bg-[#0ea5e9]'
                    }`}
                    style={{ width: `${powerInt}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Door Integrity */}
            <div className="flex items-center gap-1 min-w-[52px] sm:min-w-[60px]">
              <Shield
                className={`w-3.5 h-3.5 shrink-0 ${
                  doorInt <= 30 ? 'text-[#ef4444]' : 'text-[#f59e0b]'
                }`}
              />
              <div className="flex flex-col w-full">
                <div className="flex justify-between text-[9px] font-hud gap-1">
                  <span className="hidden sm:inline text-[#9ca3af]">Дв.</span>
                  <span
                    data-testid="hud-doors"
                    className={doorInt <= 30 ? 'text-[#fca5a5]' : 'text-[#e4dfd5]'}
                  >
                    {doorInt}%
                  </span>
                </div>
                <div className="w-10 sm:w-12 h-1.5 bg-[#1f2937] mt-0.5">
                  <div
                    className={`h-full transition-all duration-150 ${
                      doorInt <= 30 ? 'bg-[#dc2626]' : 'bg-[#f59e0b]'
                    }`}
                    style={{ width: `${doorInt}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Player Health */}
            <div className="flex items-center gap-1 min-w-[46px] sm:min-w-[56px]">
              <Heart
                className={`w-3.5 h-3.5 shrink-0 ${
                  hpInt <= 35 ? 'text-[#ef4444]' : 'text-[#22c55e]'
                }`}
              />
              <div className="flex flex-col w-full">
                <div className="flex justify-between text-[9px] font-hud gap-1">
                  <span className="hidden sm:inline text-[#9ca3af]">ОЗ</span>
                  <span
                    data-testid="hud-hp"
                    className={hpInt <= 35 ? 'text-[#fca5a5]' : 'text-[#e4dfd5]'}
                  >
                    {hpInt}
                  </span>
                </div>
                <div className="w-9 sm:w-11 h-1.5 bg-[#1f2937] mt-0.5">
                  <div
                    className={`h-full transition-all duration-150 ${
                      hpInt <= 35 ? 'bg-[#dc2626]' : 'bg-[#22c55e]'
                    }`}
                    style={{ width: `${hpInt}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Stealth Noise Meter */}
            <div className="hidden sm:flex items-center gap-1 min-w-[56px]">
              <Ear
                className={`w-3.5 h-3.5 shrink-0 ${
                  noisePct > 45 ? 'text-[#ef4444]' : hud.crouching ? 'text-[#86efac]' : 'text-[#9ca3af]'
                }`}
              />
              <div className="flex flex-col w-full">
                <div className="flex justify-between text-[9px] font-hud gap-1">
                  <span className="text-[#9ca3af]">{hud.crouching ? 'Тихо' : 'Шум'}</span>
                  <span
                    data-testid="hud-noise"
                    className={noisePct > 45 ? 'text-[#fca5a5]' : 'text-[#e4dfd5]'}
                  >
                    {noisePct}%
                  </span>
                </div>
                <div className="w-11 h-1.5 bg-[#1f2937] mt-0.5">
                  <div
                    className={`h-full transition-all duration-100 ${
                      noisePct > 65
                        ? 'bg-[#dc2626]'
                        : noisePct > 25
                        ? 'bg-[#f59e0b]'
                        : 'bg-[#22c55e]'
                    }`}
                    style={{ width: `${noisePct}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Passengers */}
            <div className="flex items-center gap-1 pl-1.5 border-l border-[#2b2832] whitespace-nowrap">
              <Users className="w-3.5 h-3.5 text-[#d6d0c4]" />
              <div className="flex flex-col">
                <span className="hidden xl:inline text-[9px] text-[#9ca3af] font-hud">Люди</span>
                <span data-testid="hud-passengers" className="text-[11px] font-hud text-[#f4efe6]">
                  {hud.passengerCount}/{hud.maxPassengers}
                </span>
              </div>
            </div>
          </div>

          {/* Compact Active Quest Strip */}
          {hud.activeQuestTitle && !hud.modalBlocking && (
            <div
              data-testid="hud-quest"
              className="hidden sm:flex items-center gap-2 max-w-sm bg-[#0e100e]/90 border border-[#2d352b] px-2.5 py-1 font-hud text-[11px] text-[#d6d0c4]"
            >
              <span className="text-[#f59e0b] shrink-0 font-semibold">ЦЕЛЬ:</span>
              <span className="truncate" title={hud.activeQuestObjective ?? hud.activeQuestTitle}>
                {hud.activeQuestTitle}
              </span>
            </div>
          )}
        </div>

        {/* Top-Right Utility Controls + Pointer Lock Hint */}
        <div className="flex flex-col items-end gap-1">
          <div className="pointer-events-auto flex flex-wrap lg:flex-nowrap items-center justify-end gap-1">
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onTogglePanel();
              }}
              className="flex items-center gap-1 px-2 py-1.5 bg-[#1a1c19]/95 hover:bg-[#272b25] border border-[#f59e0b]/50 text-[#fde68a] font-hud text-[11px] cursor-pointer whitespace-nowrap"
              aria-label="Открыть пульт управления"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Пульт [TAB]</span>
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenSystems();
              }}
              className={`flex items-center gap-1 px-2 py-1.5 border font-hud text-[11px] cursor-pointer whitespace-nowrap ${
                hud.blownFuse
                  ? 'bg-[#7f1d1d]/95 border-[#ef4444] text-white'
                  : 'bg-[#161916]/95 hover:bg-[#232823] border-[#3e483d] text-[#d6d0c4]'
              }`}
              aria-label="Радио и электрощит"
            >
              <Zap className="w-3.5 h-3.5 text-[#f59e0b]" />
              <span className="hidden sm:inline">Щиток / Радио</span>
              <span className="sm:hidden">Щит</span>
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleJournal();
              }}
              className="flex items-center gap-1 px-2 py-1.5 bg-[#161916]/95 hover:bg-[#232823] border border-[#3e483d] text-[#d6d0c4] font-hud text-[11px] cursor-pointer whitespace-nowrap"
              aria-label="Открыть задания и архив"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#fde68a]" />
              <span className="hidden sm:inline">Задания [J]</span>
              <span className="text-[#fbbf24]">({hud.collectedLoreCount})</span>
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onTogglePointerLock();
              }}
              className={`hidden md:flex items-center gap-1 px-2 py-1.5 border font-hud text-[11px] cursor-pointer whitespace-nowrap ${
                hud.pointerLocked
                  ? 'bg-[#7f1d1d]/85 border-[#ef4444] text-white'
                  : 'bg-[#121016]/95 hover:bg-[#221f29] border-[#322f38] text-[#d4d4d8]'
              }`}
              aria-label="Режим обзора мышью"
            >
              <MousePointerClick className="w-3.5 h-3.5" />
              <span>{hud.pointerLocked ? 'Мышь: FPS' : 'Обзор [F]'}</span>
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleSound();
              }}
              aria-label={settings.soundEnabled ? 'Выключить звук' : 'Включить звук'}
              className="p-1.5 bg-[#121016]/95 hover:bg-[#221f29] border border-[#322f38] text-[#d4d4d8] cursor-pointer"
            >
              {settings.soundEnabled ? (
                <Volume2 className="w-3.5 h-3.5" />
              ) : (
                <VolumeX className="w-3.5 h-3.5 text-[#71717a]" />
              )}
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onPause();
              }}
              aria-label="Пауза"
              className="p-1.5 bg-[#121016]/95 hover:bg-[#221f29] border border-[#322f38] text-[#d4d4d8] cursor-pointer"
            >
              <Pause className="w-3.5 h-3.5" />
            </button>
          </div>

          {!hud.pointerLocked && !hud.modalBlocking && (
            <div className="hidden md:block px-2 py-0.5 bg-[#0b0a0f]/82 border border-[#27242e] text-[10px] font-hud text-[#a1a1aa]">
              [C] Присед · [L] Фонарь · [Q] Слушать дверь · [Shift] Бег · [F] Свободный обзор
            </div>
          )}
        </div>
      </header>

      {/* Bottom Area: Door Listening / Dispatcher / Dialogue + Log + Action Bar */}
      <div className="relative z-20 flex flex-col gap-2">
        {hud.listeningAtDoor && hud.doorListenText && (
          <div
            data-testid="hud-listen"
            className={`mx-auto max-w-xl flex items-center gap-2 px-3.5 py-2 font-hud text-xs sm:text-sm shadow-lg border ${
              hud.doorListenDanger
                ? 'bg-[#1a0d0e]/95 border-[#ef4444]/80 text-[#fecaca]'
                : 'bg-[#0e1510]/95 border-[#22c55e]/60 text-[#bbf7d0]'
            }`}
          >
            <Ear className="w-4 h-4 shrink-0" />
            <span>{hud.doorListenText}</span>
          </div>
        )}

        {hud.dispatcherLine && (
          <div className="mx-auto max-w-xl flex items-center gap-2 bg-[#1a0d0e]/92 border border-[#ef4444]/60 px-3.5 py-2 font-hud text-xs sm:text-sm text-[#fecaca] shadow-lg">
            <Radio className="w-4 h-4 text-[#ef4444] shrink-0" />
            <span>{hud.dispatcherLine}</span>
          </div>
        )}

        {hud.activeDialogue && (
          <div
            data-testid="hud-dialogue"
            className="mx-auto max-w-lg bg-[#0d0c12]/92 border border-[#52525b] px-3.5 py-2 text-center font-hud text-xs sm:text-sm text-[#f4efe6] shadow-lg"
          >
            <span className="text-[#fbbf24] mr-2">{hud.activeDialogue.speaker}:</span>
            <span>«{hud.activeDialogue.text}»</span>
          </div>
        )}

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-2 sm:gap-3">
          {/* Compact Event Log (Bottom-Left) */}
          <section
            aria-label="Журнал событий"
            className="w-full md:max-w-md bg-[#0c0b10]/90 border border-[#2a2730] px-3 py-2 font-hud text-[11px] leading-snug"
          >
            <div className="flex items-center justify-between text-[10px] tracking-wider text-[#71717a] mb-1">
              <span>ЖУРНАЛ СОБЫТИЙ</span>
              <span className="text-[#94a3b8]">
                Ключи: {hud.keysCount} · Пред.: {hud.fuses} · Апт.: {hud.medkits}
              </span>
            </div>
            <ul className="flex flex-col gap-0.5">
              {hud.logs.slice(0, 3).map((entry) => {
                const color =
                  entry.severity === 'danger'
                    ? 'text-[#fca5a5]'
                    : entry.severity === 'warning'
                    ? 'text-[#fde68a]'
                    : entry.severity === 'success'
                    ? 'text-[#86efac]'
                    : 'text-[#d4d4d8]';
                return (
                  <li key={entry.id} className={`${color} break-words`}>
                    <span className="text-[#71717a] mr-1.5">[{entry.timestamp}]</span>
                    {entry.text}
                  </li>
                );
              })}
            </ul>
          </section>

          {/* Tactical Quick Actions + Doors + Mobile Touch Controls */}
          <div className="pointer-events-auto flex flex-wrap items-center justify-between md:justify-end gap-1.5 sm:gap-2 w-full md:w-auto">
            <div className="flex md:hidden items-center gap-1">
              <button
                type="button"
                aria-label="Идти влево"
                {...bindTouch('left')}
                className="w-9 h-9 flex items-center justify-center bg-[#18161e]/95 border border-[#3f3f46] text-[#e4dfd5] active:bg-[#2e2b38]"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Идти вперёд"
                {...bindTouch('forward')}
                className="w-9 h-9 flex items-center justify-center bg-[#18161e]/95 border border-[#3f3f46] text-[#e4dfd5] active:bg-[#2e2b38]"
              >
                <ArrowUp className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Идти назад"
                {...bindTouch('backward')}
                className="w-9 h-9 flex items-center justify-center bg-[#18161e]/95 border border-[#3f3f46] text-[#e4dfd5] active:bg-[#2e2b38]"
              >
                <ArrowDown className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Идти вправо"
                {...bindTouch('right')}
                className="w-9 h-9 flex items-center justify-center bg-[#18161e]/95 border border-[#3f3f46] text-[#e4dfd5] active:bg-[#2e2b38]"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Повернуть влево"
                {...bindTouch('lookLeft')}
                className="w-9 h-9 flex items-center justify-center bg-[#18161e]/95 border border-[#3f3f46] text-[#cbd5e1] active:bg-[#2e2b38]"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Повернуть вправо"
                {...bindTouch('lookRight')}
                className="w-9 h-9 flex items-center justify-center bg-[#18161e]/95 border border-[#3f3f46] text-[#cbd5e1] active:bg-[#2e2b38]"
              >
                <RotateCw className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Взаимодействие"
                onClick={onInteract}
                className="w-9 h-9 flex items-center justify-center bg-[#1e293b]/95 border border-[#f59e0b]/60 text-[#fde68a] active:bg-[#334155]"
              >
                <Hand className="w-4 h-4" />
              </button>
            </div>

            {/* Stealth / Flashlight / Listen / Medkit Quick Buttons */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleCrouch();
                }}
                aria-label="Присесть тихо [C]"
                className={`h-9 sm:h-10 px-2.5 flex items-center gap-1 border font-hud text-xs cursor-pointer ${
                  hud.crouching
                    ? 'bg-[#14532d]/90 border-[#22c55e] text-[#bbf7d0]'
                    : 'bg-[#17161c]/92 border-[#3a3742] text-[#d4d4d8]'
                }`}
              >
                <EyeOff className="w-3.5 h-3.5" />
                <span className="hidden lg:inline">Присед [C]</span>
              </button>

              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleFlashlight();
                }}
                aria-label="Фонарь [L]"
                className={`h-9 sm:h-10 px-2.5 flex items-center gap-1 border font-hud text-xs cursor-pointer ${
                  hud.flashlightOn
                    ? 'bg-[#453408]/90 border-[#fbbf24] text-[#fde68a]'
                    : 'bg-[#17161c]/92 border-[#3a3742] text-[#94a3b8]'
                }`}
              >
                <Flashlight className="w-3.5 h-3.5" />
                <span className="hidden lg:inline">Фонарь [L]</span>
              </button>

              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onListenDoor();
                }}
                aria-label="Прислушаться у двери [Q]"
                className={`h-9 sm:h-10 px-2.5 flex items-center gap-1 border font-hud text-xs cursor-pointer ${
                  hud.listeningAtDoor
                    ? 'bg-[#3f1d1d]/92 border-[#ef4444] text-[#fecaca]'
                    : 'bg-[#17161c]/92 border-[#3a3742] text-[#d4d4d8]'
                }`}
              >
                <Ear className="w-3.5 h-3.5" />
                <span className="hidden lg:inline">Слух [Q]</span>
              </button>

              {hud.medkits > 0 && (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onUseMedkit();
                  }}
                  aria-label="Использовать аптечку [H]"
                  className="h-9 sm:h-10 px-2.5 flex items-center gap-1 border bg-[#122618]/92 hover:bg-[#193822] border-[#22c55e]/60 text-[#86efac] font-hud text-xs cursor-pointer"
                >
                  <Cross className="w-3.5 h-3.5" />
                  <span>{hud.medkits}</span>
                </button>
              )}
            </div>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleDoors();
              }}
              className={`h-9 sm:h-10 px-3 sm:px-3.5 flex items-center gap-2 border font-hud text-xs cursor-pointer whitespace-nowrap ${
                hud.doorState === 'open' || hud.doorState === 'opening'
                  ? 'bg-[#991b1b]/92 hover:bg-[#b91c1c] border-[#ef4444] text-white'
                  : 'bg-[#1a1820]/92 hover:bg-[#262330] border-[#52525b] text-[#e4dfd5]'
              }`}
            >
              {hud.doorState === 'open' || hud.doorState === 'opening' ? (
                <>
                  <DoorClosed className="w-4 h-4" />
                  <span className="hidden sm:inline">Закрыть [SPACE]</span>
                  <span className="sm:hidden">Закрыть</span>
                </>
              ) : (
                <>
                  <DoorOpen className="w-4 h-4" />
                  <span className="hidden sm:inline">Открыть двери</span>
                  <span className="sm:hidden">Открыть</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
