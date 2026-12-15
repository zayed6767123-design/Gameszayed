import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  FastForward,
  FileSearch,
  Gamepad2,
  History,
  IdCard,
  MessageCircle,
  MessageCircleQuestion,
  MessageSquare,
  Mic,
  MicOff,
  Moon,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  Shield,
  Skull,
  Sparkles,
  Sun,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  Vote,
} from 'lucide-react';
import type { VoiceStatus } from '../hooks/useVoiceChat.ts';
import { useLang } from '../i18n.tsx';
import {
  ACCUSE_REASONS_MAFIA,
  IMPOSTER_ROLE_META,
  ROLE_META,
  type PrivateGameStatePayload,
  type RoomPlayer,
  type RoomStatePayload,
} from '../types.ts';
import { getInitialsAvatar } from '../utils/sound.ts';
import { ImposterArena } from './ImposterArena.tsx';

interface GameViewProps {
  room: RoomStatePayload;
  privateState: PrivateGameStatePayload;
  myUsername: string;
  timerSeconds: number;
  micActive: boolean;
  micLevel: number;
  voiceStatus: VoiceStatus;
  voiceError: string | null;
  needsAudioUnlock: boolean;
  connectedPeersCount: number;
  mutedPeers: Set<string>;
  showRoleModal: boolean;
  roleCardFlipped: boolean;
  spectatingDead: boolean;
  onFlipRoleCard: () => void;
  onCloseRoleModal: () => void;
  onOpenRoleModal: () => void;
  onReadyReveal: () => void;
  onToggleMic: () => void;
  onUnlockAudio: () => void;
  onReconnectVoice: () => void;
  onTogglePeerMute: (username: string) => void;
  onNightAction: (targetUsername: string) => void;
  onImposterAsk: (payload: { question?: string; viaVoice?: boolean }) => void;
  onImposterAnswer: (payload: { answer?: string; viaVoice?: boolean }) => void;
  onImposterEditAnswer: (entryId: string, answer: string) => void;
  onImposterSkipTurn: () => void;
  onImposterToDiscussion: () => void;
  onGuessWord: (word: string) => void;
  onAccuse: (targetUsername: string, reason: string) => void;
  onClearAccuse: () => void;
  onEditClue: (clueId: string, title: string, text: string) => void;
  onAddClue: (title: string, text: string) => void;
  onSkipDay: () => void;
  onCastVote: (targetUsername: string) => void;
  onSendRoomChat: (text: string) => void;
  onOpenDM: () => void;
  onOpenMafiaChat: () => void;
  onSpectateGame: () => void;
  onPlayAgain: () => void;
  onLeaveRoom: () => void;
}

const EN_MAFIA_REASONS = [
  'Silent and avoiding discussion',
  'Talking too much / distracting everyone',
  'Matches the forensic clue',
  'Voted against an innocent player',
  'Skipped voting suspiciously',
  'Weak or contradictory defense',
];

type LocalNote = 'neutral' | 'suspect' | 'clear';

