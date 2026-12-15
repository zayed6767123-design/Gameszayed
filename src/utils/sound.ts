export type SoundKind =
  | 'click'
  | 'cardFlip'
  | 'reveal'
  | 'night'
  | 'day'
  | 'vote'
  | 'accuse'
  | 'clue'
  | 'death'
  | 'join'
  | 'win'
  | 'lose'
  | 'msg'
  | 'error';

let audioCtx: AudioContext | null = null;
let lastClickAt = 0;
let voiceCaptureActive = false;

export function setVoiceCaptureActive(active: boolean): void {
  voiceCaptureActive = active;
}

function isMobileOrPWA(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isMobile =
    /Android|iPad|iPhone|iPod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isStandalone =
    window.matchMedia?.('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return isMobile || Boolean(isStandalone);
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playGameSound(kind: SoundKind, muted: boolean): void {
  if (muted) return;
  // On mobile browsers & installed PWAs, firing WebAudio oscillators during an active WebRTC mic session
  // can switch the OS audio session out of PlayAndRecord / communication mode and mute the mic.
  if (voiceCaptureActive && isMobileOrPWA()) return;

  if (kind === 'click') {
    const nowMs = performance.now();
    if (nowMs - lastClickAt < 45) return;
    lastClickAt = nowMs;
  }

  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  const playTone = (
    freq: number,
    start: number,
    dur: number,
    type: OscillatorType = 'sine',
    vol = 0.08,
    endFreq?: number
  ) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now + start);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + start + dur);
    }
    gain.gain.setValueAtTime(0.0001, now + start);
    gain.gain.exponentialRampToValueAtTime(vol, now + start + Math.min(0.015, dur * 0.3));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + start);
    osc.stop(now + start + dur + 0.02);
  };

  switch (kind) {
    case 'click':
      // Crisp, subtle glass-tactile UI click
      playTone(720, 0, 0.038, 'triangle', 0.055, 420);
      playTone(1380, 0, 0.018, 'sine', 0.025, 980);
      break;

    case 'cardFlip':
      // Sleek mystery card flip shimmer
      playTone(320, 0, 0.14, 'sine', 0.06, 640);
      playTone(587.33, 0.08, 0.2, 'triangle', 0.07, 880);
      break;

    case 'reveal':
      // Dramatic role reveal chord
      playTone(220, 0, 0.36, 'triangle', 0.07);
      playTone(329.63, 0.06, 0.34, 'sine', 0.07);
      playTone(493.88, 0.13, 0.4, 'triangle', 0.09);
      break;

    case 'night':
      // Deep atmospheric nightfall drop
      playTone(196, 0, 0.42, 'sine', 0.09, 130.81);
      playTone(293.66, 0.08, 0.45, 'triangle', 0.05, 196);
      playTone(98, 0.14, 0.55, 'sine', 0.08, 73.42);
      break;

    case 'day':
      // Bright sunrise dawn chime
      playTone(440, 0, 0.16, 'triangle', 0.075);
      playTone(554.37, 0.09, 0.18, 'triangle', 0.08);
      playTone(659.25, 0.18, 0.3, 'sine', 0.09);
      break;

    case 'vote':
      // Decisive gavel lock-in
      playTone(160, 0, 0.09, 'triangle', 0.11, 90);
      playTone(523.25, 0.02, 0.12, 'sine', 0.07);
      break;

    case 'accuse':
      // Suspenseful accusation sting
      playTone(311.13, 0, 0.16, 'sawtooth', 0.04);
      playTone(466.16, 0.04, 0.24, 'triangle', 0.085);
      playTone(233.08, 0.12, 0.32, 'sine', 0.08, 185);
      break;

    case 'clue':
      // Investigative forensic sonar ping
      playTone(880, 0, 0.14, 'sine', 0.07);
      playTone(1174.66, 0.1, 0.28, 'sine', 0.075);
      break;

    case 'death':
      // Dramatic elimination bass impact + dark drop
      playTone(130.81, 0, 0.45, 'sawtooth', 0.05, 55);
      playTone(220, 0.05, 0.38, 'triangle', 0.08, 110);
      playTone(207.65, 0.18, 0.45, 'sine', 0.07, 138.59);
      break;

    case 'join':
      // Friendly room join pop
      playTone(440, 0, 0.09, 'sine', 0.06);
      playTone(659.25, 0.07, 0.14, 'triangle', 0.07);
      break;

    case 'win':
      // Legendary victory fanfare
      playTone(523.25, 0, 0.16, 'triangle', 0.09);
      playTone(659.25, 0.11, 0.16, 'triangle', 0.09);
      playTone(783.99, 0.22, 0.2, 'triangle', 0.1);
      playTone(1046.5, 0.34, 0.48, 'triangle', 0.11);
      playTone(523.25, 0.34, 0.48, 'sine', 0.07);
      break;

    case 'lose':
      // Tense defeat minor descent
      playTone(311.13, 0, 0.22, 'sawtooth', 0.045);
      playTone(277.18, 0.16, 0.24, 'sawtooth', 0.045);
      playTone(220, 0.34, 0.5, 'triangle', 0.075, 146.83);
      break;

    case 'msg':
      // Sleek chat / DM pop
      playTone(698.46, 0, 0.06, 'sine', 0.045);
      playTone(932.33, 0.045, 0.09, 'sine', 0.04);
      break;

    case 'error':
      // Crisp alert double buzz
      playTone(220, 0, 0.09, 'sawtooth', 0.04, 180);
      playTone(185, 0.11, 0.14, 'sawtooth', 0.04, 140);
      break;
  }
}

export async function compressAvatarFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('تعذر قراءة الملف.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('الملف ليس صورة صالحة.'));
      img.onload = () => {
        const maxSide = 256;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('تعذر معالجة الصورة.'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        resolve(dataUrl);
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export function getInitialsAvatar(name: string): string {
  const ch = (name || '؟').trim().charAt(0).toUpperCase();
  return ch || '؟';
}
