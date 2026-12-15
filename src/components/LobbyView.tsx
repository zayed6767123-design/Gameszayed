import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Crown,
  LogOut,
  MessageSquare,
  Mic,
  MicOff,
  Play,
  RefreshCw,
  Send,
  Share2,
  SlidersHorizontal,
  Trophy,
  UserMinus,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  IMPOSTER_CATEGORY_LABELS,
  IMPOSTER_CATEGORY_LABELS_EN,
  type ImposterCategoryId,
} from '../data/imposterWords.ts';
import type { VoiceStatus } from '../hooks/useVoiceChat.ts';
import { useLang } from '../i18n.tsx';
import type { MafiaClueMode, RoomStatePayload } from '../types.ts';
import { getInitialsAvatar } from '../utils/sound.ts';

interface LobbyViewProps {
  room: RoomStatePayload;
  myUsername: string;
  micActive: boolean;
  micLevel: number;
  voiceStatus: VoiceStatus;
  voiceError: string | null;
  needsAudioUnlock: boolean;
  connectedPeersCount: number;
  mutedPeers: Set<string>;
  onToggleMic: () => void;
  onUnlockAudio: () => void;
  onReconnectVoice: () => void;
  onTogglePeerMute: (username: string) => void;
  onKickPlayer: (username: string) => void;
  onUpdateSettings: (settings: {
    imposterCategory?: ImposterCategoryId;
    imposterCountSetting?: 1 | 2;
    imposterQaRounds?: 1 | 2;
    mafiaClueMode?: MafiaClueMode;
  }) => void;
  onStartGame: () => void;
  onLeaveRoom: () => void;
  onSendChat: (text: string) => void;
  onNotify: (msg: string, isError?: boolean) => void;
}

