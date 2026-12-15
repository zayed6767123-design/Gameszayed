import { useState } from 'react';
import {
  BookOpen,
  ChevronRight,
  Globe,
  Home,
  Menu,
  MessageCircle,
  QrCode,
  Search,
  Sparkles,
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
  onOpenDM: () => void;
  onGoHome: () => void;
}

export function TopBar({
  user,
  inRoom,
  globalMute,
  unreadDmCount,
  onToggleMute,
  onOpenModal,
  onOpenDM,
  onGoHome,
}: TopBarProps) {
  const { isEn, toggleLang, tr } = useLang();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const openModalFromMenu = (modal: 'about' | 'rules' | 'friends' | 'search' | 'qr') => {
    setDrawerOpen(false);
    onOpenModal(modal);
  };

  const handleOpenDMFromMenu = () => {
    setDrawerOpen(false);
    onOpenDM();
  };

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b-2 border-[#4B3573] bg-[#1D1330]/95">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-3 sm:px-6">
          {/* Start Zone: User Profile Chip (opens Account Settings) OR Brand Logo */}
          <div className="flex min-w-0 items-center">
            {user ? (
              <button
                type="button"
                onClick={() => onOpenModal('settings')}
                className="flex min-h-[44px] items-center gap-2.5 rounded-xl border-2 border-[#4B3573] bg-[#2A1C45] px-2.5 py-1 transition hover:border-[#F4A922] active:translate-y-[1px]"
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
                <span className="max-w-[125px] truncate text-xs font-bold text-[#FAF3E3] sm:max-w-[180px] sm:text-sm">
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

          {/* End Zone: Max 3 Clean 44x44 Controls */}
          <nav className="flex shrink-0 items-center gap-2" aria-label={tr('شريط التنقل', 'Navigation bar')}>
            <button
              type="button"
              data-no-click-sfx="true"
              title={globalMute ? tr('تشغيل الصوت', 'Unmute Audio') : tr('كتم الصوت', 'Mute Audio')}
              aria-label={globalMute ? tr('تشغيل الصوت', 'Unmute Audio') : tr('كتم الصوت', 'Mute Audio')}
              onClick={onToggleMute}
              className={`flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border-2 transition active:translate-y-[1px] ${
                globalMute
                  ? 'border-[#E84855] bg-[#E84855]/20 text-[#FFD4D8]'
                  : 'border-[#4B3573] bg-[#2A1C45] text-[#F4A922] hover:border-[#F4A922]'
              }`}
            >
              {globalMute ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>

            {inRoom && (
              <button
                type="button"
                title={tr('العودة للرئيسية', 'Back Home')}
                aria-label={tr('العودة للرئيسية', 'Back Home')}
                onClick={onGoHome}
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border-2 border-[#E84855] bg-[#E84855]/20 text-[#FFD4D8] transition hover:bg-[#E84855]/35"
              >
                <Home className="h-4 w-4" />
              </button>
            )}

            <button
              type="button"
              title={tr('القائمة الرئيسية', 'Main Menu')}
              aria-label={tr('القائمة الرئيسية', 'Main Menu')}
              onClick={() => setDrawerOpen(true)}
              className="relative flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border-2 border-[#4B3573] bg-[#2A1C45] text-[#FAF3E3] transition hover:border-[#F4A922] active:translate-y-[1px]"
            >
              <Menu className="h-5 w-5" />
              {user && unreadDmCount > 0 && (
                <span className="font-latin absolute -top-1.5 -end-1.5 flex h-5 min-w-[20px] items-center justify-center rounded-lg border border-[#1D1330] bg-[#E84855] px-1 text-[10px] font-bold text-[#FFF7E6]">
                  {unreadDmCount}
                </span>
              )}
            </button>
          </nav>
        </div>
      </header>

      {/* Organized Slide-Over Menu Drawer (Logical Start/End RTL & LTR Safe) */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#0F0B17]/80"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDrawerOpen(false);
          }}
        >
          <aside
            aria-label={tr('القائمة الرئيسية', 'Main Menu')}
            className="flex h-full w-[86vw] max-w-xs flex-col border-s-2 border-[#4B3573] bg-[#1D1330] shadow-2xl"
          >
            {/* Drawer Header */}
            <div className="flex items-center justify-between border-b-2 border-[#4B3573] bg-[#130C21] px-4 py-3">
              <div className="flex items-center gap-2.5">
                <img
                  src={APP_LOGO_SRC}
                  alt={tr('المُشتبه', 'SUSPECT')}
                  referrerPolicy="no-referrer"
                  className="h-9 w-9 rounded-xl border border-[#4B3573] object-cover"
                />
                <div>
                  <div className="font-display text-base font-extrabold text-[#F4A922]">
                    {tr('القائمة', 'Menu')}
                  </div>
                  <div className="text-[11px] font-semibold text-[#B8ACCF]">
                    {tr('المافيا وبرا السالفة', 'Mafia & Imposter')}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label={tr('إغلاق القائمة', 'Close Menu')}
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[#4B3573] bg-[#2A1C45] text-[#FAF3E3] hover:border-[#F4A922]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Organized Categorized Menu Sections */}
            <div className="flex-1 space-y-5 overflow-y-auto p-3.5">
              {/* Section 1: Social & Friends (logged in only) */}
              {user && (
                <div>
                  <div className="mb-1.5 px-3 text-xs font-extrabold text-[#F4A922]">
                    {tr('الأصدقاء والتواصل', 'Friends & Social')}
                  </div>
                  <div className="space-y-1 rounded-2xl border border-[#4B3573] bg-[#2A1C45] p-1.5">
                    <button
                      type="button"
                      onClick={() => openModalFromMenu('friends')}
                      className="flex min-h-[48px] w-full items-center justify-between gap-3 rounded-xl px-3 text-start text-sm font-bold text-[#FAF3E3] transition hover:bg-[#3A285D]"
                    >
                      <span className="flex min-w-0 items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#4B3573] bg-[#130C21] text-[#F4A922]">
                          <Users className="h-4 w-4" />
                        </span>
                        <span className="truncate">{tr('قائمة الأصدقاء', 'Friends List')}</span>
                      </span>
                      <ChevronRight className="h-4 w-4 shrink-0 text-[#B8ACCF] rtl:rotate-180" />
                    </button>

                    <button
                      type="button"
                      onClick={handleOpenDMFromMenu}
                      className="flex min-h-[48px] w-full items-center justify-between gap-3 rounded-xl px-3 text-start text-sm font-bold text-[#FAF3E3] transition hover:bg-[#3A285D]"
                    >
                      <span className="flex min-w-0 items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#4B3573] bg-[#130C21] text-[#F4A922]">
                          <MessageCircle className="h-4 w-4" />
                        </span>
                        <span className="truncate">{tr('الرسائل الخاصة', 'Direct Messages')}</span>
                      </span>
                      <span className="flex shrink-0 items-center gap-2">
                        {unreadDmCount > 0 && (
                          <span className="font-latin rounded-md bg-[#E84855] px-1.5 py-0.5 text-xs font-extrabold text-[#FFF7E6]">
                            {unreadDmCount}
                          </span>
                        )}
                        <ChevronRight className="h-4 w-4 text-[#B8ACCF] rtl:rotate-180" />
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => openModalFromMenu('search')}
                      className="flex min-h-[48px] w-full items-center justify-between gap-3 rounded-xl px-3 text-start text-sm font-bold text-[#FAF3E3] transition hover:bg-[#3A285D]"
                    >
                      <span className="flex min-w-0 items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#4B3573] bg-[#130C21] text-[#F4A922]">
                          <Search className="h-4 w-4" />
                        </span>
                        <span className="truncate">{tr('بحث عن لاعبين', 'Find Players')}</span>
                      </span>
                      <ChevronRight className="h-4 w-4 shrink-0 text-[#B8ACCF] rtl:rotate-180" />
                    </button>
                  </div>
                </div>
              )}

              {/* Section 2: Game & Invite */}
              <div>
                <div className="mb-1.5 px-3 text-xs font-extrabold text-[#F4A922]">
                  {tr('اللعبة والمشاركة', 'Game & Invite')}
                </div>
                <div className="space-y-1 rounded-2xl border border-[#4B3573] bg-[#2A1C45] p-1.5">
                  <button
                    type="button"
                    onClick={() => openModalFromMenu('rules')}
                    className="flex min-h-[48px] w-full items-center justify-between gap-3 rounded-xl px-3 text-start text-sm font-bold text-[#FAF3E3] transition hover:bg-[#3A285D]"
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#4B3573] bg-[#130C21] text-[#F4A922]">
                        <BookOpen className="h-4 w-4" />
                      </span>
                      <span className="truncate">{tr('قوانين الألعاب', 'Game Rules')}</span>
                    </span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-[#B8ACCF] rtl:rotate-180" />
                  </button>

                  <button
                    type="button"
                    onClick={() => openModalFromMenu('qr')}
                    className="flex min-h-[48px] w-full items-center justify-between gap-3 rounded-xl px-3 text-start text-sm font-bold text-[#FAF3E3] transition hover:bg-[#3A285D]"
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#4B3573] bg-[#130C21] text-[#F4A922]">
                        <QrCode className="h-4 w-4" />
                      </span>
                      <span className="truncate">{tr('مشاركة الرابط و QR', 'Share Link & QR')}</span>
                    </span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-[#B8ACCF] rtl:rotate-180" />
                  </button>
                </div>
              </div>

              {/* Section 3: App & Language */}
              <div>
                <div className="mb-1.5 px-3 text-xs font-extrabold text-[#F4A922]">
                  {tr('التطبيق واللغة', 'App & Language')}
                </div>
                <div className="space-y-1 rounded-2xl border border-[#4B3573] bg-[#2A1C45] p-1.5">
                  <button
                    type="button"
                    onClick={toggleLang}
                    className="flex min-h-[48px] w-full items-center justify-between gap-3 rounded-xl px-3 text-start text-sm font-bold text-[#FAF3E3] transition hover:bg-[#3A285D]"
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#4B3573] bg-[#130C21] text-[#F4A922]">
                        <Globe className="h-4 w-4" />
                      </span>
                      <span className="truncate">{tr('تبديل اللغة', 'Switch Language')}</span>
                    </span>
                    <span className="font-latin shrink-0 rounded-lg border border-[#4B3573] bg-[#130C21] px-2.5 py-1 text-xs font-extrabold text-[#F4A922]">
                      {isEn ? 'عربي' : 'EN'}
                    </span>
                  </button>

                  <PWAInstallButton variant="menu-row" />
                </div>
              </div>

              {/* Section 4: Developer */}
              <div>
                <div className="mb-1.5 px-3 text-xs font-extrabold text-[#F4A922]">
                  {tr('الدعم', 'Support')}
                </div>
                <div className="rounded-2xl border border-[#4B3573] bg-[#2A1C45] p-1.5">
                  <button
                    type="button"
                    onClick={() => openModalFromMenu('about')}
                    className="flex min-h-[48px] w-full items-center justify-between gap-3 rounded-xl px-3 text-start text-sm font-bold text-[#FAF3E3] transition hover:bg-[#3A285D]"
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#4B3573] bg-[#130C21] text-[#F4A922]">
                        <Sparkles className="h-4 w-4" />
                      </span>
                      <span className="truncate">{tr('تواصل مع المطور', 'Contact Developer')}</span>
                    </span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-[#B8ACCF] rtl:rotate-180" />
                  </button>
                </div>
              </div>
            </div>

            {inRoom && (
              <div className="pb-safe border-t-2 border-[#4B3573] bg-[#130C21] p-3">
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    onGoHome();
                  }}
                  className="btn-crimson font-display flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl text-sm font-extrabold"
                >
                  <Home className="h-4 w-4" />
                  <span>{tr('مغادرة الغرفة والعودة للرئيسية', 'Leave Room & Go Home')}</span>
                </button>
              </div>
            )}
          </aside>
        </div>
      )}
    </>
  );
}
