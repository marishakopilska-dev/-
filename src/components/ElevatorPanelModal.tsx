import React, { useState } from 'react';
import {
  X,
  AlertTriangle,
  DoorOpen,
  DoorClosed,
  ArrowDownCircle,
  ShieldAlert,
  Lock,
  Zap,
} from 'lucide-react';
import { FLOOR_CONFIGS } from '../game/floors';
import { DoorState, ElevatorMoveState, SurvivorEntity } from '../game/types';

interface ElevatorPanelModalProps {
  currentFloor: number;
  elevatorState: ElevatorMoveState;
  doorState: DoorState;
  doorIntegrity: number;
  power: number;
  emergencyCooldown: number;
  unlockedMinFloor: number;
  brokenButtons: number[];
  blownFuse: boolean;
  passengers: SurvivorEntity[];
  visitedFloors: Record<number, boolean>;
  onSelectFloor: (floor: number) => void;
  onOpenDoors: () => void;
  onCloseDoors: () => void;
  onEmergencyMode: () => void;
  onOpenFusebox: () => void;
  onClosePanel: () => void;
}

const ROLE_LABELS: Record<SurvivorEntity['role'], string> = {
  guard: 'Охранник · защищает двери',
  nurse: 'Медсестра · лечит раненых',
  engineer: 'Инженер · чинит лифт и двери',
  child: 'Выжившая · спасённая',
  resident: 'Жилец · спасённый',
};

