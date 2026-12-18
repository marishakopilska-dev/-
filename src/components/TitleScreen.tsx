import React, { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX, Play, RotateCcw, Settings, Users, X } from 'lucide-react';
import { renderTitleBackdrop } from '../game/titleBackdrop';
import { GameSettings } from '../game/types';

interface TitleScreenProps {
  hasSave: boolean;
  savedFloor: number | null;
  settings: GameSettings;
  onUpdateSettings: (next: GameSettings) => void;
  onNewGame: () => void;
  onContinue: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  hasSave,
  savedFloor,
  settings,
  onUpdateSettings,
  onNewGame,
  onContinue,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [subModal, setSubModal] = useState<'none' | 'settings' | 'credits'>('none');

  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      if (canvasRef.current) {
        renderTitleBackdrop(canvasRef.current, (now - start) * 0.001);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#08070b] text-[#e4dfd5]">
      <canvas
        ref={canvasRef}
        className="pixel-canvas absolute inset-0 w-full h-full object-cover"
        aria-hidden="true"
      />

      {/* Left-third dark gradient scrim for calm negative space & high contrast */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(90deg, rgba(7,6,10,0.94) 0%, rgba(7,6,10,0.82) 44%, rgba(7,6,10,0.22) 78%, rgba(7,6,10,0.45) 100%)',
        }}
      />

      {settings.scanlines && <div className="scanlines-overlay absolute inset-0" />}

      {/* Main Content Container */}
      <main className="relative z-10 flex flex-col justify-between h-full px-6 py-8 md:px-14 md:py-12 max-w-2xl">
        {/* Top subtle industrial tag */}
        <div className="text-xs tracking-[0.18em] text-[#9ca3af] font-hud">
          1998 · ДОМ №17 · ГРУЗОВОЙ ЛИФТ №2 (20–0)
        </div>

        {/* Center-left Title Emblem + Menu Buttons */}
        <div className="my-auto flex flex-col gap-6">
          <div className="flex flex-col gap-3">
            {/* Custom SVG industrial elevator plaque emblem */}
            <svg
              viewBox="0 0 340 76"
              className="w-72 sm:w-88 h-auto"
              role="img"
              aria-label="LAST LIFT"
            >
              <rect
                x="2"
                y="2"
                width="336"
                height="72"
                fill="#121015"
                stroke="#3f3f46"
                strokeWidth="2"
              />
              <rect x="8" y="8" width="6" height="6" fill="#52525b" />
              <rect x="326" y="8" width="6" height="6" fill="#52525b" />
              <rect x="8" y="62" width="6" height="6" fill="#52525b" />
              <rect x="326" y="62" width="6" height="6" fill="#52525b" />
              <rect x="18" y="20" width="12" height="36" fill="#991b1b" />
              <polygon points="24,52 19,42 29,42" fill="#fca5a5" />
              <text
                x="44"
                y="50"
                fill="#f4efe6"
                fontFamily="'Russo One', sans-serif"
                fontSize="38"
                letterSpacing="3"
              >
                LAST LIFT
              </text>
            </svg>

            <p className="text-sm sm:text-base text-[#b8b1a6] max-w-md leading-relaxed">
              Октябрь 1998 года. Диспетчер отправил вас чинить старый советский лифт дома №17 и
              запретил открывать 13-й этаж. Выходите в коридоры, крадитесь мимо Слушателей, ищите
              предохранители и решайте, кому доверять.
            </p>
          </div>

          <nav className="flex flex-col gap-2.5 max-w-xs" aria-label="Главное меню">
            <button
              type="button"
              data-start="true"
              onClick={onNewGame}
              className="flex items-center justify-between px-5 py-3.5 bg-[#991b1b] hover:bg-[#b91c1c] active:bg-[#7f1d1d] text-[#fef2f2] font-display tracking-wider text-base border border-[#ef4444]/40 transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-3 whitespace-nowrap">
                <Play className="w-4 h-4" />
                Новая игра
              </span>
              <span className="text-xs font-hud text-[#fecaca]">ENTER</span>
            </button>

