import { useState } from 'react';
import { Check, ChevronRight, Copy, Download, ExternalLink, MoreVertical, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall.ts';
import { useLang } from '../i18n.tsx';

interface PWAInstallButtonProps {
  variant?: 'header' | 'menu-row';
  onOpenGuide?: () => void;
}

export function PWAInstallButton({ variant = 'header', onOpenGuide }: PWAInstallButtonProps) {
  const { tr } = useLang();
  const { isInstallable, isInstalled, isIOS, isInAppBrowser, isSamsungBrowser, install } =
    usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  if (isInstalled) return null;

  const handleClick = async () => {
    if (isInstallable) {
      const ok = await install();
      if (!ok) {
        onOpenGuide?.();
        setShowGuide(true);
      }
      return;
    }
    onOpenGuide?.();
    setShowGuide(true);
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  return (
    <>
      {variant === 'menu-row' ? (
        <button
          type="button"
          onClick={() => void handleClick()}
          className="flex min-h-[48px] w-full items-center justify-between gap-3 rounded-xl px-3 text-start text-sm font-bold text-[#FAF3E3] transition hover:bg-[#3A285D]"
        >
          <span className="flex min-w-0 items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#4B3573] bg-[#130C21] text-[#F4A922]">
              <Download className="h-4 w-4" />
            </span>
            <span className="truncate">
              {isInstallable
                ? tr('تثبيت التطبيق الآن', 'Install App Now')
                : tr('تثبيت على الهاتف', 'Install on Phone')}
            </span>
          </span>
          <ChevronRight className="h-4 w-4 shrink-0 text-[#B8ACCF] rtl:rotate-180" />
        </button>
      ) : (
        <button
          type="button"
          onClick={() => void handleClick()}
          title={tr('تثبيت اللعبة كتطبيق', 'Install App')}
          aria-label={tr('تثبيت اللعبة كتطبيق', 'Install App')}
          className={`flex min-h-[42px] items-center gap-1.5 rounded-xl px-3 text-xs font-bold ${
            isInstallable
              ? 'btn-gold'
              : 'border-2 border-[#4B3573] bg-[#2A1C45] text-[#F4A922] hover:border-[#F4A922]'
          }`}
        >
          <Download className="h-4 w-4 shrink-0" />
          <span className="whitespace-nowrap">{tr('تثبيت', 'Install')}</span>
        </button>
      )}

      {showGuide && (
        <div
          className="fixed inset-0 z-[70] flex items-end justify-center bg-[#0F0B17]/85 p-0 sm:items-center sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowGuide(false);
          }}
        >
          <div className="card-board pb-safe w-full max-w-md rounded-t-3xl p-5 sm:rounded-2xl">
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-[#4B3573] sm:hidden" />
            <div className="mb-3 flex items-center justify-between border-b border-[#4B3573] pb-3">
              <h3 className="font-display text-base font-extrabold text-[#F4A922]">
                {tr('تثبيت اللعبة على جوالك', 'Install on Your Phone')}
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label={tr('إغلاق', 'Close')}
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[#B8ACCF] hover:bg-[#3A2F52] hover:text-[#FAF3E3]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {isInAppBrowser ? (
              <div className="space-y-3 text-sm leading-relaxed text-[#FAF3E3]">
                <div className="rounded-xl border-2 border-[#F4A922] bg-[#130C21] p-3 text-xs font-semibold text-[#FFE4AD]">
                  {tr(
                    'أنت فاتح اللعبة حالياً من متصفح داخلي (مثل سناب شات أو واتساب)، وهذا المتصفح يمنع التثبيت المباشر وأحياناً يعطّل المايك!',
                    'You opened this in an in-app browser (like Snapchat or WhatsApp), which blocks direct install and may disable the microphone!'
                  )}
                </div>
                <ol className="list-decimal space-y-2 ps-5 text-xs sm:text-sm">
                  <li>
                    {tr('اضغط على النقاط الثلاث', 'Tap the menu icon')}{' '}
                    <MoreVertical className="inline h-4 w-4 text-[#F4A922]" />{' '}
                    {tr('أو زر المشاركة بالزاوية.', 'or share button in the corner.')}
                  </li>
                  <li>
                    {tr('اختر "فتح في Chrome" أو "Open in Browser".', 'Choose "Open in Chrome" or "Open in Browser".')}
                  </li>
                  <li>
                    {tr(
                      'من داخل Chrome سيظهر لك زر التثبيت المباشر وسيعمل المايك بوضوح.',
                      'Inside Chrome you can install directly and voice chat will work smoothly.'
                    )}
                  </li>
                </ol>
              </div>
            ) : isIOS ? (
              <ol className="list-decimal space-y-2.5 ps-5 text-sm leading-relaxed text-[#FAF3E3]">
                <li>
                  {tr('افتح اللعبة في Safari ثم اضغط زر المشاركة', 'Open in Safari and tap Share')}{' '}
                  <Share className="inline h-4 w-4 text-[#F4A922]" />.
                </li>
                <li>{tr('اختر "إضافة إلى الصفحة الرئيسية".', 'Choose "Add to Home Screen".')}</li>
                <li>{tr('اضغط إضافة وستعمل كتطبيق مستقل.', 'Tap Add to launch as a standalone app.')}</li>
              </ol>
            ) : (
              <div className="space-y-3 text-sm leading-relaxed text-[#FAF3E3]">
                <p className="text-xs font-bold text-[#B8ACCF]">
                  {isSamsungBrowser
                    ? tr('على متصفح سامسونج (Samsung Internet):', 'On Samsung Internet:')
                    : tr('لتثبيت التطبيق على أندرويد بـ 3 خطوات:', 'Install on Android in 3 steps:')}
                </p>
                <ol className="list-decimal space-y-2 ps-5 text-xs sm:text-sm">
                  <li>
                    {tr('اضغط على قائمة المتصفح', 'Tap the browser menu')}{' '}
                    <MoreVertical className="inline h-4 w-4 text-[#F4A922]" />.
                  </li>
                  <li>
                    {tr(
                      'اختر "تثبيت التطبيق" أو "الإضافة إلى الشاشة الرئيسية".',
                      'Tap "Install app" or "Add to Home screen".'
                    )}
                  </li>
                  <li>{tr('أكد التثبيت لتظهر أيقونة اللعبة على شاشتك.', 'Confirm to add the icon to your home screen.')}</li>
                </ol>
                <p className="rounded-xl border border-[#4B3573] bg-[#130C21] p-2.5 text-xs text-[#B8ACCF]">
                  {tr(
                    'يفضّل استخدام Google Chrome ليظهر زر التثبيت المباشر ويعمل المايك بدون مشاكل.',
                    'Google Chrome is recommended for direct install and reliable microphone access.'
                  )}
                </p>
              </div>
            )}

            <div className="mt-4 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={handleCopyLink}
                className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border-2 border-[#4B3573] bg-[#130C21] text-xs font-bold text-[#F4A922] transition hover:border-[#F4A922]"
              >
                {copiedUrl ? <Check className="h-4 w-4 text-[#F4A922]" /> : <Copy className="h-4 w-4" />}
                {copiedUrl
                  ? tr('تم نسخ رابط اللعبة', 'Game link copied')
                  : tr('نسخ رابط اللعبة لفتحه في Chrome', 'Copy link to open in Chrome')}
              </button>

              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="btn-gold font-display flex min-h-[46px] w-full items-center justify-center gap-1.5 rounded-xl text-sm font-extrabold"
              >
                <ExternalLink className="h-4 w-4" />
                {tr('حسناً', 'Got it')}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
