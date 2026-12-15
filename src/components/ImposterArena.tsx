import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Check,
  CheckCircle2,
  Dices,
  Eye,
  FastForward,
  HelpCircle,
  MessageCircleQuestion,
  Mic,
  Pencil,
  Send,
  SkipForward,
  Sparkles,
} from 'lucide-react';
import {
  GENERAL_QUICK_QUESTIONS,
  GENERAL_QUICK_QUESTIONS_EN,
  IMPOSTER_CATEGORIES,
} from '../data/imposterWords.ts';
import { useLang } from '../i18n.tsx';
import type { PrivateGameStatePayload, RoomStatePayload } from '../types.ts';
import { getInitialsAvatar } from '../utils/sound.ts';

interface ImposterArenaProps {
  room: RoomStatePayload;
  privateState: PrivateGameStatePayload;
  myUsername: string;
  timerSeconds: number;
  onOpenRoleModal: () => void;
  onReadyReveal: () => void;
  onImposterAsk: (payload: { question?: string; viaVoice?: boolean }) => void;
  onImposterAnswer: (payload: { answer?: string; viaVoice?: boolean }) => void;
  onImposterEditAnswer: (entryId: string, answer: string) => void;
  onImposterSkipTurn: () => void;
  onImposterToDiscussion: () => void;
  onCastVote: (targetUsername: string) => void;
  onGuessWord: (word: string) => void;
}

const QUICK_ANSWERS_AR = [
  'نعم، أكيد',
  'لا، أبداً',
  'أحياناً / نوعاً ما',
  'على حسب الموقف',
  'أكثر مما تتخيل',
  'ممكن بس مو دايماً',
];

const QUICK_ANSWERS_EN = [
  'Yes, definitely',
  'No, never',
  'Sometimes / kinda',
  'Depends on the situation',
  'More than you think',
  'Maybe, not always',
];