            <button
              type="button"
              disabled={!hasSave}
              onClick={onContinue}
              className={`flex items-center justify-between px-5 py-3 border font-hud text-sm transition-colors ${
                hasSave
                  ? 'bg-[#1a1820] hover:bg-[#25222d] text-[#e4dfd5] border-[#3f3f46] cursor-pointer'
                  : 'bg-[#111015] text-[#52525b] border-[#27272a] cursor-not-allowed'
              }`}
            >
              <span className="flex items-center gap-3 whitespace-nowrap">
                <RotateCcw className="w-4 h-4" />
                Продолжить
              </span>
              {hasSave && savedFloor !== null && (
                <span className="text-xs text-[#f59e0b]">Этаж {savedFloor}</span>
              )}
            </button>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setSubModal('settings')}
                className="flex items-center justify-center gap-2 px-4 py-3 bg-[#15131a] hover:bg-[#211e29] text-[#d6d0c4] border border-[#32303a] font-hud text-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                <Settings className="w-4 h-4" />
                Настройки
              </button>
              <button
                type="button"
                onClick={() => setSubModal('credits')}
                className="flex items-center justify-center gap-2 px-4 py-3 bg-[#15131a] hover:bg-[#211e29] text-[#d6d0c4] border border-[#32303a] font-hud text-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                <Users className="w-4 h-4" />
                Об игре
              </button>
            </div>
          </nav>
        </div>

        {/* Clean single-line control hint */}
        <div className="text-[11px] text-[#94a3b8] font-hud tracking-wide whitespace-nowrap">
          WASD · C Присед · Shift Бег · L Фонарь · Q Слух · E Действие · J Задания · SPACE Двери
        </div>
      </main>

      {/* Settings or Credits Submodal */}
      {subModal !== 'none' && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={subModal === 'settings' ? 'Настройки' : 'Об игре'}
        >
          <div className="w-full max-w-md bg-[#121016] border border-[#3f3f46] p-6 flex flex-col gap-5">
            <div className="flex items-center justify-between border-b border-[#27272a] pb-3">
              <h2 className="font-display text-lg tracking-wider text-[#f4efe6]">
                {subModal === 'settings' ? 'НАСТРОЙКИ' : 'ОБ ИГРЕ'}
              </h2>
              <button
                type="button"
                onClick={() => setSubModal('none')}
                aria-label="Закрыть"
                className="p-1.5 text-[#a1a1aa] hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {subModal === 'settings' ? (
              <div className="flex flex-col gap-4 font-hud text-sm">
                <div className="flex items-center justify-between">
                  <span>Звук и эффекты</span>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSettings({ ...settings, soundEnabled: !settings.soundEnabled })
                    }
                    className={`flex items-center gap-2 px-3 py-1.5 border cursor-pointer ${
                      settings.soundEnabled
                        ? 'bg-[#14532d]/40 border-[#22c55e]/50 text-[#86efac]'
                        : 'bg-[#27272a] border-[#3f3f46] text-[#a1a1aa]'
                    }`}
                  >
                    {settings.soundEnabled ? (
                      <>
                        <Volume2 className="w-4 h-4" /> Вкл
                      </>
                    ) : (
                      <>
                        <VolumeX className="w-4 h-4" /> Выкл
                      </>
                    )}
                  </button>
                </div>

                <label className="flex flex-col gap-2">
                  <div className="flex justify-between text-xs text-[#a1a1aa]">
                    <span>Громкость</span>
                    <span>{Math.round(settings.volume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(settings.volume * 100)}
                    onChange={(e) =>
                      onUpdateSettings({
                        ...settings,
                        volume: Number(e.target.value) / 100,
                      })
                    }
                    className="accent-[#dc2626] cursor-pointer"
                  />
                </label>

                <label className="flex flex-col gap-2">
                  <div className="flex justify-between text-xs text-[#a1a1aa]">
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
                  <span>ЭЛТ-линии развёртки</span>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSettings({ ...settings, scanlines: !settings.scanlines })
                    }
                    className={`px-3 py-1.5 border cursor-pointer ${
                      settings.scanlines
                        ? 'bg-[#7f1d1d]/40 border-[#ef4444]/50 text-[#fca5a5]'
                        : 'bg-[#27272a] border-[#3f3f46] text-[#a1a1aa]'
                    }`}
                  >
                    {settings.scanlines ? 'Вкл' : 'Выкл'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-3 font-hud text-sm text-[#d4d4d8]">
                <p className="text-[#f4efe6] font-semibold">LAST LIFT — 1998 Psychological Horror</p>
                <p className="text-xs text-[#a1a1aa] leading-relaxed">
                  Психологический хоррор от первого лица в старом советском грузовом лифте. 5 глав,
                  задания на этажах, скрытность, электрощит, радиоприёмник, проверка выживших,
                  запретный 13-й этаж и 4 финала.
                </p>
                <div className="border-t border-[#27272a] pt-3 text-xs text-[#9ca3af] flex flex-col gap-1">
                  <span>Локации: Дом №17 → Метро → Больница → Бункер → Ядро-0</span>
                  <span>Угрозы: Слушатель, Подражатель, Сосед, Ломатель, Безбилетный</span>
                  <span>Финалы: Хороший, Плохой, Тёмный и Истинный («Нулевой техник»)</span>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setSubModal('none')}
              className="px-4 py-2.5 bg-[#27272a] hover:bg-[#3f3f46] text-white font-hud text-sm cursor-pointer"
            >
              Закрыть
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
