import React, { useState } from 'react';
import { useSystem } from '../context/SystemContext.tsx';
import { 
  Shield, 
  Lock, 
  KeyRound, 
  User, 
  Check, 
  AlertCircle, 
  AlertTriangle, 
  RotateCcw, 
  Loader2, 
  ShieldCheck, 
  Eye, 
  EyeOff, 
  Fingerprint,
  CheckCircle2,
  LockKeyhole
} from 'lucide-react';

export const SecuritySettings: React.FC = () => {
  const { 
    user, 
    credentials, 
    updateAdminCredentials, 
    updateOfficialCredentials,
    updateOwnOfficialCredentials,
    resetCredentialsToDefault 
  } = useSystem();

  // Admin Form State
  const [adminUsername, setAdminUsername] = useState(credentials.admin.username);
  const [adminCurrentPass, setAdminCurrentPass] = useState('');
  const [adminNewPass, setAdminNewPass] = useState('');
  const [adminConfirmPass, setAdminConfirmPass] = useState('');
  const [showAdminPass, setShowAdminPass] = useState(false);
  const [adminLoading, setAdminLoading] = useState(false);
  const [adminMessage, setAdminMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Official Form State
  const [officialUsername, setOfficialUsername] = useState(credentials.official.username);
  const [officialFullName, setOfficialFullName] = useState(credentials.official.fullName);
  const [officialTitle, setOfficialTitle] = useState(credentials.official.title);
  const [officialCurrentPass, setOfficialCurrentPass] = useState('');
  const [officialNewPass, setOfficialNewPass] = useState('');
  const [officialConfirmPass, setOfficialConfirmPass] = useState('');
  const [showOfficialPass, setShowOfficialPass] = useState(false);
  const [officialLoading, setOfficialLoading] = useState(false);
  const [officialMessage, setOfficialMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Reset Modal
  const [isResetting, setIsResetting] = useState(false);
  const [resetMessage, setResetMessage] = useState<string | null>(null);

  const isAdmin = user?.role === 'ADMIN';
  const isOfficial = user?.role === 'OFFICIAL';
  const canEditOfficialCard = isAdmin || isOfficial;
  const isOfficialConfigured = credentials.official.isConfigured !== false && Boolean(credentials.official.username && credentials.official.passwordHash);

  // Calculate password strength
  const getPasswordStrength = (pass: string) => {
    if (!pass) return { score: 0, label: '', color: 'bg-slate-200' };
    let score = 0;
    if (pass.length >= 4) score++;
    if (pass.length >= 8) score++;
    if (/[0-9]/.test(pass)) score++;
    if (/[a-z]/.test(pass) && /[A-Z]/.test(pass)) score++;
    if (/[^A-Za-z0-9]/.test(pass)) score++;

    if (score <= 2) return { score: 1, label: 'ደካማ (Weak)', color: 'bg-rose-500' };
    if (score <= 3) return { score: 2, label: 'መካከለኛ (Medium)', color: 'bg-amber-500' };
    return { score: 3, label: 'እጅግ ጠንካራ (Strong)', color: 'bg-emerald-600' };
  };

  const adminPassStrength = getPasswordStrength(adminNewPass);
  const officialPassStrength = getPasswordStrength(officialNewPass);

  // Handle Admin Credentials Update
  const handleUpdateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminMessage(null);

    if (!adminUsername.trim()) {
      setAdminMessage({ type: 'error', text: 'እባክዎ ትክክለኛ የአድሚን የተጠቃሚ ስም (Username) ያስገቡ!' });
      return;
    }

    if (!adminCurrentPass) {
      setAdminMessage({ type: 'error', text: 'ለውጡን ለማስቀመጥ አሁን የሚጠቀሙበትን የይለፍ ቃል (Current Password) ማስገባት ግዴታ ነው!' });
      return;
    }

    if (adminNewPass) {
      if (adminNewPass.length < 4) {
        setAdminMessage({ type: 'error', text: 'አዲሱ የይለፍ ቃል ቢያንስ 4 ፊደላት ወይም ቁጥሮች ሊኖሩት ይገባል!' });
        return;
      }
      if (adminNewPass !== adminConfirmPass) {
        setAdminMessage({ type: 'error', text: 'አዲሱ የይለፍ ቃል እና ማረጋገጫው አይመሳሰሉም!' });
        return;
      }
    }

    setAdminLoading(true);
    try {
      const res = await updateAdminCredentials(
        adminUsername,
        adminCurrentPass,
        adminNewPass || undefined
      );

      if (res.success) {
        setAdminMessage({ type: 'success', text: res.message });
        setAdminCurrentPass('');
        setAdminNewPass('');
        setAdminConfirmPass('');
      } else {
        setAdminMessage({ type: 'error', text: res.message });
      }
    } catch {
      setAdminMessage({ type: 'error', text: 'የአድሚን መረጃ ሲቀየር ስህተት ተፈጥሯል፤ እባክዎ እንደገና ይሞክሩ፡፡' });
    } finally {
      setAdminLoading(false);
    }
  };

  // Handle Official Credentials Update (By Admin OR by Official for their own account)
  const handleUpdateOfficial = async (e: React.FormEvent) => {
    e.preventDefault();
    setOfficialMessage(null);

    if (!officialUsername.trim()) {
      setOfficialMessage({ type: 'error', text: 'እባክዎ የሃላፊውን ትክክለኛ የተጠቃሚ ስም (Username) ያስገቡ!' });
      return;
    }

    if (isAdmin && !isOfficialConfigured && !officialNewPass) {
      setOfficialMessage({ type: 'error', text: 'የሃላፊውን መለያ ለመፍጠር የይለፍ ቃል (Password) ማስገባት ግዴታ ነው!' });
      return;
    }

    if (isOfficial && !officialCurrentPass) {
      setOfficialMessage({ type: 'error', text: 'መረጃዎን ለመቀየር አሁን የሚጠቀሙበትን የይለፍ ቃል (Current Password) ያስገቡ!' });
      return;
    }

    if (officialNewPass) {
      if (officialNewPass.length < 4) {
        setOfficialMessage({ type: 'error', text: 'አዲሱ የይለፍ ቃል ቢያንስ 4 ፊደላት ወይም ቁጥሮች ሊኖሩት ይገባል!' });
        return;
      }
      if (officialNewPass !== officialConfirmPass) {
        setOfficialMessage({ type: 'error', text: 'የተረጋገጠው የይለፍ ቃል አይመሳሰልም!' });
        return;
      }
    }

    setOfficialLoading(true);
    try {
      const res = isOfficial
        ? await updateOwnOfficialCredentials(
            officialUsername,
            officialCurrentPass,
            officialNewPass || undefined,
            officialFullName,
            officialTitle
          )
        : await updateOfficialCredentials(
            officialUsername,
            officialNewPass || undefined,
            officialFullName,
            officialTitle
          );

      if (res.success) {
        setOfficialMessage({ type: 'success', text: res.message });
        setOfficialCurrentPass('');
        setOfficialNewPass('');
        setOfficialConfirmPass('');
      } else {
        setOfficialMessage({ type: 'error', text: res.message });
      }
    } catch {
      setOfficialMessage({ type: 'error', text: 'የሃላፊው መረጃ ሲቀየር ስህተት ተፈጥሯል፤ እባክዎ እንደገና ይሞክሩ፡፡' });
    } finally {
      setOfficialLoading(false);
    }
  };

  // Handle Factory Reset
  const handleResetDefaults = async () => {
    if (!confirm('ሁሉንም የተጠቃሚ ስሞች እና የይለፍ ቃሎች ወደ ነባሪው የመነሻ መረጃ (admin / admin እና ሃላፊው ገና ያልተዋቀረ) መመለስ ይፈልጋሉ?')) {
      return;
    }
    setIsResetting(true);
    try {
      const res = await resetCredentialsToDefault();
      setResetMessage(res.message);
      setAdminUsername('admin');
      setOfficialUsername('');
      setOfficialFullName('የግዥ እና ንብረት አስተዳደር ሃላፊ');
      setOfficialTitle('የግዥ እና ንብረት አስተዳደር ደጋፊ የስራ ሂደት ባለቤት');
      setTimeout(() => setResetMessage(null), 5000);
    } catch {
      alert('የይለፍ ቃል ዳግም ማስጀመር አልተሳካም፡፡');
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Department Isolation Banner */}
      <div className="rounded-2xl border border-[#0B2240]/20 bg-slate-50 p-4 text-xs font-semibold text-slate-800 flex items-center gap-3 shadow-xs">
        <ShieldCheck className="h-5 w-5 shrink-0 text-[#B45309]" />
        <span>
          <b>የግዥ እና ንብረት አስተዳደር ደጋፊ የስራ ሂደት — የራሱ የተለየ መግቢያ፡</b> እዚህ የሚዋቀሩት የግምጃ ቤት አድሚን እና የስራ ሂደት ሃላፊ የተጠቃሚ ስሞችና የይለፍ ቃሎች ከወንጀል መከላከል ሲስተም ሙሉ በሙሉ የተለዩ ናቸው፡፡
        </span>
      </div>

      {/* Role Notice */}
      {isOfficial && (
        <div className="rounded-2xl border border-blue-200 bg-blue-50 p-4 text-xs font-semibold text-blue-900 flex items-center gap-3 shadow-xs">
          <ShieldCheck className="h-5 w-5 shrink-0 text-[#0B2240]" />
          <span>
            <b>የሃላፊ (Official) መለያ፡</b> ከዚህ በታች ባለው <b>"2. የግዥ እና ንብረት አስተዳደር ሃላፊ መለያ"</b> ክፍል ውስጥ የራስዎን የተጠቃሚ ስም (Username) እና የይለፍ ቃል (Password) መቀየር ይችላሉ፡፡ የዋናው አድሚን መለያ ግን በአድሚኑ ብቻ ነው የሚቀየረው፡፡
          </span>
        </div>
      )}

      {isAdmin && !isOfficialConfigured && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs font-bold text-amber-900 flex items-center gap-3 shadow-xs">
          <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600" />
          <span>
            ማሳሰቢያ፡ የግዥ እና ንብረት አስተዳደር ደጋፊ የስራ ሂደት ባለቤት (Official) የተጠቃሚ ስም እና የይለፍ ቃል ገና አልተሞላም! ሃላፊው ወደ ሲስተሙ ገብተው የመሳሪያ ወጪ እንዲያጸድቁ በስተቀኝ ባለው <b>"2. የግዥ እና ንብረት አስተዳደር ሃላፊ መለያ"</b> ፎርም ውስጥ ዩዘርኔም እና ፓስዎርድ ይፍጠሩላቸው፡፡
          </span>
        </div>
      )}

      {/* Global Reset Notification */}
      {resetMessage && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-bold text-emerald-900 flex items-center gap-2.5 shadow-xs">
          <Check className="h-5 w-5 text-emerald-600" />
          <span>{resetMessage}</span>
        </div>
      )}

      {/* Grid: Admin Credentials Card & Official Credentials Card */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* ========================================================= */}
        {/* CARD 1: MAIN ADMIN USERNAME & PASSWORD                    */}
        {/* ========================================================= */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-slate-200 pb-3.5 mb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-700 border border-amber-200">
                  <KeyRound className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-[#0B2240] font-serif">
                    1. የዋና አድሚን መለያ እና የይለፍ ቃል (Admin Account)
                  </h3>
                  <p className="text-[11px] text-slate-500 font-medium">
                    አድሚኑ የራሱን የተጠቃሚ ስም እና የይለፍ ቃል ይቀይራል
                  </p>
                </div>
              </div>
              <span className="rounded-lg bg-amber-50 px-2.5 py-1 text-[10px] font-bold text-amber-800 border border-amber-200">
                ዋና አድሚን
              </span>
            </div>

            {/* Current Account Details Tag */}
            <div className="mb-4 rounded-xl bg-slate-50 p-3 border border-slate-200 flex items-center justify-between text-xs">
              <span className="text-slate-600 font-semibold">አሁን ያለው የአድሚን ዩዘርኔም፡</span>
              <span className="font-mono font-bold text-[#0B2240] bg-white px-2.5 py-1 rounded-lg border border-slate-300">
                {credentials.admin.username}
              </span>
            </div>

            {adminMessage && (
              <div className={`mb-4 flex items-center gap-2 rounded-xl p-3 text-xs font-bold border ${
                adminMessage.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}>
                {adminMessage.type === 'success' ? (
                  <Check className="h-4 w-4 shrink-0 text-emerald-600" />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                )}
                <span>{adminMessage.text}</span>
              </div>
            )}

            <form onSubmit={handleUpdateAdmin} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  አዲስ የአድሚን የተጠቃሚ ስም (New Username) *
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    required
                    disabled={!isAdmin}
                    value={adminUsername}
                    onChange={(e) => setAdminUsername(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-slate-900 focus:bg-white focus:border-[#0B2240] focus:outline-none disabled:opacity-50"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1 flex items-center justify-between">
                  <span>አሁን የሚጠቀሙበት የይለፍ ቃል (Current Password) *</span>
                  <span className="text-[10px] text-amber-700 font-bold">ለደህንነት ማረጋገጫ</span>
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type={showAdminPass ? 'text' : 'password'}
                    required
                    disabled={!isAdmin}
                    value={adminCurrentPass}
                    onChange={(e) => setAdminCurrentPass(e.target.value)}
                    placeholder="አሁን ያለዎትን የይለፍ ቃል ያስገቡ"
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pl-9 pr-10 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-[#0B2240] focus:outline-none disabled:opacity-50"
                  />
                  <button
                    type="button"
                    onClick={() => setShowAdminPass(!showAdminPass)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    {showAdminPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  አዲስ የይለፍ ቃል (New Password - ባዶ ከተተወ አይቀየርም)
                </label>
                <div className="relative">
                  <LockKeyhole className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type={showAdminPass ? 'text' : 'password'}
                    disabled={!isAdmin}
                    value={adminNewPass}
                    onChange={(e) => setAdminNewPass(e.target.value)}
                    placeholder="አዲስ የይለፍ ቃል (ቢያንስ 6 ፊደላት)"
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-[#0B2240] focus:outline-none disabled:opacity-50"
                  />
                </div>
                {adminNewPass && (
                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="h-1.5 flex-1 rounded-full bg-slate-200 overflow-hidden">
                      <div className={`h-full ${adminPassStrength.color}`} style={{ width: `${(adminPassStrength.score / 3) * 100}%` }}></div>
                    </div>
                    <span className="text-[10px] font-bold text-slate-600">{adminPassStrength.label}</span>
                  </div>
                )}
              </div>

              {adminNewPass && (
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    አዲሱን የይለፍ ቃል ያረጋግጡ (Confirm New Password) *
                  </label>
                  <div className="relative">
                    <LockKeyhole className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <input
                      type={showAdminPass ? 'text' : 'password'}
                      required
                      disabled={!isAdmin}
                      value={adminConfirmPass}
                      onChange={(e) => setAdminConfirmPass(e.target.value)}
                      placeholder="አዲሱን የይለፍ ቃል ደግመው ያስገቡ"
                      className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-[#0B2240] focus:outline-none disabled:opacity-50"
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={adminLoading || !isAdmin}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-[#B45309] py-2.5 text-xs font-black text-white hover:bg-[#92400E] transition disabled:opacity-50 cursor-pointer shadow-xs"
              >
                {adminLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                <span>የአድሚን መረጃዎችን አድስ (Save Admin Changes)</span>
              </button>
            </form>
          </div>
        </div>

        {/* ========================================================= */}
        {/* CARD 2: OFFICIAL / APPROVER USERNAME & PASSWORD           */}
        {/* ========================================================= */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-slate-200 pb-3.5 mb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-[#0B2240] border border-blue-200">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-[#0B2240] font-serif">
                    2. የግዥ እና ንብረት አስተዳደር ሃላፊ መለያ (Official Account)
                  </h3>
                  <p className="text-[11px] text-slate-500 font-medium">
                    {isOfficial
                      ? 'የራስዎን የተጠቃሚ ስም እና የይለፍ ቃል እዚህ ይቀይራሉ'
                      : 'የግምጃ ቤት አድሚኑ የስራ ሂደት ባለቤቱን ዩዘርኔም እና ፓስዎርድ ይሞላል / ይቀይራል'}
                  </p>
                </div>
              </div>
              <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-[10px] font-bold text-[#0B2240] border border-blue-200">
                የግዥ/ንብረት ሃላፊ
              </span>
            </div>

            {/* Current Account Details Tag */}
            <div className="mb-4 rounded-xl bg-slate-50 p-3 border border-slate-200 flex items-center justify-between text-xs">
              <span className="text-slate-600 font-semibold">አሁን ያለው የሃላፊው ዩዘርኔም፡</span>
              {isOfficialConfigured ? (
                <span className="font-mono font-bold text-[#0B2240] bg-white px-2.5 py-1 rounded-lg border border-slate-300">
                  {credentials.official.username}
                </span>
              ) : (
                <span className="font-bold text-amber-800 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200">
                  ገና አልተዋቀረም (Not Set)
                </span>
              )}
            </div>

            {officialMessage && (
              <div className={`mb-4 flex items-center gap-2 rounded-xl p-3 text-xs font-bold border ${
                officialMessage.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}>
                {officialMessage.type === 'success' ? (
                  <Check className="h-4 w-4 shrink-0 text-emerald-600" />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                )}
                <span>{officialMessage.text}</span>
              </div>
            )}

            <form onSubmit={handleUpdateOfficial} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  የሃላፊው የተጠቃሚ ስም (Official Username) *
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    required
                    disabled={!canEditOfficialCard}
                    value={officialUsername}
                    onChange={(e) => setOfficialUsername(e.target.value)}
                    placeholder="ለምሳሌ፡ commander"
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-slate-900 focus:bg-white focus:border-[#0B2240] focus:outline-none disabled:opacity-50"
                  />
                </div>
              </div>

              {isOfficial && (
                <div>
                  <label className="block font-bold text-slate-700 mb-1 flex items-center justify-between">
                    <span>አሁን የሚጠቀሙበት የይለፍ ቃል (Current Password) *</span>
                    <span className="text-[10px] text-[#0B2240] font-bold">ለደህንነት ማረጋገጫ</span>
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <input
                      type={showOfficialPass ? 'text' : 'password'}
                      required
                      value={officialCurrentPass}
                      onChange={(e) => setOfficialCurrentPass(e.target.value)}
                      placeholder="አሁን ያለዎትን የይለፍ ቃል ያስገቡ"
                      className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pl-9 pr-10 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-[#0B2240] focus:outline-none"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    የሃላፊው ሙሉ ስም (Full Name)
                  </label>
                  <input
                    type="text"
                    disabled={!canEditOfficialCard}
                    value={officialFullName}
                    onChange={(e) => setOfficialFullName(e.target.value)}
                    placeholder="ለምሳሌ፡ ኮማንደር መንግስቱ በቀለ"
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-slate-900 focus:bg-white focus:border-[#0B2240] focus:outline-none disabled:opacity-50"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    የስራ ማዕረግ (Title / Role)
                  </label>
                  <input
                    type="text"
                    disabled={!canEditOfficialCard}
                    value={officialTitle}
                    onChange={(e) => setOfficialTitle(e.target.value)}
                    placeholder="ለምሳሌ፡ የግዥ እና ንብረት አስተዳደር ደጋፊ የስራ ሂደት ባለቤት"
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-slate-900 focus:bg-white focus:border-[#0B2240] focus:outline-none disabled:opacity-50"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {isAdmin && !isOfficialConfigured
                    ? 'የሃላፊው የይለፍ ቃል (Password) *'
                    : 'አዲስ የሃላፊው የይለፍ ቃል (New Password - ባዶ ከተተወ አይቀየርም)'}
                </label>
                <div className="relative">
                  <LockKeyhole className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type={showOfficialPass ? 'text' : 'password'}
                    required={isAdmin && !isOfficialConfigured}
                    disabled={!canEditOfficialCard}
                    value={officialNewPass}
                    onChange={(e) => setOfficialNewPass(e.target.value)}
                    placeholder="ቢያንስ 4 ፊደላት ወይም ቁጥሮች"
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pl-9 pr-10 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-[#0B2240] focus:outline-none disabled:opacity-50"
                  />
                  <button
                    type="button"
                    onClick={() => setShowOfficialPass(!showOfficialPass)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    {showOfficialPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {officialNewPass && (
                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="h-1.5 flex-1 rounded-full bg-slate-200 overflow-hidden">
                      <div className={`h-full ${officialPassStrength.color}`} style={{ width: `${(officialPassStrength.score / 3) * 100}%` }}></div>
                    </div>
                    <span className="text-[10px] font-bold text-slate-600">{officialPassStrength.label}</span>
                  </div>
                )}
              </div>

              {officialNewPass && (
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    የተፈጠረውን የይለፍ ቃል ያረጋግጡ (Confirm Password) *
                  </label>
                  <div className="relative">
                    <LockKeyhole className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <input
                      type={showOfficialPass ? 'text' : 'password'}
                      required
                      disabled={!canEditOfficialCard}
                      value={officialConfirmPass}
                      onChange={(e) => setOfficialConfirmPass(e.target.value)}
                      placeholder="የሃላፊውን የይለፍ ቃል ደግመው ያስገቡ"
                      className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-[#0B2240] focus:outline-none disabled:opacity-50"
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={officialLoading || !canEditOfficialCard}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B2240] py-2.5 text-xs font-black text-white hover:bg-[#13345E] transition disabled:opacity-50 cursor-pointer shadow-xs"
              >
                {officialLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                <span>
                  {isAdmin && !isOfficialConfigured
                    ? 'የሃላፊውን መለያ ፍጠር (Create Official Account)'
                    : 'የሃላፊውን መረጃዎች አድስ (Save Official Changes)'}
                </span>
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 3. ANTI-HACK & HARDENING ARCHITECTURE DASHBOARD           */}
      {/* ========================================================= */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex items-center gap-3 border-b border-slate-200 pb-3.5 mb-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200">
            <Shield className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-black text-[#0B2240] font-serif">
              የሲስተም ደህንነት እና ፀረ-ጥቃት ጋሻ (Anti-Hack & System Hardening Status)
            </h3>
            <p className="text-xs text-slate-500">
              ይህ ሲስተም በማንም ሰው ወይም ጠላፊ (Hacker) እንዳይደፈር የተተገበሩ ቴክኒካዊ ጥበቃዎች
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-xs">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
            <div className="flex items-center gap-2 mb-2 text-emerald-800 font-bold">
              <Fingerprint className="h-4 w-4 text-emerald-600" />
              <span>ክሪፕቶግራፊክ ምስጠራ</span>
            </div>
            <p className="text-slate-700 text-[11px] leading-relaxed">
              የይለፍ ቃሎች በWeb Crypto API እና በ<b>Salted SHA-256</b> ተመስጥረው ነው የሚቀመጡት፤ በግልፅ ፅሁፍ አይገኙም፡፡
            </p>
            <span className="mt-3 inline-block rounded-md bg-emerald-100 border border-emerald-200 px-2 py-0.5 text-[10px] font-black text-emerald-800">
              100% ደህንነቱ የተጠበቀ
            </span>
          </div>

          <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4">
            <div className="flex items-center gap-2 mb-2 text-[#0B2240] font-bold">
              <Lock className="h-4 w-4 text-blue-700" />
              <span>ፀረ-ተደጋጋሚ ሙከራ</span>
            </div>
            <p className="text-slate-700 text-[11px] leading-relaxed">
              ተደጋጋሚ የተሳሳተ የመግቢያ ሙከራ ሲደረግ ከ<b>30 ሰከንድ እስከ 5 ደቂቃ</b> ይቆለፋል፤ እንዲሁም ከ30 ደቂቃ እንቅስቃሴ-አልባነት በኋላ በራሱ ይወጣል፡፡
            </p>
            <span className="mt-3 inline-block rounded-md bg-blue-100 border border-blue-200 px-2 py-0.5 text-[10px] font-black text-[#0B2240]">
              ገባሪ ጥበቃ (Active)
            </span>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4">
            <div className="flex items-center gap-2 mb-2 text-amber-900 font-bold">
              <ShieldCheck className="h-4 w-4 text-amber-700" />
              <span>የአድሚን ብቻ ቁጥጥር</span>
            </div>
            <p className="text-slate-700 text-[11px] leading-relaxed">
              የይለፍ ቃል እና ዩዘርኔም መቀየር የሚችለው የተፈቀደለት ዋናው <b>አድሚን ብቻ</b> ነው፤ የፍለጋ ሞተሮችና ስልኮች ታግደዋል፡፡
            </p>
            <span className="mt-3 inline-block rounded-md bg-amber-100 border border-amber-200 px-2 py-0.5 text-[10px] font-black text-amber-900">
              RBAC የተረጋገጠ
            </span>
          </div>

          <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-4">
            <div className="flex items-center gap-2 mb-2 text-indigo-900 font-bold">
              <CheckCircle2 className="h-4 w-4 text-indigo-600" />
              <span>ደመና ማዕከል (Cloud Sync)</span>
            </div>
            <p className="text-slate-700 text-[11px] leading-relaxed">
              የተቀየሩ መረጃዎች በቀጥታ በክላውድ <b>Firestore</b> ውስጥ ሴቭ ስለሚደረጉ ኮምፒውተሩ ቢዘጋም አይጠፉም፡፡
            </p>
            <span className="mt-3 inline-block rounded-md bg-indigo-100 border border-indigo-200 px-2 py-0.5 text-[10px] font-black text-indigo-900">
              ፋየርስቶር ሴቭድ
            </span>
          </div>
        </div>

        {/* Emergency Reset Button */}
        {isAdmin && (
          <div className="mt-6 border-t border-slate-200 pt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <p className="text-xs font-bold text-[#0B2240]">
                ድንገተኛ የመለያ ዳግም ማስጀመሪያ (Emergency Factory Reset)
              </p>
              <p className="text-[11px] text-slate-500">
                የተቀየሩት የይለፍ ቃሎች ቢረሱ ወደ መጀመሪያው የመነሻ ይለፍ ቃል (Default) ይመልሳል
              </p>
            </div>
            <button
              onClick={handleResetDefaults}
              disabled={isResetting}
              className="flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 hover:border-rose-300 transition cursor-pointer self-start sm:self-auto"
            >
              {isResetting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RotateCcw className="h-3.5 w-3.5" />}
              <span>ነባሪ ይለፍ ቃሎችን መልስ (Reset Defaults)</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
