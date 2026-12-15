import { useCallback, useEffect, useRef, useState } from 'react';
import type { Socket } from 'socket.io-client';
import type { RoomPlayer } from '../types.ts';

interface UseVoiceChatOptions {
  socket: Socket | null;
  token: string | null;
  myUsername: string | null;
  roomCode: string | null;
  players: RoomPlayer[];
  globalMute: boolean;
  onNotify: (msg: string, isError?: boolean) => void;
}

export type VoiceStatus = 'idle' | 'requesting' | 'active' | 'error';

const DEFAULT_ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun.cloudflare.com:3478' },
];

function isMobileOrStandalonePWA(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isIOS =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(ua);
  const isStandalone =
    window.matchMedia?.('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return isIOS || isAndroid || Boolean(isStandalone);
}

async function acquireMicrophoneStream(): Promise<MediaStream> {
  try {
    return await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
      video: false,
    });
  } catch (err) {
    const name = err instanceof Error ? err.name : '';
    // On many Android WebViews / installed PWAs / Bluetooth headsets, explicit constraints fail with OverconstrainedError
    if (
      name === 'OverconstrainedError' ||
      name === 'ConstraintNotSatisfiedError' ||
      name === 'TypeError' ||
      name === 'AbortError'
    ) {
      return await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
    }
    throw err;
  }
}