export function ImposterArena({
  room,
  privateState,
  myUsername,
  timerSeconds,
  onOpenRoleModal,
  onReadyReveal,
  onImposterAsk,
  onImposterAnswer,
  onImposterEditAnswer,
  onImposterSkipTurn,
  onImposterToDiscussion,
  onCastVote,
  onGuessWord,
}: ImposterArenaProps) {
  const { isEn, tr } = useLang();
  const [questionInput, setQuestionInput] = useState('');
  const [answerInput, setAnswerInput] = useState('');
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [editingAnswerText, setEditingAnswerText] = useState('');
  const [suggestedIndex, setSuggestedIndex] = useState(0);

  const me = room.players.find((p) => p.username === myUsername);
  const myAlive = Boolean(me?.alive);
  const isHost = room.hostUsername === myUsername;
  const alivePlayers = room.players.filter((p) => p.alive);

  const curTurn = room.imposterTurnQueue[room.imposterTurnIndex] || null;
  const nextTurn = room.imposterTurnQueue[room.imposterTurnIndex + 1] || null;
  const isAsker = Boolean(curTurn && curTurn.askerUsername === myUsername);
  const isTarget = Boolean(curTurn && curTurn.targetUsername === myUsername);

  const quickQuestions = useMemo(() => {
    const cat = IMPOSTER_CATEGORIES.find((c) => c.id === room.activeCategoryId);
    const catQs = cat ? (isEn ? cat.quickQuestionsEn : cat.quickQuestions) : [];
    const genQs = isEn ? GENERAL_QUICK_QUESTIONS_EN : GENERAL_QUICK_QUESTIONS;
    return [...catQs, ...genQs];
  }, [room.activeCategoryId, isEn]);

  useEffect(() => {
    setSuggestedIndex((room.imposterTurnIndex * 3) % Math.max(1, quickQuestions.length));
  }, [room.imposterTurnIndex, quickQuestions.length]);

  const featuredQuestion = quickQuestions[suggestedIndex % Math.max(1, quickQuestions.length)] || '';
  const quickAnswers = isEn ? QUICK_ANSWERS_EN : QUICK_ANSWERS_AR;

  const onlinePlayers = room.players.filter((p) => p.online);
  const readyCount = onlinePlayers.filter((p) => p.hasRevealedReady).length;

  const handleAskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!questionInput.trim()) return;
    onImposterAsk({ question: questionInput.trim(), viaVoice: false });
    setQuestionInput('');
  };

  const handleAnswerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!answerInput.trim()) return;
    onImposterAnswer({ answer: answerInput.trim(), viaVoice: false });
    setAnswerInput('');
  };

  const renderQaLog = () => {
    if (room.imposterQaLog.length === 0) return null;

    return (
      <div className="card-board space-y-2.5 rounded-2xl p-3.5 sm:p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#F4A922] sm:text-sm">
            <MessageCircleQuestion className="h-4 w-4" />
            <span>{tr('سجل الأسئلة والأجوبة', 'Q&A Log')}</span>
          </div>
          <span className="font-latin text-xs font-bold text-[#B8ACCF]">
            {room.imposterQaLog.length}
          </span>
        </div>

        <div className="space-y-2">
          {[...room.imposterQaLog].reverse().map((entry) => {
            const isMine = entry.targetUsername === myUsername;
            const isEditing = editingEntryId === entry.id;

            return (
              <div
                key={entry.id}
                className="rounded-xl border border-[#4B3573] bg-[#130C21] p-3 text-xs sm:text-sm"
              >
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1.5 text-[11px] font-bold text-[#B8ACCF]">
                  <span>
                    <strong className="text-[#F4A922]">{entry.askerName}</strong>
                    {' → '}
                    <strong className="text-[#FAF3E3]">{entry.targetName}</strong>
                  </span>
                  <span className="font-latin">#{entry.turnNumber}</span>
                </div>

                <div className="font-semibold text-[#FAF3E3]">
                  <span className="text-[#F4A922]">{tr('س:', 'Q:')} </span>
                  {entry.question}
                </div>

                {isEditing ? (
                  <div className="mt-2 flex gap-2">
                    <input
                      type="text"
                      maxLength={120}
                      value={editingAnswerText}
                      onChange={(e) => setEditingAnswerText(e.target.value)}
                      placeholder={tr('اكتب إجابتك المعدّلة...', 'Edit your answer...')}
                      className="min-h-[42px] flex-1 rounded-xl border-2 border-[#4B3573] bg-[#2A1C45] px-3 text-base text-[#FAF3E3] focus:border-[#F4A922] focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={!editingAnswerText.trim()}
                      onClick={() => {
                        onImposterEditAnswer(entry.id, editingAnswerText.trim());
                        setEditingEntryId(null);
                      }}
                      className="btn-gold min-h-[42px] rounded-xl px-3.5 text-xs font-extrabold disabled:opacity-45"
                    >
                      {tr('حفظ', 'Save')}
                    </button>
                  </div>
                ) : (
                  <div className="mt-1.5 flex items-start justify-between gap-2 rounded-lg bg-[#2A1C45]/75 px-2.5 py-2">
                    <div className="font-bold text-[#FFE4AD]">
                      <span className="text-[#B8ACCF]">{tr('ج:', 'A:')} </span>
                      {entry.answer || '—'}
                      {entry.edited && (
                        <span className="ms-1.5 text-[10px] font-normal text-[#B8ACCF]">
                          ({tr('معدّل', 'edited')})
                        </span>
                      )}
                    </div>
                    {isMine && room.phase === 'qa' && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingEntryId(entry.id);
                          setEditingAnswerText(entry.answerViaVoice ? '' : entry.answer || '');
                        }}
                        className="flex min-h-[32px] shrink-0 items-center gap-1 rounded-lg border border-[#4B3573] bg-[#130C21] px-2 text-[11px] font-bold text-[#FAF3E3] hover:border-[#F4A922]"
                      >
                        <Pencil className="h-3 w-3 text-[#F4A922]" />
                        <span>{tr('تعديل', 'Edit')}</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-3">
      {/* Phase 1: Card Reveal + Ready Check */}
      {room.phase === 'reveal' && (
        <div className="card-cream rounded-2xl p-5 text-center sm:p-6">
          <Sparkles className="mx-auto mb-2 h-10 w-10 text-[#F4A922]" />
          <h3 className="font-display text-xl font-extrabold text-[#1D1330]">
            {tr('بدأت جولة برا السالفة!', 'Barra Al-Salfa Started!')}
          </h3>
          <p className="mt-1.5 text-xs font-semibold leading-relaxed text-[#3A314D] sm:text-sm">
            {tr(
              'كل لاعب يشوف بطاقته سراً ثم يضغط «جاهز» حتى تبدأ اللعبة بتوزيع الأسئلة.',
              'Check your secret card first, then tap Ready to start the questions.'
            )}
          </p>

          <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={onOpenRoleModal}
              className="btn-gold font-display flex min-h-[48px] items-center justify-center gap-2 rounded-xl px-6 text-sm font-extrabold"
            >
              <Eye className="h-4 w-4" />
              <span>{tr('اكشف بطاقتي السرية', 'Reveal Secret Card')}</span>
            </button>

            <button
              type="button"
              disabled={Boolean(me?.hasRevealedReady)}
              onClick={onReadyReveal}
              className={`font-display flex min-h-[48px] items-center justify-center gap-2 rounded-xl border-2 px-6 text-sm font-extrabold transition ${
                me?.hasRevealedReady
                  ? 'border-[#120E1B] bg-[#1D1330] text-[#F4A922]'
                  : 'border-[#120E1B] bg-[#FAF3E3] text-[#1D1330] hover:bg-[#FFE4AD]'
              }`}
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>
                {me?.hasRevealedReady
                  ? tr(
                      `جاهز (${readyCount}/${onlinePlayers.length})`,
                      `Ready (${readyCount}/${onlinePlayers.length})`
                    )
                  : tr(
                      `جاهز للأسئلة (${readyCount}/${onlinePlayers.length})`,
                      `I'm Ready (${readyCount}/${onlinePlayers.length})`
                    )}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Phase 2: Game-Guided Turn-by-Turn Q&A (No Accusations!) */}
      {room.phase === 'qa' && curTurn && (
        <>
          <div className="card-board space-y-3.5 rounded-2xl p-4 sm:p-5">
            {/* Turn Progress Header */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-extrabold text-[#F4A922] sm:text-sm">
                <ArrowLeftRight className="h-4 w-4" />
                <span>
                  {tr(
                    `السؤال ${room.imposterTurnIndex + 1} من ${room.imposterTurnQueue.length}`,
                    `Question ${room.imposterTurnIndex + 1} of ${room.imposterTurnQueue.length}`
                  )}
                </span>
              </div>
              <span className="font-latin rounded-lg border border-[#F4A922] bg-[#130C21] px-2.5 py-0.5 text-xs font-extrabold text-[#F4A922]">
                {timerSeconds}
                {tr('ث', 's')}
              </span>
            </div>

            {/* Game Instruction Banner */}
            <div className="rounded-2xl border-2 border-[#4B3573] bg-[#130C21] p-3.5 text-center">
              <div className="text-[11px] font-bold text-[#F4A922]">
                {tr('توجيه اللعبة الآن:', 'Game Turn Assignment:')}
              </div>
              <div className="mt-1 font-display text-base font-extrabold text-[#FAF3E3] sm:text-lg">
                {tr(
                  `${curTurn.askerName} ← اسأل ${curTurn.targetName}!`,
                  `${curTurn.askerName} → Ask ${curTurn.targetName}!`
                )}
              </div>

              <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl bg-[#2A1C45]/75 px-3 py-2">
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-bold text-[#F4A922]">{tr('السائل', 'Asker')}</div>
                  <div className="truncate text-xs font-extrabold text-[#FAF3E3] sm:text-sm">
                    {curTurn.askerName}
                    {isAsker ? tr(' (أنت)', ' (You)') : ''}
                  </div>
                </div>

                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#4B3573] bg-[#130C21] text-[#F4A922]">
                  <HelpCircle className="h-4 w-4" />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-bold text-[#FFD4D8]">{tr('المُجيب', 'Target')}</div>
                  <div className="truncate text-xs font-extrabold text-[#FAF3E3] sm:text-sm">
                    {curTurn.targetName}
                    {isTarget ? tr(' (أنت)', ' (You)') : ''}
                  </div>
                </div>
              </div>

              {room.imposterCurrentStep === 'answering' && room.imposterCurrentQuestion && (
                <div className="mt-3 rounded-xl border border-[#F4A922]/60 bg-[#2A1C45] p-3 text-center">
                  <div className="text-[11px] font-bold text-[#F4A922]">
                    {tr(`سؤال ${curTurn.askerName}:`, `${curTurn.askerName} asked:`)}
                  </div>
                  <div className="mt-1 text-sm font-extrabold text-[#FAF3E3] sm:text-base">
                    &quot;{room.imposterCurrentQuestion}&quot;
                  </div>
                </div>
              )}
            </div>

            {/* Asker Controls: Game Suggested Question + Chips + Custom + Mic */}
            {room.imposterCurrentStep === 'asking' &&
              (isAsker ? (
                <div className="space-y-3">
                  {/* Featured Game-Suggested Question */}
                  {featuredQuestion && (
                    <div className="card-cream rounded-2xl p-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-[#931D27]">
                          {tr('اقتراح اللعبة لك:', 'Game Suggests Asking:')}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setSuggestedIndex((i) => (i + 1) % Math.max(1, quickQuestions.length))
                          }
                          className="flex min-h-[34px] items-center gap-1 rounded-lg border border-[#120E1B] bg-white px-2.5 text-xs font-bold text-[#1D1330] hover:bg-[#FFE4AD]"
                        >
                          <Dices className="h-3.5 w-3.5" />
                          <span>{tr('غيّر السؤال', 'Shuffle')}</span>
                        </button>
                      </div>
                      <div className="mt-1.5 font-display text-sm font-extrabold text-[#1D1330] sm:text-base">
                        &quot;{featuredQuestion}&quot;
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onImposterAsk({ question: featuredQuestion, viaVoice: false })
                        }
                        className="btn-gold font-display mt-2.5 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl text-xs font-extrabold sm:text-sm"
                      >
                        <Send className="h-4 w-4 rtl:rotate-180" />
                        <span>
                          {tr(`اسأل ${curTurn.targetName} هذا السؤال`, `Ask ${curTurn.targetName} This`)}
                        </span>
                      </button>
                    </div>
                  )}

                  {/* Quick Question Chips */}
                  <div className="flex flex-wrap gap-1.5">
                    {quickQuestions.slice(0, 6).map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => onImposterAsk({ question: q, viaVoice: false })}
                        className="min-h-[38px] rounded-xl border border-[#4B3573] bg-[#130C21] px-3 py-1.5 text-start text-xs font-bold text-[#FAF3E3] transition hover:border-[#F4A922] hover:text-[#F4A922]"
                      >
                        {q}
                      </button>
                    ))}
                  </div>

                  <form onSubmit={handleAskSubmit} className="flex gap-2">
                    <input
                      type="text"
                      maxLength={120}
                      value={questionInput}
                      onChange={(e) => setQuestionInput(e.target.value)}
                      placeholder={tr('أو اكتب سؤالك الخاص هنا...', 'Or type your own question...')}
                      className="min-h-[46px] flex-1 rounded-xl border-2 border-[#4B3573] bg-[#130C21] px-3.5 text-base text-[#FAF3E3] placeholder:text-[#786B92] focus:border-[#F4A922] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={!questionInput.trim()}
                      aria-label={tr('إرسال السؤال', 'Send question')}
                      className="btn-gold flex min-h-[46px] min-w-[46px] items-center justify-center rounded-xl px-3.5 disabled:opacity-45"
                    >
                      <Send className="h-4 w-4 rtl:rotate-180" />
                    </button>
                  </form>

                  <button
                    type="button"
                    onClick={() => onImposterAsk({ viaVoice: true })}
                    className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border-2 border-[#4B3573] bg-[#130C21] px-4 text-xs font-bold text-[#FAF3E3] transition hover:border-[#F4A922]"
                  >
                    <Mic className="h-4 w-4 text-[#F4A922]" />
                    <span>{tr('سألته بالصوت عبر المايك 🎙️', 'I asked via voice mic 🎙️')}</span>
                  </button>
                </div>
              ) : (
                <div className="rounded-xl border border-[#4B3573] bg-[#130C21] px-3.5 py-3 text-center text-xs font-bold text-[#B8ACCF]">
                  {tr(
                    `بانتظار ${curTurn.askerName} يسأل ${curTurn.targetName}...`,
                    `Waiting for ${curTurn.askerName} to ask ${curTurn.targetName}...`
                  )}
                </div>
              ))}

            {/* Target Answering Controls */}
            {room.imposterCurrentStep === 'answering' &&
              (isTarget ? (
                <div className="space-y-3">
                  <div className="text-xs font-extrabold text-[#FFE4AD]">
                    {tr(
                      `دورك تجاوب على ${curTurn.askerName}:`,
                      `Your turn to answer ${curTurn.askerName}:`
                    )}
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {quickAnswers.map((ans) => (
                      <button
                        key={ans}
                        type="button"
                        onClick={() => onImposterAnswer({ answer: ans, viaVoice: false })}
                        className="min-h-[38px] rounded-xl border border-[#4B3573] bg-[#130C21] px-3 py-1.5 text-xs font-bold text-[#FAF3E3] transition hover:border-[#F4A922] hover:text-[#F4A922]"
                      >
                        {ans}
                      </button>
                    ))}
                  </div>

                  <form onSubmit={handleAnswerSubmit} className="flex gap-2">
                    <input
                      type="text"
                      maxLength={120}
                      value={answerInput}
                      onChange={(e) => setAnswerInput(e.target.value)}
                      placeholder={tr('أو اكتب إجابتك هنا...', 'Or write your answer...')}
                      className="min-h-[46px] flex-1 rounded-xl border-2 border-[#4B3573] bg-[#130C21] px-3.5 text-base text-[#FAF3E3] placeholder:text-[#786B92] focus:border-[#F4A922] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={!answerInput.trim()}
                      aria-label={tr('إرسال الإجابة', 'Send answer')}
                      className="btn-gold flex min-h-[46px] min-w-[46px] items-center justify-center rounded-xl px-3.5 disabled:opacity-45"
                    >
                      <Check className="h-4 w-4" />
                    </button>
                  </form>

                  <button
                    type="button"
                    onClick={() => onImposterAnswer({ viaVoice: true })}
                    className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border-2 border-[#4B3573] bg-[#130C21] px-4 text-xs font-bold text-[#FAF3E3] transition hover:border-[#F4A922]"
                  >
                    <Mic className="h-4 w-4 text-[#F4A922]" />
                    <span>{tr('جاوبت بالصوت عبر المايك 🎙️', 'I answered via voice mic 🎙️')}</span>
                  </button>
                </div>
              ) : (
                <div className="rounded-xl border border-[#4B3573] bg-[#130C21] px-3.5 py-3 text-center text-xs font-bold text-[#B8ACCF]">
                  {tr(
                    `بانتظار إجابة ${curTurn.targetName}...`,
                    `Waiting for ${curTurn.targetName} to answer...`
                  )}
                </div>
              ))}

            {/* Next Turn Preview + Host/Actor Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#4B3573] pt-2.5 text-xs">
              <div className="text-[#B8ACCF]">
                {nextTurn
                  ? tr(
                      `التالي: ${nextTurn.askerName} → ${nextTurn.targetName}`,
                      `Up next: ${nextTurn.askerName} → ${nextTurn.targetName}`
                    )
                  : tr('الدور الأخير قبل التصويت', 'Final question before voting')}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(isHost || isAsker || isTarget) && (
                  <button
                    type="button"
                    onClick={onImposterSkipTurn}
                    className="flex min-h-[38px] items-center gap-1 rounded-xl border border-[#4B3573] bg-[#130C21] px-3 text-xs font-bold text-[#FAF3E3] hover:border-[#F4A922]"
                  >
                    <SkipForward className="h-3.5 w-3.5 text-[#F4A922]" />
                    <span>{tr('السؤال التالي', 'Next Turn')}</span>
                  </button>
                )}

                {isHost && (
                  <button
                    type="button"
                    onClick={onImposterToDiscussion}
                    className="btn-gold flex min-h-[38px] items-center gap-1 rounded-xl px-3 text-xs font-extrabold"
                  >
                    <FastForward className="h-3.5 w-3.5" />
                    <span>{tr('للتصويت الآن', 'Vote Now')}</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {renderQaLog()}
        </>
      )}

      {/* Phase 3: Direct Voting (Straight After Questions!) */}
      {room.phase === 'voting' && (
        <div className="space-y-3">
          <div className="card-board rounded-2xl p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-sm font-extrabold text-[#FAF3E3] sm:text-base">
                {tr(
                  'خلصت الأسئلة! صوّت الحين على اللي برا السالفة:',
                  'Questions done! Vote for who is the Imposter:'
                )}
              </h3>
              <span className="font-latin text-xs font-bold text-[#F4A922]">
                {Object.values(room.votesSummary).reduce((a, b) => a + b, 0) + room.skipVotes} /{' '}
                {alivePlayers.length}
              </span>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              {alivePlayers.map((target) => {
                const votesForTarget = room.votesSummary[target.username] || 0;
                const iVotedHere = privateState.dayVoteChoice === target.username;
                return (
                  <button
                    key={target.username}
                    type="button"
                    disabled={!myAlive}
                    onClick={() => onCastVote(target.username)}
                    className={`flex min-h-[56px] items-center justify-between gap-2.5 rounded-xl border-2 p-2.5 text-start transition active:translate-y-[1px] ${
                      iVotedHere
                        ? 'border-[#120E1B] bg-[#F4A922] text-[#1D1330]'
                        : 'border-[#4B3573] bg-[#130C21] text-[#FAF3E3] hover:border-[#E84855]'
                    } disabled:cursor-default disabled:opacity-75`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      {target.avatar ? (
                        <img
                          src={target.avatar}
                          alt={target.displayName}
                          referrerPolicy="no-referrer"
                          className="h-9 w-9 shrink-0 rounded-xl border border-[#F4A922] object-cover"
                        />
                      ) : (
                        <div className="font-display flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#2A1C45] text-sm font-extrabold text-[#F4A922]">
                          {getInitialsAvatar(target.displayName)}
                        </div>
                      )}
                      <span className="truncate text-sm font-bold">
                        #{target.seatNumber} {target.displayName}
                        {target.username === myUsername ? tr(' (أنت)', ' (You)') : ''}
                      </span>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      {votesForTarget > 0 && (
                        <span className="font-latin rounded-lg bg-[#E84855] px-2 py-0.5 text-xs font-extrabold text-[#FFF7E6]">
                          {votesForTarget}
                        </span>
                      )}
                      {iVotedHere && <CheckCircle2 className="h-4 w-4 text-[#1D1330]" />}
                    </div>
                  </button>
                );
              })}
            </div>

            {myAlive && (
              <button
                type="button"
                onClick={() => onCastVote('skip')}
                className={`mt-3 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border-2 text-xs font-extrabold transition sm:text-sm ${
                  privateState.dayVoteChoice === 'skip'
                    ? 'btn-gold'
                    : 'border-[#4B3573] bg-[#130C21] text-[#FAF3E3] hover:border-[#F4A922]'
                }`}
              >
                <FastForward className="h-4 w-4" />
                <span>{tr(`تخطي التصويت (${room.skipVotes})`, `Skip Vote (${room.skipVotes})`)}</span>
              </button>
            )}
          </div>

          {renderQaLog()}
        </div>
      )}

      {/* Phase 4: Caught Imposter Last-Chance 8-Word Guess */}
      {room.phase === 'imposter_guess' && (
        <div className="card-cream rounded-2xl p-5 text-center">
          <Sparkles className="mx-auto mb-2 h-9 w-9 text-[#E84855]" />
          {privateState.imposterRole === 'imposter' &&
          (privateState.imposterTeammates.length === 0 ||
            room.caughtImposterName === me?.displayName) ? (
            <>
              <h3 className="font-display text-lg font-extrabold text-[#1D1330]">
                {tr('كشفوك! هذه فرصتك الأخيرة لسرقة الفوز!', 'You were caught! Last chance to steal the win!')}
              </h3>
              <p className="mt-1 text-xs font-semibold text-[#5C4E73]">
                {tr(
                  `اختر الكلمة السرية من فئة (${room.activeCategoryLabel}) خلال ${timerSeconds} ثانية:`,
                  `Pick the secret word (${room.activeCategoryLabel}) within ${timerSeconds}s:`
                )}
              </p>
              <div className="mt-4 grid grid-cols-2 gap-2.5">
                {room.imposterGuessOptions.map((word) => (
                  <button
                    key={word}
                    type="button"
                    onClick={() => onGuessWord(word)}
                    className="btn-gold font-display min-h-[50px] rounded-xl px-3 text-sm font-extrabold"
                  >
                    {word}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <>
              <h3 className="font-display text-lg font-extrabold text-[#1D1330]">
                {tr(
                  `أكثر تصويت طلع على ${room.caughtImposterName} (هو برا السالفة!)`,
                  `Most votes went to ${room.caughtImposterName} (the Imposter!)`
                )}
              </h3>
              <p className="mt-2 text-xs leading-relaxed font-semibold text-[#3A314D] sm:text-sm">
                {tr(
                  `يحاول الآن تخمين الكلمة السرية من 8 خيارات خلال ${timerSeconds} ثانية وبعدها تظهر لستة النقاط!`,
                  `Trying to guess the secret word from 8 choices in ${timerSeconds}s before final scoreboard!`
                )}
              </p>
            </>
          )}
        </div>
      )}
    </div>
  );
}
