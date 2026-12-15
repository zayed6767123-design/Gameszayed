import React, { useState } from 'react';
import {
  Camera,
  DoorOpen,
  Eye,
  EyeOff,
  LogIn,
  MessageCircleQuestion,
  PlusCircle,
  Share2,
  ShieldCheck,
  Skull,
  UserPlus,
} from 'lucide-react';
import { useLang } from '../i18n.tsx';
import { APP_LOGO_SRC, type GameType, type PublicUser } from '../types.ts';
import { compressAvatarFile } from '../utils/sound.ts';

interface AuthViewProps {
  onAuthSuccess: (token: string, user: PublicUser) => void;
  onNotify: (msg: string, isError?: boolean) => void;
}

export function AuthView({ onAuthSuccess, onNotify }: AuthViewProps) {
  const { tr } = useLang();
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [avatar, setAvatar] = useState('');
  const [loading, setLoading] = useState(false);

  const handleAvatarPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressAvatarFile(file);
      setAvatar(compressed);
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : tr('تعذر تحميل الصورة', 'Failed to load image'),
        true
      );
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      onNotify(
        tr('يرجى إدخال اسم المستخدم وكلمة المرور.', 'Please enter username and password.'),
        true
      );
      return;
    }

    setLoading(true);
    try {
      const endpoint = tab === 'login' ? '/api/auth/login' : '/api/auth/register';
      const body =
        tab === 'login'
          ? { username, password }
          : {
              username,
              displayName: displayName.trim() || username.trim(),
              password,
              avatar,
            };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data?.error || tr('حدث خطأ أثناء العملية.', 'Something went wrong.'), true);
        return;
      }
      onNotify(
        tab === 'login'
          ? tr('تم تسجيل الدخول بنجاح!', 'Signed in successfully!')
          : tr('تم إنشاء الحساب بنجاح!', 'Account created successfully!')
      );
      onAuthSuccess(data.token, data.user);
    } catch {
      onNotify(tr('تعذر الاتصال بالخادم.', 'Could not connect to server.'), true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-md flex-col items-center px-4 py-6 sm:py-10">
      <div className="mb-5 flex flex-col items-center text-center">
        <img
          src={APP_LOGO_SRC}
          alt={tr('المُشتبه', 'SUSPECT')}
          referrerPolicy="no-referrer"
          className="mb-3 h-24 w-24 rounded-3xl border-2 border-[#4B3573] object-cover shadow-[0_5px_0_#110D19] sm:h-28 sm:w-28"
        />
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#FAF3E3]">
          {tr('المُشتبه', 'SUSPECT')}
        </h1>
        <p className="mt-1 text-xs font-medium text-[#B8ACCF] sm:text-sm">
          {tr(
            'مافيا وبرا السالفة أونلاين بالصوت والدردشة الفورية',
            'Online Mafia & Imposter with live voice & chat'
          )}
        </p>
      </div>

      <div className="card-board w-full rounded-2xl p-5 sm:p-6">
        <div className="mb-5 grid grid-cols-2 gap-1.5 rounded-xl border-2 border-[#120E1B] bg-[#130C21] p-1">
          <button
            type="button"
            onClick={() => setTab('login')}
            className={`font-display min-h-[44px] rounded-lg text-sm font-extrabold transition ${
              tab === 'login'
                ? 'bg-[#F4A922] text-[#1D1330]'
                : 'text-[#B8ACCF] hover:text-[#FAF3E3]'
            }`}
          >
            {tr('دخول', 'Sign In')}
          </button>
          <button
            type="button"
            onClick={() => setTab('register')}
            className={`font-display min-h-[44px] rounded-lg text-sm font-extrabold transition ${
              tab === 'register'
                ? 'bg-[#F4A922] text-[#1D1330]'
                : 'text-[#B8ACCF] hover:text-[#FAF3E3]'
            }`}
          >
            {tr('حساب جديد', 'Sign Up')}
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {tab === 'register' && (
            <div className="flex flex-col items-center gap-2 pb-1">
              <label className="group flex cursor-pointer flex-col items-center gap-2">
                <div className="relative h-20 w-20 overflow-hidden rounded-2xl border-2 border-[#F4A922] bg-[#130C21]">
                  {avatar ? (
                    <img src={avatar} alt="Avatar" className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-[#B8ACCF]">
                      <Camera className="h-7 w-7" />
                    </div>
                  )}
                </div>
                <span className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#4B3573] bg-[#130C21] px-3.5 py-1 text-xs font-semibold text-[#F4A922] transition group-hover:border-[#F4A922]">
                  <Camera className="h-4 w-4" />
                  <span>{tr('صورة شخصية (اختياري)', 'Profile Photo (optional)')}</span>
                </span>
                <input type="file" accept="image/*" className="hidden" onChange={handleAvatarPick} />
              </label>
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#B8ACCF]">
              {tr('اسم المستخدم (إنجليزي وأرقام)', 'Username (letters & numbers)')}
            </label>
            <input
              type="text"
              dir="ltr"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="player_01"
              autoComplete="username"
              className="min-h-[48px] w-full rounded-xl border-2 border-[#4B3573] bg-[#130C21] px-4 text-left font-latin text-base text-[#FAF3E3] placeholder:text-[#786B92] focus:border-[#F4A922] focus:outline-none"
            />
          </div>

          {tab === 'register' && (
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#B8ACCF]">
                {tr('الاسم الظاهر في اللعب (اختياري)', 'Display Name (optional)')}
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder={tr('اسمك في اللعب', 'Your nickname')}
                className="min-h-[48px] w-full rounded-xl border-2 border-[#4B3573] bg-[#130C21] px-4 text-base text-[#FAF3E3] placeholder:text-[#786B92] focus:border-[#F4A922] focus:outline-none"
              />
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#B8ACCF]">
              {tr('كلمة المرور', 'Password')}
            </label>
            <div className="relative" dir="ltr">
              <input
                type={showPass ? 'text' : 'password'}
                dir="ltr"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••"
                autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
                className="min-h-[48px] w-full rounded-xl border-2 border-[#4B3573] bg-[#130C21] pl-4 pr-12 text-left font-latin text-base text-[#FAF3E3] placeholder:text-[#786B92] focus:border-[#F4A922] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                aria-label={
                  showPass
                    ? tr('إخفاء كلمة المرور', 'Hide password')
                    : tr('إظهار كلمة المرور', 'Show password')
                }
                className="absolute inset-y-0 right-1 flex min-w-[44px] items-center justify-center text-[#F4A922]"
              >
                {showPass ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-gold font-display flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl px-5 text-base font-extrabold disabled:opacity-60"
          >
            {tab === 'login' ? <LogIn className="h-5 w-5" /> : <UserPlus className="h-5 w-5" />}
            <span>
              {loading
                ? tr('جاري التحقق...', 'Checking...')
                : tab === 'login'
                ? tr('دخول للعبة', 'Enter Game')
                : tr('إنشاء الحساب والدخول', 'Create Account')}
            </span>
          </button>
        </form>

        <div className="mt-4 flex items-center justify-center gap-2 border-t border-[#4B3573] pt-3.5 text-xs text-[#B8ACCF]">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[#F4A922]" />
          <span>
            {tr(
              'حساب واحد يفتح المافيا وبرا السالفة والأصدقاء',
              'One account for Mafia, Imposter & Friends'
            )}
          </span>
        </div>
      </div>
    </div>
  );
}

interface HomeViewProps {
  user: PublicUser;
  initialRoomCode?: string;
  onCreateRoom: (gameType: GameType) => void;
  onJoinRoom: (code: string) => void;
  onNotify: (msg: string, isError?: boolean) => void;
  busy: boolean;
}

export function HomeView({
  user,
  initialRoomCode = '',
  onCreateRoom,
  onJoinRoom,
  onNotify,
  busy,
}: HomeViewProps) {
  const { tr } = useLang();
  const [roomCode, setRoomCode] = useState(initialRoomCode);

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomCode.trim()) return;
    onJoinRoom(roomCode.trim().toUpperCase());
  };

  const handleShareApp = async () => {
    const origin =
      typeof window !== 'undefined'
        ? window.location.origin.replace('https://ais-dev-', 'https://ais-pre-')
        : '';
    if (navigator.share) {
      try {
        await navigator.share({
          title: tr('المُشتبه | المافيا وبرا السالفة', 'SUSPECT | Mafia & Imposter'),
          text: tr(
            'انضم معي لنلعب المافيا وبرا السالفة أونلاين بالصوت!',
            'Join me to play Mafia & Imposter online with voice!'
          ),
          url: origin,
        });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(origin);
      onNotify(tr('تم نسخ رابط اللعبة لمشاركته مع أصدقائك!', 'Game link copied to share with friends!'));
    } catch {
      onNotify(origin);
    }
  };

  return (
    <div className="mx-auto w-full max-w-4xl px-3.5 py-4 pb-10 sm:px-6 sm:py-8">
      {/* Header */}
      <div className="mb-5 flex flex-col items-center text-center">
        <img
          src={APP_LOGO_SRC}
          alt={tr('المُشتبه', 'SUSPECT')}
          referrerPolicy="no-referrer"
          className="mb-3 h-20 w-20 rounded-3xl border-2 border-[#4B3573] object-cover shadow-[0_4px_0_#110D19] sm:h-24 sm:w-24"
        />
        <h1 className="font-display text-2xl font-extrabold text-[#FAF3E3] sm:text-3xl">
          {tr('حيّاك،', 'Welcome,')} <span className="text-[#F4A922]">{user.displayName}</span>
        </h1>
        <p className="mt-1 text-xs font-medium text-[#B8ACCF] sm:text-sm">
          {tr('ادخل بكود غرفة أصحابك أو افتح جلسة جديدة الآن', 'Join a friend’s room or host a new match')}
        </p>
      </div>

      {/* Join Existing Room by Code + Share */}
      <div className="card-board mx-auto mb-5 max-w-xl rounded-2xl p-4">
        <form onSubmit={handleJoin} className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <input
            type="text"
            dir="ltr"
            maxLength={8}
            value={roomCode}
            onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
            placeholder={tr('كود الغرفة (مثال A7K2P)', 'Room code (e.g. A7K2P)')}
            className="min-h-[48px] flex-1 rounded-xl border-2 border-[#4B3573] bg-[#130C21] px-4 text-center font-latin text-lg font-extrabold tracking-[0.18em] text-[#F4A922] uppercase placeholder:text-xs placeholder:font-semibold placeholder:tracking-normal placeholder:text-[#786B92] focus:border-[#F4A922] focus:outline-none"
          />
          <div className="grid grid-cols-2 gap-2 sm:flex">
            <button
              type="submit"
              disabled={busy || !roomCode.trim()}
              className="btn-gold font-display flex min-h-[48px] items-center justify-center gap-2 rounded-xl px-5 text-sm font-extrabold disabled:opacity-45"
            >
              <DoorOpen className="h-5 w-5" />
              <span>{tr('دخول', 'Join')}</span>
            </button>
            <button
              type="button"
              onClick={() => void handleShareApp()}
              title={tr('مشاركة رابط اللعبة مع أصدقائك', 'Share game link with friends')}
              aria-label={tr('مشاركة رابط اللعبة', 'Share game link')}
              className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border-2 border-[#4B3573] bg-[#130C21] px-4 text-xs font-bold text-[#FAF3E3] transition hover:border-[#F4A922] hover:text-[#F4A922]"
            >
              <Share2 className="h-4 w-4 text-[#F4A922]" />
              <span>{tr('شير', 'Share')}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Two Tactile Game Mode Cards */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* Game 1: Mafia */}
        <div className="card-cream flex flex-col justify-between rounded-2xl p-5">
          <div>
            <div className="mb-3 flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 border-[#120E1B] bg-[#F4A922] text-[#1D1330]">
                <Skull className="h-6 w-6" />
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-xl font-extrabold text-[#1D1330]">
                  {tr('المافيا', 'Mafia')}
                </h2>
                <div className="text-xs font-bold text-[#5C4E73]">
                  {tr('تحقيق واستنتاج · 4–14 لاعب', 'Social Deduction · 4–14 players')}
                </div>
              </div>
            </div>

            <p className="text-xs leading-relaxed font-medium text-[#3A314D] sm:text-sm">
              {tr(
                'مافيا، طبيب، محقق، ومواطنون — أدلة جنائية قابلة للتعديل، رصد سلوك اللاعبين، ونظام توجيه الشك.',
                'Mafia, Doctor, Detective & Citizens — customizable forensic clues, player behavior tracking, and accusation board.'
              )}
            </p>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={() => onCreateRoom('mafia')}
            className="btn-gold font-display mt-5 flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-extrabold disabled:opacity-60"
          >
            <PlusCircle className="h-5 w-5" />
            <span>{tr('إنشاء غرفة مافيا', 'Create Mafia Room')}</span>
          </button>
        </div>

        {/* Game 2: Barra Al-Salfa / Imposter */}
        <div className="card-cream flex flex-col justify-between rounded-2xl p-5">
          <div>
            <div className="mb-3 flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 border-[#120E1B] bg-[#E84855] text-[#FFF7E6]">
                <MessageCircleQuestion className="h-6 w-6" />
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-xl font-extrabold text-[#1D1330]">
                  {tr('برا السالفة', 'Imposter')}
                </h2>
                <div className="text-xs font-bold text-[#931D27]">
                  {tr('أسئلة وأجوبة بالدور · 3–12 لاعب', 'Turn-by-Turn Q&A · 3–12 players')}
                </div>
              </div>
            </div>

            <p className="text-xs leading-relaxed font-medium text-[#3A314D] sm:text-sm">
              {tr(
                'الكل يعرف اسم الشيء السري ما عدا واحد! بعد كشف الأدوار تختار اللعبة مين يسأل مين بالأسئلة الجاهزة أو المايك، وبعدها تصويت مباشر ولستة النقاط.',
                'Everyone knows the secret item except one! After role reveal, the game pairs who asks whom, then straight to voting and the leaderboard.'
              )}
            </p>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={() => onCreateRoom('imposter')}
            className="btn-crimson font-display mt-5 flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-extrabold disabled:opacity-60"
          >
            <PlusCircle className="h-5 w-5" />
            <span>{tr('إنشاء غرفة برا السالفة', 'Create Imposter Room')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
