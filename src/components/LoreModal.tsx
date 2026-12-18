import React, { useState } from 'react';
import {
  X,
  FileText,
  BookOpen,
  CassetteTape,
  Camera,
  FolderLock,
  PhoneCall,
  KeyRound,
  CheckCircle2,
  AlertTriangle,
  Clock,
} from 'lucide-react';
import { KEY_LABELS_RU } from '../game/quests';
import { CHAPTER_INFO } from '../game/storyData';
import {
  ChapterId,
  ConsequenceFlags,
  KeyId,
  LoreEntry,
  LoreKind,
  QuestState,
  SurvivorEntity,
} from '../game/types';

interface LoreModalProps {
  activeLore: LoreEntry | null;
  journalOpen: boolean;
  collectedLore: LoreEntry[];
  quests: QuestState[];
  keys: KeyId[];
  consequences: ConsequenceFlags;
  chapter: ChapterId;
  secretCluesCount: number;
  passengers: SurvivorEntity[];
  onCloseLore: () => void;
  onCloseJournal: () => void;
}

const KIND_LABELS: Record<LoreKind, string> = {
  note: 'Записка',
  diary: 'Дневник',
  cassette: 'Аудиокассета МК-60',
  photo: 'Фотография',
  document: 'Секретный документ',
  phone: 'Внутренняя линия',
};

const KindIcon: React.FC<{ kind: LoreKind }> = ({ kind }) => {
  switch (kind) {
    case 'diary':
      return <BookOpen className="w-5 h-5 text-[#fbbf24]" />;
    case 'cassette':
      return <CassetteTape className="w-5 h-5 text-[#f97316]" />;
    case 'photo':
      return <Camera className="w-5 h-5 text-[#93c5fd]" />;
    case 'document':
      return <FolderLock className="w-5 h-5 text-[#ef4444]" />;
    case 'phone':
      return <PhoneCall className="w-5 h-5 text-[#34d399]" />;
    default:
      return <FileText className="w-5 h-5 text-[#fde68a]" />;
  }
};

