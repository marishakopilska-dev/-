import React from 'react';
import { ShieldCheck, AlertTriangle, KeyRound, Lock, X } from 'lucide-react';

interface EndingChoiceModalProps {
  secretCluesCount: number;
  memoryRestored: boolean;
  rescuedCount: number;
  refusedCount: number;
  onChooseEnding: (choice: 'shutdown' | 'escape' | 'secret') => void;
  onClose: () => void;
}

export const EndingChoiceModal: React.FC<EndingChoiceModalProps> = ({
  secretCluesCount,
  memoryRestored,
  rescuedCount,
  refusedCount,
  onChooseEnding,
  onClose,
}) => {
  const secretUnlocked = secretCluesCount >= 3 && memoryRestored;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/85 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Терминал Ядро-0"
    >
      <div className="w-full max-w-xl bg-[#111514] border-2 border-[#364b42] shadow-2xl flex flex-col">
        <div className="flex items-center justify-between px-4 py-3 bg-[#171f1c] border-b border-[#2e3e37]">
          <div>
            <div className="text-[10px] font-hud text-[#34d399] tracking-widest">
              УРОВЕНЬ 0 · ГЛАВНЫЙ ТЕРМИНАЛ «ЯДРО-0»
            </div>
            <h2 className="font-display text-lg text-[#f4efe6]">ВЫБОР ПРОТОКОЛА ШАХТЫ №17</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть терминал"
            className="p-1.5 text-[#a1a1aa] hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 flex flex-col gap-3 font-hud">
          <p className="text-xs text-[#cbd5e1] leading-relaxed">
            Вы добрались до ядра вертикального контура. С вами выживших: {rescuedCount} · Оставлено
            на этажах: {refusedCount}. Улики «Ядро-0»: {secretCluesCount}/3 · Память:{' '}
            {memoryRestored ? 'восстановлена' : 'стёрта'}.
          </p>

          <button
            type="button"
            onClick={() => onChooseEnding('shutdown')}
            className="flex flex-col gap-1 text-left p-3.5 bg-[#0f2920] hover:bg-[#143a2d] border border-[#10b981]/60 cursor-pointer"
          >
            <div className="flex items-center gap-2 text-sm font-bold text-[#6ee7b7]">
              <ShieldCheck className="w-4 h-4" />
              <span>1. Замкнуть аварийный контур и вывести всех наружу (Хорошая концовка)</span>
            </div>
            <p className="text-xs text-[#a7f3d0]/80">
              Остановить резонатор в ручном режиме и поднять спасённых пассажиров через служебный люк.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onChooseEnding('escape')}
            className="flex flex-col gap-1 text-left p-3.5 bg-[#2a1214] hover:bg-[#3b181b] border border-[#ef4444]/60 cursor-pointer"
          >
            <div className="flex items-center gap-2 text-sm font-bold text-[#fca5a5]">
              <AlertTriangle className="w-4 h-4" />
              <span>
                2. Экстренный сброс кабелей и бегство в одиночку (
                {refusedCount >= 2 ? 'Тёмная концовка' : 'Плохая концовка'})
              </span>
            </div>
            <p className="text-xs text-[#fecaca]/75">
              {refusedCount >= 2
                ? 'Вы бросили слишком многих — лифт может потребовать нового диспетчера вместо них.'
                : 'Немедленно покинуть комплекс через аварийную шахту, оставив контур незамкнутым.'}
            </p>
          </button>

          <button
            type="button"
            disabled={!secretUnlocked}
            onClick={() => secretUnlocked && onChooseEnding('secret')}
            className={`flex flex-col gap-1 text-left p-3.5 border ${
              secretUnlocked
                ? 'bg-[#362506] hover:bg-[#4a3209] border-[#f59e0b] cursor-pointer'
                : 'bg-[#16181a] border-[#27272a] opacity-60 cursor-not-allowed'
            }`}
          >
            <div
              className={`flex items-center gap-2 text-sm font-bold ${
                secretUnlocked ? 'text-[#fde68a]' : 'text-[#71717a]'
              }`}
            >
              {secretUnlocked ? (
                <KeyRound className="w-4 h-4" />
              ) : (
                <Lock className="w-4 h-4" />
              )}
              <span>3. Секретный протокол «Нулевой техник» (Истинная концовка)</span>
            </div>
            <p className="text-xs text-[#d4d4d8]/80">
              {secretUnlocked
                ? 'Переписать расписание шахты 1978–1998 и навсегда разорвать временную петлю дома №17.'
                : `Требуются 3 секретные улики (${secretCluesCount}/3) и восстановленная память (плёнка 13 эт. или дело 1 эт.).`}
            </p>
          </button>
        </div>
      </div>
    </div>
  );
};
