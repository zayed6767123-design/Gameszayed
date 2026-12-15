import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  ArrowLeft,
  Camera,
  Check,
  Copy,
  Instagram,
  LogOut,
  MessageCircle,
  MessageSquare,
  Phone,
  QrCode,
  Search,
  Send,
  Share2,
  Skull,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useLang } from '../i18n.tsx';
import {
  APP_LOGO_SRC,
  type ChatMessage,
  type DirectMessage,
  type PublicUser,
  type SearchUserItem,
} from '../types.ts';
import { compressAvatarFile, getInitialsAvatar } from '../utils/sound.ts';

interface ModalShellProps {
  title: string;
  subtitle?: string;
  maxWidthClass?: string;
  onClose: () => void;
  children: React.ReactNode;
}

function ModalShell({
  title,
  subtitle,
  maxWidthClass = 'max-w-lg',
  onClose,
  children,
}: ModalShellProps) {
  const { tr } = useLang();

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#0F0B17]/85 p-0 sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`card-board pb-safe flex max-h-[88dvh] w-full ${maxWidthClass} flex-col overflow-hidden rounded-t-3xl sm:rounded-2xl`}
      >
        <div className="mx-auto mt-2.5 h-1.5 w-10 shrink-0 rounded-full bg-[#4B3573] sm:hidden" />

        <div className="flex shrink-0 items-center justify-between gap-3 border-b-2 border-[#4B3573] bg-[#130C21] px-4 py-3.5 sm:px-5">
          <div className="min-w-0">
            <h2 className="font-display truncate text-base font-extrabold text-[#F4A922] sm:text-lg">
              {title}
            </h2>
            {subtitle && (
              <p className="truncate text-xs font-medium text-[#B8ACCF]">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={tr('إغلاق', 'Close')}
            className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-[#4B3573] bg-[#2A1C45] text-[#FAF3E3] transition hover:border-[#F4A922]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5">{children}</div>
      </div>
    </div>
  );
}

// -------------------------
// 1. Developer Contact Modal
// -------------------------
export function AboutModal({
  onClose,
  onNotify,
}: {
  onClose: () => void;
  onNotify: (msg: string, isError?: boolean) => void;
}) {
  const { tr } = useLang();

  const copyPhone = async () => {
    try {
      await navigator.clipboard.writeText('0787729335');
      onNotify(tr('تم نسخ رقم الهاتف: 0787729335', 'Phone number copied: 0787729335'));
    } catch {
      onNotify('0787729335');
    }
  };

  return (
    <ModalShell
      title={tr('تواصل مع المطور', 'Contact Developer')}
      subtitle={tr('المُشتبه · المافيا وبرا السالفة', 'SUSPECT · Mafia & Imposter')}
      maxWidthClass="max-w-md"
      onClose={onClose}
    >
      <div className="space-y-4">
        <div className="flex items-center gap-3 rounded-2xl border border-[#4B3573] bg-[#130C21] p-3.5">
          <img
            src={APP_LOGO_SRC}
            alt={tr('المُشتبه', 'SUSPECT')}
            referrerPolicy="no-referrer"
            className="h-14 w-14 shrink-0 rounded-2xl border-2 border-[#4B3573] object-cover"
          />
          <div className="min-w-0">
            <div className="font-display text-base font-extrabold text-[#FAF3E3]">
              {tr('تطوير وتصميم: زايد', 'Developed & Designed by: Zayed')}
            </div>
            <p className="mt-0.5 text-xs leading-relaxed text-[#B8ACCF]">
              {tr(
                'للاقتراحات أو الإبلاغ عن أي مشكلة في اللعب أو الصوت، تواصل مباشرة عبر الروابط التالية:',
                'For suggestions or reporting bugs, reach out directly below:'
              )}
            </p>
          </div>
        </div>

        <div className="space-y-2.5">
          <a
            href="https://instagram.com/z32yd"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-gold flex min-h-[48px] w-full items-center justify-between rounded-xl px-4 text-sm font-extrabold"
          >
            <span className="flex items-center gap-2.5">
              <Instagram className="h-5 w-5" />
              <span>{tr('حساب إنستغرام', 'Instagram')}</span>
            </span>
            <span className="font-latin" dir="ltr">
              @z32yd
            </span>
          </a>

          <button
            type="button"
            onClick={copyPhone}
            className="flex min-h-[48px] w-full items-center justify-between rounded-xl border-2 border-[#4B3573] bg-[#130C21] px-4 text-sm font-bold text-[#FAF3E3] transition hover:border-[#F4A922]"
          >
            <span className="flex items-center gap-2.5">
              <Phone className="h-4 w-4 text-[#F4A922]" />
              <span>{tr('نسخ رقم الهاتف', 'Copy Phone Number')}</span>
            </span>
            <span className="font-latin font-extrabold text-[#F4A922]" dir="ltr">
              0787729335
            </span>
          </button>

          <a
            href="https://wa.me/962787729335"
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border-2 border-[#4B3573] bg-[#130C21] px-4 text-sm font-bold text-[#FAF3E3] transition hover:border-[#F4A922]"
          >
            <MessageCircle className="h-4 w-4 text-[#F4A922]" />
            <span>{tr('مراسلة عبر واتساب', 'Chat on WhatsApp')}</span>
          </a>
        </div>
      </div>
    </ModalShell>
  );
}

// -------------------------
// 2. Game Rules Modal
// -------------------------
export function RulesModal({ onClose }: { onClose: () => void }) {
  const { tr } = useLang();
  const [tab, setTab] = useState<'imposter' | 'mafia'>('imposter');

  return (
    <ModalShell
      title={tr('قوانين الألعاب', 'Game Rules')}
      subtitle={tr('شرح سريع وواضح قبل ما تبدأ', 'Quick guide before you play')}
      maxWidthClass="max-w-lg"
      onClose={onClose}
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-1.5 rounded-xl border-2 border-[#4B3573] bg-[#130C21] p-1">
          <button
            type="button"
            onClick={() => setTab('imposter')}
            className={`font-display min-h-[44px] rounded-lg text-sm font-extrabold transition ${
              tab === 'imposter' ? 'bg-[#E84855] text-[#FFF7E6]' : 'text-[#B8ACCF]'
            }`}
          >
            {tr('برا السالفة', 'Imposter')}
          </button>
          <button
            type="button"
            onClick={() => setTab('mafia')}
            className={`font-display min-h-[44px] rounded-lg text-sm font-extrabold transition ${
              tab === 'mafia' ? 'bg-[#F4A922] text-[#1D1330]' : 'text-[#B8ACCF]'
            }`}
          >
            {tr('المافيا', 'Mafia')}
          </button>
        </div>

        {tab === 'imposter' ? (
          <div className="space-y-2.5 text-sm leading-relaxed text-[#FAF3E3]">
            <div className="rounded-xl border border-[#4B3573] bg-[#130C21] p-3.5">
              <div className="font-display font-extrabold text-[#F4A922]">
                {tr('1. كشف البطاقة', '1. Card Reveal')}
              </div>
              <p className="mt-1 text-xs text-[#B8ACCF] sm:text-sm">
                {tr(
                  'الكل يشوف نفس الفئة واسم الشيء السري ما عدا «برا السالفة» — يعرف الفئة فقط ولا يعرف الكلمة!',
                  'Everyone sees the category and secret item except the Imposter, who only sees the category.'
                )}
              </p>
            </div>

            <div className="rounded-xl border border-[#4B3573] bg-[#130C21] p-3.5">
              <div className="font-display font-extrabold text-[#F4A922]">
                {tr('2. أسئلة موجهة من اللعبة', '2. Game-Guided Q&A')}
              </div>
              <p className="mt-1 text-xs text-[#B8ACCF] sm:text-sm">
                {tr(
                  'بس الكل يضغط جاهز، اللعبة نفسها تختار كل دور مين يسأل مين وتقترح أسئلة ذكية (أو تسألون بالمايك) بدون أي تعقيد.',
                  'Once everyone is ready, the game assigns who asks whom each turn with suggested questions (or voice mic).'
                )}
              </p>
            </div>

            <div className="rounded-xl border border-[#4B3573] bg-[#130C21] p-3.5">
              <div className="font-display font-extrabold text-[#F4A922]">
                {tr('3. التصويت ولستة النقاط', '3. Voting & Leaderboard')}
              </div>
              <p className="mt-1 text-xs text-[#B8ACCF] sm:text-sm">
                {tr(
                  'مباشرة بعد الأسئلة يبدأ التصويت على برا السالفة! إذا طلع التصويت الأكثر عليه عنده فرصة أخيرة يخمن الكلمة، وكل جولة تزيد نقاطكم في لستة الترتيب.',
                  'Right after Q&A, vote on the Imposter! Most-voted Imposter gets one guess, and points accumulate on the leaderboard.'
                )}
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-2.5 text-sm leading-relaxed text-[#FAF3E3]">
            <div className="rounded-xl border border-[#4B3573] bg-[#130C21] p-3.5">
              <div className="font-display font-extrabold text-[#F4A922]">
                {tr('المافيا والمدينة (4–14 لاعب)', 'Mafia & Town (4–14 players)')}
              </div>
              <p className="mt-1 text-xs text-[#B8ACCF] sm:text-sm">
                {tr(
                  'تبدأ اللعبة بكشف الأدوار (مافيا، طبيب، محقق، مواطنون). في الليل تختار المافيا ضحية، الطبيب يحمي لاعباً، والمحقق يفحص هوية لاعب واحد.',
                  'Roles are dealt secretly. At night Mafia picks a target, Doctor protects someone, and Detective checks one identity.'
                )}
              </p>
            </div>

            <div className="rounded-xl border border-[#4B3573] bg-[#130C21] p-3.5">
              <div className="font-display font-extrabold text-[#F4A922]">
                {tr('الأدلة الجنائية + زر «شك فيه»', 'Forensic Clues & Accuse System')}
              </div>
              <p className="mt-1 text-xs text-[#B8ACCF] sm:text-sm">
                {tr(
                  'كل صباح يظهر دليل جنائي صادق (يمكن للمضيف تعديله أو إضافة دليل مخصص)، وتراقب سلوك اللاعبين بالمايك والشات والتصويت وتوجه الشك قبل التصويت العام.',
                  'Each dawn reveals truthful clues (host can edit/add), alongside player behavior tracking and public accusations before voting.'
                )}
              </p>
            </div>
          </div>
        )}
      </div>
    </ModalShell>
  );
}

// -------------------------
// 3. Share QR Modal
// -------------------------
export function QrShareModal({
  roomCode,
  onClose,
  onNotify,
}: {
  roomCode: string | null;
  onClose: () => void;
  onNotify: (msg: string, isError?: boolean) => void;
}) {
  const { tr } = useLang();
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);

  const shareUrl =
    typeof window !== 'undefined'
      ? roomCode
        ? `${window.location.origin.replace('https://ais-dev-', 'https://ais-pre-')}/?room=${encodeURIComponent(roomCode)}`
        : window.location.origin.replace('https://ais-dev-', 'https://ais-pre-')
      : '';

  useEffect(() => {
    if (!shareUrl) return;
    QRCode.toDataURL(shareUrl, {
      width: 220,
      margin: 2,
      color: { dark: '#1D1330', light: '#FFF7E6' },
    })
      .then(setQrDataUrl)
      .catch(() => {});
  }, [shareUrl]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      onNotify(tr('تم نسخ الرابط!', 'Link copied!'));
      setTimeout(() => setCopied(false), 2000);
    } catch {
      onNotify(shareUrl);
    }
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: tr('المُشتبه | المافيا وبرا السالفة', 'SUSPECT | Mafia & Imposter'),
          text: roomCode
            ? tr(`انضم لغرفتي الآن بكود: ${roomCode}`, `Join my room with code: ${roomCode}`)
            : tr('العب معي المافيا وبرا السالفة أونلاين!', 'Play Mafia & Imposter online with me!'),
          url: shareUrl,
        });
        return;
      } catch {
        // fallback to copy
      }
    }
    await handleCopy();
  };

  return (
    <ModalShell
      title={roomCode ? tr(`دعوة للغرفة ${roomCode}`, `Invite to Room ${roomCode}`) : tr('مشاركة اللعبة', 'Share Game')}
      subtitle={tr('امسح الكود بكاميرا الجوال للدخول مباشرة', 'Scan QR with phone camera to join')}
      maxWidthClass="max-w-sm"
      onClose={onClose}
    >
      <div className="space-y-4 text-center">
        <div className="mx-auto inline-flex items-center justify-center rounded-2xl border-2 border-[#130C21] bg-[#FFF7E6] p-3">
          {qrDataUrl ? (
            <img src={qrDataUrl} alt="QR Code" className="h-44 w-44 rounded-lg" />
          ) : (
            <div className="flex h-44 w-44 items-center justify-center text-[#5C4E73]">
              <QrCode className="h-12 w-12" />
            </div>
          )}
        </div>

        <div dir="ltr" className="truncate rounded-xl border border-[#4B3573] bg-[#130C21] px-3 py-2 font-latin text-xs text-[#B8ACCF]">
          {shareUrl}
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="flex min-h-[46px] items-center justify-center gap-2 rounded-xl border-2 border-[#4B3573] bg-[#130C21] text-xs font-bold text-[#FAF3E3] hover:border-[#F4A922]"
          >
            {copied ? <Check className="h-4 w-4 text-[#F4A922]" /> : <Copy className="h-4 w-4 text-[#F4A922]" />}
            <span>{copied ? tr('تم النسخ', 'Copied') : tr('نسخ الرابط', 'Copy Link')}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleNativeShare()}
            className="btn-gold font-display flex min-h-[46px] items-center justify-center gap-2 rounded-xl text-xs font-extrabold"
          >
            <Share2 className="h-4 w-4" />
            <span>{tr('مشاركة', 'Share')}</span>
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