export const LoreModal: React.FC<LoreModalProps> = ({
  activeLore,
  journalOpen,
  collectedLore,
  quests,
  keys,
  consequences,
  chapter,
  secretCluesCount,
  passengers,
  onCloseLore,
  onCloseJournal,
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tab, setTab] = useState<'quests' | 'lore' | 'objective'>('quests');

  // Direct reading mode when inspecting a note/phone/cassette in 3D
  if (activeLore) {
    return (
      <div
        className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4"
        role="dialog"
        aria-modal="true"
        aria-label={activeLore.title}
      >
        <div className="w-full max-w-lg bg-[#141513] border-2 border-[#474e44] shadow-2xl flex flex-col">
          <div className="flex items-center justify-between px-4 py-3 bg-[#1c201b] border-b border-[#343a32]">
            <div className="flex items-center gap-2.5">
              <KindIcon kind={activeLore.kind} />
              <div>
                <div className="text-[10px] font-hud uppercase tracking-wider text-[#9ca3af]">
                  {KIND_LABELS[activeLore.kind]} · Этаж {activeLore.floor}
                </div>
                <h2 className="font-display text-base text-[#f4efe6]">{activeLore.title}</h2>
              </div>
            </div>
            <button
              type="button"
              onClick={onCloseLore}
              aria-label="Закрыть"
              className="p-1.5 text-[#a1a1aa] hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-5 flex flex-col gap-3 font-hud">
            <div className="flex justify-between text-xs text-[#9ca3af] border-b border-[#262a24] pb-2">
              <span>Автор: {activeLore.author}</span>
              <span>{activeLore.date}</span>
            </div>

            <p className="text-sm text-[#e4dfd5] leading-relaxed whitespace-pre-line bg-[#0e0f0d] border border-[#2a2e28] p-4">
              {activeLore.body}
            </p>

            {activeLore.isSecretTruth && (
              <div className="flex items-center gap-2 px-3 py-2 bg-[#451a03]/60 border border-[#f59e0b]/60 text-xs text-[#fde68a]">
                <KeyRound className="w-4 h-4 shrink-0" />
                <span>
                  Ключевая улика по проекту «Ядро-0» ({secretCluesCount}/3 для секретного
                  протокола)
                </span>
              </div>
            )}

            <button
              type="button"
              onClick={onCloseLore}
              className="mt-1 py-2.5 bg-[#293127] hover:bg-[#364133] border border-[#525e4f] text-[#f4efe6] text-sm cursor-pointer"
            >
              Убрать в архив [E / ESC]
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!journalOpen) return null;

  const chInfo = CHAPTER_INFO[chapter];
  const inspectedEntry =
    collectedLore.find((l) => l.id === selectedId) ??
    collectedLore[collectedLore.length - 1] ??
    null;

  const activeQuests = quests.filter((q) => q.status === 'active');

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/82 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Задания и архив"
    >
      <div className="w-full max-w-3xl bg-[#121412] border-2 border-[#3e463c] shadow-2xl flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-4 py-3 bg-[#1a1e19] border-b border-[#323830]">
          <div className="flex items-center gap-3">
            <span className="font-display text-base sm:text-lg text-[#f4efe6]">
              ЖУРНАЛ ТЕХНИКА · 1998
            </span>
            <span className="text-xs font-hud text-[#fbbf24]">
              Улик: {collectedLore.length} · Секрет: {secretCluesCount}/3
            </span>
          </div>
          <button
            type="button"
            onClick={onCloseJournal}
            aria-label="Закрыть журнал"
            className="p-1.5 text-[#a1a1aa] hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap border-b border-[#2b3029] font-hud text-xs bg-[#0f110f]">
          <button
            type="button"
            onClick={() => setTab('quests')}
            className={`px-4 py-2.5 cursor-pointer border-r border-[#2b3029] ${
              tab === 'quests' ? 'bg-[#232922] text-[#fde68a]' : 'text-[#9ca3af] hover:text-white'
            }`}
          >
            Задания и ключи ({activeQuests.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('lore')}
            className={`px-4 py-2.5 cursor-pointer border-r border-[#2b3029] ${
              tab === 'lore' ? 'bg-[#232922] text-[#fde68a]' : 'text-[#9ca3af] hover:text-white'
            }`}
          >
            Документы и кассеты ({collectedLore.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('objective')}
            className={`px-4 py-2.5 cursor-pointer ${
              tab === 'objective'
                ? 'bg-[#232922] text-[#fde68a]'
                : 'text-[#9ca3af] hover:text-white'
            }`}
          >
            Пассажиры и решения
          </button>
        </div>

        {tab === 'quests' ? (
          <div className="p-4 sm:p-5 flex flex-col gap-4 font-hud overflow-y-auto">
            {/* Collected Keys */}
            <div className="bg-[#0d0e0d] border border-[#2f352e] p-3 flex flex-col gap-1.5">
              <div className="text-[11px] text-[#9ca3af]">НАЙДЕННЫЕ КЛЮЧИ И ДОПУСКИ</div>
              {keys.length === 0 ? (
                <div className="text-xs text-[#64748b]">
                  Ключей пока нет. Обыскивайте шкафы, подсобки и говорите с выжившими.
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {keys.map((k) => (
                    <span
                      key={k}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#1e261c] border border-[#4ade80]/40 text-xs text-[#bbf7d0]"
                    >
                      <KeyRound className="w-3.5 h-3.5 text-[#fbbf24]" />
                      {KEY_LABELS_RU[k]}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Quests List */}
            <div className="flex flex-col gap-2.5">
              {quests.map((q) => {
                const isDone = q.status === 'completed';
                const isActive = q.status === 'active';
                const isFailed = q.status === 'failed';

                return (
                  <div
                    key={q.id}
                    className={`p-3.5 border flex flex-col gap-1.5 ${
                      isActive
                        ? 'bg-[#171d16] border-[#f59e0b]/65'
                        : isDone
                        ? 'bg-[#101813] border-[#22c55e]/45'
                        : isFailed
                        ? 'bg-[#1b1112] border-[#ef4444]/45'
                        : 'bg-[#0e100e] border-[#262b25] opacity-75'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {isDone ? (
                          <CheckCircle2 className="w-4 h-4 text-[#22c55e] shrink-0" />
                        ) : isFailed ? (
                          <AlertTriangle className="w-4 h-4 text-[#ef4444] shrink-0" />
                        ) : (
                          <Clock className="w-4 h-4 text-[#f59e0b] shrink-0" />
                        )}
                        <span className="text-sm font-semibold text-[#f4efe6]">
                          Гл.{q.chapter}: {q.title}
                        </span>
                      </div>
                      <span
                        className={`text-[10px] px-2 py-0.5 border ${
                          isActive
                            ? 'border-[#f59e0b] text-[#fde68a]'
                            : isDone
                            ? 'border-[#22c55e] text-[#86efac]'
                            : isFailed
                            ? 'border-[#ef4444] text-[#fca5a5]'
                            : 'border-[#3f463d] text-[#9ca3af]'
                        }`}
                      >
                        {isActive
                          ? `АКТИВНО (${q.targetFloor} эт.)`
                          : isDone
                          ? 'ВЫПОЛНЕНО'
                          : isFailed
                          ? 'ПРОВАЛЕНО'
                          : `ОЖИДАЕТ (${q.targetFloor} эт.)`}
                      </span>
                    </div>

                    <p className="text-xs text-[#cbd5e1] leading-snug">{q.situation}</p>
                    <div className="text-xs text-[#fde68a]">Задача: {q.objective}</div>
                    <div className="text-[11px] text-[#fca5a5]">Угроза: {q.danger}</div>
                    <div className="text-[11px] text-[#86efac]">Награда: {q.reward}</div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : tab === 'objective' ? (
          <div className="p-5 flex flex-col gap-4 font-hud overflow-y-auto">
            <div className="bg-[#0d0e0d] border border-[#2f352e] p-4 flex flex-col gap-1.5">
              <div className="text-xs text-[#f59e0b]">{chInfo.title}</div>
              <div className="text-sm text-[#f4efe6] font-semibold">{chInfo.subtitle}</div>
              <p className="text-xs text-[#cbd5e1] mt-1 leading-relaxed">{chInfo.objective}</p>
            </div>

            <div className="bg-[#0d0e0d] border border-[#2f352e] p-4 flex flex-col gap-2">
              <div className="text-xs text-[#9ca3af]">ПАССАЖИРЫ В КАБИНЕ ({passengers.length}/6)</div>
              {passengers.length === 0 ? (
                <p className="text-xs text-[#64748b]">Пока никого не приглашено в кабину.</p>
              ) : (
                <ul className="flex flex-col gap-1.5">
                  {passengers.map((p) => (
                    <li
                      key={p.id}
                      className="flex items-center justify-between text-xs border-b border-[#1c201b] pb-1 last:border-0"
                    >
                      <span className="text-[#e4dfd5]">{p.name}</span>
                      <span className={p.hp > 0 ? 'text-[#86efac]' : 'text-[#ef4444]'}>
                        {p.hp > 0 ? `${Math.round(p.hp)} ОЗ` : 'Погиб'}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="bg-[#0d0e0d] border border-[#2f352e] p-4 flex flex-col gap-1.5 text-xs">
              <div className="text-[#9ca3af]">ПОСЛЕДСТВИЯ ВАШИХ РЕШЕНИЙ</div>
              <div>
                13-й этаж открыт:{' '}
                <span className={consequences.openedFloor13 ? 'text-[#fca5a5]' : 'text-[#94a3b8]'}>
                  {consequences.openedFloor13 ? 'Да (приказ диспетчера нарушен)' : 'Нет'}
                </span>
              </div>
              <div>
                Память 1978–1989:{' '}
                <span className={consequences.memoryRestored ? 'text-[#86efac]' : 'text-[#94a3b8]'}>
                  {consequences.memoryRestored ? 'Восстановлена' : 'Ещё стёрта'}
                </span>
              </div>
              {consequences.refusedSurvivorNames.length > 0 && (
                <div className="text-[#fca5a5]">
                  Оставлены на этажах: {consequences.refusedSurvivorNames.join(', ')}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-12 min-h-[300px] overflow-y-auto">
            <div className="md:col-span-5 border-b md:border-b-0 md:border-r border-[#2b3029] p-3 flex flex-col gap-1.5 bg-[#0e100e]">
              {collectedLore.length === 0 ? (
                <p className="text-xs font-hud text-[#64748b] p-3">
                  Вы ещё не нашли ни одной записки или кассеты. Осматривайте комнаты и отвечайте на
                  звонки.
                </p>
              ) : (
                collectedLore.map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => setSelectedId(entry.id)}
                    className={`flex items-center gap-2.5 p-2.5 text-left border font-hud text-xs cursor-pointer ${
                      inspectedEntry?.id === entry.id
                        ? 'bg-[#252c23] border-[#f59e0b]/60 text-[#fde68a]'
                        : 'bg-[#151815] border-[#262b25] text-[#d4d4d8] hover:bg-[#1e231d]'
                    }`}
                  >
                    <KindIcon kind={entry.kind} />
                    <div className="min-w-0">
                      <div className="truncate font-semibold">{entry.title}</div>
                      <div className="text-[10px] text-[#9ca3af]">
                        Этаж {entry.floor} · {KIND_LABELS[entry.kind]}
                      </div>
                    </div>
                  </button>
                ))
              )}
            </div>

            <div className="md:col-span-7 p-4 font-hud flex flex-col gap-3">
              {inspectedEntry ? (
                <>
                  <div className="flex items-center justify-between border-b border-[#282d27] pb-2">
                    <h3 className="font-display text-sm text-[#f4efe6]">{inspectedEntry.title}</h3>
                    <span className="text-[11px] text-[#9ca3af]">{inspectedEntry.date}</span>
                  </div>
                  <div className="text-xs text-[#9ca3af]">Автор: {inspectedEntry.author}</div>
                  <p className="text-xs sm:text-sm text-[#e4dfd5] leading-relaxed bg-[#0a0b0a] border border-[#242823] p-3.5">
                    {inspectedEntry.body}
                  </p>
                </>
              ) : (
                <div className="m-auto text-xs text-[#64748b]">Выберите запись слева.</div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
