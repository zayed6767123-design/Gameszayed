import { useState } from 'react';
import {
  Globe,
  Home,
  Info,
  Menu,
  QrCode,
  Search,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useLang } from '../i18n.tsx';
import { APP_LOGO_SRC, type PublicUser } from '../types.ts';
import { getInitialsAvatar } from '../utils/sound.ts';
import { PWAInstallButton } from './PWAInstallButton.tsx';

interface TopBarProps {
  user: PublicUser | null;
  inRoom: boolean;
  globalMute: boolean;
  unreadDmCount: number;
  onToggleMute: () => void;
  onOpenModal: (modal: 'about' | 'settings' | 'rules' | 'friends' | 'search' | 'qr') => void;
  onGoHome: () => void;
}

export function TopBar({
  user,
  inRoom,
  globalMute,
  unreadDmCount,
  onToggleMute,
  onOpenModal,
  onGoHome,
}: TopBarProps) {
  const { isEn, toggleLang, tr } = useLang();
  const [menuOpen, setMenuOpen] = useState(false);

  const openAndCloseMenu = (modal: 'about' | 'settings' | 'rules' | 'friends' | 'search' | 'qr') => {
    setMenuOpen(false);
    onOpenModal(modal);
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b-2 border-[#4B3573] bg-[#1D1330]/95">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-3 sm:px-6">
        {/* Brand or User Trigger */}
        <div className="flex min-w-0 items-center">
          {user ? (
            <button
              type="button"
              onClick={() => onOpenModal('settings')}
              className="flex min-h-[42px] items-center gap-2 rounded-xl border-2 border-[#4B3573] bg-[#2A1C45] px-2.5 py-1 transition hover:border-[#F4A922] active:translate-y-[1px]"
            >
              {user.avatar ? (
                <img
                  src={user.avatar}
                  alt={user.displayName}
                  referrerPolicy="no-referrer"
                  className="h-7 w-7 shrink-0 rounded-lg border border-[#F4A922] object-cover"
                />
              ) : (
                <div className="font-display flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#F4A922] text-xs font-extrabold text-[#1D1330]">
                  {getInitialsAvatar(user.displayName)}
                </div>
              )}
              <span className="max-w-[88px] truncate text-xs font-bold text-[#FAF3E3] sm:max-w-[140px] sm:text-sm">
                {user.displayName}
              </span>
            </button>
          ) : (
            <div className="flex items-center gap-2.5">
              <img
                src={APP_LOGO_SRC}
                alt={tr('المُشتبه', 'SUSPECT')}
                referrerPolicy="no-referrer"
                className="h-9 w-9 shrink-0 rounded-xl border-2 border-[#4B3573] object-cover"
              />
              <span className="font-display whitespace-nowrap text-lg font-extrabold tracking-wide text-[#F4A922]">
                {tr('المُشتبه', 'SUSPECT')}
              </span>
            </div>
          )}
        </div>

        {/* Clean Action Bar */}
        <nav className="flex shrink-0 items-center gap-1.5" aria-label={tr('أدوات سريعة', 'Quick tools')}>
          <button
            type="button"
            onClick={toggleLang}
            title={isEn ? 'التبديل للعربية' : 'Switch to English'}
            aria-label={isEn ? 'التبديل للعربية' : 'Switch to English'}
            className="flex min-h-[40px] items-center gap-1 rounded-xl border-2 border-[#4B3573] bg-[#2A1C45] px-2.5 text-xs font-bold text-[#FAF3E3] transition hover:border-[#F4A922]"
          >
            <Globe className="h-3.5 w-3.5 text-[#F4A922]" />
            <span className="font-latin whitespace-nowrap">{isEn ? 'عربي' : 'EN'}</span>
          </button>

          <PWAInstallButton />

          <button
            type="button"
            title={globalMute ? tr('تشغيل الصوت', 'Unmute Audio') : tr('كتم الصوت', 'Mute Audio')}
            aria-label={globalMute ? tr('تشغيل الصوت', 'Unmute Audio') : tr('كتم الصوت', 'Mute Audio')}
            onClick={onToggleMute}
            className={`flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border-2 transition active:translate-y-[1px] ${
              globalMute
                ? 'border-[#E84855] bg-[#E84855]/20 text-[#FFD4D8]'
                : 'border-[#4B3573] bg-[#2A1C45] text-[#F4A922] hover:border-[#F4A922]'
            }`}
          >
            {globalMute ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>

          {user && (
            <button
              type="button"
              title={tr('الأصدقاء', 'Friends')}
              aria-label={tr('الأصدقاء', 'Friends')}
              onClick={() => onOpenModal('friends')}
              className="relative flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border-2 border-[#4B3573] bg-[#2A1C45] text-[#FAF3E3] transition hover:border-[#F4A922] active:translate-y-[1px]"
            >
              <Users className="h-4 w-4 text-[#F4A922]" />
              {unreadDmCount > 0 && (
                <span className="font-latin absolute -top-1.5 -right-1.5 flex h-5 min-w-[20px] items-center justify-center rounded-lg border border-[#1D1330] bg-[#E84855] px-1 text-[10px] font-bold text-[#FFF7E6]">
                  {unreadDmCount}
                </span>
              )}
            </button>
          )}

          {inRoom && (
            <button
              type="button"
              title={tr('العودة للرئيسية', 'Back Home')}
              aria-label={tr('العودة للرئيسية', 'Back Home')}
              onClick={onGoHome}
              className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border-2 border-[#E84855] bg-[#E84855]/20 text-[#FFD4D8] transition hover:bg-[#E84855]/35"
            >
              <Home className="h-4 w-4" />
            </button>
          )}

          {/* Unified Clean Menu Button */}
          <div className="relative">
            <button
              type="button"
              aria-label={tr('القائمة', 'Menu')}
              onClick={() => setMenuOpen((v) => !v)}
              className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border-2 border-[#4B3573] bg-[#2A1C45] text-[#FAF3E3] transition hover:border-[#F4A922]"
            >
              {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>

            {menuOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setMenuOpen(false)}
                  aria-hidden="true"
                />
                <div
                  className={`card-board absolute top-12 z-50 w-52 rounded-2xl p-2 ${
                    isEn ? 'right-0' : 'left-0'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => openAndCloseMenu('qr')}
                    className="flex min-h-[44px] w-full items-center gap-2.5 rounded-xl px-3 text-start text-xs font-bold text-[#FAF3E3] hover:bg-[#3A2F52]"
                  >
                    <QrCode className="h-4 w-4 text-[#F4A922]" />
                    <span className="whitespace-nowrap">{tr('مشاركة الرابط (QR)', 'Share Link & QR')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openAndCloseMenu('rules')}
                    className="flex min-h-[44px] w-full items-center gap-2.5 rounded-xl px-3 text-start text-xs font-bold text-[#FAF3E3] hover:bg-[#3A2F52]"
                  >
                    <Info className="h-4 w-4 text-[#F4A922]" />
                    <span className="whitespace-nowrap">{tr('قوانين الألعاب', 'Game Rules')}</span>
                  </button>
                  {user && (
                    <button
                      type="button"
                      onClick={() => openAndCloseMenu('search')}
                      className="flex min-h-[44px] w-full items-center gap-2.5 rounded-xl px-3 text-start text-xs font-bold text-[#FAF3E3] hover:bg-[#3A285D]"
                    >
                      <Search className="h-4 w-4 text-[#F4A922]" />
                      <span className="whitespace-nowrap">{tr('بحث عن لاعبين', 'Find Players')}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openAndCloseMenu('about')}
                    className="flex min-h-[44px] w-full items-center gap-2.5 rounded-xl px-3 text-start text-xs font-bold text-[#F4A922] hover:bg-[#3A2F52]"
                  >
                    <span className="whitespace-nowrap">{tr('تواصل مع المطور', 'Contact Developer')}</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
}
