import { useCallback, useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import { RefreshCw } from 'lucide-react';
import { AuthView, HomeView } from './components/AuthHomeViews.tsx';
import { GameView } from './components/GameView.tsx';
import { LobbyView } from './components/LobbyView.tsx';
import {
  AboutModal,
  DMDrawer,
  FriendsModal,
  MafiaChatModal,
  QrShareModal,
  RulesModal,
  SearchUsersModal,
  SettingsModal,
} from './components/ModalsAndDrawers.tsx';
import { TopBar } from './components/TopBar.tsx';
import type { ImposterCategoryId } from './data/imposterWords.ts';
import { useVoiceChat } from './hooks/useVoiceChat.ts';
import { useLang } from './i18n.tsx';
import type {
  DetectiveClue,
  DirectMessage,
  GameType,
  MafiaClueMode,
  PrivateGameStatePayload,
  PublicUser,
  RoomStatePayload,
} from './types.ts';
import { playGameSound, setVoiceCaptureActive } from './utils/sound.ts';

type ActiveModal = 'about' | 'settings' | 'rules' | 'friends' | 'search' | 'qr' | null;

const INITIAL_PRIVATE_STATE: PrivateGameStatePayload = {
  role: null,
  mafiaTeammates: [],
  mafiaVotes: {},
  nightChoice: null,
  detectiveClues: [],
  mafiaMessages: [],
  imposterRole: null,
  secretWord: null,
  imposterTeammates: [],
  dayVoteChoice: null,
  spectatorMessages: [],
  deathReason: null,
};

export default function App() {
  const { tr } = useLang();
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<PublicUser | null>(null);
  const [socket, setSocket] = useState<Socket | null>(null);
  const [reconnecting, setReconnecting] = useState(false);

  const [room, setRoom] = useState<RoomStatePayload | null>(null);
  const [privateState, setPrivateState] = useState<PrivateGameStatePayload>(INITIAL_PRIVATE_STATE);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [busy, setBusy] = useState(false);

  const [globalMute, setGlobalMute] = useState(false);
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [showMafiaChat, setShowMafiaChat] = useState(false);

  const [showRoleModal, setShowRoleModal] = useState(false);
  const [roleCardFlipped, setRoleCardFlipped] = useState(false);
  const [spectatingDead, setSpectatingDead] = useState(false);

  const [dmOpen, setDmOpen] = useState(false);
  const [selectedDmPeer, setSelectedDmPeer] = useState<{
    username: string;
    displayName: string;
    avatar: string;
  } | null>(null);
  const [dmThreads, setDmThreads] = useState<Record<string, DirectMessage[]>>({});
  const [unreadDmCount, setUnreadDmCount] = useState(0);

  const [toast, setToast] = useState<{ text: string; isError: boolean } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevPhaseRef = useRef<string | null>(null);
  const prevRoundRef = useRef<number>(0);
  const prevRoomSnapshotRef = useRef<{
    code: string;
    playersCount: number;
    aliveCount: number;
    accusationsCount: number;
    cluesCount: number;
    messagesCount: number;
  } | null>(null);

  const globalMuteRef = useRef(globalMute);
  globalMuteRef.current = globalMute;

  const showToast = useCallback((text: string, isError = false) => {
    setToast({ text, isError });
    if (isError) {
      playGameSound('error', globalMuteRef.current);
    }
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 3500);
  }, []);

  // Global tactile click SFX (skips Mic/Voice buttons via data-no-click-sfx so mobile/PWA audio session never collides with getUserMedia)
  useEffect(() => {
    const handlePointerClick = (e: MouseEvent) => {
      if (globalMuteRef.current) return;
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const btn = target.closest('button, [role="button"], a[href]');
      if (!btn) return;
      if (btn.closest('[data-no-click-sfx="true"]')) return;
      if ((btn as HTMLButtonElement).disabled) return;
      playGameSound('click', false);
    };
    window.addEventListener('click', handlePointerClick, { capture: true });
    return () => window.removeEventListener('click', handlePointerClick, { capture: true });
  }, []);

  const voice = useVoiceChat({
    socket,
    token,
    myUsername: user?.username || null,
    roomCode: room?.code || null,
    players: room?.players || [],
    globalMute,
    onNotify: showToast,
  });

  useEffect(() => {
    setVoiceCaptureActive(voice.micActive);
    return () => setVoiceCaptureActive(false);
  }, [voice.micActive]);

  useEffect(() => {
    if (!token || !user) {
      setSocket((prev) => {
        prev?.disconnect();
        return null;
      });
      setReconnecting(false);
      return;
    }

    const s = io({
      auth: { token },
      reconnection: true,
      reconnectionDelay: 800,
      reconnectionDelayMax: 4000,
    });

    setSocket(s);

    s.on('connect', () => {
      setReconnecting(false);
    });

    s.on('disconnect', () => {
      setReconnecting(true);
    });

    s.io.on('reconnect_attempt', () => {
      setReconnecting(true);
    });

    s.on('connect_error', (err) => {
      if (err.message === 'UNAUTHORIZED') {
        setReconnecting(false);
        setToken(null);
        setUser(null);
        setRoom(null);
        showToast('انتهت جلسة الدخول، يرجى تسجيل الدخول مجدداً.', true);
      } else {
        setReconnecting(true);
      }
    });

    s.on('room:state', (nextRoom: RoomStatePayload) => {
      const prev = prevRoomSnapshotRef.current;
      const nextAlive = nextRoom.players.filter((p) => p.alive).length;

      if (prev && prev.code === nextRoom.code) {
        if (nextRoom.accusations.length > prev.accusationsCount) {
          playGameSound('accuse', globalMuteRef.current);
        } else if (nextRoom.dawnClues.length > prev.cluesCount) {
          playGameSound('clue', globalMuteRef.current);
        } else if (nextAlive < prev.aliveCount && nextRoom.phase !== 'gameover') {
          playGameSound('death', globalMuteRef.current);
        } else if (nextRoom.phase === 'lobby' && nextRoom.players.length > prev.playersCount) {
          playGameSound('join', globalMuteRef.current);
        } else if (nextRoom.roomMessages.length > prev.messagesCount) {
          const newest = nextRoom.roomMessages[nextRoom.roomMessages.length - 1];
          if (newest && newest.channel !== 'system' && newest.senderUsername !== user.username) {
            playGameSound('msg', globalMuteRef.current);
          }
        }
      } else if (!prev) {
        playGameSound('join', globalMuteRef.current);
      }

      prevRoomSnapshotRef.current = {
        code: nextRoom.code,
        playersCount: nextRoom.players.length,
        aliveCount: nextAlive,
        accusationsCount: nextRoom.accusations.length,
        cluesCount: nextRoom.dawnClues.length,
        messagesCount: nextRoom.roomMessages.length,
      };
      setRoom(nextRoom);
    });

    s.on('game:private-state', (nextPrivate: PrivateGameStatePayload) => {
      setPrivateState(nextPrivate);
    });

    s.on('room:kicked', () => {
      prevRoomSnapshotRef.current = null;
      setRoom(null);
      setPrivateState(INITIAL_PRIVATE_STATE);
      showToast('تم إخراجك من الغرفة بواسطة المضيف.', true);
    });

    s.on('chat:error', (payload: { error?: string }) => {
      if (payload?.error) showToast(payload.error, true);
    });

    s.on('dm:receive', (payload: { message: DirectMessage; senderDisplayName: string }) => {
      const msg = payload.message;
      const peer = msg.from === user.username ? msg.to : msg.from;
      setDmThreads((prev) => {
        const list = prev[peer] || [];
        if (list.some((x) => x.id === msg.id)) return prev;
        return { ...prev, [peer]: [...list, msg] };
      });
      if (msg.from !== user.username) {
        playGameSound('msg', globalMuteRef.current);
        setUnreadDmCount((c) => c + 1);
        showToast(`رسالة خاصة جديدة من ${payload.senderDisplayName}`);
      }
    });

    return () => {
      s.disconnect();
    };
  }, [token, user?.username, showToast]);

  useEffect(() => {
    if (!room?.phaseEndsAt) {
      setTimerSeconds(0);
      return;
    }
    const update = () => {
      const left = Math.max(0, Math.ceil((room.phaseEndsAt! - Date.now()) / 1000));
      setTimerSeconds(left);
    };
    update();
    const id = setInterval(update, 250);
    return () => clearInterval(id);
  }, [room?.phaseEndsAt]);

  useEffect(() => {
    if (!room) {
      prevPhaseRef.current = null;
      prevRoundRef.current = 0;
      prevRoomSnapshotRef.current = null;
      setSpectatingDead(false);
      setShowMafiaChat(false);
      setShowRoleModal(false);
      return;
    }

    const wasLobby = prevPhaseRef.current === 'lobby';
    const phaseChanged = prevPhaseRef.current !== room.phase || prevRoundRef.current !== room.round;
    if (phaseChanged) {
      prevPhaseRef.current = room.phase;
      prevRoundRef.current = room.round;

      if (room.phase === 'reveal') {
        setSpectatingDead(false);
        setRoleCardFlipped(false);
        setShowRoleModal(true);
        playGameSound('reveal', globalMute);
        if (wasLobby) {
          showToast(
            tr('بدأت اللعبة الآن! اكشف بطاقتك السرية', 'Match started! Reveal your secret card')
          );
          try {
            navigator.vibrate?.([120, 60, 120]);
          } catch {
            // ignore unsupported
          }
        }
      } else if (room.phase === 'night') {
        setShowRoleModal(false);
        playGameSound('night', globalMute);
      } else if (room.phase === 'qa') {
        setShowRoleModal(false);
        playGameSound('day', globalMute);
      } else if (room.phase === 'day') {
        setShowMafiaChat(false);
        playGameSound('day', globalMute);
      } else if (room.phase === 'voting' || room.phase === 'imposter_guess') {
        playGameSound('vote', globalMute);
      } else if (room.phase === 'gameover') {
        setShowMafiaChat(false);
        const won =
          room.gameType === 'imposter'
            ? (room.winner === 'imposter' && privateState.imposterRole === 'imposter') ||
              (room.winner === 'insiders' && privateState.imposterRole === 'insider')
            : (room.winner === 'mafia' && privateState.role === 'mafia') ||
              (room.winner === 'town' && privateState.role !== 'mafia');
        playGameSound(won ? 'win' : 'lose', globalMute);
      } else if (room.phase === 'lobby') {
        setSpectatingDead(false);
        setShowRoleModal(false);
        setShowMafiaChat(false);
      }
    }
  }, [
    room?.phase,
    room?.round,
    room?.winner,
    room?.gameType,
    privateState.role,
    privateState.imposterRole,
    globalMute,
    room,
    showToast,
    tr,
  ]);

  const handleCreateRoom = (gameType: GameType) => {
    if (!socket) return;
    setBusy(true);
    socket.emit('room:create', { gameType }, (res: { ok: boolean; error?: string }) => {
      setBusy(false);
      if (!res?.ok) {
        showToast(res?.error || 'تعذر إنشاء الغرفة.', true);
      }
    });
  };

  const handleJoinRoom = (code: string) => {
    if (!socket) return;
    setBusy(true);
    socket.emit('room:join', { code }, (res: { ok: boolean; error?: string }) => {
      setBusy(false);
      if (!res?.ok) {
        showToast(res?.error || 'تعذر الانضمام للغرفة.', true);
      }
    });
  };

  const handleLeaveRoom = () => {
    voice.stopMicAndPeers();
    socket?.emit('room:leave', {}, () => {
      setRoom(null);
      setPrivateState(INITIAL_PRIVATE_STATE);
    });
  };

  const handleUpdateRoomSettings = (settings: {
    imposterCategory?: ImposterCategoryId;
    imposterCountSetting?: 1 | 2;
    imposterQaRounds?: 1 | 2;
    mafiaClueMode?: MafiaClueMode;
  }) => {
    socket?.emit('room:update-settings', settings);
  };

  const handleStartGame = () => {
    socket?.emit('game:start', {}, (res: { ok: boolean; error?: string }) => {
      if (!res?.ok) {
        showToast(res?.error || 'تعذر بدء اللعبة.', true);
      }
    });
  };

  const handleReadyReveal = () => {
    socket?.emit('game:ready-reveal');
  };

  const handleNightAction = (targetUsername: string) => {
    socket?.emit(
      'game:night-action',
      { targetUsername },
      (res: { ok: boolean; error?: string; clue?: DetectiveClue }) => {
        if (!res?.ok) {
          showToast(res?.error || 'تعذر تنفيذ المهارة.', true);
          return;
        }
        if (res.clue) {
          playGameSound('clue', globalMuteRef.current);
          showToast(
            res.clue.isMafia
              ? `نتيجة التحقيق: ${res.clue.targetName} من المافيا!`
              : `نتيجة التحقيق: ${res.clue.targetName} بريء.`,
            res.clue.isMafia
          );
        } else {
          playGameSound('vote', globalMuteRef.current);
          showToast('تم تسجيل اختيارك الليلي بنجاح.');
        }
      }
    );
  };

  const handleImposterAsk = (payload: { question?: string; viaVoice?: boolean }) => {
    socket?.emit('imposter:ask', payload, (res: { ok: boolean; error?: string }) => {
      if (!res?.ok) {
        showToast(res?.error || 'تعذر إرسال السؤال.', true);
      } else {
        playGameSound('clue', globalMuteRef.current);
      }
    });
  };

  const handleImposterAnswer = (payload: { answer?: string; viaVoice?: boolean }) => {
    socket?.emit('imposter:answer', payload, (res: { ok: boolean; error?: string }) => {
      if (!res?.ok) {
        showToast(res?.error || 'تعذر إرسال الإجابة.', true);
      } else {
        playGameSound('vote', globalMuteRef.current);
      }
    });
  };

  const handleImposterEditAnswer = (entryId: string, answer: string) => {
    socket?.emit(
      'imposter:edit-answer',
      { entryId, answer },
      (res: { ok: boolean; error?: string }) => {
        if (!res?.ok) {
          showToast(res?.error || 'تعذر تعديل الإجابة.', true);
        } else {
          playGameSound('clue', globalMuteRef.current);
          showToast('تم تعديل إجابتك.');
        }
      }
    );
  };

  const handleImposterSkipTurn = () => {
    socket?.emit('imposter:skip-turn');
  };

  const handleImposterToDiscussion = () => {
    socket?.emit('imposter:to-discussion');
  };

  const handleGuessWord = (word: string) => {
    socket?.emit('imposter:guess-word', { word }, (res: { ok: boolean; error?: string }) => {
      if (!res?.ok) {
        showToast(res?.error || 'تعذر إرسال التخمين.', true);
      }
    });
  };

  const handleAccuse = (targetUsername: string, reason: string) => {
    socket?.emit('game:accuse', { targetUsername, reason }, (res: { ok: boolean; error?: string }) => {
      if (!res?.ok) {
        showToast(res?.error || 'تعذر تسجيل الشك.', true);
      } else {
        playGameSound('accuse', globalMuteRef.current);
        showToast('تم إعلان شكّك للاعبين!');
      }
    });
  };

  const handleClearAccuse = () => {
    socket?.emit('game:clear-accuse', {}, () => {
      showToast('تم إلغاء الشك.');
    });
  };

  const handleEditClue = (clueId: string, title: string, text: string) => {
    socket?.emit('game:edit-clue', { clueId, title, text }, (res: { ok: boolean; error?: string }) => {
      if (!res?.ok) {
        showToast(res?.error || 'تعذر تعديل الدليل.', true);
      } else {
        playGameSound('clue', globalMuteRef.current);
        showToast('تم تحديث الدليل للجميع!');
      }
    });
  };

  const handleAddClue = (title: string, text: string) => {
    socket?.emit('game:add-clue', { title, text }, (res: { ok: boolean; error?: string }) => {
      if (!res?.ok) {
        showToast(res?.error || 'تعذر إضافة الدليل.', true);
      } else {
        playGameSound('clue', globalMuteRef.current);
        showToast('تم نشر الدليل على اللوحة!');
      }
    });
  };

  const handleCastVote = (targetUsername: string) => {
    socket?.emit('game:vote', { targetUsername }, (res: { ok: boolean; error?: string }) => {
      if (!res?.ok) {
        showToast(res?.error || 'تعذر تسجيل الصوت.', true);
      } else {
        playGameSound('vote', globalMute);
      }
    });
  };

  const handleLogout = () => {
    voice.stopMicAndPeers();
    socket?.disconnect();
    setActiveModal(null);
    setRoom(null);
    setPrivateState(INITIAL_PRIVATE_STATE);
    setUser(null);
    setToken(null);
    showToast('تم تسجيل الخروج بنجاح.');
  };

  const handleOpenDMDrawer = () => {
    setUnreadDmCount(0);
    setDmOpen(true);
  };

  const handleOpenDMWith = (peer: { username: string; displayName: string; avatar: string }) => {
    setUnreadDmCount(0);
    setSelectedDmPeer(peer);
    setDmOpen(true);
  };

  const handleSendDM = (to: string, text: string) => {
    socket?.emit('dm:send', { to, text }, (res: { ok: boolean; error?: string }) => {
      if (!res?.ok) {
        showToast(res?.error || 'فشل إرسال الرسالة.', true);
      }
    });
  };

  const refreshFriends = async () => {
    if (!token) return;
    const res = await fetch('/api/auth/me', { headers: { Authorization: `Bearer ${token}` } });
    if (res.ok) {
      const data = await res.json();
      if (data?.user) setUser(data.user);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <TopBar
        user={user}
        inRoom={Boolean(room)}
        globalMute={globalMute}
        unreadDmCount={unreadDmCount}
        onToggleMute={() => setGlobalMute((m) => !m)}
        onOpenModal={(m) => setActiveModal(m)}
        onOpenDM={handleOpenDMDrawer}
        onGoHome={handleLeaveRoom}
      />

      {reconnecting && user && (
        <div className="sticky top-14 z-30 flex items-center justify-center gap-2 bg-[#F4A922] px-4 py-2 text-xs font-extrabold text-[#1D1330] shadow-lg">
          <RefreshCw className="h-4 w-4 animate-spin" />
          <span>
            {tr('جاري إعادة الاتصال بالخادم واستعادة الغرفة...', 'Reconnecting to server and restoring room...')}
          </span>
        </div>
      )}

      <main className="flex-1">
        {!user || !token ? (
          <AuthView
            onAuthSuccess={(newToken, loggedUser) => {
              setToken(newToken);
              setUser(loggedUser);
            }}
            onNotify={showToast}
          />
        ) : !room ? (
          <HomeView
            user={user}
            initialRoomCode={
              typeof window !== 'undefined'
                ? (new URLSearchParams(window.location.search).get('room') || '').toUpperCase()
                : ''
            }
            onCreateRoom={handleCreateRoom}
            onJoinRoom={handleJoinRoom}
            onNotify={showToast}
            busy={busy}
          />
        ) : room.phase === 'lobby' ? (
          <LobbyView
            room={room}
            myUsername={user.username}
            micActive={voice.micActive}
            micLevel={voice.micLevel}
            voiceStatus={voice.voiceStatus}
            voiceError={voice.voiceError}
            needsAudioUnlock={voice.needsAudioUnlock}
            connectedPeersCount={voice.connectedPeersCount}
            mutedPeers={voice.mutedPeers}
            onToggleMic={voice.toggleMic}
            onUnlockAudio={voice.unlockAudio}
            onReconnectVoice={voice.reconnectVoice}
            onTogglePeerMute={voice.togglePeerMute}
            onKickPlayer={(targetUsername) => socket?.emit('room:kick', { targetUsername })}
            onUpdateSettings={handleUpdateRoomSettings}
            onStartGame={handleStartGame}
            onLeaveRoom={handleLeaveRoom}
            onSendChat={(text) => socket?.emit('chat:room', { text })}
            onNotify={showToast}
          />
        ) : (
          <GameView
            room={room}
            privateState={privateState}
            myUsername={user.username}
            timerSeconds={timerSeconds}
            micActive={voice.micActive}
            micLevel={voice.micLevel}
            voiceStatus={voice.voiceStatus}
            voiceError={voice.voiceError}
            needsAudioUnlock={voice.needsAudioUnlock}
            connectedPeersCount={voice.connectedPeersCount}
            mutedPeers={voice.mutedPeers}
            showRoleModal={showRoleModal}
            roleCardFlipped={roleCardFlipped}
            spectatingDead={spectatingDead}
            onFlipRoleCard={() => {
              playGameSound('cardFlip', globalMuteRef.current);
              setRoleCardFlipped(true);
            }}
            onCloseRoleModal={() => setShowRoleModal(false)}
            onOpenRoleModal={() => {
              playGameSound('cardFlip', globalMuteRef.current);
              setRoleCardFlipped(true);
              setShowRoleModal(true);
            }}
            onReadyReveal={handleReadyReveal}
            onToggleMic={voice.toggleMic}
            onUnlockAudio={voice.unlockAudio}
            onReconnectVoice={voice.reconnectVoice}
            onTogglePeerMute={voice.togglePeerMute}
            onNightAction={handleNightAction}
            onImposterAsk={handleImposterAsk}
            onImposterAnswer={handleImposterAnswer}
            onImposterEditAnswer={handleImposterEditAnswer}
            onImposterSkipTurn={handleImposterSkipTurn}
            onImposterToDiscussion={handleImposterToDiscussion}
            onGuessWord={handleGuessWord}
            onAccuse={handleAccuse}
            onClearAccuse={handleClearAccuse}
            onEditClue={handleEditClue}
            onAddClue={handleAddClue}
            onSkipDay={() => socket?.emit('game:skip-day')}
            onCastVote={handleCastVote}
            onSendRoomChat={(text) => socket?.emit('chat:room', { text })}
            onOpenDM={handleOpenDMDrawer}
            onOpenMafiaChat={() => setShowMafiaChat(true)}
            onSpectateGame={() => setSpectatingDead(true)}
            onPlayAgain={() => socket?.emit('room:play-again')}
            onLeaveRoom={handleLeaveRoom}
          />
        )}
      </main>

      {activeModal === 'about' && (
        <AboutModal onClose={() => setActiveModal(null)} onNotify={showToast} />
      )}
      {activeModal === 'rules' && <RulesModal onClose={() => setActiveModal(null)} />}
      {activeModal === 'qr' && (
        <QrShareModal
          roomCode={room?.code || null}
          onClose={() => setActiveModal(null)}
          onNotify={showToast}
        />
      )}

      {activeModal === 'settings' && user && token && (
        <SettingsModal
          user={user}
          token={token}
          onUpdateUser={(nextUser, nextToken) => {
            setUser(nextUser);
            if (nextToken) setToken(nextToken);
          }}
          onLogout={handleLogout}
          onClose={() => setActiveModal(null)}
          onNotify={showToast}
        />
      )}

      {activeModal === 'friends' && token && (
        <FriendsModal
          token={token}
          onOpenDMWith={handleOpenDMWith}
          onFriendsChanged={refreshFriends}
          onClose={() => setActiveModal(null)}
          onNotify={showToast}
        />
      )}

      {activeModal === 'search' && token && (
        <SearchUsersModal
          token={token}
          onOpenDMWith={handleOpenDMWith}
          onFriendsChanged={refreshFriends}
          onClose={() => setActiveModal(null)}
          onNotify={showToast}
        />
      )}

      {showMafiaChat && user && room?.gameType === 'mafia' && privateState.role === 'mafia' && (
        <MafiaChatModal
          messages={privateState.mafiaMessages}
          myUsername={user.username}
          onSend={(text) => socket?.emit('chat:mafia', { text })}
          onClose={() => setShowMafiaChat(false)}
        />
      )}

      {user && token && (
        <DMDrawer
          open={dmOpen}
          token={token}
          myUsername={user.username}
          selectedPeer={selectedDmPeer}
          onSelectPeer={setSelectedDmPeer}
          messagesByPeer={dmThreads}
          onLoadedThread={(peerUsername, msgs) =>
            setDmThreads((prev) => ({ ...prev, [peerUsername]: msgs }))
          }
          onSendDM={handleSendDM}
          onClose={() => setDmOpen(false)}
        />
      )}

      {toast && (
        <div
          role="status"
          className={`fixed bottom-6 left-1/2 z-[100] w-[90%] max-w-sm -translate-x-1/2 rounded-xl border-2 px-4 py-3 text-center text-sm font-bold shadow-[0_4px_0_#10091C] transition ${
            toast.isError
              ? 'border-[#E84855] bg-[#2C1621] text-[#FFD4D8]'
              : 'border-[#F4A922] bg-[#2A1C45] text-[#FAF3E3]'
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}