export function LobbyView({
  room,
  myUsername,
  micActive,
  micLevel,
  voiceStatus,
  voiceError,
  needsAudioUnlock,
  connectedPeersCount,
  mutedPeers,
  onToggleMic,
  onUnlockAudio,
  onReconnectVoice,
  onTogglePeerMute,
  onKickPlayer,
  onUpdateSettings,
  onStartGame,
  onLeaveRoom,
  onSendChat,
  onNotify,
}: LobbyViewProps) {
  const { isEn, tr } = useLang();
  const [chatText, setChatText] = useState('');
  const [copied, setCopied] = useState(false);
  const [mobileTab, setMobileTab] = useState<'players' | 'chat'>('players');
  const [seenMsgCount, setSeenMsgCount] = useState(room.roomMessages.length);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const isHost = room.hostUsername === myUsername;
  const isImposter = room.gameType === 'imposter';
  const minPlayers = isImposter ? 3 : 4;
  const maxPlayers = isImposter ? 12 : 14;
  const canStart = room.players.length >= minPlayers;
  const categoryLabels = isEn ? IMPOSTER_CATEGORY_LABELS_EN : IMPOSTER_CATEGORY_LABELS;

  const unreadChat =
    mobileTab === 'chat' ? 0 : Math.max(0, room.roomMessages.length - seenMsgCount);

  useEffect(() => {
    if (mobileTab === 'chat') {
      setSeenMsgCount(room.roomMessages.length);
    }
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [room.roomMessages.length, mobileTab]);

  const inviteUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin.replace('https://ais-dev-', 'https://ais-pre-')}/?room=${encodeURIComponent(room.code)}`
      : '';

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(room.code);
      setCopied(true);
      onNotify(tr(`تم نسخ كود الغرفة: ${room.code}`, `Room code copied: ${room.code}`));
      setTimeout(() => setCopied(false), 2000);
    } catch {
      onNotify(tr(`كود الغرفة: ${room.code}`, `Room code: ${room.code}`));
    }
  };

  const handleShareRoom = async () => {
    const shareTitle = isImposter
      ? tr('انضم لغرفة برا السالفة', 'Join Imposter Room')
      : tr('انضم لغرفة المافيا', 'Join Mafia Room');
    const shareText = tr(
      `انضم معي في لعبة ${isImposter ? 'برا السالفة' : 'المافيا'}! كود الغرفة: ${room.code}`,
      `Join my ${isImposter ? 'Imposter' : 'Mafia'} match! Room code: ${room.code}`
    );

    if (navigator.share) {
      try {
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url: inviteUrl,
        });
        return;
      } catch {
        // Fallback to clipboard
      }
    }

    try {
      await navigator.clipboard.writeText(`${shareText}\n${inviteUrl}`);
      onNotify(tr('تم نسخ رابط الدعوة لمشاركته مع أصدقائك!', 'Invite link copied to share!'));
    } catch {
      onNotify(inviteUrl);
    }
  };

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    onSendChat(chatText);
    setChatText('');
  };

  const clueModeLabel = (mode: MafiaClueMode) => {
    if (mode === 'double') return tr('دليلان كل صباح', '2 clues / morning');
    if (mode === 'none') return tr('بدون أدلة (صعب)', 'No clues (Hard)');
    return tr('دليل واحد (عادي)', '1 clue (Standard)');
  };

  const activeCategoryDisplay =
    categoryLabels[room.imposterCategory] || room.activeCategoryLabel;

  return (
    <div className="mx-auto w-full max-w-6xl px-3 py-3 pb-24 sm:px-4 sm:py-5 lg:pb-8">
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Main Column */}
        <div className="space-y-3 lg:col-span-7">
          {/* Room Header & Voice Card */}
          <div className="card-board rounded-2xl p-4 sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[#B8ACCF]">
                  {isImposter ? tr('غرفة برا السالفة', 'Imposter Room') : tr('غرفة المافيا', 'Mafia Room')}{' '}
                  · {tr('كود الغرفة', 'Room Code')}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <span
                    dir="ltr"
                    className="font-latin text-3xl font-extrabold tracking-[0.16em] text-[#F4A922]"
                  >
                    {room.code}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="flex min-h-[42px] items-center gap-1.5 rounded-xl border-2 border-[#4B3573] bg-[#130C21] px-3 text-xs font-bold text-[#FAF3E3] transition hover:border-[#F4A922]"
                  >
                    {copied ? (
                      <Check className="h-3.5 w-3.5 text-[#F4A922]" />
                    ) : (
                      <Copy className="h-3.5 w-3.5 text-[#F4A922]" />
                    )}
                    <span>{copied ? tr('نُسخ', 'Copied') : tr('نسخ', 'Copy')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleShareRoom()}
                    className="flex min-h-[42px] items-center gap-1.5 rounded-xl border-2 border-[#F4A922] bg-[#F4A922]/15 px-3 text-xs font-bold text-[#F4A922] transition hover:bg-[#F4A922]/25"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    <span>{tr('دعوة', 'Invite')}</span>
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={onLeaveRoom}
                className="flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border-2 border-[#E84855] bg-[#E84855]/15 px-3 text-xs font-bold text-[#FFD4D8] transition hover:bg-[#E84855]/30"
              >
                <LogOut className="h-4 w-4 rtl:rotate-180" />
                <span>{tr('خروج', 'Leave')}</span>
              </button>
            </div>

            {/* Voice Controls Row (data-no-click-sfx keeps OS audio session clean in PWAs) */}
            <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-[#4B3573] pt-3">
              <button
                type="button"
                data-no-click-sfx="true"
                onClick={onToggleMic}
                disabled={voiceStatus === 'requesting'}
                className={`font-display flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl px-4 text-xs font-extrabold transition sm:flex-none sm:text-sm ${
                  micActive
                    ? 'btn-gold'
                    : 'border-2 border-[#4B3573] bg-[#130C21] text-[#FAF3E3] hover:border-[#F4A922]'
                } disabled:opacity-60`}
              >
                {micActive ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
                <span>
                  {voiceStatus === 'requesting'
                    ? tr('جاري طلب المايك...', 'Requesting Mic...')
                    : micActive
                    ? tr('المايك مفتوح', 'Mic On')
                    : tr('تشغيل المايك', 'Turn On Mic')}
                </span>
              </button>

              <button
                type="button"
                data-no-click-sfx="true"
                onClick={onReconnectVoice}
                title={tr('تحديث الصوت', 'Refresh Voice')}
                aria-label={tr('تحديث الصوت', 'Refresh Voice')}
                className="flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 border-[#4B3573] bg-[#130C21] px-3 text-xs font-bold text-[#FAF3E3] transition hover:border-[#F4A922]"
              >
                <RefreshCw className="h-4 w-4 text-[#F4A922]" />
                <span>{tr('تحديث الصوت', 'Refresh Voice')}</span>
              </button>

              {needsAudioUnlock && (
                <button
                  type="button"
                  data-no-click-sfx="true"
                  onClick={onUnlockAudio}
                  className="btn-gold flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-extrabold sm:w-auto"
                >
                  <Volume2 className="h-4 w-4" />
                  <span>{tr('تفعيل السماعة', 'Enable Speaker')}</span>
                </button>
              )}
            </div>

            {micActive && (
              <div className="mt-2.5 flex items-center gap-2.5 text-xs text-[#B8ACCF]">
                <span className="font-bold text-[#F4A922]">{tr('الصوت:', 'Mic level:')}</span>
                <div className="h-2 max-w-[120px] flex-1 overflow-hidden rounded-full bg-[#130C21]">
                  <div
                    className="h-full bg-[#F4A922] transition-transform duration-100 ltr:origin-left rtl:origin-right"
                    style={{ transform: `scaleX(${Math.max(0.08, micLevel / 100)})` }}
                  />
                </div>
                <span className="font-latin">
                  {tr(`متصلين: ${connectedPeersCount}`, `Connected: ${connectedPeersCount}`)}
                </span>
              </div>
            )}

            {voiceError && (
              <div className="mt-2.5 flex items-start gap-2 rounded-xl border border-[#E84855] bg-[#2D1724] px-3 py-2.5 text-xs font-semibold text-[#FFD4D8]">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#E84855]" />
                <span className="leading-relaxed">{voiceError}</span>
              </div>
            )}
          </div>

          {/* Mobile Tab Switcher */}
          <div className="grid grid-cols-2 gap-1.5 rounded-xl border-2 border-[#4B3573] bg-[#130C21] p-1 lg:hidden">
            <button
              type="button"
              onClick={() => setMobileTab('players')}
              className={`font-display flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg text-xs font-extrabold transition ${
                mobileTab === 'players' ? 'bg-[#F4A922] text-[#1D1330]' : 'text-[#B8ACCF]'
              }`}
            >
              <Users className="h-4 w-4" />
              <span>
                {tr('اللاعبون', 'Players')} ({room.players.length}/{maxPlayers})
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileTab('chat');
                setSeenMsgCount(room.roomMessages.length);
              }}
              className={`font-display relative flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg text-xs font-extrabold transition ${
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

          {/* Players & Game Settings */}
          <div className={mobileTab === 'players' ? 'space-y-3' : 'hidden lg:block lg:space-y-3'}>
            {isImposter ? (
              <div className="card-board rounded-2xl p-4">
                <div className="mb-3 flex items-center gap-1.5 text-xs font-bold text-[#F4A922]">
                  <SlidersHorizontal className="h-4 w-4" />
                  <span>{tr('إعدادات برا السالفة', 'Imposter Settings')}</span>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="sm:col-span-1">
                    <label className="mb-1 block text-xs font-semibold text-[#B8ACCF]">
                      {tr('فئة الكلمات', 'Word Category')}
                    </label>
                    {isHost ? (
                      <select
                        value={room.imposterCategory}
                        onChange={(e) =>
                          onUpdateSettings({
                            imposterCategory: e.target.value as ImposterCategoryId,
                          })
                        }
                        className="min-h-[46px] w-full rounded-xl border-2 border-[#4B3573] bg-[#130C21] px-3 text-sm font-bold text-[#FAF3E3] focus:border-[#F4A922] focus:outline-none"
                      >
                        {Object.entries(categoryLabels).map(([id, label]) => (
                          <option key={id} value={id}>
                            {label}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <div className="flex min-h-[46px] items-center rounded-xl border-2 border-[#4B3573] bg-[#130C21] px-3 text-sm font-bold text-[#FAF3E3]">
                        {activeCategoryDisplay}
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#B8ACCF]">
                      {tr('عدد برا السالفة', 'Imposters')}
                    </label>
                    {isHost ? (
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => onUpdateSettings({ imposterCountSetting: 1 })}
                          className={`font-display min-h-[46px] rounded-xl border-2 text-xs font-extrabold transition ${
                            room.imposterCountSetting === 1
                              ? 'border-[#120E1B] bg-[#F4A922] text-[#1D1330]'
                              : 'border-[#4B3573] bg-[#130C21] text-[#B8ACCF]'
                          }`}
                        >
                          1
                        </button>
                        <button
                          type="button"
                          onClick={() => onUpdateSettings({ imposterCountSetting: 2 })}
                          className={`font-display min-h-[46px] rounded-xl border-2 text-xs font-extrabold transition ${
                            room.imposterCountSetting === 2
                              ? 'border-[#120E1B] bg-[#E84855] text-[#FFF7E6]'
                              : 'border-[#4B3573] bg-[#130C21] text-[#B8ACCF]'
                          }`}
                        >
                          2 (7+)
                        </button>
                      </div>
                    ) : (
                      <div className="flex min-h-[46px] items-center rounded-xl border-2 border-[#4B3573] bg-[#130C21] px-3 text-sm font-bold text-[#FAF3E3]">
                        {room.imposterCountSetting === 2 && room.players.length >= 7
                          ? tr('2 برا السالفة', '2 Imposters')
                          : tr('1 برا السالفة', '1 Imposter')}
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#B8ACCF]">
                      {tr('جولات الأسئلة', 'Q&A Rounds')}
                    </label>
                    {isHost ? (
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => onUpdateSettings({ imposterQaRounds: 1 })}
                          className={`font-display min-h-[46px] rounded-xl border-2 text-xs font-extrabold transition ${
                            room.imposterQaRounds === 1
                              ? 'border-[#120E1B] bg-[#F4A922] text-[#1D1330]'
                              : 'border-[#4B3573] bg-[#130C21] text-[#B8ACCF]'
                          }`}
                        >
                          {tr('جولة', '1 Round')}
                        </button>
                        <button
                          type="button"
                          onClick={() => onUpdateSettings({ imposterQaRounds: 2 })}
                          className={`font-display min-h-[46px] rounded-xl border-2 text-xs font-extrabold transition ${
                            room.imposterQaRounds === 2
                              ? 'border-[#120E1B] bg-[#F4A922] text-[#1D1330]'
                              : 'border-[#4B3573] bg-[#130C21] text-[#B8ACCF]'
                          }`}
                        >
                          {tr('جولتان', '2 Rounds')}
                        </button>
                      </div>
                    ) : (
                      <div className="flex min-h-[46px] items-center rounded-xl border-2 border-[#4B3573] bg-[#130C21] px-3 text-sm font-bold text-[#FAF3E3]">
                        {room.imposterQaRounds === 2
                          ? tr('جولتان أسئلة', '2 Q&A Rounds')
                          : tr('جولة أسئلة واحدة', '1 Q&A Round')}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="card-board rounded-2xl p-4">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#F4A922]">
                    <SlidersHorizontal className="h-4 w-4" />
                    <span>{tr('تعديل نظام الأدلة الجنائية', 'Forensic Clues Mode')}</span>
                  </div>
                  {!isHost && (
                    <span className="text-xs font-semibold text-[#FAF3E3]">
                      {clueModeLabel(room.mafiaClueMode)}
                    </span>
                  )}
                </div>
                {isHost ? (
                  <div className="grid grid-cols-3 gap-2">
                    {(['standard', 'double', 'none'] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => onUpdateSettings({ mafiaClueMode: mode })}
                        className={`min-h-[44px] rounded-xl border-2 px-2 text-xs font-bold transition ${
                          room.mafiaClueMode === mode
                            ? 'border-[#120E1B] bg-[#F4A922] text-[#1D1330]'
                            : 'border-[#4B3573] bg-[#130C21] text-[#B8ACCF] hover:text-[#FAF3E3]'
                        }`}
                      >
                        {clueModeLabel(mode)}
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#B8ACCF]">
                    {tr(
                      'يمكن للمضيف أيضاً تعديل الأدلة أو إضافة دليل أثناء النقاش.',
                      'Host can also edit or add clues during day discussion.'
                    )}
                  </p>
                )}
              </div>
            )}

            <div className="card-board rounded-2xl p-4">
              <div className="mb-3 flex items-center justify-between text-xs">
                <h2 className="font-display text-base font-extrabold text-[#F4A922]">
                  {tr('اللاعبون', 'Players')} ({room.players.length}/{maxPlayers})
                </h2>
                <span className={canStart ? 'font-bold text-[#FFE4AD]' : 'font-bold text-[#F4A922]'}>
                  {canStart
                    ? tr('جاهزون للبدء', 'Ready to start')
                    : tr(
                        `باقي ${minPlayers - room.players.length} للبدء`,
                        `Need ${minPlayers - room.players.length} more`
                      )}
                </span>
              </div>

              <div className="space-y-2">
                {room.players.map((player) => {
                  const isSelf = player.username === myUsername;
                  const isPeerMuted = mutedPeers.has(player.username);

                  return (
                    <div
                      key={player.username}
                      className={`flex items-center justify-between gap-2 rounded-xl border-2 border-[#4B3573] bg-[#130C21] px-3 py-2.5 ${
                        !player.online ? 'opacity-55' : ''
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        {player.avatar ? (
                          <img
                            src={player.avatar}
                            alt={player.displayName}
                            referrerPolicy="no-referrer"
                            className="h-10 w-10 shrink-0 rounded-xl border-2 border-[#F4A922] object-cover"
                          />
                        ) : (
                          <div className="font-display flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F4A922] text-sm font-extrabold text-[#1D1330]">
                            {getInitialsAvatar(player.displayName)}
                          </div>
                        )}

                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-latin text-xs font-extrabold text-[#F4A922]">
                              #{player.seatNumber}
                            </span>
                            <span className="truncate text-sm font-bold text-[#FAF3E3]">
                              {player.displayName}
                              {isSelf ? tr(' (أنت)', ' (You)') : ''}
                            </span>
                            {player.isHost && <Crown className="h-3.5 w-3.5 shrink-0 text-[#F4A922]" />}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#B8ACCF]">
                            <span>
                              {player.online ? tr('متصل', 'Online') : tr('يعيد الاتصال', 'Reconnecting')}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {player.micActive ? tr('مايك مفتوح', 'Mic on') : tr('مايك مغلق', 'Mic off')}
                            </span>
                            {player.score > 0 && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="inline-flex items-center gap-1 font-bold text-[#F4A922]">
                                  <Trophy className="h-3 w-3" />
                                  {player.score}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        {!isSelf && (
                          <button
                            type="button"
                            data-no-click-sfx="true"
                            onClick={() => onTogglePeerMute(player.username)}
                            aria-label={
                              isPeerMuted
                                ? tr('إلغاء كتم اللاعب', 'Unmute player')
                                : tr('كتم اللاعب', 'Mute player')
                            }
                            className={`flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border transition ${
                              isPeerMuted
                                ? 'border-[#E84855] bg-[#E84855]/20 text-[#FFD4D8]'
                                : 'border-[#4B3573] bg-[#2A1C45] text-[#F4A922]'
                            }`}
                          >
                            {isPeerMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                          </button>
                        )}

                        {isHost && !isSelf && (
                          <button
                            type="button"
                            onClick={() => onKickPlayer(player.username)}
                            aria-label={tr('طرد اللاعب', 'Kick player')}
                            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[#4B3573] bg-[#2A1C45] text-[#B8ACCF] hover:border-[#E84855] hover:text-[#FFD4D8]"
                          >
                            <UserMinus className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-4 hidden lg:block">
                {isHost ? (
                  <button
                    type="button"
                    onClick={onStartGame}
                    disabled={!canStart}
                    className="btn-gold font-display flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl px-5 text-base font-extrabold disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <Play className="h-5 w-5 fill-current" />
                    <span>
                      {isImposter
                        ? tr('ابدأ جولة برا السالفة الآن', 'Start Imposter Match')
                        : tr('ابدأ لعبة المافيا الآن', 'Start Mafia Match')}
                    </span>
                  </button>
                ) : (
                  <div className="rounded-xl border-2 border-[#4B3573] bg-[#130C21] p-3 text-center text-sm font-bold text-[#F4A922]">
                    {tr('في انتظار مضيف الغرفة لبدء الجولة...', 'Waiting for host to start...')}
                  </div>
                )}
              </div>
            </div>

            {room.players.some((p) => p.score > 0) && (
              <div className="card-board rounded-2xl p-4">
                <div className="mb-2.5 flex items-center gap-2 text-xs font-extrabold text-[#F4A922] sm:text-sm">
                  <Trophy className="h-4 w-4" />
                  <span>{tr('لستة النقاط في الغرفة', 'Room Leaderboard')}</span>
                </div>
                <div className="space-y-1.5">
                  {[...room.players]
                    .sort((a, b) => b.score - a.score || a.seatNumber - b.seatNumber)
                    .map((p, idx) => {
                      const rankBadge = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`;
                      return (
                        <div
                          key={p.username}
                          className="flex items-center justify-between rounded-xl border border-[#4B3573] bg-[#130C21] px-3 py-2 text-xs sm:text-sm"
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <span className="font-latin w-6 shrink-0 text-center font-extrabold text-[#F4A922]">
                              {rankBadge}
                            </span>
                            <span className="truncate font-bold text-[#FAF3E3]">{p.displayName}</span>
                          </div>
                          <span className="font-latin shrink-0 font-extrabold text-[#F4A922]">
                            {p.score} {tr('نقطة', 'pts')}
                          </span>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Chat Column */}
        <div
          className={`card-board ${
            mobileTab === 'chat' ? 'flex h-[60dvh]' : 'hidden'
          } flex-col overflow-hidden rounded-2xl lg:col-span-5 lg:flex lg:h-[560px]`}
        >
          <div className="flex items-center justify-between border-b border-[#4B3573] bg-[#130C21] px-4 py-3">
            <div className="flex items-center gap-2 text-sm font-bold text-[#F4A922]">
              <MessageSquare className="h-4 w-4" />
              <span>{tr('شات الغرفة', 'Room Chat')}</span>
            </div>
            <span className="font-latin text-xs text-[#B8ACCF]">{room.roomMessages.length}</span>
          </div>

          <div className="flex-1 space-y-2.5 overflow-y-auto p-3.5">
            {room.roomMessages.map((msg) => {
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
              return (
                <div key={msg.id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                  <div
                    className={`max-w-[85%] rounded-2xl border px-3.5 py-2 text-sm ${
                      mine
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
            <div ref={messagesEndRef} />
          </div>

          <form onSubmit={handleChatSubmit} className="flex gap-2 border-t border-[#4B3573] bg-[#130C21] p-2.5">
            <input
              type="text"
              value={chatText}
              onChange={(e) => setChatText(e.target.value)}
              placeholder={tr('اكتب رسالة للاعبين...', 'Message players...')}
              className="min-h-[46px] flex-1 rounded-xl border-2 border-[#4B3573] bg-[#2A1C45] px-3.5 text-base text-[#FAF3E3] placeholder:text-[#8E81AA] focus:border-[#F4A922] focus:outline-none"
            />
            <button
              type="submit"
              aria-label={tr('إرسال رسالة', 'Send message')}
              className="btn-gold flex min-h-[46px] min-w-[46px] items-center justify-center rounded-xl"
            >
              <Send className="h-4 w-4 rtl:rotate-180" />
            </button>
          </form>
        </div>
      </div>

      {/* Mobile Sticky Bottom Start Bar (Compact <= 15% cap) */}
      <div className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t-2 border-[#4B3573] bg-[#1D1330]/95 px-3 pt-2 lg:hidden">
        {isHost ? (
          <button
            type="button"
            onClick={onStartGame}
            disabled={!canStart}
            className="btn-gold font-display flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-extrabold disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>
              {canStart
                ? isImposter
                  ? tr('ابدأ برا السالفة الآن', 'Start Imposter Match')
                  : tr('ابدأ المافيا الآن', 'Start Mafia Match')
                : tr(
                    `باقي ${minPlayers - room.players.length} لاعبين للبدء`,
                    `Need ${minPlayers - room.players.length} more players`
                  )}
            </span>
          </button>
        ) : (
          <div className="flex min-h-[44px] items-center justify-center rounded-xl border-2 border-[#4B3573] bg-[#2A1C45] px-4 text-xs font-bold text-[#F4A922]">
            {tr(
              `في انتظار ${room.players.find((p) => p.isHost)?.displayName || 'المضيف'} لبدء اللعبة...`,
              `Waiting for ${room.players.find((p) => p.isHost)?.displayName || 'host'} to start...`
            )}
          </div>
        )}
      </div>
    </div>
  );
}