export function GameView({
  room,
  privateState,
  myUsername,
  timerSeconds,
  micActive,
  micLevel,
  voiceStatus,
  voiceError,
  needsAudioUnlock,
  connectedPeersCount,
  mutedPeers,
  showRoleModal,
  roleCardFlipped,
  spectatingDead,
  onFlipRoleCard,
  onCloseRoleModal,
  onOpenRoleModal,
  onReadyReveal,
  onToggleMic,
  onUnlockAudio,
  onReconnectVoice,
  onTogglePeerMute,
  onNightAction,
  onImposterAsk,
  onImposterAnswer,
  onImposterEditAnswer,
  onImposterSkipTurn,
  onImposterToDiscussion,
  onGuessWord,
  onAccuse,
  onClearAccuse,
  onEditClue,
  onAddClue,
  onSkipDay,
  onCastVote,
  onSendRoomChat,
  onOpenDM,
  onOpenMafiaChat,
  onSpectateGame,
  onPlayAgain,
  onLeaveRoom,
}: GameViewProps) {
  const { isEn, tr } = useLang();
  const [chatText, setChatText] = useState('');
  const [mobileTab, setMobileTab] = useState<'arena' | 'chat'>('arena');
  const [seenMsgCount, setSeenMsgCount] = useState(room.roomMessages.length);
  const [showAllClues, setShowAllClues] = useState(false);
  const [showVoicePanel, setShowVoicePanel] = useState(false);

  // Accuse & behavior modal state (Mafia day)
  const [accuseTarget, setAccuseTarget] = useState<RoomPlayer | null>(null);
  const [customAccuseReason, setCustomAccuseReason] = useState('');

  // Clue editing & adding state (Host)
  const [editingClueId, setEditingClueId] = useState<string | null>(null);
  const [editClueTitle, setEditClueTitle] = useState('');
  const [editClueText, setEditClueText] = useState('');
  const [addingClue, setAddingClue] = useState(false);
  const [newClueTitle, setNewClueTitle] = useState('');
  const [newClueText, setNewClueText] = useState('');

  // Local player deduction notes
  const [localNotes, setLocalNotes] = useState<Record<string, LocalNote>>({});

  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const isImposterGame = room.gameType === 'imposter';
  const me = room.players.find((p) => p.username === myUsername);
  const myAlive = Boolean(me?.alive);
  const isHost = room.hostUsername === myUsername;

  const myRole = privateState.role;
  const roleInfo = !isImposterGame && myRole ? ROLE_META[myRole] : null;

  const myImposterRole = privateState.imposterRole;
  const imposterRoleInfo =
    isImposterGame && myImposterRole ? IMPOSTER_ROLE_META[myImposterRole] : null;

  const alivePlayers = room.players.filter((p) => p.alive);
  const onlinePlayers = room.players.filter((p) => p.online);
  const readyCount = onlinePlayers.filter((p) => p.hasRevealedReady).length;
  const myAccusation = room.accusations.find((a) => a.accuserUsername === myUsername);

  const displayMessages =
    !myAlive && room.phase !== 'gameover' && privateState.spectatorMessages.length > 0
      ? [...room.roomMessages, ...privateState.spectatorMessages].sort(
          (a, b) => a.timestamp - b.timestamp
        )
      : room.roomMessages;

  const unreadChat = mobileTab === 'chat' ? 0 : Math.max(0, displayMessages.length - seenMsgCount);

  useEffect(() => {
    if (mobileTab === 'chat') {
      setSeenMsgCount(displayMessages.length);
    }
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [displayMessages.length, mobileTab]);

  useEffect(() => {
    setMobileTab('arena');
    if (room.phase !== 'day') {
      setAccuseTarget(null);
      setCustomAccuseReason('');
      setEditingClueId(null);
      setAddingClue(false);
    }
    if (room.phase === 'lobby') setLocalNotes({});
  }, [room.phase, room.round]);

  const formatBehaviorSummary = (player: RoomPlayer) => {
    const parts: string[] = [];
    if (player.micActive) {
      parts.push(tr('يتكلم بالمايك', 'On mic'));
    } else if (player.behavior.spokeThisRound || player.behavior.chatCount > 0) {
      parts.push(
        player.behavior.chatCount > 0
          ? tr(`تفاعل بالشات (${player.behavior.chatCount})`, `Active in chat (${player.behavior.chatCount})`)
          : tr('متفاعل بالصوت', 'Spoke earlier')
      );
    } else {
      parts.push(tr('صامت حتى الآن', 'Quiet so far'));
    }

    switch (player.behavior.lastVoteAction) {
      case 'skipped':
        parts.push(tr('تخطّى التصويت السابق', 'Skipped last vote'));
        break;
      case 'voted_innocent':
        parts.push(tr('صوّت ضد بريء', 'Voted innocent out'));
        break;
      case 'voted_mafia':
        parts.push(tr('صوّت ضد مافيا', 'Voted Mafia out'));
        break;
      case 'voted_insider':
        parts.push(tr('صوّت ضد بريء', 'Voted insider out'));
        break;
      case 'voted_imposter':
        parts.push(tr('صوّت ضد برا السالفة', 'Voted Imposter out'));
        break;
      default:
        if (player.behavior.lastVoteTargetName) {
          parts.push(
            tr(
              `صوّت على ${player.behavior.lastVoteTargetName}`,
              `Voted ${player.behavior.lastVoteTargetName}`
            )
          );
        }
        break;
    }

    return parts.join(' · ');
  };

  const cycleLocalNote = (username: string) => {
    setLocalNotes((prev) => {
      const cur = prev[username] || 'neutral';
      const next: LocalNote = cur === 'neutral' ? 'suspect' : cur === 'suspect' ? 'clear' : 'neutral';
      return { ...prev, [username]: next };
    });
  };

  const phaseTitle = (() => {
    switch (room.phase) {
      case 'reveal':
        return tr('بدأت اللعبة · كشف البطاقة', 'Match Started · Role Reveal');
      case 'night':
        return tr(`الليل — الجولة ${room.round}`, `Night — Round ${room.round}`);
      case 'qa':
        return tr(
          `أسئلة وأجوبة (${room.imposterTurnIndex + 1}/${room.imposterTurnQueue.length})`,
          `Q&A (${room.imposterTurnIndex + 1}/${room.imposterTurnQueue.length})`
        );
      case 'day':
        return isImposterGame
          ? tr('النقاش الحر وتوجيه الشك', 'Free Discussion & Accuse')
          : tr(`النقاش — الجولة ${room.round}`, `Discussion — Round ${room.round}`);
      case 'voting':
        return isImposterGame
          ? tr('التصويت الحاسم', 'Decisive Vote')
          : tr(`التصويت — الجولة ${room.round}`, `Voting — Round ${room.round}`);
      case 'imposter_guess':
        return tr('الفرصة الأخيرة لبرا السالفة', 'Imposter Last Chance');
      case 'gameover':
        return tr('انتهت الجولة', 'Match Over');
      default:
        return isImposterGame ? tr('برا السالفة', 'Imposter') : tr('المافيا', 'Mafia');
    }
  })();

  const actionCallout = (() => {
    if (!myAlive && room.phase !== 'gameover') {
      return tr('أنت تتابع الجولة الآن كمتفرج', 'You are spectating this match');
    }
    switch (room.phase) {
      case 'reveal':
        return tr(
          'اكشف بطاقتك السرية واضغط «جاهز» للبدء فوراً',
          'Reveal your secret card and tap Ready to begin'
        );
      case 'night':
        if (myRole === 'mafia')
          return tr('دورك الآن: اختر ضحية المافيا بالأسفل', 'Your turn: Choose a Mafia target below');
        if (myRole === 'doctor')
          return tr('دورك الآن: اختر لاعباً لحمايته الليلة', 'Your turn: Choose a player to protect');
        if (myRole === 'detective')
          return tr('دورك الآن: افحص هوية أحد اللاعبين', 'Your turn: Investigate a player');
        return tr('الليل شغّال — انتظر شروق الصباح', 'Night phase active — wait for dawn');
      case 'qa': {
        const turn = room.imposterTurnQueue[room.imposterTurnIndex];
        if (!turn) return tr('جولة الأسئلة والأجوبة', 'Q&A Round');
        if (room.imposterCurrentStep === 'asking') {
          return turn.askerUsername === myUsername
            ? tr(`دورك تسأل ${turn.targetName} الآن!`, `Your turn to ask ${turn.targetName}!`)
            : tr(
                `${turn.askerName} يختار سؤالاً لـ ${turn.targetName}`,
                `${turn.askerName} is asking ${turn.targetName}`
              );
        }
        return turn.targetUsername === myUsername
          ? tr(`دورك تجاوب على سؤال ${turn.askerName}!`, `Your turn to answer ${turn.askerName}!`)
          : tr(
              `${turn.targetName} يرد على سؤال ${turn.askerName}`,
              `${turn.targetName} is answering ${turn.askerName}`
            );
      }
      case 'day':
        return isImposterGame
          ? tr(
              'راجعوا الأسئلة والأجوبة واضغطوا «شك فيه» قبل التصويت',
              'Review Q&A answers and tap Accuse before voting'
            )
          : tr(
              'راجع الأدلة وسلوك اللاعبين واضغط «شك فيه»',
              'Review clues & player behavior, then tap Accuse'
            );
      case 'voting':
        return privateState.dayVoteChoice
          ? tr('تم تسجيل صوتك — بانتظار البقية', 'Vote cast — waiting for others')
          : tr('دورك الآن: صوّت على المشتبه به بالأسفل', 'Your turn: Cast your vote below');
      case 'imposter_guess':
        return myImposterRole === 'imposter'
          ? tr('اختر الكلمة السرية الصحيحة لسرقة الفوز!', 'Pick the secret word to steal the win!')
          : tr(
              `تم كشف ${room.caughtImposterName} — يحاول الآن تخمين الكلمة`,
              `${room.caughtImposterName} was caught — guessing the secret word!`
            );
      case 'gameover':
        if (room.winner === 'mafia') return tr('فازت المافيا!', 'Mafia Wins!');
        if (room.winner === 'town') return tr('انتصر المواطنون!', 'Town Wins!');
        if (room.winner === 'imposter') return tr('فاز اللي برا السالفة!', 'Imposter Wins!');
        return tr('فاز اللاعبون (داخل السالفة)!', 'Insiders Win!');
      default:
        return '';
    }
  })();

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    onSendRoomChat(chatText);
    setChatText('');
  };

  const mafiaAccuseReasons = isEn ? EN_MAFIA_REASONS : ACCUSE_REASONS_MAFIA;
  const suspicionCounts = room.accusations.reduce<Record<string, number>>((acc, item) => {
    acc[item.targetUsername] = (acc[item.targetUsername] || 0) + 1;
    return acc;
  }, {});

  const visibleClues = showAllClues ? room.dawnClues : room.dawnClues.slice(0, 2);
  const sortedScoreboard = [...room.players].sort((a, b) => b.score - a.score || a.seatNumber - b.seatNumber);
  const latestVoteRecord = room.voteHistory[room.voteHistory.length - 1] || null;

  return (
    <div className="mx-auto w-full max-w-6xl px-3 py-3 pb-10 sm:px-4 sm:py-5">
      {/* Compact Top Phase HUD */}
      <div
        key={`${room.phase}_${room.round}`}
        className="card-board animate-phase-in mb-3 rounded-2xl p-3.5 sm:p-4"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            {room.phase === 'night' ? (
              <Moon className="h-5 w-5 shrink-0 text-[#F4A922]" />
            ) : room.phase === 'voting' || room.phase === 'imposter_guess' ? (
              <Vote className="h-5 w-5 shrink-0 text-[#E84855]" />
            ) : room.phase === 'qa' ? (
              <MessageCircleQuestion className="h-5 w-5 shrink-0 text-[#F4A922]" />
            ) : (
              <Sun className="h-5 w-5 shrink-0 text-[#F4A922]" />
            )}
            <h2 className="font-display truncate text-sm font-extrabold text-[#FAF3E3] sm:text-lg">
              {phaseTitle}
            </h2>
          </div>

          <div className="flex shrink-0 items-center gap-2 text-xs font-bold">
            {room.phase !== 'gameover' && (
              <span className="font-latin rounded-lg border border-[#F4A922] bg-[#130C21] px-2.5 py-1 text-xs font-extrabold text-[#F4A922] sm:text-sm">
                {timerSeconds}
                {tr('ث', 's')}
              </span>
            )}
            <span className="font-latin text-xs font-bold text-[#B8ACCF]">
              {alivePlayers.length}/{room.players.length}
            </span>
          </div>
        </div>

        {/* Action Callout */}
        <div className="mt-2.5 rounded-xl border border-[#F4A922]/40 bg-[#130C21] px-3 py-2 text-center text-xs font-bold text-[#F4A922] sm:text-sm">
          {actionCallout}
        </div>

        {isImposterGame && room.activeCategoryLabel && (
          <div className="mt-2 flex flex-wrap items-center justify-center gap-2 text-xs font-semibold text-[#B8ACCF]">
            <span>
              {tr('الفئة:', 'Category:')}{' '}
              <strong className="text-[#FAF3E3]">{room.activeCategoryLabel}</strong>
            </span>
            {myImposterRole === 'insider' && privateState.secretWord && (
              <>
                <span aria-hidden="true">·</span>
                <span>
                  {tr('الكلمة:', 'Word:')}{' '}
                  <strong className="text-[#F4A922]">{privateState.secretWord}</strong>
                </span>
              </>
            )}
            {myImposterRole === 'imposter' && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-bold text-[#FFD4D8]">
                  {tr('أنت برا السالفة', 'You are the Imposter')}
                </span>
              </>
            )}
          </div>
        )}

        {room.lastEventText && (
          <p className="mt-2 rounded-xl border border-[#4B3573] bg-[#130C21] px-3 py-2 text-center text-xs font-medium leading-relaxed text-[#FAF3E3]">
            {room.lastEventText}
          </p>
        )}

        {/* Uniform Action Bar (Mic uses data-no-click-sfx for reliable PWA audio session) */}
        <div className="mt-2.5 flex flex-wrap items-center justify-center gap-1.5">
          <button
            type="button"
            onClick={onOpenRoleModal}
            className="flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 border-[#4B3573] bg-[#130C21] px-3 text-xs font-bold text-[#FAF3E3] transition hover:border-[#F4A922]"
          >
            <IdCard className="h-4 w-4 text-[#F4A922]" />
            <span>
              {isImposterGame
                ? myImposterRole === 'insider'
                  ? `${tr('كلمتي:', 'Word:')} ${privateState.secretWord || '—'}`
                  : tr('بطاقتي', 'My Card')
                : `${tr('دوري:', 'Role:')} ${roleInfo ? tr(roleInfo.title, roleInfo.english) : '—'}`}
            </span>
          </button>

          <button
            type="button"
            data-no-click-sfx="true"
            onClick={onToggleMic}
            disabled={voiceStatus === 'requesting'}
            className={`relative flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-xs font-extrabold transition ${
              micActive
                ? 'btn-gold'
                : 'border-2 border-[#4B3573] bg-[#130C21] text-[#FAF3E3] hover:border-[#F4A922]'
            } disabled:opacity-60`}
          >
            {micActive ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
            <span>
              {voiceStatus === 'requesting'
                ? tr('تشغيل...', 'Starting...')
                : micActive
                ? tr('المايك شغّال', 'Mic On')
                : tr('المايك', 'Mic')}
            </span>
            {micActive && micLevel > 15 && <span className="font-latin text-[10px] opacity-80">●</span>}
          </button>

          <button
            type="button"
            onClick={onOpenDM}
            className="flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 border-[#4B3573] bg-[#130C21] px-3 text-xs font-bold text-[#FAF3E3] transition hover:border-[#F4A922]"
          >
            <MessageCircle className="h-4 w-4 text-[#F4A922]" />
            <span>{tr('الخاص', 'DMs')}</span>
          </button>

          {!isImposterGame && myRole === 'mafia' && (
            <button
              type="button"
              onClick={onOpenMafiaChat}
              className="btn-crimson flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-xs font-extrabold"
            >
              <Skull className="h-4 w-4" />
              <span>{tr('شات المافيا', 'Mafia Chat')}</span>
            </button>
          )}

          <button
            type="button"
            data-no-click-sfx="true"
            onClick={() => setShowVoicePanel((v) => !v)}
            aria-expanded={showVoicePanel}
            className={`flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 px-3 text-xs font-bold transition ${
              showVoicePanel
                ? 'border-[#F4A922] bg-[#F4A922]/15 text-[#F4A922]'
                : 'border-[#4B3573] bg-[#130C21] text-[#FAF3E3] hover:border-[#F4A922]'
            }`}
          >
            <Users className="h-3.5 w-3.5 text-[#F4A922]" />
            <span>
              {tr('الصوت', 'Voice')} ({connectedPeersCount})
            </span>
          </button>

          <button
            type="button"
            data-no-click-sfx="true"
            onClick={onReconnectVoice}
            title={tr('تحديث الصوت', 'Refresh Voice')}
            aria-label={tr('تحديث الصوت', 'Refresh Voice')}
            className="flex min-h-[44px] items-center gap-1 rounded-xl border-2 border-[#4B3573] bg-[#130C21] px-2.5 text-xs font-bold text-[#B8ACCF] transition hover:border-[#F4A922] hover:text-[#FAF3E3]"
          >
            <RefreshCw className="h-3.5 w-3.5 text-[#F4A922]" />
            <span>{tr('تحديث', 'Sync')}</span>
          </button>

          {needsAudioUnlock && (
            <button
              type="button"
              data-no-click-sfx="true"
              onClick={onUnlockAudio}
              className="btn-gold flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-xs font-extrabold"
            >
              <Volume2 className="h-4 w-4" />
              <span>{tr('تفعيل السماعة', 'Enable Audio')}</span>
            </button>
          )}

          {!isImposterGame && room.phase === 'day' && myAlive && (
            <button
              type="button"
              onClick={onSkipDay}
              className="btn-gold flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-xs font-extrabold"
            >
              <FastForward className="h-4 w-4" />
              <span>{tr('للتصويت', 'To Vote')}</span>
            </button>
          )}
        </div>

        {showVoicePanel && (
          <div className="mt-2.5 rounded-xl border border-[#4B3573] bg-[#130C21] p-3">
            <div className="mb-2 flex items-center justify-between gap-2 text-xs font-bold text-[#F4A922]">
              <span>{tr('حالة المايك وكتم اللاعبين', 'Voice Status & Player Mute')}</span>
              <span className="font-latin text-[#B8ACCF]">
                {tr(`متصلين: ${connectedPeersCount}`, `Connected: ${connectedPeersCount}`)}
              </span>
            </div>
            <div className="grid gap-1.5 sm:grid-cols-2">
              {room.players
                .filter((p) => p.username !== myUsername)
                .map((p) => {
                  const isMuted = mutedPeers.has(p.username);
                  return (
                    <div
                      key={p.username}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[#4B3573]/70 bg-[#2A1C45] px-2.5 py-1.5"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        {p.micActive ? (
                          <Mic className="h-3.5 w-3.5 shrink-0 text-[#F4A922]" />
                        ) : (
                          <MicOff className="h-3.5 w-3.5 shrink-0 text-[#B8ACCF]" />
                        )}
                        <span className="truncate text-xs font-bold text-[#FAF3E3]">
                          {p.displayName}
                        </span>
                      </div>
                      <button
                        type="button"
                        data-no-click-sfx="true"
                        onClick={() => onTogglePeerMute(p.username)}
                        aria-label={isMuted ? tr('إلغاء كتم اللاعب', 'Unmute') : tr('كتم اللاعب', 'Mute')}
                        className={`flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border transition ${
                          isMuted
                            ? 'border-[#E84855] bg-[#E84855]/20 text-[#FFD4D8]'
                            : 'border-[#4B3573] bg-[#130C21] text-[#F4A922]'
                        }`}
                      >
                        {isMuted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                  );
                })}
            </div>
          </div>
        )}

        {voiceError && (
          <div className="mt-2.5 flex items-start gap-2 rounded-xl border border-[#E84855] bg-[#2D1724] px-3 py-2 text-xs font-semibold text-[#FFD4D8]">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#E84855]" />
            <span>{voiceError}</span>
          </div>
        )}
      </div>

      {/* Mobile Tab Switcher */}
      <div className="mb-3 grid grid-cols-2 gap-1.5 rounded-xl border-2 border-[#4B3573] bg-[#130C21] p-1 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileTab('arena')}
          className={`font-display flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg text-xs font-extrabold transition ${
            mobileTab === 'arena' ? 'bg-[#F4A922] text-[#1D1330]' : 'text-[#B8ACCF]'
          }`}
        >
          <Gamepad2 className="h-4 w-4" />
          <span>{tr('ساحة اللعب', 'Arena')}</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setMobileTab('chat');
            setSeenMsgCount(displayMessages.length);
          }}
          className={`font-display flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg text-xs font-extrabold transition ${
            mobileTab === 'chat' ? 'bg-[#F4A922] text-[#1D1330]' : 'text-[#B8ACCF]'
          }`}
        >
          <MessageSquare className="h-4 w-4" />
          <span>{tr('الشات', 'Chat')}</span>
          {unreadChat > 0 && (
            <span className="font-latin rounded-md bg-[#E84855] px-1.5 py-0.5 text-[10px] font-bold text-[#FFF7E6]">
              {unreadChat}
            </span>
          )}
        </button>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        {/* Main Arena Column */}
        <div
          className={`${mobileTab === 'arena' ? 'space-y-3' : 'hidden'} lg:col-span-7 lg:block lg:space-y-4`}
        >
          {isImposterGame ? (
            room.phase !== 'gameover' && (
              <ImposterArena
                room={room}
                privateState={privateState}
                myUsername={myUsername}
                timerSeconds={timerSeconds}
                onOpenRoleModal={onOpenRoleModal}
                onReadyReveal={onReadyReveal}
                onImposterAsk={onImposterAsk}
                onImposterAnswer={onImposterAnswer}
                onImposterEditAnswer={onImposterEditAnswer}
                onImposterSkipTurn={onImposterSkipTurn}
                onImposterToDiscussion={onImposterToDiscussion}
                onCastVote={onCastVote}
                onGuessWord={onGuessWord}
              />
            )
          ) : (
            <>
              {/* Mafia Reveal */}
              {room.phase === 'reveal' && (
                <div className="card-cream rounded-2xl p-6 text-center">
                  <Sparkles className="mx-auto mb-2 h-10 w-10 text-[#F4A922]" />
                  <h3 className="font-display text-xl font-extrabold text-[#1D1330]">
                    {tr('بدأت لعبة المافيا!', 'Mafia Match Started!')}
                  </h3>
                  <p className="mt-1.5 text-sm font-semibold text-[#3A314D]">
                    {tr(
                      'اكشف بطاقة دورك السري ثم اضغط «جاهز» لبدء الليل.',
                      'Reveal your secret role card and tap Ready to begin Night.'
                    )}
                  </p>
                  <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
                    <button
                      type="button"
                      onClick={onOpenRoleModal}
                      className="btn-gold font-display inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl px-6 text-sm font-extrabold"
                    >
                      <Eye className="h-4 w-4" />
                      <span>{tr('اكشف بطاقتي الآن', 'Reveal My Card')}</span>
                    </button>
                    <button
                      type="button"
                      disabled={Boolean(me?.hasRevealedReady)}
                      onClick={onReadyReveal}
                      className={`font-display inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border-2 px-6 text-sm font-extrabold ${
                        me?.hasRevealedReady
                          ? 'border-[#120E1B] bg-[#1D1330] text-[#F4A922]'
                          : 'border-[#120E1B] bg-[#FAF3E3] text-[#1D1330]'
                      }`}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>
                        {me?.hasRevealedReady
                          ? tr(
                              `تم تأكيد جاهزيتك (${readyCount}/${onlinePlayers.length})`,
                              `Ready Confirmed (${readyCount}/${onlinePlayers.length})`
                            )
                          : tr(
                              `أنا جاهز! (${readyCount}/${onlinePlayers.length})`,
                              `I'm Ready! (${readyCount}/${onlinePlayers.length})`
                            )}
                      </span>
                    </button>
                  </div>
                </div>
              )}

              {/* Mafia Night */}
              {room.phase === 'night' && (
                <div className="card-board rounded-2xl p-4">
                  {!myAlive ? (
                    <div className="py-6 text-center text-sm font-bold text-[#B8ACCF]">
                      {tr('أنت تتابع الجولة كمتفرج الآن. انتظر شروق الشمس!', 'Spectating. Wait for sunrise!')}
                    </div>
                  ) : myRole === 'citizen' ? (
                    <div className="py-6 text-center">
                      <Moon className="mx-auto mb-2 h-10 w-10 text-[#F4A922]" />
                      <h3 className="font-display text-base font-extrabold text-[#FAF3E3]">
                        {tr('المدينة نائمة الآن...', 'The town is asleep...')}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#B8ACCF] sm:text-sm">
                        {tr(
                          'أنت مواطن صالح، انتظر شروق الصباح لتحليل الأدلة الجنائية وسلوك اللاعبين.',
                          'Wait a few seconds for dawn to analyze forensic clues and player behavior.'
                        )}
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-display text-sm font-extrabold text-[#F4A922] sm:text-base">
                          {myRole === 'mafia' &&
                            tr(
                              'اختر الضحية التي ستستهدفها المافيا الليلة:',
                              'Choose a target to eliminate tonight:'
                            )}
                          {myRole === 'doctor' &&
                            tr(
                              'اختر اللاعب الذي تريد حمايته الليلة:',
                              'Choose a player to protect tonight:'
                            )}
                          {myRole === 'detective' &&
                            tr(
                              'اختر لاعباً للتحقيق في هويته الليلة:',
                              'Choose a player to investigate tonight:'
                            )}
                        </h3>
                        {privateState.nightChoice && (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-[#F4A922]">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>{tr('تم الاختيار', 'Selected')}</span>
                          </span>
                        )}
                      </div>

                      {myRole === 'mafia' && privateState.mafiaTeammates.length > 0 && (
                        <div className="rounded-xl border border-[#E84855]/60 bg-[#130C21] px-3 py-2 text-xs font-bold text-[#FFD4D8]">
                          {tr('فريق المافيا معك:', 'Mafia teammates:')}{' '}
                          {privateState.mafiaTeammates
                            .map((u) => room.players.find((p) => p.username === u)?.displayName || u)
                            .join('، ')}
                        </div>
                      )}

                      <div className="grid gap-2 sm:grid-cols-2">
                        {alivePlayers
                          .filter((p) => {
                            if (myRole === 'mafia') {
                              return (
                                p.username !== myUsername &&
                                !privateState.mafiaTeammates.includes(p.username)
                              );
                            }
                            if (myRole === 'detective') {
                              return p.username !== myUsername;
                            }
                            return true;
                          })
                          .map((target) => {
                            const isSelected = privateState.nightChoice === target.username;
                            const mafiaPicks =
                              myRole === 'mafia'
                                ? Object.entries(privateState.mafiaVotes)
                                    .filter(([, t]) => t === target.username)
                                    .map(
                                      ([m]) =>
                                        room.players.find((p) => p.username === m)?.displayName || m
                                    )
                                : [];

                            return (
                              <button
                                key={target.username}
                                type="button"
                                disabled={myRole === 'detective' && privateState.nightChoice !== null}
                                onClick={() => onNightAction(target.username)}
                                className={`flex min-h-[54px] items-center justify-between gap-2.5 rounded-xl border-2 p-2.5 text-start transition active:translate-y-[1px] ${
                                  isSelected
                                    ? 'border-[#120E1B] bg-[#F4A922] text-[#1D1330]'
                                    : 'border-[#4B3573] bg-[#130C21] text-[#FAF3E3] hover:border-[#F4A922]'
                                } disabled:opacity-70`}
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
                                  <div className="min-w-0">
                                    <div className="truncate text-sm font-bold">
                                      #{target.seatNumber} {target.displayName}
                                      {target.username === myUsername ? tr(' (أنت)', ' (You)') : ''}
                                    </div>
                                    {mafiaPicks.length > 0 && (
                                      <div className="text-[11px] font-bold text-[#E84855]">
                                        {tr('اختاره:', 'Picked by:')} {mafiaPicks.join(', ')}
                                      </div>
                                    )}
                                  </div>
                                </div>

                                <span
                                  className={`shrink-0 text-xs font-extrabold ${
                                    isSelected ? 'text-[#1D1330]' : 'text-[#F4A922]'
                                  }`}
                                >
                                  {isSelected
                                    ? tr('محدد ✓', 'Picked ✓')
                                    : myRole === 'doctor'
                                    ? tr('حماية', 'Protect')
                                    : myRole === 'detective'
                                    ? tr('فحص', 'Check')
                                    : tr('استهداف', 'Target')}
                                </span>
                              </button>
                            );
                          })}
                      </div>
                    </div>
                  )}

                  {myRole === 'detective' && privateState.detectiveClues.length > 0 && (
                    <div className="mt-3 rounded-xl border-2 border-[#F4A922]/50 bg-[#130C21] p-3">
                      <div className="mb-1.5 flex items-center gap-1.5 text-xs font-extrabold text-[#F4A922]">
                        <Search className="h-4 w-4" />
                        <span>{tr('نتائج تحقيقاتك السرية:', 'Your Investigation Results:')}</span>
                      </div>
                      <div className="space-y-1">
                        {privateState.detectiveClues.map((clue, i) => (
                          <div key={i} className="flex items-center justify-between text-xs font-bold">
                            <span className="text-[#FAF3E3]">
                              {tr(`الليلة ${clue.round}:`, `Night ${clue.round}:`)} {clue.targetName}
                            </span>
                            <span className={clue.isMafia ? 'text-[#E84855]' : 'text-[#D6C2FF]'}>
                              {clue.isMafia ? tr('⚠️ من المافيا!', '⚠️ MAFIA!') : tr('✓ بريء', '✓ Innocent')}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Mafia Day: Forensic Clues Board + Player Behavior + "شك فيه" + History */}
              {room.phase === 'day' && (
                <div className="space-y-3">
                  {(room.dawnClues.length > 0 || isHost) && (
                    <div className="card-board rounded-2xl p-3.5 sm:p-4">
                      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#F4A922] sm:text-sm">
                          <FileSearch className="h-4 w-4" />
                          <span>{tr('لوحة الأدلة الجنائية', 'Forensic Clues Board')}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          {room.dawnClues.length > 2 && (
                            <button
                              type="button"
                              onClick={() => setShowAllClues((v) => !v)}
                              className="text-xs font-bold text-[#B8ACCF] hover:text-[#FAF3E3]"
                            >
                              {showAllClues
                                ? tr('الأحدث فقط', 'Latest only')
                                : tr(`كل الأدلة (${room.dawnClues.length})`, `All clues (${room.dawnClues.length})`)}
                            </button>
                          )}
                          {isHost && (
                            <button
                              type="button"
                              onClick={() => {
                                setAddingClue((v) => !v);
                                setEditingClueId(null);
                              }}
                              className="flex min-h-[38px] items-center gap-1 rounded-lg border border-[#F4A922] bg-[#130C21] px-2.5 text-xs font-bold text-[#F4A922]"
                            >
                              <Plus className="h-3.5 w-3.5" />
                              <span>{tr('إضافة دليل', 'Add Clue')}</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {isHost && addingClue && (
                        <div className="mb-3 space-y-2 rounded-xl border-2 border-[#F4A922] bg-[#130C21] p-3">
                          <input
                            type="text"
                            maxLength={40}
                            value={newClueTitle}
                            onChange={(e) => setNewClueTitle(e.target.value)}
                            placeholder={tr('عنوان الدليل (مثال: شاهد جديد)', 'Clue title')}
                            className="min-h-[44px] w-full rounded-xl border border-[#4B3573] bg-[#2A1C45] px-3 text-base text-[#FAF3E3] placeholder:text-[#786B92] focus:border-[#F4A922] focus:outline-none"
                          />
                          <textarea
                            rows={2}
                            maxLength={220}
                            value={newClueText}
                            onChange={(e) => setNewClueText(e.target.value)}
                            placeholder={tr('اكتب الدليل الذي تريد إظهاره للجميع...', 'Write the clue for players...')}
                            className="w-full rounded-xl border border-[#4B3573] bg-[#2A1C45] p-3 text-base text-[#FAF3E3] placeholder:text-[#786B92] focus:border-[#F4A922] focus:outline-none"
                          />
                          <div className="flex gap-2">
                            <button
                              type="button"
                              disabled={!newClueText.trim()}
                              onClick={() => {
                                onAddClue(newClueTitle.trim(), newClueText.trim());
                                setNewClueTitle('');
                                setNewClueText('');
                                setAddingClue(false);
                              }}
                              className="btn-gold min-h-[42px] rounded-xl px-4 text-xs font-extrabold disabled:opacity-45"
                            >
                              {tr('نشر الدليل', 'Publish Clue')}
                            </button>
                            <button
                              type="button"
                              onClick={() => setAddingClue(false)}
                              className="min-h-[42px] rounded-xl border border-[#4B3573] px-3 text-xs font-bold text-[#B8ACCF]"
                            >
                              {tr('إلغاء', 'Cancel')}
                            </button>
                          </div>
                        </div>
                      )}

                      {room.dawnClues.length === 0 ? (
                        <p className="text-xs text-[#B8ACCF]">
                          {tr(
                            'لا توجد أدلة تلقائية في هذا الوضع — يمكن للمضيف إضافة دليل يدوي.',
                            'No automatic clues in this mode — host can add a custom clue.'
                          )}
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {visibleClues.map((clue) => {
                            const isEditing = editingClueId === clue.id;
                            return (
                              <div
                                key={clue.id}
                                className="rounded-xl border border-[#4B3573] bg-[#130C21] px-3.5 py-2.5 text-xs sm:text-sm"
                              >
                                {isEditing ? (
                                  <div className="space-y-2">
                                    <input
                                      type="text"
                                      maxLength={40}
                                      value={editClueTitle}
                                      onChange={(e) => setEditClueTitle(e.target.value)}
                                      className="min-h-[42px] w-full rounded-lg border border-[#4B3573] bg-[#2A1C45] px-2.5 text-base font-bold text-[#FAF3E3] focus:border-[#F4A922] focus:outline-none"
                                    />
                                    <textarea
                                      rows={2}
                                      maxLength={220}
                                      value={editClueText}
                                      onChange={(e) => setEditClueText(e.target.value)}
                                      className="w-full rounded-lg border border-[#4B3573] bg-[#2A1C45] p-2.5 text-base text-[#FAF3E3] focus:border-[#F4A922] focus:outline-none"
                                    />
                                    <div className="flex gap-2">
                                      <button
                                        type="button"
                                        disabled={!editClueText.trim()}
                                        onClick={() => {
                                          onEditClue(clue.id, editClueTitle.trim(), editClueText.trim());
                                          setEditingClueId(null);
                                        }}
                                        className="btn-gold min-h-[40px] rounded-lg px-3.5 text-xs font-extrabold disabled:opacity-45"
                                      >
                                        {tr('حفظ التعديل', 'Save Edit')}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setEditingClueId(null)}
                                        className="min-h-[40px] rounded-lg border border-[#4B3573] px-3 text-xs font-bold text-[#B8ACCF]"
                                      >
                                        {tr('إلغاء', 'Cancel')}
                                      </button>
                                    </div>
                                  </div>
                                ) : (
                                  <>
                                    <div className="flex items-center justify-between gap-2">
                                      <div className="font-bold text-[#F4A922]">
                                        {tr(`الليلة ${clue.round}`, `Night ${clue.round}`)} · {clue.title}
                                        {clue.edited && (
                                          <span className="text-[11px] font-medium text-[#B8ACCF]">
                                            {' · '}
                                            {tr('معدّل', 'Edited')}
                                          </span>
                                        )}
                                        {clue.isCustom && (
                                          <span className="text-[11px] font-medium text-[#D6C2FF]">
                                            {' · '}
                                            {tr('مخصص', 'Custom')}
                                          </span>
                                        )}
                                      </div>
                                      {isHost && (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setEditingClueId(clue.id);
                                            setEditClueTitle(clue.title);
                                            setEditClueText(clue.text);
                                            setAddingClue(false);
                                          }}
                                          className="flex min-h-[34px] items-center gap-1 rounded-lg border border-[#4B3573] bg-[#2A1C45] px-2.5 text-[11px] font-bold text-[#FAF3E3] hover:border-[#F4A922]"
                                        >
                                          <Pencil className="h-3 w-3 text-[#F4A922]" />
                                          <span>{tr('تعديل', 'Edit')}</span>
                                        </button>
                                      )}
                                    </div>
                                    <p className="mt-1 leading-relaxed text-[#FAF3E3]">{clue.text}</p>
                                  </>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Player Behavior & Accuse */}
                  <div className="card-board rounded-2xl p-3.5 sm:p-4">
                    <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-display text-sm font-extrabold text-[#F4A922] sm:text-base">
                        {tr(
                          'سلوك اللاعبين · اضغط «شك فيه» لاتهام المشتبه',
                          'Player Behavior · Tap "Accuse" on suspects'
                        )}
                      </h3>
                      {myAccusation && (
                        <button
                          type="button"
                          onClick={onClearAccuse}
                          className="text-xs font-bold text-[#FFD4D8] underline underline-offset-4 hover:text-white"
                        >
                          {tr(
                            `إلغاء شكّي في ${myAccusation.targetName}`,
                            `Clear accusation (${myAccusation.targetName})`
                          )}
                        </button>
                      )}
                    </div>

                    <div className="grid gap-2.5 sm:grid-cols-2">
                      {room.players.map((p) => {
                        const isSelf = p.username === myUsername;
                        const count = suspicionCounts[p.username] || 0;
                        const isPicking = accuseTarget?.username === p.username;
                        const note = localNotes[p.username] || 'neutral';

                        return (
                          <div
                            key={p.username}
                            className={`flex flex-col justify-between gap-2 rounded-xl border-2 p-3 ${
                              !p.alive
                                ? 'border-[#4B3573]/40 bg-[#130C21]/60 opacity-50'
                                : count >= 2 || note === 'suspect'
                                ? 'border-[#E84855] bg-[#2D1724]'
                                : note === 'clear'
                                ? 'border-[#B79CED] bg-[#362459]'
                                : 'border-[#4B3573] bg-[#130C21]'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex min-w-0 items-center gap-2.5">
                                {p.avatar ? (
                                  <img
                                    src={p.avatar}
                                    alt={p.displayName}
                                    referrerPolicy="no-referrer"
                                    className="h-9 w-9 shrink-0 rounded-xl border border-[#F4A922] object-cover"
                                  />
                                ) : (
                                  <div className="font-display flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#2A1C45] text-xs font-extrabold text-[#F4A922]">
                                    {getInitialsAvatar(p.displayName)}
                                  </div>
                                )}
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <span className="font-latin text-xs font-extrabold text-[#F4A922]">
                                      #{p.seatNumber}
                                    </span>
                                    <span className="truncate text-sm font-bold text-[#FAF3E3]">
                                      {p.displayName}
                                      {isSelf ? tr(' (أنت)', ' (You)') : ''}
                                    </span>
                                    {p.micActive && p.alive && (
                                      <Mic className="h-3.5 w-3.5 shrink-0 text-[#F4A922]" />
                                    )}
                                  </div>
                                  <div className="mt-0.5 text-[11px] font-medium text-[#B8ACCF]">
                                    {p.alive ? formatBehaviorSummary(p) : tr('خارج الجولة ☠️', 'Eliminated ☠️')}
                                  </div>
                                </div>
                              </div>

                              {count > 0 && p.alive && (
                                <span className="font-latin shrink-0 text-xs font-extrabold text-[#FFD4D8]">
                                  {tr('شكوك', 'Sus')} {count}
                                </span>
                              )}
                            </div>

                            {p.alive && !isSelf && (
                              <div className="flex items-center justify-between gap-2 border-t border-[#4B3573]/60 pt-2">
                                <button
                                  type="button"
                                  onClick={() => cycleLocalNote(p.username)}
                                  className="min-h-[38px] rounded-lg border border-[#4B3573] bg-[#2A1C45] px-2.5 text-[11px] font-bold text-[#B8ACCF] hover:text-[#FAF3E3]"
                                >
                                  {note === 'neutral'
                                    ? tr('مفكرة: عادي', 'Note: Neutral')
                                    : note === 'suspect'
                                    ? tr('مفكرة: مشتبه ⚠️', 'Note: Suspect ⚠️')
                                    : tr('مفكرة: بريء ✓', 'Note: Clear ✓')}
                                </button>

                                {myAlive && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setAccuseTarget(isPicking ? null : p);
                                      setCustomAccuseReason('');
                                    }}
                                    className={`min-h-[40px] rounded-xl px-3.5 text-xs font-extrabold transition ${
                                      isPicking ? 'btn-gold' : 'btn-crimson'
                                    }`}
                                  >
                                    {isPicking ? tr('إغلاق', 'Close') : tr('شك فيه', 'Accuse')}
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {accuseTarget && (
                      <div className="card-cream mt-3 rounded-2xl p-4">
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <div>
                            <div className="font-display text-sm font-extrabold text-[#1D1330]">
                              {tr(
                                `تحليل سلوك ${accuseTarget.displayName} (#${accuseTarget.seatNumber})`,
                                `Behavior of ${accuseTarget.displayName} (#${accuseTarget.seatNumber})`
                              )}
                            </div>
                            <div className="text-xs font-semibold text-[#5C4E73]">
                              {formatBehaviorSummary(accuseTarget)}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setAccuseTarget(null)}
                            className="min-h-[38px] rounded-lg px-2.5 text-xs font-bold text-[#931D27] hover:bg-[#1D1330]/10"
                          >
                            {tr('إلغاء', 'Cancel')}
                          </button>
                        </div>

                        <div className="mt-2.5 grid gap-1.5 sm:grid-cols-2">
                          {mafiaAccuseReasons.map((reason) => (
                            <button
                              key={reason}
                              type="button"
                              onClick={() => {
                                onAccuse(accuseTarget.username, reason);
                                setAccuseTarget(null);
                              }}
                              className="min-h-[42px] rounded-xl border-2 border-[#120E1B] bg-[#FAF3E3] px-3 py-1.5 text-start text-xs font-bold text-[#1D1330] transition hover:bg-[#F4A922]"
                            >
                              {reason}
                            </button>
                          ))}
                        </div>

                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            if (!customAccuseReason.trim()) return;
                            onAccuse(accuseTarget.username, customAccuseReason.trim());
                            setCustomAccuseReason('');
                            setAccuseTarget(null);
                          }}
                          className="mt-2.5 flex gap-2"
                        >
                          <input
                            type="text"
                            maxLength={70}
                            value={customAccuseReason}
                            onChange={(e) => setCustomAccuseReason(e.target.value)}
                            placeholder={tr('أو اكتب سبب شكّك فيه...', 'Or write your own suspicion reason...')}
                            className="min-h-[42px] flex-1 rounded-xl border-2 border-[#120E1B] bg-white px-3 text-base text-[#1D1330] placeholder:text-[#786B92] focus:outline-none"
                          />
                          <button
                            type="submit"
                            disabled={!customAccuseReason.trim()}
                            className="btn-crimson min-h-[42px] rounded-xl px-4 text-xs font-extrabold disabled:opacity-45"
                          >
                            {tr('تأكيد الشك', 'Accuse')}
                          </button>
                        </form>
                      </div>
                    )}

                    {room.accusations.length > 0 && (
                      <div className="mt-3 space-y-1.5 border-t border-[#4B3573] pt-2.5">
                        <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#FFD4D8]">
                          <AlertTriangle className="h-3.5 w-3.5 text-[#E84855]" />
                          <span>{tr('الشكوك المسجّلة في هذه الجولة:', 'Recorded Suspicions This Round:')}</span>
                        </div>
                        {room.accusations.map((acc) => (
                          <div
                            key={acc.id}
                            className="rounded-xl border border-[#4B3573] bg-[#130C21] px-3 py-2 text-xs text-[#FAF3E3]"
                          >
                            <strong className="text-[#F4A922]">{acc.accuserName}</strong> →{' '}
                            <strong className="text-[#FFD4D8]">{acc.targetName}</strong>: {acc.reason}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {room.voteHistory.length > 0 && (
                    <div className="card-board rounded-2xl p-3.5">
                      <div className="mb-2 flex items-center gap-1.5 text-xs font-extrabold text-[#F4A922]">
                        <History className="h-4 w-4" />
                        <span>{tr('سجل التصويت السابق', 'Past Vote History')}</span>
                      </div>
                      <div className="space-y-2">
                        {room.voteHistory.map((hist) => (
                          <div
                            key={hist.round}
                            className="rounded-xl border border-[#4B3573] bg-[#130C21] p-2.5 text-xs"
                          >
                            <div className="font-bold text-[#FAF3E3]">
                              {tr(`الجولة ${hist.round}:`, `Round ${hist.round}:`)}
                            </div>
                            <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[#B8ACCF]">
                              {hist.votes.map((v) => (
                                <span key={v.voterUsername}>
                                  <strong className="text-[#F4A922]">{v.voterName}</strong> →{' '}
                                  <span
                                    className={v.targetUsername === 'skip' ? 'text-[#B8ACCF]' : 'text-[#FFD4D8]'}
                                  >
                                    {v.targetName}
                                  </span>
                                </span>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Mafia Voting */}
              {room.phase === 'voting' && (
                <div className="card-board rounded-2xl p-4">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-sm font-extrabold text-[#FAF3E3] sm:text-base">
                      {tr('صوّت على من تريد طرده:', 'Vote who to eliminate:')}
                    </h3>
                    <span className="font-latin text-xs font-bold text-[#F4A922]">
                      {Object.values(room.votesSummary).reduce((a, b) => a + b, 0) + room.skipVotes} /{' '}
                      {alivePlayers.length}
                    </span>
                  </div>

                  {!myAlive && (
                    <div className="mb-3 rounded-xl bg-[#130C21] p-3 text-center text-xs font-bold text-[#B8ACCF]">
                      {tr('أنت متفرج الآن ولا يمكنك التصويت.', 'Spectators cannot vote.')}
                    </div>
                  )}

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
              )}
            </>
          )}
        </div>

        {/* Chat Column */}
        <div
          className={`card-board ${
            mobileTab === 'chat' ? 'flex h-[60dvh]' : 'hidden'
          } flex-col overflow-hidden rounded-2xl lg:col-span-5 lg:flex lg:h-[580px]`}
        >
          <div className="flex items-center justify-between border-b border-[#4B3573] bg-[#130C21] px-4 py-3">
            <div className="flex items-center gap-2 text-sm font-bold text-[#F4A922]">
              <MessageSquare className="h-4 w-4" />
              <span>
                {myAlive || room.phase === 'gameover'
                  ? tr('شات الغرفة', 'Room Chat')
                  : tr('شات المتفرجين', 'Spectator Chat')}
              </span>
            </div>
            {!isImposterGame && room.phase === 'night' && myAlive && (
              <span className="text-xs font-bold text-[#FFD4D8]">{tr('مغلق ليلاً', 'Locked at night')}</span>
            )}
          </div>

          <div className="flex-1 space-y-2.5 overflow-y-auto p-3.5">
            {displayMessages.map((msg) => {
              if (msg.channel === 'system') {
                return (
                  <div
                    key={msg.id}
                    className="mx-auto max-w-[94%] rounded-xl border border-[#F4A922]/40 bg-[#130C21] px-3 py-1.5 text-center text-xs font-semibold text-[#F4A922]"
                  >
                    {msg.text}
                  </div>
                );
              }
              const mine = msg.senderUsername === myUsername;
              const isSpec = msg.channel === 'spectator';
              return (
                <div key={msg.id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                  <div
                    className={`max-w-[85%] rounded-2xl border px-3.5 py-2 text-sm ${
                      isSpec
                        ? 'border-[#4B3573] bg-[#130C21] text-[#B8ACCF]'
                        : mine
                        ? 'border-[#120E1B] bg-[#F4A922] font-medium text-[#1D1330]'
                        : 'border-[#4B3573] bg-[#130C21] text-[#FAF3E3]'
                    }`}
                  >
                    <div
                      className={`mb-0.5 text-[11px] font-bold ${
                        mine ? 'text-[#5C3A00]' : 'text-[#F4A922]'
                      }`}
                    >
                      {mine ? tr('أنت', 'You') : msg.senderName}
                    </div>
                    <div className="break-words leading-relaxed">{msg.text}</div>
                  </div>
                </div>
              );
            })}
            <div ref={chatEndRef} />
          </div>

          <form onSubmit={handleChatSubmit} className="flex gap-2 border-t border-[#4B3573] bg-[#130C21] p-2.5">
            <input
              type="text"
              value={chatText}
              disabled={!isImposterGame && room.phase === 'night' && myAlive}
              onChange={(e) => setChatText(e.target.value)}
              placeholder={
                !isImposterGame && room.phase === 'night' && myAlive
                  ? tr('الشات العام مغلق أثناء الليل...', 'Chat locked during night...')
                  : !myAlive && room.phase !== 'gameover'
                  ? tr('رسالة في شات المتفرجين...', 'Message spectators...')
                  : tr('ناقش اللاعبين هنا...', 'Discuss with players...')
              }
              className="min-h-[46px] flex-1 rounded-xl border-2 border-[#4B3573] bg-[#2A1C45] px-3.5 text-base text-[#FAF3E3] placeholder:text-[#786B92] focus:border-[#F4A922] focus:outline-none disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={!isImposterGame && room.phase === 'night' && myAlive}
              aria-label={tr('إرسال', 'Send')}
              className="btn-gold flex min-h-[46px] min-w-[46px] items-center justify-center rounded-xl disabled:opacity-45"
            >
              <Send className="h-4 w-4 rtl:rotate-180" />
            </button>
          </form>
        </div>
      </div>

      {/* 3D Role Card Flip Overlay */}
      {showRoleModal && (roleInfo || imposterRoleInfo) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F0B17]/90 p-4">
          <div className="perspective-1500 w-full max-w-[320px]">
            <div
              className={`preserve-3d relative h-[470px] w-full transition-transform duration-700 ${
                roleCardFlipped ? 'rotate-y-180' : ''
              }`}
            >
              {/* Front */}
              <div className="card-cream backface-hidden absolute inset-0 flex flex-col items-center justify-center rounded-3xl p-6 text-center">
                <Shield className="mb-4 h-14 w-14 text-[#F4A922]" />
                <div className="font-display mb-2 text-5xl font-extrabold text-[#1D1330]/20">؟</div>
                <h3 className="font-display text-xl font-extrabold text-[#1D1330]">
                  {isImposterGame
                    ? tr('بدأت برا السالفة!', 'Imposter Match Started!')
                    : tr('بدأت لعبة المافيا!', 'Mafia Match Started!')}
                </h3>
                <p className="mt-2 text-sm font-medium text-[#3A314D]">
                  {tr(
                    'تأكد أن لا أحد ينظر إلى شاشتك ثم اضغط لكشف بطاقتك',
                    'Make sure nobody sees your screen, then tap to flip'
                  )}
                </p>
                <button
                  type="button"
                  onClick={onFlipRoleCard}
                  className="btn-gold font-display mt-6 min-h-[48px] rounded-xl px-8 text-base font-extrabold"
                >
                  {tr('اكشف بطاقتي', 'Reveal Card')}
                </button>
              </div>

              {/* Back */}
              <div className="backface-hidden rotate-y-180 absolute inset-0 overflow-hidden rounded-3xl border-2 border-[#F4A922] bg-[#130C21] shadow-2xl">
                <img
                  src={isImposterGame ? imposterRoleInfo!.image : roleInfo!.image}
                  alt={isImposterGame ? imposterRoleInfo!.title : roleInfo!.title}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#130C21] via-[#130C21]/80 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-5 text-center">
                  {isImposterGame && imposterRoleInfo ? (
                    <>
                      <div className="text-xs font-bold text-[#B8ACCF]">
                        {tr('الفئة:', 'Category:')}{' '}
                        <span className="text-[#F4A922]">{room.activeCategoryLabel}</span>
                      </div>
                      <h3
                        className={`font-display mt-1 text-2xl font-extrabold ${
                          myImposterRole === 'imposter' ? 'text-[#E84855]' : 'text-[#F4A922]'
                        }`}
                      >
                        {tr(imposterRoleInfo.title, imposterRoleInfo.english)}
                      </h3>
                      {myImposterRole === 'insider' && privateState.secretWord && (
                        <div className="mt-2.5 rounded-xl border-2 border-[#F4A922] bg-[#FFF7E6] px-4 py-2.5">
                          <div className="text-[11px] font-bold text-[#5C4E73]">
                            {tr('الكلمة السرية هي:', 'The secret word is:')}
                          </div>
                          <div className="font-display mt-0.5 text-xl font-extrabold text-[#1D1330]">
                            {privateState.secretWord}
                          </div>
                        </div>
                      )}
                      {myImposterRole === 'imposter' && privateState.imposterTeammates.length > 0 && (
                        <div className="mt-2 text-xs font-bold text-[#FFD4D8]">
                          {tr('زميلك برا السالفة:', 'Fellow Imposter:')}{' '}
                          {privateState.imposterTeammates
                            .map((u) => room.players.find((p) => p.username === u)?.displayName || u)
                            .join(', ')}
                        </div>
                      )}
                      <p className="mt-2 text-xs leading-relaxed text-[#FAF3E3]">
                        {tr(
                          imposterRoleInfo.description,
                          myImposterRole === 'imposter'
                            ? 'You do not know the word! Blend in during Q&A, and if caught guess from 8 choices.'
                            : 'You know the secret word! Ask clever questions and spot who is out of the loop.'
                        )}
                      </p>
                    </>
                  ) : (
                    roleInfo && (
                      <>
                        <div className="font-latin text-xs font-extrabold tracking-[0.22em] text-[#B8ACCF]">
                          {roleInfo.english}
                        </div>
                        <h3 className="font-display mt-1 text-3xl font-extrabold text-[#F4A922]">
                          {tr(roleInfo.title, roleInfo.english)}
                        </h3>
                        <p className="mt-2 text-sm leading-relaxed text-[#FAF3E3]">
                          {tr(
                            roleInfo.description,
                            myRole === 'mafia'
                              ? 'Eliminate town players secretly at night.'
                              : myRole === 'doctor'
                              ? 'Protect one player each night from elimination.'
                              : myRole === 'detective'
                              ? 'Investigate one player each night.'
                              : 'Use morning clues and behavior to catch the Mafia.'
                          )}
                        </p>
                      </>
                    )
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      if (room.phase === 'reveal' && !me?.hasRevealedReady) {
                        onReadyReveal();
                      }
                      onCloseRoleModal();
                    }}
                    className="btn-gold font-display mt-4 min-h-[46px] w-full rounded-xl text-sm font-extrabold"
                  >
                    {room.phase === 'reveal'
                      ? tr('فهمت، أنا جاهز!', 'Got it, I’m Ready!')
                      : tr('إغلاق البطاقة', 'Close Card')}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Dead Overlay */}
      {!myAlive && !spectatingDead && room.phase !== 'gameover' && room.phase !== 'imposter_guess' && (
        <div className="fixed inset-0 z-40 flex flex-col items-center justify-center bg-[#190D16]/90 p-6 text-center">
          <div className="mb-3 text-6xl">☠️</div>
          <div className="mb-3 rounded-2xl border-2 border-[#E84855] bg-[#130C21] px-6 py-2.5 font-display text-xl font-extrabold text-[#FAF3E3]">
            {tr('لقد خرجت من الجولة!', 'You Are Out!')}
          </div>
          <p className="mb-6 max-w-md text-sm font-semibold leading-relaxed text-[#FFD4D8]">
            {privateState.deathReason || tr('تم استبعادك في هذه الجولة.', 'You were eliminated this round.')}
          </p>
          <div className="flex w-full max-w-xs flex-col gap-3">
            <button
              type="button"
              onClick={onSpectateGame}
              className="btn-gold font-display min-h-[48px] rounded-xl text-sm font-extrabold"
            >
              {tr('متابعة كمتفرج', 'Spectate Match')}
            </button>
            <button
              type="button"
              onClick={onLeaveRoom}
              className="btn-crimson font-display min-h-[48px] rounded-xl text-sm font-extrabold"
            >
              {tr('العودة للرئيسية', 'Back Home')}
            </button>
          </div>
        </div>
      )}

      {/* Game Over Modal with Vote Breakdown & Cumulative Scoreboard */}
      {room.phase === 'gameover' && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#0F0B17]/88 p-0 sm:items-center sm:p-4">
          <div className="card-board pb-safe max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl p-5 text-center sm:rounded-2xl">
            <Trophy
              className={`mx-auto mb-2.5 h-11 w-11 ${
                room.winner === 'mafia' || room.winner === 'imposter'
                  ? 'text-[#E84855]'
                  : 'text-[#F4A922]'
              }`}
            />
            <h2 className="font-display text-xl font-extrabold text-[#FAF3E3] sm:text-2xl">
              {room.winner === 'mafia' && tr('فازت المافيا!', 'Mafia Wins!')}
              {room.winner === 'town' && tr('انتصر المواطنون!', 'Town Wins!')}
              {room.winner === 'imposter' && tr('فاز اللي برا السالفة!', 'Imposter Wins!')}
              {room.winner === 'insiders' && tr('فاز اللاعبون (داخل السالفة)!', 'Insiders Win!')}
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[#B8ACCF] sm:text-sm">
              {room.lastEventText}
            </p>

            {isImposterGame && room.secretWordRevealed && (
              <div className="card-cream mt-3.5 rounded-xl p-3">
                <div className="text-xs font-bold text-[#5C4E73]">
                  {tr(
                    `الكلمة السرية كانت (${room.activeCategoryLabel}):`,
                    `Secret Word (${room.activeCategoryLabel}):`
                  )}
                </div>
                <div className="font-display mt-0.5 text-xl font-extrabold text-[#1D1330]">
                  {room.secretWordRevealed}
                </div>
                {room.imposterGuessedWord && (
                  <div className="mt-1 text-xs font-bold text-[#931D27]">
                    {tr(
                      `تخمين برا السالفة: ${room.imposterGuessedWord}`,
                      `Imposter guessed: ${room.imposterGuessedWord}`
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Latest Vote Breakdown */}
            {latestVoteRecord && latestVoteRecord.votes.length > 0 && (
              <div className="mt-4 rounded-xl border border-[#4B3573] bg-[#130C21] p-3 text-start">
                <div className="mb-1.5 text-xs font-extrabold text-[#F4A922]">
                  {tr('تفاصيل التصويت الأخير:', 'Final Vote Breakdown:')}
                </div>
                <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-[#B8ACCF]">
                  {latestVoteRecord.votes.map((v) => (
                    <span key={v.voterUsername}>
                      <strong className="text-[#FAF3E3]">{v.voterName}</strong> →{' '}
                      <span className={v.targetUsername === 'skip' ? 'text-[#B8ACCF]' : 'text-[#FFD4D8]'}>
                        {v.targetName}
                      </span>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Cumulative Scoreboard (لستة النقاط) + Revealed Roles */}
            <div className="mt-4 space-y-2 text-start">
              <div className="flex items-center justify-between text-xs font-extrabold text-[#F4A922]">
                <span>{tr('لستة النقاط وترتيب اللاعبين:', 'Leaderboard & Player Roles:')}</span>
                <span>{tr('النقاط', 'Points')}</span>
              </div>
              {sortedScoreboard.map((p, idx) => {
                const pRole = !isImposterGame && p.role ? ROLE_META[p.role] : null;
                const pImpRole =
                  isImposterGame && p.imposterRole ? IMPOSTER_ROLE_META[p.imposterRole] : null;
                const rankBadge = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`;
                return (
                  <div
                    key={p.username}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 ${
                      idx === 0 && p.score > 0
                        ? 'border-[#F4A922] bg-[#24163D]'
                        : 'border-[#4B3573] bg-[#130C21]'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="font-latin w-6 shrink-0 text-center text-sm font-extrabold text-[#F4A922]">
                        {rankBadge}
                      </span>
                      <span className="truncate text-sm font-bold text-[#FAF3E3]">
                        {p.displayName}
                      </span>
                      {pRole && (
                        <span className={`rounded-lg border px-2 py-0.5 text-[11px] font-bold ${pRole.badgeBg}`}>
                          {tr(pRole.title, pRole.english)}
                        </span>
                      )}
                      {pImpRole && (
                        <span className={`rounded-lg border px-2 py-0.5 text-[11px] font-bold ${pImpRole.badgeBg}`}>
                          {tr(pImpRole.title, pImpRole.english)}
                        </span>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5 font-latin text-xs font-extrabold">
                      {p.lastScoreDelta > 0 && (
                        <span className="text-[#FFE4AD]">+{p.lastScoreDelta}</span>
                      )}
                      <span className="rounded-lg border border-[#4B3573] bg-[#2A1C45] px-2.5 py-1 text-[#F4A922]">
                        {p.score} {tr('نقطة', 'pts')}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
              {isHost && (
                <button
                  type="button"
                  onClick={onPlayAgain}
                  className="btn-gold font-display flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl px-4 text-sm font-extrabold"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>{tr('جولة جديدة (اللوبي)', 'Play Again (Lobby)')}</span>
                </button>
              )}
              <button
                type="button"
                onClick={onLeaveRoom}
                className="btn-crimson font-display flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl px-4 text-sm font-extrabold"
              >
                <span>{tr('العودة للرئيسية', 'Back Home')}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
