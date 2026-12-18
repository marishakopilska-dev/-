import React from 'react';
import {
  X,
  Radio,
  Zap,
  Lightbulb,
  Wrench,
  ShieldAlert,
  Volume2,
  BatteryCharging,
  HeartPulse,
} from 'lucide-react';
import { RADIO_CHANNELS } from '../game/quests';
import { GameWorld } from '../game/types';

interface CabinSystemsModalProps {
  tab: 'radio' | 'fusebox';
  world: GameWorld;
  onChangeTab: (tab: 'radio' | 'fusebox') => void;
  onToggleRadio: () => void;
  onSelectRadioChannel: (ch: 1 | 2 | 3) => void;
  onToggleCabinLight: () => void;
  onRepairFuse: () => void;
  onRepairButton: (floor: number) => void;
  onEmergencyMode: () => void;
  onClose: () => void;
}

export const CabinSystemsModal: React.FC<CabinSystemsModalProps> = ({
  tab,
  world,
  onChangeTab,
  onToggleRadio,
  onSelectRadioChannel,
  onToggleCabinLight,
  onRepairFuse,
  onRepairButton,
  onEmergencyMode,
  onClose,
}) => {
  const { subsystems, player, power, emergencyTimer } = world;
  const activeChannel =
    RADIO_CHANNELS.find((c) => c.channel === subsystems.radioChannel) ?? RADIO_CHANNELS[0];
  const radioMessage = subsystems.radioOn
    ? activeChannel.getMessage(world)
    : 'Приёмник отключён. Включите питание «Маяка-2» и выберите частоту.';

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Системы кабины лифта"
    >
      <div className="w-full max-w-xl bg-[#131513] border-2 border-[#3f473d] shadow-2xl flex flex-col max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 bg-[#1a1f1a] border-b border-[#313830]">
          <div className="flex items-center gap-2.5">
            {tab === 'radio' ? (
              <Radio className="w-5 h-5 text-[#f59e0b]" />
            ) : (
              <Zap className="w-5 h-5 text-[#f59e0b]" />
            )}
            <h2 className="font-display text-base sm:text-lg tracking-wider text-[#f4efe6]">
              СИСТЕМЫ КАБИНЫ · ЛИФТ №2
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть системы кабины"
            className="p-1.5 text-[#a1a1aa] hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-2 border-b border-[#2b3029] font-hud text-xs bg-[#0f110f]">
          <button
            type="button"
            onClick={() => onChangeTab('radio')}
            className={`px-4 py-2.5 flex items-center justify-center gap-2 cursor-pointer border-r border-[#2b3029] ${
              tab === 'radio'
                ? 'bg-[#232922] text-[#fde68a]'
                : 'text-[#9ca3af] hover:text-white'
            }`}
          >
            <Radio className="w-4 h-4" />
            <span>Радиоприёмник «Маяк»</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeTab('fusebox')}
            className={`px-4 py-2.5 flex items-center justify-center gap-2 cursor-pointer ${
              tab === 'fusebox'
                ? 'bg-[#232922] text-[#fde68a]'
                : 'text-[#9ca3af] hover:text-white'
            }`}
          >
            <Zap className="w-4 h-4" />
            <span>
              Электрощит {subsystems.blownFuse ? '(АВАРИЯ)' : ''}
            </span>
          </button>
        </div>

        {tab === 'radio' ? (
          <div className="p-4 sm:p-5 flex flex-col gap-4 font-hud">
            <div className="flex items-center justify-between bg-[#0c0d0c] border border-[#2c332b] p-3">
              <div>
                <div className="text-[11px] text-[#9ca3af]">УКВ-ТРАНСИВЕР КАБИНЫ</div>
                <div className="text-sm text-[#f4efe6] font-semibold">
                  {subsystems.radioOn
                    ? `${activeChannel.freq} · ${activeChannel.name}`
                    : 'Питание выключено'}
                </div>
              </div>
              <button
                type="button"
                onClick={onToggleRadio}
                className={`px-3.5 py-2 border text-xs cursor-pointer flex items-center gap-1.5 ${
                  subsystems.radioOn
                    ? 'bg-[#14532d]/60 border-[#22c55e] text-[#bbf7d0]'
                    : 'bg-[#1f2420] border-[#3f473e] text-[#d4d4d8]'
                }`}
              >
                <Volume2 className="w-4 h-4" />
                <span>{subsystems.radioOn ? 'Радио: ВКЛ' : 'Включить'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {RADIO_CHANNELS.map((ch) => {
                const active = subsystems.radioOn && subsystems.radioChannel === ch.channel;
                return (
                  <button
                    key={ch.channel}
                    type="button"
                    onClick={() => onSelectRadioChannel(ch.channel)}
                    className={`p-3 border text-left cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#362506] border-[#f59e0b] text-[#fde68a]'
                        : 'bg-[#171a17] hover:bg-[#212621] border-[#30362f] text-[#d4d4d8]'
                    }`}
                  >
                    <div className="text-xs font-bold">{ch.freq}</div>
                    <div className="text-[11px] text-[#9ca3af] mt-0.5">{ch.name}</div>
                  </button>
                );
              })}
            </div>

            <div className="bg-[#090b09] border border-[#2d352c] p-4 min-h-[84px] flex flex-col gap-1.5">
              <div className="text-[10px] uppercase tracking-wider text-[#f59e0b]">
                ПЕРЕХВАТ ЭФИРА ({activeChannel.freq})
              </div>
              <p className="text-sm text-[#e4dfd5] leading-relaxed">{radioMessage}</p>
            </div>

            <p className="text-[11px] text-[#94a3b8] leading-snug">
              Подсказка: частота 101.3 МГц улавливает помехи от Подражателя и Слушателя на текущем
              этаже, а 13.0 МГц раскрывает скрытые сигналы шахты.
            </p>
          </div>
        ) : (
          <div className="p-4 sm:p-5 flex flex-col gap-4 font-hud">
            {/* Fuse Box Status */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div className="bg-[#0c0e0c] border border-[#2b302a] p-2.5">
                <div className="text-[#9ca3af] text-[10px]">Предохранитель</div>
                <div
                  className={`text-sm font-bold mt-0.5 ${
                    subsystems.blownFuse ? 'text-[#ef4444]' : 'text-[#86efac]'
                  }`}
                >
                  {subsystems.blownFuse ? 'ПЕРЕГОРЕЛ' : `${Math.round(subsystems.fuseIntegrity)}%`}
                </div>
              </div>
              <div className="bg-[#0c0e0c] border border-[#2b302a] p-2.5">
                <div className="text-[#9ca3af] text-[10px]">Запас в сумке</div>
                <div className="text-sm font-bold text-[#fde68a] mt-0.5">{player.fuses} шт.</div>
              </div>
              <div className="bg-[#0c0e0c] border border-[#2b302a] p-2.5">
                <div className="text-[#9ca3af] text-[10px]">Энергия / Батареи</div>
                <div className="text-sm font-bold text-[#38bdf8] mt-0.5">
                  {Math.round(power)}% ({player.batteries})
                </div>
              </div>
              <div className="bg-[#0c0e0c] border border-[#2b302a] p-2.5">
                <div className="text-[#9ca3af] text-[10px]">Аптечки [H]</div>
                <div className="text-sm font-bold text-[#86efac] mt-0.5">{player.medkits} шт.</div>
              </div>
            </div>

            {/* Main Switchboard Actions */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onRepairFuse}
                disabled={(!subsystems.blownFuse && subsystems.fuseIntegrity >= 95) || player.fuses <= 0}
                className={`p-3 border flex items-center justify-center gap-2 text-xs font-semibold ${
                  (subsystems.blownFuse || subsystems.fuseIntegrity < 95) && player.fuses > 0
                    ? 'bg-[#78350f] hover:bg-[#92400e] border-[#f59e0b] text-[#fef3c7] cursor-pointer'
                    : 'bg-[#171917] border-[#2b302a] text-[#6b7280] cursor-not-allowed'
                }`}
              >
                <Wrench className="w-4 h-4" />
                <span>Заменить предохранитель ({player.fuses})</span>
              </button>

              <button
                type="button"
                onClick={onToggleCabinLight}
                className={`p-3 border flex items-center justify-center gap-2 text-xs font-semibold cursor-pointer ${
                  subsystems.cabinLightOn
                    ? 'bg-[#2a2718] hover:bg-[#3a3621] border-[#fbbf24] text-[#fde68a]'
                    : 'bg-[#161918] hover:bg-[#222725] border-[#3d4542] text-[#cbd5e1]'
                }`}
              >
                <Lightbulb className="w-4 h-4" />
                <span>
                  {subsystems.cabinLightOn ? 'Выключить свет кабины' : 'Включить свет кабины'}
                </span>
              </button>
            </div>

            {/* Broken Floor Buttons Section */}
            {subsystems.brokenButtons.length > 0 && (
              <div className="bg-[#1b1212] border border-[#7f1d1d] p-3 flex flex-col gap-2">
                <div className="text-xs text-[#fca5a5] font-semibold">
                  Сгоревшие контакты кнопок этажей:
                </div>
                <div className="flex flex-wrap gap-2">
                  {subsystems.brokenButtons.map((fl) => (
                    <button
                      key={fl}
                      type="button"
                      onClick={() => onRepairButton(fl)}
                      className="px-3 py-1.5 bg-[#7f1d1d] hover:bg-[#991b1b] border border-[#ef4444] text-xs text-white cursor-pointer"
                    >
                      Замкнуть реле {fl} эт.
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Emergency Override */}
            <button
              type="button"
              onClick={onEmergencyMode}
              disabled={emergencyTimer > 0}
              className={`w-full py-2.5 px-3 border flex items-center justify-center gap-2 text-xs ${
                emergencyTimer > 0
                  ? 'bg-[#171518] border-[#2e2629] text-[#71717a] cursor-not-allowed'
                  : 'bg-[#451a03] hover:bg-[#78350f] border-[#f59e0b] text-[#fde68a] cursor-pointer'
              }`}
            >
              <ShieldAlert className="w-4 h-4" />
              <span>
                {emergencyTimer > 0
                  ? `Аварийный конденсатор заряжается (${Math.ceil(emergencyTimer)}с)`
                  : 'Пустить аварийную перемычку (сброс клина + разряд)'}
              </span>
            </button>

            <div className="flex items-center justify-between text-[11px] text-[#94a3b8] border-t border-[#262b25] pt-2.5">
              <span className="flex items-center gap-1.5">
                <BatteryCharging className="w-3.5 h-3.5 text-[#38bdf8]" />
                Тёмная кабина экономит энергию и скрывает вас от тварей за стеклом.
              </span>
              <span className="flex items-center gap-1 text-[#86efac]">
                <HeartPulse className="w-3.5 h-3.5" />
                ОЗ {Math.round(player.hp)}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