export const ElevatorPanelModal: React.FC<ElevatorPanelModalProps> = ({
  currentFloor,
  elevatorState,
  doorState,
  doorIntegrity,
  power,
  emergencyCooldown,
  unlockedMinFloor,
  brokenButtons,
  blownFuse,
  passengers,
  visitedFloors,
  onSelectFloor,
  onOpenDoors,
  onCloseDoors,
  onEmergencyMode,
  onOpenFusebox,
  onClosePanel,
}) => {
  const defaultTarget = currentFloor > unlockedMinFloor ? currentFloor - 1 : unlockedMinFloor;
  const [selectedFloor, setSelectedFloor] = useState<number>(defaultTarget);

  const selectedConfig = FLOOR_CONFIGS.find((f) => f.floor === selectedFloor);
  const selectedLocked = selectedFloor < unlockedMinFloor;
  const selectedBroken = brokenButtons.includes(selectedFloor);

  const lockHint =
    unlockedMinFloor === 16
      ? 'Этажи ниже 16-го обесточены: почините электрощит на 18 эт. или откройте техподвал на 16 эт.'
      : unlockedMinFloor === 12
      ? 'Спуск ниже 12-го перекрыт: замкните реле 13-го этажа.'
      : unlockedMinFloor === 8
      ? 'Нет доступа к бункеру: найдите ключ-карту в архиве больницы (9 эт.) или у доктора Елены (10 эт.).'
      : 'Шлюз лаборатории обесточен: запустите резервный щиток на 5-м этаже.';

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Панель управления лифтом"
    >
      <div className="w-full max-w-2xl bg-[#141218] border-2 border-[#3f3a47] shadow-2xl flex flex-col max-h-[92vh] overflow-y-auto">
        {/* Panel Header */}
        <div className="flex items-center justify-between px-4 py-3 bg-[#1c1922] border-b border-[#322e39]">
          <div className="flex items-center gap-3">
            <span className="font-display text-base sm:text-lg tracking-wider text-[#f4efe6]">
              ПУЛЬТ УПРАВЛЕНИЯ ЛИФТОМ
            </span>
            <span className="text-xs font-hud text-[#f59e0b]">
              Этаж {String(currentFloor).padStart(2, '0')} · Энергия {Math.round(power)}%
            </span>
          </div>
          <button
            type="button"
            onClick={onClosePanel}
            aria-label="Закрыть панель"
            className="p-1.5 text-[#a1a1aa] hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Blown Fuse Warning Banner */}
        {blownFuse && (
          <div className="mx-4 mt-3 p-2.5 bg-[#3b1214] border border-[#ef4444] flex items-center justify-between gap-3 font-hud text-xs text-[#fecaca]">
            <span>Перегорел предохранитель кабины — ход заблокирован!</span>
            <button
              type="button"
              onClick={onOpenFusebox}
              className="px-2.5 py-1 bg-[#991b1b] hover:bg-[#b91c1c] text-white flex items-center gap-1 cursor-pointer shrink-0"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Открыть щиток</span>
            </button>
          </div>
        )}

        <div className="p-4 grid grid-cols-1 md:grid-cols-12 gap-4">
          {/* Left: Floor Selector Buttons 20..0 */}
          <div className="md:col-span-7 flex flex-col gap-3">
            <div className="flex items-center justify-between text-xs font-hud text-[#9ca3af]">
              <span>ВЫБОР ЭТАЖА (20 → {unlockedMinFloor} дост.)</span>
              <span>Цель: {selectedFloor} эт.</span>
            </div>

            <div className="grid grid-cols-4 sm:grid-cols-5 gap-1.5">
              {FLOOR_CONFIGS.map((cfg) => {
                const isCurrent = cfg.floor === currentFloor;
                const isSelected = cfg.floor === selectedFloor;
                const isVisited = visitedFloors[cfg.floor];
                const isExit = cfg.floor === 0;
                const isLocked = cfg.floor < unlockedMinFloor;
                const isBroken = brokenButtons.includes(cfg.floor);
                const isForbidden13 = cfg.floor === 13;

                return (
                  <button
                    key={cfg.floor}
                    type="button"
                    onMouseEnter={() => setSelectedFloor(cfg.floor)}
                    onClick={() => {
                      setSelectedFloor(cfg.floor);
                      if (
                        !isLocked &&
                        !isBroken &&
                        !blownFuse &&
                        elevatorState !== 'jammed' &&
                        !isCurrent
                      ) {
                        onSelectFloor(cfg.floor);
                      }
                    }}
                    className={`relative py-2 px-1 border font-hud text-sm font-semibold transition-colors cursor-pointer flex flex-col items-center justify-center ${
                      isLocked
                        ? 'bg-[#100f14] border-[#242129] text-[#52525b]'
                        : isBroken
                        ? 'bg-[#2a1215] border-[#7f1d1d] text-[#f87171]'
                        : isSelected
                        ? 'bg-[#b91c1c] border-[#fca5a5] text-white'
                        : isCurrent
                        ? 'bg-[#78350f]/60 border-[#f59e0b] text-[#fde68a]'
                        : isForbidden13
                        ? 'bg-[#291318] border-[#be123c]/60 text-[#fda4af] hover:bg-[#3b1820]'
                        : isExit
                        ? 'bg-[#064e3b]/50 border-[#10b981]/60 text-[#a7f3d0] hover:bg-[#065f46]'
                        : isVisited
                        ? 'bg-[#1a1820] border-[#2e2b36] text-[#9ca3af] hover:bg-[#25222d]'
                        : 'bg-[#201d26] border-[#3a3644] text-[#e4dfd5] hover:bg-[#2d2936]'
                    }`}
                  >
                    <span className="flex items-center gap-1">
                      {isLocked && <Lock className="w-3 h-3" />}
                      {cfg.floor}
                    </span>
                    {isLocked ? (
                      <span className="text-[8px] text-[#71717a]">ЗАКР.</span>
                    ) : isBroken ? (
                      <span className="text-[8px] text-[#fca5a5]">СЛОМ</span>
                    ) : isForbidden13 ? (
                      <span className="text-[8px] text-[#fda4af]">ЗАПРЕТ</span>
                    ) : isExit ? (
                      <span className="text-[9px] text-[#6ee7b7]">ВЫХОД</span>
                    ) : isCurrent ? (
                      <span className="text-[9px] text-[#fcd34d]">ЗДЕСЬ</span>
                    ) : null}
                  </button>
                );
              })}
            </div>

            {/* Selected Floor Info */}
            {selectedConfig && (
              <div className="bg-[#0d0e0d] border border-[#2d332c] p-2.5 text-xs font-hud flex flex-col gap-1">
                <div className="text-[10px] text-[#f59e0b] tracking-wide">
                  {selectedConfig.chapterTitle}
                </div>
                <div className="flex items-center justify-between text-[#f4efe6]">
                  <span>
                    Этаж {selectedConfig.floor}: {selectedConfig.name}
                  </span>
                  <span
                    className={
                      selectedConfig.dangerTier === 'critical'
                        ? 'text-[#ef4444]'
                        : selectedConfig.dangerTier === 'danger'
                        ? 'text-[#f97316]'
                        : selectedConfig.dangerTier === 'evacuation'
                        ? 'text-[#10b981]'
                        : 'text-[#f59e0b]'
                    }
                  >
                    {selectedConfig.subtitle}
                  </span>
                </div>
                <p className="text-[11px] text-[#cbd5e1] leading-snug">
                  {selectedConfig.situationHint}
                </p>
                {selectedLocked && (
                  <p className="text-[11px] text-[#fca5a5] mt-1">{lockHint}</p>
                )}
              </div>
            )}
          </div>

          {/* Right: Action Buttons & Passengers */}
          <div className="md:col-span-5 flex flex-col justify-between gap-3">
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => onSelectFloor(selectedFloor)}
                disabled={
                  elevatorState === 'jammed' ||
                  selectedFloor === currentFloor ||
                  selectedLocked ||
                  selectedBroken ||
                  blownFuse
                }
                className={`w-full py-3 px-4 flex items-center justify-center gap-2 font-display tracking-wider text-sm border transition-colors ${
                  elevatorState === 'jammed' ||
                  selectedFloor === currentFloor ||
                  selectedLocked ||
                  selectedBroken ||
                  blownFuse
                    ? 'bg-[#1c1a22] border-[#2e2b36] text-[#52525b] cursor-not-allowed'
                    : 'bg-[#991b1b] hover:bg-[#b91c1c] border-[#ef4444] text-white cursor-pointer'
                }`}
              >
                <ArrowDownCircle className="w-4 h-4" />
                <span>
                  {selectedLocked ? 'Этаж закрыт' : `Выбрать этаж (${selectedFloor})`}
                </span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onOpenDoors}
                  disabled={elevatorState !== 'idle' || doorState === 'open'}
                  className={`py-2.5 px-2 flex items-center justify-center gap-1.5 font-hud text-xs border ${
                    elevatorState !== 'idle' || doorState === 'open'
                      ? 'bg-[#18161d] border-[#27272a] text-[#52525b] cursor-not-allowed'
                      : 'bg-[#221f29] hover:bg-[#2f2b38] border-[#4b5563] text-[#e4dfd5] cursor-pointer'
                  }`}
                >
                  <DoorOpen className="w-4 h-4" />
                  <span>Открыть</span>
                </button>

                <button
                  type="button"
                  onClick={onCloseDoors}
                  disabled={doorState === 'closed' || doorIntegrity <= 0}
                  className={`py-2.5 px-2 flex items-center justify-center gap-1.5 font-hud text-xs border ${
                    doorState === 'closed' || doorIntegrity <= 0
                      ? 'bg-[#18161d] border-[#27272a] text-[#52525b] cursor-not-allowed'
                      : 'bg-[#221f29] hover:bg-[#2f2b38] border-[#4b5563] text-[#e4dfd5] cursor-pointer'
                  }`}
                >
                  <DoorClosed className="w-4 h-4" />
                  <span>Закрыть</span>
                </button>
              </div>

              <button
                type="button"
                onClick={onEmergencyMode}
                disabled={emergencyCooldown > 0}
                className={`w-full py-2.5 px-3 flex items-center justify-center gap-2 font-hud text-xs border transition-colors ${
                  emergencyCooldown > 0
                    ? 'bg-[#1a1618] border-[#3f2024] text-[#7f1d1d] cursor-not-allowed'
                    : 'bg-[#451a03] hover:bg-[#78350f] border-[#f59e0b] text-[#fde68a] cursor-pointer'
                }`}
              >
                {elevatorState === 'jammed' ? (
                  <AlertTriangle className="w-4 h-4 text-[#ef4444]" />
                ) : (
                  <ShieldAlert className="w-4 h-4" />
                )}
                <span>
                  {emergencyCooldown > 0
                    ? `Аварийный режим (${Math.ceil(emergencyCooldown)}с)`
                    : 'Аварийный режим'}
                </span>
              </button>
            </div>

            {/* Passengers Roster */}
            <div className="bg-[#0d0c11] border border-[#2a2730] p-2.5 flex flex-col gap-1.5">
              <div className="text-[11px] font-hud text-[#9ca3af] flex justify-between">
                <span>ПАССАЖИРЫ В КАБИНЕ</span>
                <span>{passengers.length}/6</span>
              </div>
              {passengers.length === 0 ? (
                <p className="text-[11px] font-hud text-[#52525b]">
                  Люди не заходят сами — говорите с ними на этажах и решайте, кого брать.
                </p>
              ) : (
                <ul className="flex flex-col gap-1 max-h-32 overflow-y-auto">
                  {passengers.map((p) => (
                    <li
                      key={p.id}
                      className="flex items-center justify-between text-[11px] font-hud border-b border-[#1d1b22] pb-1 last:border-0"
                    >
                      <div className="flex flex-col">
                        <span className={p.hp > 0 ? 'text-[#e4dfd5]' : 'text-[#7f1d1d] line-through'}>
                          {p.name}
                        </span>
                        <span className="text-[10px] text-[#94a3b8]">{ROLE_LABELS[p.role]}</span>
                      </div>
                      <span className={p.hp > 0 ? 'text-[#86efac]' : 'text-[#ef4444]'}>
                        {Math.round(p.hp)} ОЗ
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
