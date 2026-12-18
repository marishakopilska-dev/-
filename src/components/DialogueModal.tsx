import React from 'react';
import { MessageSquare, Eye, X } from 'lucide-react';
import { ActiveDialogueState } from '../game/types';

interface DialogueModalProps {
  dialogue: ActiveDialogueState;
  onSelectChoice: (choiceId: string) => void;
  onClose: () => void;
}

export const DialogueModal: React.FC<DialogueModalProps> = ({
  dialogue,
  onSelectChoice,
  onClose,
}) => {
  return (
    <div
      className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-black/75 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`Разговор: ${dialogue.speaker}`}
    >
      <div className="w-full max-w-lg bg-[#131513] border-2 border-[#464f44] shadow-2xl flex flex-col">
        <div className="flex items-center justify-between px-4 py-3 bg-[#1c211c] border-b border-[#343b32]">
          <div className="flex items-center gap-2.5">
            <MessageSquare className="w-4 h-4 text-[#fbbf24]" />
            <div>
              <h2 className="font-display text-sm sm:text-base text-[#f4efe6]">{dialogue.speaker}</h2>
              <div className="text-[11px] font-hud text-[#9ca3af]">
                {dialogue.roleLabel}
                {dialogue.isScreening ? ' · ПРОВЕРКА ПЕРЕД ПОСАДКОЙ' : ''}
                {dialogue.isConflict ? ' · КОНФЛИКТ В КАБИНЕ' : ''}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закончить разговор"
            className="p-1.5 text-[#a1a1aa] hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 flex flex-col gap-3 font-hud">
          {dialogue.hint && (
            <div className="flex items-start gap-2 bg-[#1b1710] border border-[#f59e0b]/40 px-3 py-2 text-xs text-[#fde68a]">
              <Eye className="w-4 h-4 shrink-0 mt-0.5 text-[#f59e0b]" />
              <span>Наблюдение: {dialogue.hint}</span>
            </div>
          )}

          <div className="bg-[#0b0d0b] border border-[#2a3029] p-3.5 text-sm text-[#e4dfd5] leading-relaxed">
            «{dialogue.text}»
          </div>

          {!dialogue.completed && dialogue.choices.length > 0 ? (
            <div className="flex flex-col gap-2">
              {dialogue.choices.map((ch, idx) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => onSelectChoice(ch.id)}
                  className={`flex items-center justify-between text-left px-3.5 py-2.5 border text-xs sm:text-sm cursor-pointer ${
                    ch.action === 'refuse' || ch.action === 'confront'
                      ? 'bg-[#261616] hover:bg-[#381f1f] border-[#7f1d1d] text-[#fecaca]'
                      : ch.action === 'accept'
                      ? 'bg-[#142619] hover:bg-[#1c3824] border-[#166534] text-[#bbf7d0]'
                      : 'bg-[#1d231c] hover:bg-[#2b3429] border-[#445042] text-[#fde68a]'
                  }`}
                >
                  <span>
                    [{idx + 1}] {ch.text}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="py-2.5 bg-[#293227] hover:bg-[#374435] border border-[#525f4f] text-sm text-[#f4efe6] cursor-pointer"
            >
              Продолжить [E / ESC]
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
