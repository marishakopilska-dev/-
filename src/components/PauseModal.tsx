import React, { useState } from 'react';
import { Play, RotateCcw, Settings, Home, Volume2, VolumeX } from 'lucide-react';
import { GameSettings } from '../game/types';

interface PauseModalProps {
  settings: GameSettings;
  onUpdateSettings: (next: GameSettings) => void;
  onResume: () => void;
  onRestart: () => void;
  onMainMenu: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  settings,
  onUpdateSettings,
  onResume,
  onRestart,
  onMainMenu,
}) => {
  const [showSettings, setShowSettings] = useState(false);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Пауза"
    >
      <div className="w-full max-w-sm bg-[#131117] border-2 border-[#3f3a47] p-6 flex flex-col gap-5 shadow-2xl">
        <div className="border-b border-[#27272a] pb-3 flex items-center justify-between">
          <h2 className="font-display text-xl tracking-wider text-[#f4efe6]">ПАУЗА</h2>
          <span className="text-xs font-hud text-[#71717a]">ESC</span>
        </div>

        {showSettings ? (
          <div className="flex flex-col gap-4 font-hud text-sm">
            <div className="flex items-center justify-between">
              <span>Звук</span>
              <button
                type="button"
                onClick={() =>
                  onUpdateSettings({ ...settings, soundEnabled: !settings.soundEnabled })
                }
                className="flex items-center gap-2 px-3 py-1.5 bg-[#1e1b24] border border-[#3f3f46] cursor-pointer"
              >
                {settings.soundEnabled ? (
                  <>
                    <Volume2 className="w-4 h-4 text-[#86efac]" /> Вкл
                  </>
                ) : (
                  <>
                    <VolumeX className="w-4 h-4 text-[#71717a]" /> Выкл
                  </>
                )}
              </button>
            </div>

            <label className="flex flex-col gap-1.5">
              <div className="flex justify-between text-xs text-[#9ca3af]">
                <span>Громкость</span>
                <span>{Math.round(settings.volume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(settings.volume * 100)}
                onChange={(e) =>
                  onUpdateSettings({ ...settings, volume: Number(e.target.value) / 100 })
                }
                className="accent-[#dc2626] cursor-pointer"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <div className="flex justify-between text-xs text-[#9ca3af]">
                <span>Чувствительность мыши</span>
                <span>{settings.mouseSensitivity.toFixed(1)}x</span>
              </div>
              <input
                type="range"
                min={4}
                max={22}
                value={Math.round(settings.mouseSensitivity * 10)}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    mouseSensitivity: Number(e.target.value) / 10,
                  })
                }
                className="accent-[#dc2626] cursor-pointer"
              />
            </label>

            <div className="flex items-center justify-between">
              <span>ЭЛТ-строки</span>
              <button
                type="button"
                onClick={() => onUpdateSettings({ ...settings, scanlines: !settings.scanlines })}
                className="px-3 py-1.5 bg-[#1e1b24] border border-[#3f3f46] cursor-pointer"
              >
                {settings.scanlines ? 'Вкл' : 'Выкл'}
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowSettings(false)}
              className="mt-2 py-2.5 bg-[#27272a] hover:bg-[#3f3f46] text-white cursor-pointer"
            >
              Назад
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-2.5 font-hud text-sm">
            <button
              type="button"
              onClick={onResume}
              className="flex items-center justify-center gap-2 py-3 bg-[#991b1b] hover:bg-[#b91c1c] text-white font-display tracking-wider cursor-pointer"
            >
              <Play className="w-4 h-4" />
              Продолжить
            </button>

            <button
              type="button"
              onClick={() => setShowSettings(true)}
              className="flex items-center justify-center gap-2 py-2.5 bg-[#1c1922] hover:bg-[#272330] border border-[#322e39] text-[#e4dfd5] cursor-pointer"
            >
              <Settings className="w-4 h-4" />
              Настройки
            </button>

            <button
              type="button"
              onClick={onRestart}
              className="flex items-center justify-center gap-2 py-2.5 bg-[#1c1922] hover:bg-[#272330] border border-[#322e39] text-[#e4dfd5] cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Перезапустить
            </button>

            <button
              type="button"
              onClick={onMainMenu}
              className="flex items-center justify-center gap-2 py-2.5 bg-[#141218] hover:bg-[#1e1b24] border border-[#27272a] text-[#9ca3af] cursor-pointer"
            >
              <Home className="w-4 h-4" />
              Главное меню
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
