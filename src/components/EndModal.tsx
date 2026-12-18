import React from 'react';
import {
  RotateCcw,
  Home,
  ShieldCheck,
  Skull,
  KeyRound,
  AlertTriangle,
  Eye,
} from 'lucide-react';
import { formatTimer } from '../game/rules';
import { ConsequenceFlags, EndingType, GameOutcome } from '../game/types';

interface EndModalProps {
  outcome: GameOutcome;
  endingType: EndingType | null;
  defeatReason: string;
  currentFloor: number;
  rescuedCount: number;
  doorIntegrity: number;
  elapsedSeconds: number;
  loreCount: number;
  secretCluesCount: number;
  consequences?: ConsequenceFlags;
  onRestart: () => void;
  onMainMenu: () => void;
}

const ENDING_META: Record<
  EndingType,
  { title: string; subtitle: string; border: string }
> = {
  good: {
    title: 'ХОРОШАЯ КОНЦОВКА · ЗАМЫКАНИЕ КОНТУРА',
    subtitle:
      'Вы остановили резонатор «Ядро-0» и вывели выживших через служебный выход в утренний город.',
    border: 'border-[#10b981]/70',
  },
  bad: {
    title: 'ПЛОХАЯ КОНЦОВКА · НОВЫЙ ОБЪЕКТ НАБЛЮДЕНИЯ',
    subtitle:
      'Вы сбежали через аварийный люк, но разорванный контур вновь замкнул дом №17 на самого себя.',
    border: 'border-[#f59e0b]/70',
  },
  secret: {
    title: 'ИСТИННАЯ КОНЦОВКА · «НУЛЕВОЙ ТЕХНИК»',
    subtitle:
      'Восстановленная память и улики 1978–1998 годов позволили остановить петлю дома №17 навсегда.',
    border: 'border-[#fbbf24]/85',
  },
  consumed: {
    title: 'ТЁМНАЯ КОНЦОВКА · МЕСТО ДИСПЕТЧЕРА',
    subtitle:
      'Слишком многие остались за закрытыми дверями. Кабина захлопнулась, и теперь по рации звучит ваш голос.',
    border: 'border-[#dc2626]/80',
  },
};

export const EndModal: React.FC<EndModalProps> = ({
  outcome,
  endingType,
  defeatReason,
  currentFloor,
  rescuedCount,
  doorIntegrity,
  elapsedSeconds,
  loreCount,
  secretCluesCount,
  consequences,
  onRestart,
  onMainMenu,
}) => {
  const isVictory = outcome === 'victory';
  const endingMeta = isVictory && endingType ? ENDING_META[endingType] : null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/85 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={isVictory ? 'Финал истории' : 'Игра окончена'}
    >
      <div
        className={`w-full max-w-md bg-[#121312] border-2 p-6 flex flex-col gap-4 shadow-2xl max-h-[92vh] overflow-y-auto ${
          endingMeta
            ? endingMeta.border
            : isVictory
            ? 'border-[#10b981]/60'
            : 'border-[#dc2626]/60'
        }`}
      >
        <div className="flex items-start gap-3 border-b border-[#272a26] pb-4">
          {endingType === 'secret' ? (
            <KeyRound className="w-8 h-8 text-[#fbbf24] shrink-0" />
          ) : endingType === 'consumed' ? (
            <Eye className="w-8 h-8 text-[#ef4444] shrink-0" />
          ) : endingType === 'bad' ? (
            <AlertTriangle className="w-8 h-8 text-[#f59e0b] shrink-0" />
          ) : isVictory ? (
            <ShieldCheck className="w-8 h-8 text-[#10b981] shrink-0" />
          ) : (
            <Skull className="w-8 h-8 text-[#ef4444] shrink-0" />
          )}
          <div>
            <h2 className="font-display text-lg sm:text-xl tracking-wider text-[#f4efe6]">
              {endingMeta
                ? endingMeta.title
                : isVictory
                ? 'ЭВАКУАЦИЯ ЗАВЕРШЕНА'
                : 'ЛИФТ ПОТЕРЯН'}
            </h2>
            <p className="text-xs font-hud text-[#b8b1a6] mt-1 leading-relaxed">
              {endingMeta
                ? endingMeta.subtitle
                : defeatReason || 'Твари прорвались внутрь кабины.'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 font-hud text-xs">
          <div className="bg-[#0b0c0b] border border-[#272a26] p-3">
            <div className="text-[#71717a]">Достигнутый этаж</div>
            <div className="text-lg font-bold text-[#f59e0b] mt-1">{currentFloor}</div>
          </div>
          <div className="bg-[#0b0c0b] border border-[#272a26] p-3">
            <div className="text-[#71717a]">Спасено людей</div>
            <div className="text-lg font-bold text-[#86efac] mt-1">{rescuedCount}</div>
          </div>
          <div className="bg-[#0b0c0b] border border-[#272a26] p-3">
            <div className="text-[#71717a]">Найдено улик / тайн</div>
            <div className="text-lg font-bold text-[#fde68a] mt-1">
              {loreCount} ({secretCluesCount}/3)
            </div>
          </div>
          <div className="bg-[#0b0c0b] border border-[#272a26] p-3">
            <div className="text-[#71717a]">Двери · Время</div>
            <div className="text-sm font-bold text-[#e4dfd5] mt-1.5">
              {Math.round(doorIntegrity)}% · {formatTimer(elapsedSeconds)}
            </div>
          </div>
        </div>

        {consequences && (
          <div className="bg-[#0b0c0b] border border-[#272a26] p-3 font-hud text-[11px] text-[#9ca3af] flex flex-col gap-1">
            <div>
              13-й этаж: {consequences.openedFloor13 ? 'открыт вопреки приказу' : 'остался закрыт'}
            </div>
            <div>
              Отказано выжившим: {consequences.refusedSurvivorNames.length}
              {consequences.refusedSurvivorNames.length > 0
                ? ` (${consequences.refusedSurvivorNames.join(', ')})`
                : ''}
            </div>
            <div>
              Шумовых тревог: {consequences.noiseTriggeredHunts} · Свет отключался:{' '}
              {consequences.powerBlackoutStrands}
            </div>
          </div>
        )}

        <div className="flex flex-col gap-2.5 font-hud text-sm">
          <button
            type="button"
            data-start="true"
            onClick={onRestart}
            className="flex items-center justify-center gap-2 py-3 bg-[#991b1b] hover:bg-[#b91c1c] text-white font-display tracking-wider cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Играть снова
          </button>

          <button
            type="button"
            onClick={onMainMenu}
            className="flex items-center justify-center gap-2 py-2.5 bg-[#1c1e1b] hover:bg-[#272b25] border border-[#323730] text-[#d4d4d8] cursor-pointer"
          >
            <Home className="w-4 h-4" />
            Главное меню
          </button>
        </div>
      </div>
    </div>
  );
};
