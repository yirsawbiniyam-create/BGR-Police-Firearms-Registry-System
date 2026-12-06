import React, { useState, useEffect } from 'react';
import { useSystem } from '../context/SystemContext.tsx';
import { Shield, Lock, User, KeyRound, AlertCircle, AlertTriangle, Clock } from 'lucide-react';
import { getLockoutStatus } from '../utils/security.ts';

export const LoginForm: React.FC = () => {
  const { login, branding } = useSystem();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [lockoutTime, setLockoutTime] = useState<number>(0);

  // Poll lockout status
  useEffect(() => {
    const checkLockout = () => {
      const status = getLockoutStatus();
      if (status.isLocked) {
        setLockoutTime(status.remainingSeconds);
      } else {
        setLockoutTime(0);
      }
    };

    checkLockout();
    const interval = setInterval(checkLockout, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const currentLockout = getLockoutStatus();
    if (currentLockout.isLocked) {
      setLockoutTime(currentLockout.remainingSeconds);
      setErrorMessage(`⚠️ ጥብቅ የደህንነት እገዳ፡ በርካታ የተሳሳቱ የይለፍ ቃሎች ተሞክረዋል! ሲስተሙን ከጥቃት ለመጠበቅ ለ${currentLockout.remainingSeconds} ሰከንድ ተቆልፏል፡፡`);
      return;
    }

    setIsLoading(true);
    try {
      const res = await login(username, password);
      if (!res.success) {
        setErrorMessage(res.message);
        const updatedStatus = getLockoutStatus();
        if (updatedStatus.isLocked) {
          setLockoutTime(updatedStatus.remainingSeconds);
        }
      }
    } catch (err) {
      console.error('Login error:', err);
      setErrorMessage('የመግባት ሂደት ላይ ችግር አጋጥሟል፤ እባክዎ እንደገና ይሞክሩ፡፡');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-slate-100 p-6 selection:bg-[#0B2240] selection:text-white">
      <div className="relative w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white p-8 shadow-xl">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-[#0B2240]" />

        {/* Top Police Logo */}
        <div className="flex flex-col items-center text-center">
          <div className="relative mb-3 flex h-32 w-32 items-center justify-center overflow-hidden rounded-full border-2 border-amber-500/80 bg-white p-1 shadow-md">
            <img
              src={branding.policeLogo}
              alt="Police Commission Logo"
              className={`h-full w-full rounded-full bg-white ${
                branding.policeLogo.startsWith('data:image/svg+xml')
                  ? 'object-contain'
                  : 'object-cover object-center'
              }`}
            />
          </div>

          <h1 className="mt-1 text-xl font-black text-[#0B2240] tracking-tight leading-snug">
            የጦር መሳሪያ ግምጃ ቤት እና ቁጥጥር ሲስተም
          </h1>
          <h2 className="mt-1 text-[11px] font-extrabold uppercase tracking-wider text-slate-600">
            Procurement &amp; Property Admin • Commission Armory Portal
          </h2>
          <p className="mt-1.5 text-xs font-bold text-amber-800">
            {branding.commissionNameAm} • {branding.processNameAm}
          </p>
        </div>

        {/* Anti-Brute Force Lockout Banner */}
        {lockoutTime > 0 ? (
          <div className="mt-5 flex items-center gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs font-bold text-amber-950">
            <Clock className="h-5 w-5 shrink-0 text-amber-700" />
            <div>
              <p className="font-extrabold text-amber-900">ጥብቅ የደህንነት እገዳ (Security Lockout)</p>
              <p className="text-[11px] text-amber-800">
                ተደጋጋሚ የተሳሳተ ሙከራ በመደረጉ ሲስተሙ ለ <span className="font-mono text-sm font-black text-rose-700 tabular-nums">{lockoutTime}</span> ሰከንድ ተቆልፏል፡፡
              </p>
            </div>
          </div>
        ) : errorMessage ? (
          <div className="mt-5 flex items-center gap-2.5 rounded-xl border border-rose-300 bg-rose-50 p-3 text-xs font-semibold text-rose-800">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
            <span>{errorMessage}</span>
          </div>
        ) : null}

        {/* Professional Login Form */}
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1.5">
              የተጠቃሚ ስም (Username)
            </label>
            <div className="relative">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                <User className="h-4 w-4" />
              </div>
              <input
                type="text"
                required
                autoComplete="username"
                disabled={lockoutTime > 0}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="የተጠቃሚ ስም ያስገቡ"
                className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pl-10 pr-3 text-sm font-medium text-slate-900 placeholder-slate-400 transition focus:border-[#0B2240] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0B2240]/15 disabled:opacity-50"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1.5">
              የይለፍ ቃል (Password)
            </label>
            <div className="relative">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                <Lock className="h-4 w-4" />
              </div>
              <input
                type="password"
                required
                autoComplete="current-password"
                disabled={lockoutTime > 0}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="የይለፍ ቃልዎን ያስገቡ"
                className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pl-10 pr-3 text-sm font-medium text-slate-900 placeholder-slate-400 transition focus:border-[#0B2240] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0B2240]/15 disabled:opacity-50"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading || lockoutTime > 0}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B2240] py-3.5 px-4 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#13345E] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
          >
            <KeyRound className="h-4 w-4 text-amber-400" />
            <span>
              {lockoutTime > 0 
                ? `ለ${lockoutTime} ሰከንድ ተቆልፏል...` 
                : isLoading 
                ? 'በመግባት ላይ...' 
                : 'ወደ ሲስተሙ ግባ (Sign In)'}
            </span>
          </button>
        </form>

        {/* Institutional Security Notice */}
        <div className="mt-6 flex items-center justify-center gap-2 rounded-xl bg-slate-50 border border-slate-200 py-2.5 px-3 text-xs font-semibold text-slate-700">
          <Shield className="h-4 w-4 text-[#0B2240] shrink-0" />
          <span>በዴስክቶፕ ኮምፒውተር ብቻ የሚሰራ • የተጠበቀ የኮሚሽን መግቢያ</span>
        </div>

        {/* Footer Attribution */}
        <div className="mt-6 border-t border-slate-200 pt-4 text-center">
          <p className="text-[10.5px] text-slate-600 leading-tight">
            የተዘጋጀው በቤኒሻንጉል ጉሙዝ ክልል ፖሊስ ኮሚሽን ቴክኖሎጂ ማስፋፊያና መረጃ ማዕከል{' '}
            <span className="font-extrabold text-[#0B2240]">(D.I BY)</span>
          </p>
          <p className="mt-1 text-[9.5px] text-slate-500 font-medium">
            Assosa, Benishangul Gumuz Regional State, Ethiopia
          </p>
        </div>
      </div>
    </div>
  );
};