export function useVoiceChat({
  socket,
  token,
  myUsername,
  roomCode,
  players,
  globalMute,
  onNotify,
}: UseVoiceChatOptions) {
  const [micActive, setMicActive] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [voiceStatus, setVoiceStatus] = useState<VoiceStatus>('idle');
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [mutedPeers, setMutedPeers] = useState<Set<string>>(new Set());
  const [needsAudioUnlock, setNeedsAudioUnlock] = useState(false);
  const [connectedPeersCount, setConnectedPeersCount] = useState(0);

  const localStreamRef = useRef<MediaStream | null>(null);
  const peersRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const audioElsRef = useRef<Map<string, HTMLAudioElement>>(new Map());
  const pendingIceRef = useRef<Map<string, RTCIceCandidateInit[]>>(new Map());
  const makingOfferRef = useRef<Map<string, boolean>>(new Map());
  const iceServersRef = useRef<RTCIceServer[]>(DEFAULT_ICE_SERVERS);
  const mutedPeersRef = useRef<Set<string>>(mutedPeers);
  const globalMuteRef = useRef<boolean>(globalMute);
  const micActiveRef = useRef<boolean>(micActive);
  const meterStopRef = useRef<(() => void) | null>(null);
  const playersRef = useRef<RoomPlayer[]>(players);

  mutedPeersRef.current = mutedPeers;
  globalMuteRef.current = globalMute;
  micActiveRef.current = micActive;
  playersRef.current = players;

  const getAudioContainer = useCallback(() => {
    if (typeof document === 'undefined') return null;
    let el = document.getElementById('voice-audio-sink');
    if (!el) {
      el = document.createElement('div');
      el.id = 'voice-audio-sink';
      el.setAttribute('aria-hidden', 'true');
      // Never use display:none — mobile Safari/Android PWAs suspend audio playback inside display:none containers
      el.style.position = 'fixed';
      el.style.width = '1px';
      el.style.height = '1px';
      el.style.opacity = '0';
      el.style.pointerEvents = 'none';
      el.style.left = '-9999px';
      el.style.top = '0';
      document.body.appendChild(el);
    }
    return el;
  }, []);

  const syncConnectedCount = useCallback(() => {
    let count = 0;
    for (const pc of peersRef.current.values()) {
      if (
        pc.connectionState === 'connected' ||
        pc.iceConnectionState === 'connected' ||
        pc.iceConnectionState === 'completed'
      ) {
        count += 1;
      }
    }
    setConnectedPeersCount(count);
  }, []);

  const tryPlayAudioElement = useCallback((audio: HTMLAudioElement) => {
    if (audio.muted) return;
    audio
      .play()
      .then(() => {
        setNeedsAudioUnlock(false);
      })
      .catch(() => {
        setNeedsAudioUnlock(true);
      });
  }, []);

  const unlockAudio = useCallback(() => {
    const els = [...audioElsRef.current.values()];
    if (els.length === 0) {
      setNeedsAudioUnlock(false);
      return;
    }
    Promise.allSettled(
      els.map((audio) => {
        audio.volume = 1;
        if (audio.muted) return Promise.resolve();
        return audio.play();
      })
    ).then((results) => {
      const anyBlocked = results.some((r) => r.status === 'rejected');
      setNeedsAudioUnlock(anyBlocked);
    });
  }, []);

  // Automatically attempt unlock on user interaction whenever mobile browser/PWA blocks autoplay
  useEffect(() => {
    if (!needsAudioUnlock) return;
    const handleTap = () => unlockAudio();
    window.addEventListener('pointerdown', handleTap, { passive: true });
    window.addEventListener('keydown', handleTap, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', handleTap);
      window.removeEventListener('keydown', handleTap);
    };
  }, [needsAudioUnlock, unlockAudio]);

  // Fetch ICE/TURN config once authenticated
  useEffect(() => {
    if (!token) return;
    fetch('/api/ice-servers', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.iceServers && Array.isArray(data.iceServers)) {
          iceServersRef.current = data.iceServers;
        }
      })
      .catch(() => {});
  }, [token]);

  // Apply mute state to all active remote audio elements
  useEffect(() => {
    for (const [peer, audio] of audioElsRef.current.entries()) {
      audio.muted = globalMute || mutedPeers.has(peer);
      if (!audio.muted && audio.paused && audio.srcObject) {
        tryPlayAudioElement(audio);
      }
    }
  }, [globalMute, mutedPeers, tryPlayAudioElement]);

  // Live microphone input level meter:
  // Only attach a secondary WebAudio Analyser on desktop browsers — on iOS Safari / standalone PWAs / mobile WebViews,
  // opening/closing a separate AudioContext on the live MediaStream can hijack the OS audio route and mute getUserMedia.
  useEffect(() => {
    if (!micActive || !localStreamRef.current) {
      meterStopRef.current?.();
      meterStopRef.current = null;
      setMicLevel(0);
      return;
    }

    if (isMobileOrStandalonePWA()) {
      setMicLevel(65);
      return () => setMicLevel(0);
    }

    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) {
      setMicLevel(65);
      return;
    }

    let stopped = false;
    let rafId = 0;
    let ctx: AudioContext | null = null;
    let source: MediaStreamAudioSourceNode | null = null;
    let analyser: AnalyserNode | null = null;

    try {
      ctx = new Ctx();
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      source = ctx.createMediaStreamSource(localStreamRef.current);
      analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);

      let lastUpdate = 0;
      const tick = (ts: number) => {
        if (stopped || !analyser) return;
        if (ts - lastUpdate > 95) {
          lastUpdate = ts;
          analyser.getByteFrequencyData(data);
          let sum = 0;
          for (let i = 0; i < data.length; i += 1) sum += data[i];
          const avg = sum / data.length;
          setMicLevel(Math.min(100, Math.round((avg / 64) * 100)));
        }
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
    } catch {
      setMicLevel(65);
    }

    const stopFn = () => {
      stopped = true;
      if (rafId) cancelAnimationFrame(rafId);
      try {
        source?.disconnect();
        analyser?.disconnect();
        ctx?.close().catch(() => {});
      } catch {
        // ignore cleanup
      }
    };
    meterStopRef.current = stopFn;

    return stopFn;
  }, [micActive]);

  const cleanupPeer = useCallback(
    (peerUsername: string) => {
      pendingIceRef.current.delete(peerUsername);
      makingOfferRef.current.delete(peerUsername);
      const pc = peersRef.current.get(peerUsername);
      if (pc) {
        pc.onicecandidate = null;
        pc.ontrack = null;
        pc.onconnectionstatechange = null;
        pc.oniceconnectionstatechange = null;
        pc.close();
        peersRef.current.delete(peerUsername);
      }
      const audio = audioElsRef.current.get(peerUsername);
      if (audio) {
        audio.srcObject = null;
        audio.remove();
        audioElsRef.current.delete(peerUsername);
      }
      syncConnectedCount();
    },
    [syncConnectedCount]
  );

  const cleanupAllPeers = useCallback(() => {
    for (const peer of [...peersRef.current.keys()]) {
      cleanupPeer(peer);
    }
  }, [cleanupPeer]);

  const flushPendingIce = useCallback(async (peerUsername: string, pc: RTCPeerConnection) => {
    const queue = pendingIceRef.current.get(peerUsername);
    if (!queue || queue.length === 0 || !pc.remoteDescription) return;
    pendingIceRef.current.delete(peerUsername);
    for (const candidate of queue) {
      try {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch {
        // Ignore stale candidate
      }
    }
  }, []);

  const sendOfferToPeer = useCallback(
    async (peerUsername: string, pc: RTCPeerConnection, iceRestart = false) => {
      if (!socket) return;
      try {
        makingOfferRef.current.set(peerUsername, true);
        if (pc.signalingState !== 'stable') {
          await pc.setLocalDescription({ type: 'rollback' }).catch(() => {});
        }
        const offer = await pc.createOffer(iceRestart ? { iceRestart: true } : undefined);
        await pc.setLocalDescription(offer);
        if (pc.localDescription) {
          socket.emit('webrtc:signal', {
            targetUsername: peerUsername,
            type: 'offer',
            data: pc.localDescription,
          });
        }
      } catch {
        // ignore transient offer error
      } finally {
        makingOfferRef.current.set(peerUsername, false);
      }
    },
    [socket]
  );

  const createPeerConnection = useCallback(
    (peerUsername: string, initiator: boolean) => {
      if (!socket || !myUsername || peerUsername === myUsername) return null;

      const existing = peersRef.current.get(peerUsername);
      if (existing) {
        if (
          existing.connectionState === 'failed' ||
          existing.connectionState === 'closed' ||
          existing.connectionState === 'disconnected'
        ) {
          cleanupPeer(peerUsername);
        } else {
          return existing;
        }
      }

      const pc = new RTCPeerConnection({
        iceServers: iceServersRef.current,
        iceCandidatePoolSize: 4,
        bundlePolicy: 'max-bundle',
        rtcpMuxPolicy: 'require',
      });
      peersRef.current.set(peerUsername, pc);

      const stream = localStreamRef.current;
      const track = stream?.getAudioTracks()[0];
      if (stream && track && track.readyState === 'live') {
        pc.addTrack(track, stream);
      } else {
        pc.addTransceiver('audio', { direction: 'recvonly' });
      }

      pc.onicecandidate = (ev) => {
        if (ev.candidate) {
          socket.emit('webrtc:signal', {
            targetUsername: peerUsername,
            type: 'ice',
            data: ev.candidate.toJSON ? ev.candidate.toJSON() : ev.candidate,
          });
        }
      };

      pc.ontrack = (ev) => {
        let audio = audioElsRef.current.get(peerUsername);
        if (!audio) {
          audio = document.createElement('audio');
          audio.autoplay = true;
          audio.volume = 1;
          (audio as HTMLAudioElement & { playsInline?: boolean }).playsInline = true;
          audio.setAttribute('playsinline', 'true');
          audio.setAttribute('webkit-playsinline', 'true');
          const container = getAudioContainer();
          if (container) {
            container.appendChild(audio);
          }
          audioElsRef.current.set(peerUsername, audio);
        }
        const [remoteStream] = ev.streams;
        audio.srcObject = remoteStream || new MediaStream([ev.track]);
        audio.muted = globalMuteRef.current || mutedPeersRef.current.has(peerUsername);
        ev.track.onunmute = () => {
          if (audio && !audio.muted) {
            tryPlayAudioElement(audio);
          }
        };
        tryPlayAudioElement(audio);
      };

      pc.onconnectionstatechange = () => {
        syncConnectedCount();
        if (pc.connectionState === 'failed') {
          if (myUsername < peerUsername) {
            void sendOfferToPeer(peerUsername, pc, true);
          }
        } else if (pc.connectionState === 'closed') {
          cleanupPeer(peerUsername);
        }
      };

      pc.oniceconnectionstatechange = () => {
        syncConnectedCount();
      };

      if (initiator) {
        void sendOfferToPeer(peerUsername, pc, false);
      }

      return pc;
    },
    [cleanupPeer, getAudioContainer, myUsername, sendOfferToPeer, socket, syncConnectedCount, tryPlayAudioElement]
  );

  // Maintain peer mesh for online room players
  useEffect(() => {
    if (!roomCode || !socket || !myUsername) {
      cleanupAllPeers();
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((t) => t.stop());
        localStreamRef.current = null;
      }
      setMicActive(false);
      setVoiceStatus('idle');
      setVoiceError(null);
      setNeedsAudioUnlock(false);
      return;
    }

    const activeOnlineOthers = new Set(
      players.filter((p) => p.username !== myUsername && p.online).map((p) => p.username)
    );

    for (const peer of [...peersRef.current.keys()]) {
      if (!activeOnlineOthers.has(peer)) {
        cleanupPeer(peer);
      }
    }

    for (const peerUsername of activeOnlineOthers) {
      if (!peersRef.current.has(peerUsername)) {
        const shouldInitiate = myUsername < peerUsername;
        createPeerConnection(peerUsername, shouldInitiate);
      }
    }
  }, [roomCode, players, socket, myUsername, cleanupAllPeers, cleanupPeer, createPeerConnection]);

  // Mobile/PWA Foreground Resume Recovery:
  // Detect OS-killed mic tracks after app backgrounding and resume paused audio elements cleanly
  useEffect(() => {
    if (!roomCode || !socket || !myUsername) return;

    const handleResume = () => {
      if (document.visibilityState === 'hidden') return;

      if (micActiveRef.current) {
        const track = localStreamRef.current?.getAudioTracks()[0];
        if (!track || track.readyState !== 'live') {
          setMicActive(false);
          setVoiceStatus('idle');
          socket.emit('voice:mic-state', { active: false });
          onNotify('توقف المايك بعد تصغير التطبيق — اضغط زر المايك لإعادة فتحه.');
        }
      }

      for (const [peer, audio] of audioElsRef.current.entries()) {
        const muted = globalMuteRef.current || mutedPeersRef.current.has(peer);
        audio.muted = muted;
        if (!muted && audio.paused && audio.srcObject) {
          tryPlayAudioElement(audio);
        }
      }

      for (const p of playersRef.current) {
        if (p.username === myUsername || !p.online) continue;
        const pc = peersRef.current.get(p.username);
        if (!pc || pc.connectionState === 'failed' || pc.connectionState === 'closed') {
          cleanupPeer(p.username);
          createPeerConnection(p.username, myUsername < p.username);
        }
      }
    };

    document.addEventListener('visibilitychange', handleResume);
    window.addEventListener('pageshow', handleResume);
    return () => {
      document.removeEventListener('visibilitychange', handleResume);
      window.removeEventListener('pageshow', handleResume);
    };
  }, [cleanupPeer, createPeerConnection, myUsername, onNotify, roomCode, socket, tryPlayAudioElement]);

  // Listen to WebRTC signaling events + socket reconnect
  useEffect(() => {
    if (!socket || !myUsername) return;

    const handleSignal = async (payload: {
      fromUsername: string;
      type: 'offer' | 'answer' | 'ice';
      data: unknown;
    }) => {
      const from = payload.fromUsername;
      if (!from || from === myUsername) return;

      let pc = peersRef.current.get(from);
      if (!pc) {
        pc = createPeerConnection(from, false) || undefined;
      }
      if (!pc) return;

      try {
        if (payload.type === 'offer') {
          const polite = myUsername > from;
          const offerCollision =
            Boolean(makingOfferRef.current.get(from)) || pc.signalingState !== 'stable';
          if (offerCollision && !polite) {
            return;
          }
          if (offerCollision) {
            await pc.setLocalDescription({ type: 'rollback' }).catch(() => {});
          }
          await pc.setRemoteDescription(
            new RTCSessionDescription(payload.data as RTCSessionDescriptionInit)
          );
          await flushPendingIce(from, pc);
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          socket.emit('webrtc:signal', {
            targetUsername: from,
            type: 'answer',
            data: pc.localDescription,
          });
        } else if (payload.type === 'answer') {
          if (pc.signalingState === 'have-local-offer') {
            await pc.setRemoteDescription(
              new RTCSessionDescription(payload.data as RTCSessionDescriptionInit)
            );
            await flushPendingIce(from, pc);
          }
        } else if (payload.type === 'ice' && payload.data) {
          const candidate = payload.data as RTCIceCandidateInit;
          if (!pc.remoteDescription) {
            const list = pendingIceRef.current.get(from) || [];
            list.push(candidate);
            pendingIceRef.current.set(from, list);
          } else {
            await pc.addIceCandidate(new RTCIceCandidate(candidate));
          }
        }
      } catch {
        // Ignore transient signaling race
      }
    };

    const handlePeerJoined = (payload: { username: string }) => {
      if (!payload?.username || payload.username === myUsername) return;
      const existing = peersRef.current.get(payload.username);
      if (
        existing &&
        existing.connectionState !== 'failed' &&
        existing.connectionState !== 'closed' &&
        existing.connectionState !== 'disconnected'
      ) {
        return;
      }
      cleanupPeer(payload.username);
      const shouldInitiate = myUsername < payload.username;
      createPeerConnection(payload.username, shouldInitiate);
    };

    const handlePeerReconnect = (payload: { username: string }) => {
      if (!payload?.username || payload.username === myUsername) return;
      cleanupPeer(payload.username);
      const shouldInitiate = myUsername < payload.username;
      createPeerConnection(payload.username, shouldInitiate);
    };

    const handlePeerLeft = (payload: { username: string }) => {
      if (payload?.username) {
        cleanupPeer(payload.username);
      }
    };

    const handleSocketConnect = () => {
      if (micActiveRef.current) {
        socket.emit('voice:mic-state', { active: true });
      }
    };

    socket.on('webrtc:signal', handleSignal);
    socket.on('webrtc:peer-joined', handlePeerJoined);
    socket.on('webrtc:reconnect', handlePeerReconnect);
    socket.on('webrtc:peer-left', handlePeerLeft);
    socket.on('connect', handleSocketConnect);

    return () => {
      socket.off('webrtc:signal', handleSignal);
      socket.off('webrtc:peer-joined', handlePeerJoined);
      socket.off('webrtc:reconnect', handlePeerReconnect);
      socket.off('webrtc:peer-left', handlePeerLeft);
      socket.off('connect', handleSocketConnect);
    };
  }, [socket, myUsername, cleanupPeer, createPeerConnection, flushPendingIce]);

  // Toggle Local Microphone (Mobile Browser & Installed PWA Safe: NO await before getUserMedia!)
  const toggleMic = useCallback(async () => {
    if (!socket || !roomCode) return;

    unlockAudio();

    if (micActive) {
      if (localStreamRef.current) {
        localStreamRef.current.getAudioTracks().forEach((track) => {
          track.enabled = false;
        });
      }
      setMicActive(false);
      setVoiceStatus('idle');
      setVoiceError(null);
      socket.emit('voice:mic-state', { active: false });
      return;
    }

    if (typeof window !== 'undefined' && !window.isSecureContext) {
      const msg = 'المايك يحتاج اتصالاً آمناً (HTTPS) ليعمل على الهاتف أو التطبيق.';
      setVoiceStatus('error');
      setVoiceError(msg);
      onNotify(msg, true);
      return;
    }

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      const msg = 'هذا المتصفح لا يوفّر واجهة المايك هنا. افتح التطبيق من Chrome أو Safari مباشرة.';
      setVoiceStatus('error');
      setVoiceError(msg);
      onNotify(msg, true);
      return;
    }

    setVoiceStatus('requesting');
    setVoiceError(null);

    try {
      let existingTrack = localStreamRef.current?.getAudioTracks()[0];
      if (!localStreamRef.current || !existingTrack || existingTrack.readyState !== 'live') {
        if (localStreamRef.current) {
          localStreamRef.current.getTracks().forEach((t) => t.stop());
          localStreamRef.current = null;
        }

        // CRITICAL: Call getUserMedia IMMEDIATELY inside user gesture turn (before any async permission queries)
        const stream = await acquireMicrophoneStream();
        localStreamRef.current = stream;
        existingTrack = stream.getAudioTracks()[0];

        if (existingTrack) {
          existingTrack.onended = () => {
            setMicActive(false);
            setVoiceStatus('idle');
            socket.emit('voice:mic-state', { active: false });
          };

          for (const [peerUsername, pc] of peersRef.current.entries()) {
            try {
              const transceiver = pc
                .getTransceivers()
                .find((t) => t.receiver.track?.kind === 'audio' || t.sender.track?.kind === 'audio');
              if (transceiver) {
                transceiver.direction = 'sendrecv';
                await transceiver.sender.replaceTrack(existingTrack);
              } else {
                pc.addTrack(existingTrack, stream);
              }
              await sendOfferToPeer(peerUsername, pc, false);
            } catch {
              // Continue remaining peers
            }
          }
        }
      } else {
        localStreamRef.current.getAudioTracks().forEach((track) => {
          track.enabled = true;
        });
      }

      setMicActive(true);
      setVoiceStatus('active');
      setVoiceError(null);
      socket.emit('voice:mic-state', { active: true });
    } catch (err) {
      const name = err instanceof Error ? err.name : '';
      let msg = 'تعذر تشغيل المايك. تأكد من منح إذن الميكروفون للتطبيق في إعدادات الهاتف.';

      if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'SecurityError') {
        let permDenied = false;
        try {
          if (navigator.permissions?.query) {
            const perm = await navigator.permissions.query({ name: 'microphone' as PermissionName });
            permDenied = perm.state === 'denied';
          }
        } catch {
          // ignore on Safari/WebViews
        }
        msg = permDenied
          ? 'إذن المايك مرفوض في إعدادات التطبيق/الهاتف! افتح معلومات التطبيق -> الأذونات -> اسمح بالميكروفون ثم جرب.'
          : 'تم رفض إذن المايك. اضغط سماح (Allow) عند طلب الميكروفون أو فعّله من إعدادات المتصفح/التطبيق.';
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        msg = 'لم يتم العثور على ميكروفون متصل بالجهاز.';
      } else if (name === 'NotReadableError' || name === 'TrackStartError') {
        msg = 'الميكروفون قيد الاستخدام من تطبيق آخر أو مكالمة حالياً.';
      }

      setVoiceStatus('error');
      setVoiceError(msg);
      onNotify(msg, true);
    }
  }, [micActive, onNotify, roomCode, sendOfferToPeer, socket, unlockAudio]);

  const reconnectVoice = useCallback(() => {
    if (!socket || !roomCode || !myUsername) return;
    unlockAudio();
    cleanupAllPeers();
    socket.emit('webrtc:reconnect');
    const others = players.filter((p) => p.username !== myUsername && p.online);
    for (const p of others) {
      createPeerConnection(p.username, myUsername < p.username);
    }
    onNotify('تم تحديث اتصالات الصوت مع اللاعبين.');
  }, [cleanupAllPeers, createPeerConnection, myUsername, onNotify, players, roomCode, socket, unlockAudio]);

  const togglePeerMute = useCallback((peerUsername: string) => {
    setMutedPeers((prev) => {
      const next = new Set(prev);
      if (next.has(peerUsername)) {
        next.delete(peerUsername);
      } else {
        next.add(peerUsername);
      }
      return next;
    });
  }, []);

  const stopMicAndPeers = useCallback(() => {
    cleanupAllPeers();
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }
    setMicActive(false);
    setVoiceStatus('idle');
    setVoiceError(null);
    setNeedsAudioUnlock(false);
    socket?.emit('voice:mic-state', { active: false });
  }, [cleanupAllPeers, socket]);

  return {
    micActive,
    micLevel,
    voiceStatus,
    voiceError,
    mutedPeers,
    needsAudioUnlock,
    connectedPeersCount,
    unlockAudio,
    reconnectVoice,
    toggleMic,
    togglePeerMute,
    stopMicAndPeers,
  };
}