// -------------------------
// 4. Account Settings Modal (opened via user profile button in TopBar)
// -------------------------
export function SettingsModal({
  user,
  token,
  onUpdateUser,
  onLogout,
  onClose,
  onNotify,
}: {
  user: PublicUser;
  token: string;
  onUpdateUser: (u: PublicUser, newToken?: string) => void;
  onLogout: () => void;
  onClose: () => void;
  onNotify: (msg: string, isError?: boolean) => void;
}) {
  const { tr } = useLang();
  const [displayName, setDisplayName] = useState(user.displayName);
  const [newUsername, setNewUsername] = useState(user.username);
  const [saving, setSaving] = useState(false);

  const daysRemaining = (() => {
    if (!user.lastUsernameChange) return 0;
    const diff = 1000 * 60 * 60 * 24 * 30 - (Date.now() - user.lastUsernameChange);
    return diff > 0 ? Math.ceil(diff / (1000 * 60 * 60 * 24)) : 0;
  })();

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSaving(true);
    try {
      const avatar = await compressAvatarFile(file);
      const res = await fetch('/api/profile/avatar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ avatar }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data?.error || tr('فشل تحديث الصورة.', 'Failed to update avatar.'), true);
        return;
      }
      onUpdateUser(data.user);
      onNotify(tr('تم تحديث صورتك الشخصية!', 'Profile photo updated!'));
    } catch (err) {
      onNotify(err instanceof Error ? err.message : tr('فشل تحميل الصورة.', 'Failed to load image.'), true);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveDisplayName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) return;
    setSaving(true);
    try {
      const res = await fetch('/api/profile/display-name', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ displayName: displayName.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data?.error || tr('تعذر حفظ الاسم.', 'Could not update display name.'), true);
        return;
      }
      onUpdateUser(data.user);
      onNotify(tr('تم تحديث الاسم الظاهر!', 'Display name updated!'));
    } finally {
      setSaving(false);
    }
  };

  const handleSaveUsername = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUsername.trim() || newUsername.trim().toLowerCase() === user.username) return;
    setSaving(true);
    try {
      const res = await fetch('/api/profile/username', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ newUsername: newUsername.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data?.error || tr('تعذر تغيير اسم المستخدم.', 'Could not change username.'), true);
        return;
      }
      onUpdateUser(data.user, data.token);
      onNotify(tr('تم تغيير اسم المستخدم بنجاح!', 'Username updated!'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell
      title={tr('إعدادات الحساب', 'Account Settings')}
      subtitle={`@${user.username}`}
      maxWidthClass="max-w-md"
      onClose={onClose}
    >
      <div className="space-y-5">
        {/* Avatar Section */}
        <div className="flex items-center gap-4 rounded-2xl border border-[#4B3573] bg-[#130C21] p-3.5">
          <div className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl border-2 border-[#F4A922] bg-[#2A1C45]">
            {user.avatar ? (
              <img src={user.avatar} alt={user.displayName} className="h-full w-full object-cover" />
            ) : (
              <div className="font-display flex h-full w-full items-center justify-center bg-[#F4A922] text-xl font-extrabold text-[#1D1330]">
                {getInitialsAvatar(user.displayName)}
              </div>
            )}
          </div>
          <label className="btn-gold inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl px-4 text-xs font-extrabold">
            <Camera className="h-4 w-4" />
            <span>{tr('تغيير الصورة الشخصية', 'Change Photo')}</span>
            <input type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} />
          </label>
        </div>

        {/* Display Name Form */}
        <form onSubmit={handleSaveDisplayName} className="space-y-2">
          <label className="block text-xs font-bold text-[#F4A922]">
            {tr('الاسم الظاهر في اللعب', 'Display Name')}
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="min-h-[46px] flex-1 rounded-xl border-2 border-[#4B3573] bg-[#130C21] px-3.5 text-base text-[#FAF3E3] focus:border-[#F4A922] focus:outline-none"
            />
            <button
              type="submit"
              disabled={saving}
              className="btn-gold font-display min-h-[46px] rounded-xl px-4 text-xs font-extrabold disabled:opacity-50"
            >
              {tr('حفظ', 'Save')}
            </button>
          </div>
        </form>

        {/* Username Form */}
        <form onSubmit={handleSaveUsername} className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <label className="font-bold text-[#F4A922]">{tr('اسم المستخدم (المعرّف)', 'Username')}</label>
            <span className="text-[#B8ACCF]">
              {daysRemaining > 0
                ? tr(`متاح بعد ${daysRemaining} يوم`, `Available in ${daysRemaining}d`)
                : tr('متاح للتغيير', 'Available')}
            </span>
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              dir="ltr"
              value={newUsername}
              disabled={daysRemaining > 0}
              onChange={(e) => setNewUsername(e.target.value)}
              className="min-h-[46px] flex-1 rounded-xl border-2 border-[#4B3573] bg-[#130C21] px-3.5 text-start font-latin text-base text-[#FAF3E3] focus:border-[#F4A922] focus:outline-none disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={saving || daysRemaining > 0}
              className="min-h-[46px] rounded-xl border-2 border-[#4B3573] bg-[#130C21] px-4 text-xs font-extrabold text-[#FAF3E3] hover:border-[#F4A922] disabled:opacity-45"
            >
              {tr('تغيير', 'Change')}
            </button>
          </div>
        </form>

        <div className="border-t border-[#4B3573] pt-3">
          <button
            type="button"
            onClick={onLogout}
            className="btn-crimson font-display flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl text-sm font-extrabold"
          >
            <LogOut className="h-4 w-4" />
            <span>{tr('تسجيل الخروج', 'Sign Out')}</span>
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

// -------------------------
// 5. Friends Modal
// -------------------------
export function FriendsModal({
  token,
  onOpenDMWith,
  onFriendsChanged,
  onClose,
  onNotify,
}: {
  token: string;
  onOpenDMWith: (peer: { username: string; displayName: string; avatar: string }) => void;
  onFriendsChanged: () => void;
  onClose: () => void;
  onNotify: (msg: string, isError?: boolean) => void;
}) {
  const { tr } = useLang();
  const [friends, setFriends] = useState<SearchUserItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadFriends = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/friends', { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      if (res.ok && Array.isArray(data.friends)) {
        setFriends(data.friends);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadFriends();
  }, [token]);

  const removeFriend = async (username: string) => {
    const res = await fetch('/api/friends/remove', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ username }),
    });
    if (res.ok) {
      setFriends((prev) => prev.filter((f) => f.username !== username));
      onFriendsChanged();
      onNotify(tr('تمت إزالة الصديق من القائمة.', 'Removed from friends list.'));
    }
  };

  return (
    <ModalShell
      title={tr('قائمة الأصدقاء', 'Friends List')}
      subtitle={tr('راسل أصدقاءك مباشرة في الخاص', 'Message your friends directly')}
      maxWidthClass="max-w-md"
      onClose={onClose}
    >
      {loading ? (
        <div className="py-10 text-center text-sm font-bold text-[#B8ACCF]">
          {tr('جاري التحميل...', 'Loading...')}
        </div>
      ) : friends.length === 0 ? (
        <div className="rounded-2xl border border-[#4B3573] bg-[#130C21] p-6 text-center">
          <Users className="mx-auto mb-2 h-9 w-9 text-[#F4A922]" />
          <p className="text-sm font-bold text-[#FAF3E3]">
            {tr('لا يوجد أصدقاء مضافون بعد', 'No friends added yet')}
          </p>
          <p className="mt-1 text-xs text-[#B8ACCF]">
            {tr('افتح «بحث عن لاعبين» من القائمة لإضافة أصحابك.', 'Open "Find Players" from the menu to add friends.')}
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {friends.map((f) => (
            <div
              key={f.username}
              className="flex items-center justify-between gap-2 rounded-2xl border border-[#4B3573] bg-[#130C21] p-3"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                {f.avatar ? (
                  <img
                    src={f.avatar}
                    alt={f.displayName}
                    referrerPolicy="no-referrer"
                    className="h-10 w-10 shrink-0 rounded-xl border border-[#F4A922] object-cover"
                  />
                ) : (
                  <div className="font-display flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#2A1C45] text-sm font-extrabold text-[#F4A922]">
                    {getInitialsAvatar(f.displayName)}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold text-[#FAF3E3]">{f.displayName}</div>
                  <div className="font-latin flex items-center gap-1.5 text-xs text-[#B8ACCF]">
                    <span>@{f.username}</span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <span
                        className={`inline-block h-2 w-2 rounded-full ${
                          f.online ? 'bg-emerald-400' : 'bg-[#786B92]'
                        }`}
                      />
                      <span className={f.online ? 'font-bold text-emerald-300' : 'text-[#B8ACCF]'}>
                        {f.online ? tr('متصل', 'Online') : tr('غير متصل', 'Offline')}
                      </span>
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenDMWith({ username: f.username, displayName: f.displayName, avatar: f.avatar });
                  }}
                  aria-label={tr('رسالة خاصة', 'Message')}
                  className="btn-gold flex min-h-[42px] items-center gap-1.5 rounded-xl px-3 text-xs font-extrabold"
                >
                  <MessageSquare className="h-4 w-4" />
                  <span>{tr('رسالة', 'Chat')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void removeFriend(f.username)}
                  aria-label={tr('حذف صديق', 'Remove friend')}
                  className="flex min-h-[42px] min-w-[42px] items-center justify-center rounded-xl border border-[#4B3573] bg-[#2A1C45] text-[#B8ACCF] hover:border-[#E84855] hover:text-[#FFD4D8]"
                >
                  <UserMinus className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </ModalShell>
  );
}

// -------------------------
// 6. Search Players Modal
// -------------------------
export function SearchUsersModal({
  token,
  onOpenDMWith,
  onFriendsChanged,
  onClose,
  onNotify,
}: {
  token: string;
  onOpenDMWith: (peer: { username: string; displayName: string; avatar: string }) => void;
  onFriendsChanged: () => void;
  onClose: () => void;
  onNotify: (msg: string, isError?: boolean) => void;
}) {
  const { tr } = useLang();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchUserItem[]>([]);
  const [loading, setLoading] = useState(false);

  const runSearch = async (q: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/users/search?q=${encodeURIComponent(q)}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.users)) {
        setResults(data.users);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const id = setTimeout(() => void runSearch(query), 200);
    return () => clearTimeout(id);
  }, [query, token]);

  const addFriend = async (username: string) => {
    try {
      const res = await fetch('/api/friends/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ username }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok) {
        setResults((prev) => prev.map((u) => (u.username === username ? { ...u, isFriend: true } : u)));
        onFriendsChanged();
        onNotify(tr('تمت إضافة الصديق بنجاح!', 'Friend added!'));
      } else {
        onNotify(data?.error || tr('تعذر إضافة الصديق.', 'Failed to add friend.'), true);
      }
    } catch {
      onNotify(tr('تعذر الاتصال بالخادم.', 'Could not connect to server.'), true);
    }
  };

  return (
    <ModalShell
      title={tr('بحث عن لاعبين', 'Find Players')}
      subtitle={tr('ابحث بالاسم أو اسم المستخدم', 'Search by nickname or username')}
      maxWidthClass="max-w-md"
      onClose={onClose}
    >
      <div className="space-y-3.5">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 start-3.5 h-4 w-4 -translate-y-1/2 text-[#F4A922]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={tr('اكتب اسم اللاعب...', 'Type player name...')}
            className="min-h-[46px] w-full rounded-xl border-2 border-[#4B3573] bg-[#130C21] pe-4 ps-10 text-base text-[#FAF3E3] placeholder:text-[#786B92] focus:border-[#F4A922] focus:outline-none"
          />
        </div>

        {loading ? (
          <div className="py-8 text-center text-sm font-bold text-[#B8ACCF]">
            {tr('جاري البحث...', 'Searching...')}
          </div>
        ) : results.length === 0 ? (
          <div className="py-8 text-center text-sm text-[#B8ACCF]">
            {tr('لا توجد نتائج مطابقة.', 'No matching players found.')}
          </div>
        ) : (
          <div className="space-y-2">
            {results.map((u) => (
              <div
                key={u.username}
                className="flex items-center justify-between gap-2 rounded-2xl border border-[#4B3573] bg-[#130C21] p-3"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  {u.avatar ? (
                    <img
                      src={u.avatar}
                      alt={u.displayName}
                      referrerPolicy="no-referrer"
                      className="h-10 w-10 shrink-0 rounded-xl border border-[#F4A922] object-cover"
                    />
                  ) : (
                    <div className="font-display flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#2A1C45] text-sm font-extrabold text-[#F4A922]">
                      {getInitialsAvatar(u.displayName)}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="truncate text-sm font-bold text-[#FAF3E3]">{u.displayName}</div>
                    <div className="font-latin flex items-center gap-1.5 text-xs text-[#B8ACCF]">
                      <span>@{u.username}</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <span
                          className={`inline-block h-2 w-2 rounded-full ${
                            u.online ? 'bg-emerald-400' : 'bg-[#786B92]'
                          }`}
                        />
                        <span className={u.online ? 'font-bold text-emerald-300' : 'text-[#B8ACCF]'}>
                          {u.online ? tr('متصل', 'Online') : tr('غير متصل', 'Offline')}
                        </span>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenDMWith({ username: u.username, displayName: u.displayName, avatar: u.avatar });
                    }}
                    aria-label={tr('مراسلة', 'Message')}
                    className="flex min-h-[42px] min-w-[42px] items-center justify-center rounded-xl border border-[#4B3573] bg-[#2A1C45] text-[#F4A922] hover:border-[#F4A922]"
                  >
                    <MessageSquare className="h-4 w-4" />
                  </button>
                  {!u.isFriend ? (
                    <button
                      type="button"
                      onClick={() => void addFriend(u.username)}
                      className="btn-gold flex min-h-[42px] items-center gap-1 rounded-xl px-3 text-xs font-extrabold"
                    >
                      <UserPlus className="h-4 w-4" />
                      <span>{tr('إضافة', 'Add')}</span>
                    </button>
                  ) : (
                    <span className="px-2 text-xs font-bold text-[#F4A922]">{tr('صديق ✓', 'Friend ✓')}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </ModalShell>
  );
}

// -------------------------
// 7. Secret Mafia Chat Modal
// -------------------------
export function MafiaChatModal({
  messages,
  myUsername,
  onSend,
  onClose,
}: {
  messages: ChatMessage[];
  myUsername: string;
  onSend: (text: string) => void;
  onClose: () => void;
}) {
  const { tr } = useLang();
  const [text, setText] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    onSend(text.trim());
    setText('');
  };

  return (
    <ModalShell
      title={tr('القناة السرية للمافيا', 'Secret Mafia Channel')}
      subtitle={tr('تواصل سري مع فريق المافيا فقط', 'Only visible to Mafia teammates')}
      maxWidthClass="max-w-md"
      onClose={onClose}
    >
      <div className="flex h-[52dvh] flex-col">
        <div className="mb-3 flex-1 space-y-2 overflow-y-auto rounded-2xl border border-[#4B3573] bg-[#130C21] p-3">
          {messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center text-xs text-[#B8ACCF]">
              <Skull className="mb-2 h-8 w-8 text-[#E84855]" />
              <span>{tr('نسّقوا هنا لاختيار الضحية دون علم المدينة...', 'Coordinate secretly with your Mafia team...')}</span>
            </div>
          ) : (
            messages.map((m) => {
              const mine = m.senderUsername === myUsername;
              return (
                <div key={m.id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm ${
                      mine
                        ? 'bg-[#E84855] font-medium text-[#FFF7E6]'
                        : 'border border-[#4B3573] bg-[#2A1C45] text-[#FAF3E3]'
                    }`}
                  >
                    <div className="mb-0.5 text-[11px] font-bold opacity-85">
                      {mine ? tr('أنت', 'You') : m.senderName}
                    </div>
                    <div className="break-words">{m.text}</div>
                  </div>
                </div>
              );
            })
          )}
          <div ref={endRef} />
        </div>

        <form onSubmit={handleSubmit} className="flex gap-2">
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={tr('رسالة سرية لفريق المافيا...', 'Secret Mafia message...')}
            className="min-h-[46px] flex-1 rounded-xl border-2 border-[#4B3573] bg-[#130C21] px-3.5 text-base text-[#FAF3E3] placeholder:text-[#786B92] focus:border-[#E84855] focus:outline-none"
          />
          <button
            type="submit"
            aria-label={tr('إرسال', 'Send')}
            className="btn-crimson flex min-h-[46px] min-w-[46px] items-center justify-center rounded-xl"
          >
            <Send className="h-4 w-4 rtl:rotate-180" />
          </button>
        </form>
      </div>
    </ModalShell>
  );
}

// -------------------------
// 8. Direct Messages Drawer (100% Logical RTL/LTR End Slide-Over)
// -------------------------
export function DMDrawer({
  open,
  token,
  myUsername,
  selectedPeer,
  onSelectPeer,
  messagesByPeer,
  onLoadedThread,
  onSendDM,
  onClose,
}: {
  open: boolean;
  token: string;
  myUsername: string;
  selectedPeer: { username: string; displayName: string; avatar: string } | null;
  onSelectPeer: (peer: { username: string; displayName: string; avatar: string } | null) => void;
  messagesByPeer: Record<string, DirectMessage[]>;
  onLoadedThread: (peerUsername: string, msgs: DirectMessage[]) => void;
  onSendDM: (to: string, text: string) => void;
  onClose: () => void;
}) {
  const { tr } = useLang();
  const [friends, setFriends] = useState<SearchUserItem[]>([]);
  const [text, setText] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    fetch('/api/friends', { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.friends) setFriends(d.friends);
      })
      .catch(() => {});
  }, [open, token]);

  useEffect(() => {
    if (!open || !selectedPeer) return;
    fetch(`/api/dm/${encodeURIComponent(selectedPeer.username)}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.messages) onLoadedThread(selectedPeer.username, d.messages);
      })
      .catch(() => {});
  }, [open, selectedPeer?.username, token]);

  const activeMsgs = selectedPeer ? messagesByPeer[selectedPeer.username] || [] : [];

  useEffect(() => {
    if (open && selectedPeer) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [open, selectedPeer, activeMsgs.length]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPeer || !text.trim()) return;
    onSendDM(selectedPeer.username, text.trim());
    setText('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#0F0B17]/80"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-full w-full max-w-md flex-col border-s-2 border-[#4B3573] bg-[#1D1330] shadow-2xl">
        {/* Consistent Drawer Header */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b-2 border-[#4B3573] bg-[#130C21] px-3.5 py-3">
          <div className="flex min-w-0 items-center gap-2">
            {selectedPeer && (
              <button
                type="button"
                onClick={() => onSelectPeer(null)}
                aria-label={tr('رجوع للأصدقاء', 'Back to friends')}
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[#4B3573] bg-[#2A1C45] text-[#FAF3E3] hover:border-[#F4A922]"
              >
                <ArrowLeft className="h-5 w-5 rtl:rotate-180" />
              </button>
            )}
            <div className="min-w-0">
              <div className="font-display truncate text-base font-extrabold text-[#F4A922]">
                {selectedPeer ? selectedPeer.displayName : tr('الرسائل الخاصة', 'Direct Messages')}
              </div>
              {selectedPeer && (
                <div className="font-latin truncate text-xs text-[#B8ACCF]">@{selectedPeer.username}</div>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={tr('إغلاق', 'Close')}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[#4B3573] bg-[#2A1C45] text-[#FAF3E3] hover:border-[#F4A922]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Drawer Body */}
        {!selectedPeer ? (
          <div className="flex-1 space-y-2 overflow-y-auto p-3.5">
            {friends.length === 0 ? (
              <div className="rounded-2xl border border-[#4B3573] bg-[#130C21] p-6 text-center text-sm text-[#B8ACCF]">
                {tr('أضف أصدقاء من القائمة لتبدأ محادثة خاصة معهم.', 'Add friends from the menu to start a direct chat.')}
              </div>
            ) : (
              friends.map((f) => (
                <button
                  key={f.username}
                  type="button"
                  onClick={() =>
                    onSelectPeer({ username: f.username, displayName: f.displayName, avatar: f.avatar })
                  }
                  className="flex min-h-[58px] w-full items-center justify-between gap-3 rounded-2xl border border-[#4B3573] bg-[#2A1C45] px-3.5 py-2.5 text-start transition hover:border-[#F4A922]"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {f.avatar ? (
                      <img
                        src={f.avatar}
                        alt={f.displayName}
                        referrerPolicy="no-referrer"
                        className="h-10 w-10 shrink-0 rounded-xl border border-[#F4A922] object-cover"
                      />
                    ) : (
                      <div className="font-display flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F4A922] text-sm font-extrabold text-[#1D1330]">
                        {getInitialsAvatar(f.displayName)}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold text-[#FAF3E3]">{f.displayName}</div>
                      <div className="font-latin flex items-center gap-1.5 text-xs text-[#B8ACCF]">
                        <span>@{f.username}</span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          <span
                            className={`inline-block h-2 w-2 rounded-full ${
                              f.online ? 'bg-emerald-400' : 'bg-[#786B92]'
                            }`}
                          />
                          <span className={f.online ? 'font-bold text-emerald-300' : 'text-[#B8ACCF]'}>
                            {f.online ? tr('متصل', 'Online') : tr('غير متصل', 'Offline')}
                          </span>
                        </span>
                      </div>
                    </div>
                  </div>
                  <MessageSquare className="h-4 w-4 shrink-0 text-[#F4A922]" />
                </button>
              ))
            )}
          </div>
        ) : (
          <>
            <div className="flex-1 space-y-2.5 overflow-y-auto p-3.5">
              {activeMsgs.length === 0 ? (
                <div className="py-12 text-center text-xs text-[#B8ACCF]">
                  {tr('ابدأ المحادثة مع صديقك الآن...', 'Start chatting with your friend...')}
                </div>
              ) : (
                activeMsgs.map((m) => {
                  const mine = m.from === myUsername;
                  return (
                    <div key={m.id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                      <div
                        className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm ${
                          mine
                            ? 'bg-[#F4A922] font-medium text-[#1D1330]'
                            : 'border border-[#4B3573] bg-[#2A1C45] text-[#FAF3E3]'
                        }`}
                      >
                        <div className="break-words leading-relaxed">{m.text}</div>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={endRef} />
            </div>

            <form
              onSubmit={handleSubmit}
              className="pb-safe flex gap-2 border-t-2 border-[#4B3573] bg-[#130C21] p-3"
            >
              <input
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={tr('اكتب رسالة خاصة...', 'Write a message...')}
                className="min-h-[46px] flex-1 rounded-xl border-2 border-[#4B3573] bg-[#2A1C45] px-3.5 text-base text-[#FAF3E3] placeholder:text-[#786B92] focus:border-[#F4A922] focus:outline-none"
              />
              <button
                type="submit"
                aria-label={tr('إرسال', 'Send')}
                className="btn-gold flex min-h-[46px] min-w-[46px] items-center justify-center rounded-xl"
              >
                <Send className="h-4 w-4 rtl:rotate-180" />
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
