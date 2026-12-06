import React, { useEffect, useState } from 'react';
import { Monitor, ShieldAlert, Lock } from 'lucide-react';
import { SystemBranding } from '../types/index.ts';

interface DesktopOnlyGuardProps {
  branding: SystemBranding;
  children: React.ReactNode;
}

const MOBILE_UA_REGEX =
  /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile|Tablet|Silk|Kindle/i;

function isRestrictedMobileDevice(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;

  const ua = navigator.userAgent || '';
  const isTouchMac =
    /Macintosh/i.test(ua) && typeof navigator.maxTouchPoints === 'number' && navigator.maxTouchPoints > 1;
  const isMobileUA = MOBILE_UA_REGEX.test(ua) || isTouchMac;
  const isSmallScreen = window.innerWidth < 1024;

  return isMobileUA || isSmallScreen;
}

export const DesktopOnlyGuard: React.FC<DesktopOnlyGuardProps> = ({ branding, children }) => {
  const [blocked, setBlocked] = useState<boolean>(() => isRestrictedMobileDevice());

  useEffect(() => {
    const check = () => setBlocked(isRestrictedMobileDevice());
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  if (blocked) {
    return (
      <div className="min-h-screen bg-[#0B2240] text-white flex items-center justify-center p-6 select-none">
        <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-white text-slate-900 p-8 shadow-2xl text-center space-y-5">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border-2 border-[#0B2240]/20 bg-slate-50 p-2">
            <img
              src={branding.policeLogo}
              alt="Police Commission Crest"
              className="h-full w-full object-contain"
            />
          </div>

          <div className="mx-auto inline-flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-800">
            <ShieldAlert className="h-4 w-4 text-rose-600 shrink-0" />
            <span>በስልክ እና በታብሌት መክፈት የተከለከለ ነው</span>
          </div>

          <div className="space-y-2">
            <h1 className="text-lg font-extrabold text-[#0B2240] leading-snug">
              ይህ የኮሚሽኑ ግምጃ ቤት ሲስተም በዴስክቶፕ ኮምፒውተር ብቻ የሚሰራ ነው
            </h1>
            <p className="text-xs text-slate-600 leading-relaxed">
              ለከፍተኛ የደህንነት ጥበቃ ሲባል የ{branding.commissionNameAm} የጦር መሳሪያ ግምጃ ቤት እና ቁጥጥር ሲስተም በሞባይል ስልክ፣ በታብሌት ወይም ከ1024px በታች ባሉ ስክሪኖች ላይ እንዳይሰራ ታግዷል።
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-left text-xs text-slate-700 space-y-2">
            <div className="flex items-center gap-2 font-bold text-[#0B2240]">
              <Monitor className="h-4 w-4 text-amber-600 shrink-0" />
              <span>እባክዎ የተፈቀደለት የቢሮ ዴስክቶፕ ወይም ላፕቶፕ ኮምፒውተር ይጠቀሙ</span>
            </div>
            <div className="flex items-center gap-2 text-[11px] text-slate-500">
              <Lock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
              <span>Desktop Workstation Required (Minimum Width: 1024px)</span>
            </div>
          </div>

          <p className="text-[10px] font-semibold text-slate-400">
            {branding.commissionNameAm} • {branding.processNameAm}
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};
