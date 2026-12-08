import React, { useState, useEffect } from 'react';
import { useSystem } from '../context/SystemContext.tsx';
import { PoliceDigitalIdRecord, PoliceIdFirebaseConfig } from '../types/index.ts';
import {
  Upload,
  RotateCcw,
  Check,
  Shield,
  Flag,
  PenTool,
  Phone,
  Sparkles,
  Loader2,
  Wand2,
  KeyRound,
  Palette,
  IdCard,
  Database,
  RefreshCw,
  Plus,
  Search,
  Eye,
  X,
  AlertTriangle,
  CheckCircle2,
  Copy,
  LogIn,
  LogOut,
  Lock,
} from 'lucide-react';
import { compressImage } from '../utils/imageCompressor.ts';
import { SecuritySettings } from './SecuritySettings.tsx';
import { PoliceDigitalIdPreview } from './PoliceDigitalIdPreview.tsx';

export const SystemSettings: React.FC = () => {
  const {
    branding,
    updateBranding,
    resetBrandingToDefaults,
    policeDigitalIds,
    policeIdConnection,
    policeIdSyncStatus,
    policeIdError,
    records,
    refreshFromFirestore,
    addOrUpdatePoliceDigitalId,
    renewPoliceDigitalId,
    connectPoliceIdDatabase,
    policeIdAuthEmail,
    signInPoliceIdSystem,
    signOutPoliceIdSystem,
  } = useSystem();
  const [activeTab, setActiveTab] = useState<'branding' | 'security' | 'policeId'>('branding');
  const [phone, setPhone] = useState(branding.contactPhone);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  // Police Digital ID Tab state
  const [connForm, setConnForm] = useState<PoliceIdFirebaseConfig>(policeIdConnection);
  const [connSaving, setConnSaving] = useState(false);
  const [connMsg, setConnMsg] = useState<string | null>(null);
  const [extAuthEmail, setExtAuthEmail] = useState('');
  const [extAuthPassword, setExtAuthPassword] = useState('');
  const [extAuthLoading, setExtAuthLoading] = useState(false);
  const [extAuthFeedback, setExtAuthFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [copiedRule, setCopiedRule] = useState(false);
  const [policeSearch, setPoliceSearch] = useState('');
  const [previewPoliceRecord, setPreviewPoliceRecord] = useState<PoliceDigitalIdRecord | null>(null);
  const [showAddPoliceModal, setShowAddPoliceModal] = useState(false);
  const [newPolForm, setNewPolForm] = useState({
    digitalIdNumber: '',
    fullName: '',
    rank: 'ኮንስታብል',
    department: 'የወንጀል መከላከል መምሪያ',
    zone: 'አሶሳ ዞን',
    woreda: 'አሶሳ ከተማ',
    kebele: 'ቀበሌ 01',
    phoneNumber: '',
    bloodGroup: 'O+',
    photoUrl: '',
    frontCardImageUrl: '',
    backCardImageUrl: '',
    issueDate: new Date().toISOString().split('T')[0],
    expiryDate: new Date(new Date().setFullYear(new Date().getFullYear() + 2)).toISOString().split('T')[0],
    status: 'ACTIVE' as 'ACTIVE' | 'EXPIRED' | 'SUSPENDED',
  });

  useEffect(() => {
    setConnForm(policeIdConnection);
  }, [policeIdConnection]);

  useEffect(() => {
    setPhone(branding.contactPhone);
  }, [branding.contactPhone]);

  const handleFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    field:
      | 'policeLogo'
      | 'watermarkLogo'
      | 'bgrsFlag'
      | 'ethiopiaFlag'
      | 'officialStampSeal'
      | 'defaultApproverSignature'
      | 'defaultRegistrarSignature'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setSaveError(null);
    try {
      const compressedDataUrl = await compressImage(file, 720, 720, 0.9);

      const saved =
        field === 'policeLogo'
          ? await updateBranding({
              policeLogo: compressedDataUrl,
              watermarkLogo: compressedDataUrl,
            })
          : await updateBranding({ [field]: compressedDataUrl });
      if (saved) {
        triggerSuccess();
      } else {
        setSaveError('ምስሉ በዚህ ኮምፒውተር ላይ ተቀምጧል፤ ነገር ግን ወደ ፋየርስቶር (Firestore) መላክ አልተቻለም፡፡ የኢንተርኔት ወይም የFirestore ፈቃድ ያረጋግጡ፡፡');
      }
    } catch (err) {
      console.error('Failed to compress/save image:', err);
      setSaveError('ምስሉን ማዘጋጀት አልተቻለም፤ እባክዎ አነስ ያለ መጠን ያለው ፎቶ ይምረጡ፡፡');
    } finally {
      setIsUploading(false);
    }
  };

  const handleAutoConvertWatermark = async () => {
    if (!branding.policeLogo) return;
    setIsUploading(true);
    setSaveError(null);
    try {
      const saved = await updateBranding({ watermarkLogo: branding.policeLogo });
      if (saved) triggerSuccess();
      else setSaveError('ዋተርማርኩን ወደ ፋየርስቶር (Firestore) መላክ አልተቻለም፡፡');
    } catch (err) {
      console.error('Failed to sync watermark:', err);
    } finally {
      setIsUploading(false);
    }
  };

  const triggerSuccess = () => {
    setSaveError(null);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 4000);
  };

  const handleSavePhone = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsUploading(true);
    setSaveError(null);
    const saved = await updateBranding({ contactPhone: phone });
    setIsUploading(false);
    if (saved) triggerSuccess();
    else setSaveError('ስልክ ቁጥሩን ወደ ፋየርስቶር (Firestore) መላክ አልተቻለም፡፡');
  };

  const handleSaveConnConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setConnSaving(true);
    setConnMsg(null);
    const ok = await connectPoliceIdDatabase(connForm);
    setConnSaving(false);
    setConnMsg(
      ok
        ? 'የፖሊስ ዲጂታል መታወቂያ ሲስተም ዳታቤዝ ግንኙነት በተሳካ ሁኔታ ተዘምኗል!'
        : 'ማስተካከያው ተቀምጧል፤ ነገር ግን ከውጪው ዳታቤዝ ጋር መገናኘት አልተቻለም።'
    );
    setTimeout(() => setConnMsg(null), 5000);
  };

  const handlePoliceImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    field: 'photoUrl' | 'frontCardImageUrl' | 'backCardImageUrl'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImage(file, 900, 900, 0.88);
      setNewPolForm((prev) => ({ ...prev, [field]: dataUrl }));
    } catch {
      alert('ምስሉን ማዘጋጀት አልተቻለም።');
    }
  };

  const handleAddPoliceMemberSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPolForm.digitalIdNumber.trim() || !newPolForm.fullName.trim()) {
      alert('እባክዎ የፖሊስ ዲጂታል መታወቂያ ቁጥር እና ሙሉ ስም ያስገቡ።');
      return;
    }
    addOrUpdatePoliceDigitalId({
      ...newPolForm,
      digitalIdNumber: newPolForm.digitalIdNumber.trim(),
      fullName: newPolForm.fullName.trim(),
      photoUrl: newPolForm.photoUrl || branding.policeLogo,
      lastRenewedAt: new Date().toISOString(),
    });
    setShowAddPoliceModal(false);
    setNewPolForm({
      digitalIdNumber: '',
      fullName: '',
      rank: 'ኮንስታብል',
      department: 'የወንጀል መከላከል መምሪያ',
      zone: 'አሶሳ ዞን',
      woreda: 'አሶሳ ከተማ',
      kebele: 'ቀበሌ 01',
      phoneNumber: '',
      bloodGroup: 'O+',
      photoUrl: '',
      frontCardImageUrl: '',
      backCardImageUrl: '',
      issueDate: new Date().toISOString().split('T')[0],
      expiryDate: new Date(new Date().setFullYear(new Date().getFullYear() + 2)).toISOString().split('T')[0],
      status: 'ACTIVE',
    });
    triggerSuccess();
  };

  const filteredPoliceIds = policeDigitalIds.filter((p) => {
    const q = policeSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      p.digitalIdNumber.toLowerCase().includes(q) ||
      p.fullName.toLowerCase().includes(q) ||
      (p.rank || '').toLowerCase().includes(q) ||
      (p.department || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Top Tab Switcher */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('branding')}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition cursor-pointer ${
            activeTab === 'branding'
              ? 'bg-[#0B2240] text-white shadow-xs'
              : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200'
          }`}
        >
          <Palette className="h-4 w-4" />
          <span>የሲስተም አርማዎችና ሰንደቅ አላማዎች (Branding)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('security')}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition cursor-pointer ${
            activeTab === 'security'
              ? 'bg-[#0B2240] text-white shadow-xs'
              : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200'
          }`}
        >
          <KeyRound className="h-4 w-4 text-amber-500" />
          <span>የደህንነትና የይለፍ ቃል (Security)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('policeId')}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition cursor-pointer ${
            activeTab === 'policeId'
              ? 'bg-[#0B2240] text-white shadow-xs'
              : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200'
          }`}
        >
          <IdCard className="h-4 w-4 text-emerald-500" />
          <span>የፖሊስ ዲጂታል መታወቂያ ማገናኛ ({policeDigitalIds.length})</span>
        </button>
      </div>

      {activeTab === 'security' ? (
        <SecuritySettings />
      ) : activeTab === 'policeId' ? (
        <div className="space-y-6">
          {/* Header & External DB Status */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <h2 className="text-lg font-black text-[#0B2240] flex items-center gap-2">
                  <Database className="h-5 w-5 text-emerald-700" />
                  የፖሊስ ዲጂታል መታወቂያ ሲስተም ግንኙነት ({connForm.projectId || 'bg-police-id-system'})
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  ለፖሊስ አባላት የሚሰጥ መሳሪያ (ሽጉጥ/ሌላ) ከፖሊስ ዲጂታል መታወቂያ ጋር ስለሚተሳሰር የዲጂታል መታወቂያው ሲታደስ ወይም ሲያበቃ የመሳሪያ ፈቃዱም አብሮ በቀጥታ ይታደሳል ወይም ይታገዳል።
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold border ${
                    policeIdSyncStatus === 'synced'
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : policeIdSyncStatus === 'syncing'
                      ? 'bg-amber-50 text-amber-800 border-amber-200'
                      : 'bg-slate-100 text-slate-700 border-slate-200'
                  }`}
                >
                  {policeIdSyncStatus === 'synced'
                    ? 'ከውጪው ሲስተም ጋር ተገናኝቷል'
                    : policeIdSyncStatus === 'syncing'
                    ? 'በመገናኘት ላይ...'
                    : 'የውስጥ / ከመስመር ውጭ'}
                </span>
                <button
                  type="button"
                  onClick={() => setShowAddPoliceModal(true)}
                  className="flex items-center gap-1.5 rounded-xl bg-[#0B2240] px-4 py-2 text-xs font-bold text-white hover:bg-[#13345E] transition cursor-pointer"
                >
                  <Plus className="h-4 w-4 text-amber-400" />
                  አዲስ ዲጂታል መታወቂያ መዝግብ
                </button>
              </div>
            </div>

            {connMsg && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-bold text-emerald-900">
                {connMsg}
              </div>
            )}

            {policeIdError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-bold text-rose-900">
                {policeIdError}
              </div>
            )}

            <form onSubmit={handleSaveConnConfig} className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={connForm.enabled}
                    onChange={(e) => setConnForm({ ...connForm, enabled: e.target.checked })}
                    className="rounded border-slate-300 text-[#0B2240]"
                  />
                  ከውጪው የፖሊስ ዲጂታል መታወቂያ ፋየርቤዝ ሲስተም ጋር በቀጥታ ይገናኝ (Enable External Firebase Sync)
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Project ID</label>
                  <input
                    type="text"
                    value={connForm.projectId}
                    onChange={(e) => setConnForm({ ...connForm, projectId: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Auth Domain</label>
                  <input
                    type="text"
                    value={connForm.authDomain}
                    onChange={(e) => setConnForm({ ...connForm, authDomain: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Collection Name</label>
                  <input
                    type="text"
                    value={connForm.collectionName || 'ids'}
                    onChange={(e) => setConnForm({ ...connForm, collectionName: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">API Key</label>
                  <input
                    type="text"
                    value={connForm.apiKey}
                    onChange={(e) => setConnForm({ ...connForm, apiKey: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">App ID</label>
                  <input
                    type="text"
                    value={connForm.appId}
                    onChange={(e) => setConnForm({ ...connForm, appId: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-xs"
                  />
                </div>
                <div className="flex items-end">
                  <button
                    type="submit"
                    disabled={connSaving}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B2240] py-2 text-xs font-bold text-white hover:bg-[#13345E] transition cursor-pointer disabled:opacity-50"
                  >
                    {connSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4 text-amber-400" />}
                    ግንኙነቱን አስቀምጥና አገናኝ
                  </button>
                </div>
              </div>
            </form>

            {/* External bg-police-id-system Authentication & Firestore Rule Fix */}
            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/70 p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h4 className="text-xs font-black text-[#0B2240] flex items-center gap-1.5">
                    <Lock className="h-4 w-4 text-amber-600" />
                    የውጪው ሲስተም ({connForm.projectId || 'bg-police-id-system'}) ፈቃድ እና መግቢያ
                  </h4>
                  <p className="text-[11px] text-slate-700 mt-0.5">
                    &ldquo;Firestore permission-denied&rdquo; ካጋጠመዎት፦ በፖሊስ ዲጂታል መታወቂያ ሲስተም አካውንትዎ ይግቡ ወይም በFirebase Console ውስጥ የማንበብ ፈቃድ ይስጡ፡፡
                  </p>
                </div>
                {policeIdAuthEmail && (
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-900">
                      ገብተዋል፡ {policeIdAuthEmail}
                    </span>
                    <button
                      type="button"
                      onClick={() => signOutPoliceIdSystem()}
                      className="flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-50 cursor-pointer"
                    >
                      <LogOut className="h-3.5 w-3.5" /> ውጣ
                    </button>
                  </div>
                )}
              </div>

              {!policeIdAuthEmail && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-end">
                  <div>
                    <label className="block text-[10.5px] font-bold text-slate-700 mb-1">
                      የbg-police-id-system ኢሜይል (Email)
                    </label>
                    <input
                      type="email"
                      value={extAuthEmail}
                      onChange={(e) => setExtAuthEmail(e.target.value)}
                      placeholder="admin@bgpolice.gov.et"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[10.5px] font-bold text-slate-700 mb-1">
                      የይለፍ ቃል (Password)
                    </label>
                    <input
                      type="password"
                      value={extAuthPassword}
                      onChange={(e) => setExtAuthPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={extAuthLoading || !extAuthEmail.trim() || !extAuthPassword}
                    onClick={async () => {
                      setExtAuthLoading(true);
                      setExtAuthFeedback(null);
                      const res = await signInPoliceIdSystem(extAuthEmail, extAuthPassword);
                      setExtAuthLoading(false);
                      setExtAuthFeedback({ ok: res.success, text: res.message });
                      if (res.success) {
                        setExtAuthPassword('');
                      }
                    }}
                    className="flex items-center justify-center gap-1.5 rounded-xl bg-[#0B2240] px-4 py-2 text-xs font-bold text-white hover:bg-[#13345E] disabled:opacity-50 cursor-pointer"
                  >
                    {extAuthLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4 text-amber-400" />}
                    <span>ወደ ዲጂታል መታወቂያ ሲስተም ግባ</span>
                  </button>
                </div>
              )}

              {extAuthFeedback && (
                <div
                  className={`rounded-lg border p-2 text-[11px] font-bold ${
                    extAuthFeedback.ok
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                      : 'border-rose-200 bg-rose-50 text-rose-900'
                  }`}
                >
                  {extAuthFeedback.text}
                </div>
              )}

              <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-slate-800">
                    አማራጭ 2 (ያለ Login በሁሉም ኮምፒውተር እንዲያነብ): በ<code className="font-mono text-[#0B2240]">bg-police-id-system</code> Firebase Console &rarr; Firestore Rules ውስጥ ይህን ያክሉ:
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const snippet = `match /${connForm.collectionName || 'ids'}/{id} {\n  allow read: if true;\n}`;
                      navigator.clipboard?.writeText(snippet).then(() => {
                        setCopiedRule(true);
                        setTimeout(() => setCopiedRule(false), 2500);
                      });
                    }}
                    className="flex items-center gap-1 rounded-md border border-slate-300 bg-slate-50 px-2 py-1 text-[10px] font-bold text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
                  >
                    {copiedRule ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                    {copiedRule ? 'ተቀድቷል' : 'Rule ቅዳ'}
                  </button>
                </div>
                <pre className="rounded bg-slate-900 px-3 py-2 text-[10.5px] font-mono text-emerald-300 overflow-x-auto">{`match /${connForm.collectionName || 'ids'}/{id} {\n  allow read: if true;\n}`}</pre>
              </div>
            </div>
          </div>

          {/* Searchable Police Digital ID Records & Auto-Sync Control */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-black text-[#0B2240]">
                  የተመዘገቡ የፖሊስ ዲጂታል መታወቂያዎች ({filteredPoliceIds.length})
                </h3>
                <p className="text-xs text-slate-500">
                  የፖሊስ መታወቂያውን ሲያድሱ ወይም ሲያግዱ የተገናኙ የመሳሪያ ፈቃዶች በራስ-ሰር ይዘምናሉ
                </p>
              </div>
              <div className="relative w-full sm:w-72">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={policeSearch}
                  onChange={(e) => setPoliceSearch(e.target.value)}
                  placeholder="በመታወቂያ ቁጥር፣ ስም ወይም ማዕረግ..."
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-xs focus:border-[#0B2240] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-bold">
                    <th className="py-2.5 px-3">የፖሊስ አባል</th>
                    <th className="py-2.5 px-3">ዲጂታል መታወቂያ ቁጥር</th>
                    <th className="py-2.5 px-3">ክፍል / አድራሻ</th>
                    <th className="py-2.5 px-3">የሚያበቃበት ቀን</th>
                    <th className="py-2.5 px-3">የተገናኙ መሳሪያዎች</th>
                    <th className="py-2.5 px-3">ሁኔታ</th>
                    <th className="py-2.5 px-3 text-right">እርምጃ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredPoliceIds.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-500">
                        ምንም የፖሊስ ዲጂታል መታወቂያ አልተገኘም።
                      </td>
                    </tr>
                  ) : (
                    filteredPoliceIds.map((p) => {
                      const linkedCount = records.filter(
                        (r) =>
                          (r.policeDigitalIdNumber || '').trim().toLowerCase() ===
                          p.digitalIdNumber.trim().toLowerCase()
                      ).length;
                      const isDateExpired = p.expiryDate ? new Date(p.expiryDate) < new Date() : false;
                      const isActive = p.status === 'ACTIVE' && !isDateExpired;
                      const nextTwoYears = new Date(new Date().setFullYear(new Date().getFullYear() + 2))
                        .toISOString()
                        .split('T')[0];
                      const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];

                      return (
                        <tr key={p.id} className="hover:bg-slate-50">
                          <td className="py-2.5 px-3">
                            <div className="flex items-center gap-2.5">
                              <img
                                src={p.photoUrl || branding.policeLogo}
                                alt={p.fullName}
                                className="h-8 w-8 rounded-lg object-cover border border-slate-200 bg-slate-100 shrink-0"
                              />
                              <div>
                                <div className="font-bold text-slate-900">{p.fullName}</div>
                                <div className="text-[10px] text-slate-500">{p.rank}</div>
                              </div>
                            </div>
                          </td>
                          <td className="py-2.5 px-3 font-mono font-bold text-[#0B2240]">
                            {p.digitalIdNumber}
                          </td>
                          <td className="py-2.5 px-3 text-slate-600">
                            <div>{p.department}</div>
                            <div className="text-[10px] text-slate-400">
                              {p.zone} • {p.phoneNumber}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 font-mono tabular-nums text-slate-800">
                            {p.expiryDate || '-'}
                          </td>
                          <td className="py-2.5 px-3 font-bold text-indigo-800 tabular-nums">
                            {linkedCount} መሳሪያ
                          </td>
                          <td className="py-2.5 px-3">
                            <span
                              className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-bold border ${
                                isActive
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                  : 'bg-rose-50 text-rose-800 border-rose-200'
                              }`}
                            >
                              {isActive ? (
                                <>
                                  <CheckCircle2 className="h-3 w-3" /> ንቁ (ACTIVE)
                                </>
                              ) : (
                                <>
                                  <AlertTriangle className="h-3 w-3" /> {p.status === 'SUSPENDED' ? 'የታገደ' : 'ጊዜው ያለፈበት'}
                                </>
                              )}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => setPreviewPoliceRecord(p)}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[10px] font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                              >
                                <Eye className="h-3 w-3" /> ፊት/ኋላ እይ
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  renewPoliceDigitalId(p.digitalIdNumber, nextTwoYears, 'ACTIVE');
                                  triggerSuccess();
                                }}
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-emerald-800 cursor-pointer"
                              >
                                <RefreshCw className="h-3 w-3" /> አድስ
                              </button>
                              {isActive && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    renewPoliceDigitalId(p.digitalIdNumber, yesterday, 'EXPIRED');
                                    triggerSuccess();
                                  }}
                                  className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-rose-700 cursor-pointer"
                                >
                                  አግድ
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Front & Back Preview Modal */}
          {previewPoliceRecord && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
              <div className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                  <h3 className="text-base font-black text-[#0B2240]">
                    የፖሊስ ዲጂታል መታወቂያ (ፊት እና ኋላ) — {previewPoliceRecord.fullName} ({previewPoliceRecord.digitalIdNumber})
                  </h3>
                  <button
                    type="button"
                    onClick={() => setPreviewPoliceRecord(null)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
                <PoliceDigitalIdPreview record={previewPoliceRecord} branding={branding} />
              </div>
            </div>
          )}

          {/* Add New Police Digital ID Modal */}
          {showAddPoliceModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
              <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                  <h3 className="text-base font-black text-[#0B2240]">
                    አዲስ የፖሊስ ዲጂታል መታወቂያ መመዝገቢያ
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowAddPoliceModal(false)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <form onSubmit={handleAddPoliceMemberSubmit} className="space-y-4 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">ዲጂታል መታወቂያ ቁጥር *</label>
                      <input
                        type="text"
                        required
                        placeholder="ምሳሌ፡ BGRS-POL-0005"
                        value={newPolForm.digitalIdNumber}
                        onChange={(e) => setNewPolForm({ ...newPolForm, digitalIdNumber: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">ሙሉ ስም *</label>
                      <input
                        type="text"
                        required
                        value={newPolForm.fullName}
                        onChange={(e) => setNewPolForm({ ...newPolForm, fullName: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">ማዕረግ</label>
                      <input
                        type="text"
                        value={newPolForm.rank}
                        onChange={(e) => setNewPolForm({ ...newPolForm, rank: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">የስራ ክፍል / መምሪያ</label>
                      <input
                        type="text"
                        value={newPolForm.department}
                        onChange={(e) => setNewPolForm({ ...newPolForm, department: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">ስልክ ቁጥር</label>
                      <input
                        type="text"
                        value={newPolForm.phoneNumber}
                        onChange={(e) => setNewPolForm({ ...newPolForm, phoneNumber: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">ዞን / ወረዳ</label>
                      <input
                        type="text"
                        value={newPolForm.zone}
                        onChange={(e) => setNewPolForm({ ...newPolForm, zone: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">የተሰጠበት ቀን</label>
                      <input
                        type="date"
                        value={newPolForm.issueDate}
                        onChange={(e) => setNewPolForm({ ...newPolForm, issueDate: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">የሚያበቃበት ቀን</label>
                      <input
                        type="date"
                        value={newPolForm.expiryDate}
                        onChange={(e) => setNewPolForm({ ...newPolForm, expiryDate: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                    <label className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 p-3 cursor-pointer hover:bg-slate-100">
                      <Upload className="h-4 w-4 text-[#0B2240] mb-1" />
                      <span className="font-bold text-[11px]">{newPolForm.photoUrl ? 'ጉርድ ፎቶ ተጭኗል' : 'ጉርድ ፎቶ ጫን'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handlePoliceImageUpload(e, 'photoUrl')}
                        className="hidden"
                      />
                    </label>
                    <label className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 p-3 cursor-pointer hover:bg-slate-100">
                      <Upload className="h-4 w-4 text-[#0B2240] mb-1" />
                      <span className="font-bold text-[11px]">{newPolForm.frontCardImageUrl ? 'የፊት ገጽ ተጭኗል' : 'የመታወቂያ ፊት ገጽ (አማራጭ)'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handlePoliceImageUpload(e, 'frontCardImageUrl')}
                        className="hidden"
                      />
                    </label>
                    <label className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 p-3 cursor-pointer hover:bg-slate-100">
                      <Upload className="h-4 w-4 text-[#0B2240] mb-1" />
                      <span className="font-bold text-[11px]">{newPolForm.backCardImageUrl ? 'የኋላ ገጽ ተጭኗል' : 'የመታወቂያ ኋላ ገጽ (አማራጭ)'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handlePoliceImageUpload(e, 'backCardImageUrl')}
                        className="hidden"
                      />
                    </label>
                  </div>

                  <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                    <button
                      type="button"
                      onClick={() => setShowAddPoliceModal(false)}
                      className="rounded-xl border border-slate-300 px-4 py-2 font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      ሰርዝ
                    </button>
                    <button
                      type="submit"
                      className="rounded-xl bg-[#0B2240] px-5 py-2 font-bold text-white hover:bg-[#13345E] cursor-pointer"
                    >
                      መዝግብና አስቀምጥ
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      ) : (
        <>
          <div className="flex flex-col md:flex-row md:items-center md:justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs gap-4">
            <div>
              <h2 className="text-xl font-bold text-[#0B2240]">
                የሲስተም አርማዎችና ሰንደቅ አላማዎች ማስተካከያ
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                አንዴ ያስገቧቸው ሎጎዎች፣ ሰንደቅ አላማዎችና ማህተሞች ሴቭ ሆነው ይቀመጣሉ፤ በተደጋጋሚ ማስገባት አይጠበቅብዎትም
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => refreshFromFirestore()}
                className="flex items-center gap-1.5 rounded-xl border border-[#0B2240]/30 bg-blue-50 px-4 py-2 text-xs font-bold text-[#0B2240] hover:bg-blue-100 transition cursor-pointer"
              >
                <RefreshCw className="h-4 w-4" /> ከዳታቤዝ አድስ (Sync Now)
              </button>
              <button
                onClick={async () => {
                  if (confirm('ሁሉንም አርማዎችና ሰንደቅ አላማዎች ወደ ቀደመው ኦፊሴላዊ ቅርፅ መመለስ ይፈልጋሉ?')) {
                    const ok = await resetBrandingToDefaults();
                    if (ok) triggerSuccess();
                    else setSaveError('ወደ ነባሪ መልሶ ወደ ፋየርስቶር መላክ አልተቻለም፡፡');
                  }
                }}
                className="flex items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 transition cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" /> ወደ ነባሪ መልስ (Reset Defaults)
              </button>
            </div>
          </div>

          {isUploading && (
            <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs font-bold text-amber-900">
              <Loader2 className="h-4 w-4 animate-spin text-amber-600" />
              <span>ምስሉን በማዘጋጀትና ፋየርስቶር (Firestore) ላይ በቀጥታ ሴቭ በማድረግ ላይ...</span>
            </div>
          )}

          {saveError && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs font-bold text-rose-800">
              <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0" />
              <span>{saveError}</span>
            </div>
          )}

          {saveSuccess && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-bold text-emerald-800">
              <Check className="h-4 w-4 text-emerald-600" />
              <span>ማስተካከያው በቀጥታ ፋየርስቶር (Firestore) ላይ ሴቭ ሆኗል!</span>
            </div>
          )}

          {/* Asset Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* 1. Police Logo */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-bold text-[#0B2240] flex items-center gap-2">
                    <Shield className="h-4 w-4 text-[#B45309]" /> የቤኒሻንጉል ጉሙዝ ክልል ፖሊስ አርማ
                  </span>
                  <span className="text-[10px] text-slate-500">ዋና ሎጎ</span>
                </div>
                <p className="text-xs text-slate-600 mb-4">
                  በመግቢያው፣ በመታወቂያው እና በሰርቲፊኬቱ ራስጌና በዋተር ማርክ የሚያገለግል
                </p>
                <div className="flex items-center justify-center rounded-xl bg-slate-50 p-4 border border-slate-200 h-36">
                  <img
                    src={branding.policeLogo}
                    alt="Police Logo"
                    className="max-h-full max-w-full object-contain"
                  />
                </div>
              </div>
              <label className="mt-4 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#0B2240] py-2.5 text-xs font-bold text-white hover:bg-[#13345E] transition">
                <Upload className="h-4 w-4 text-amber-300" /> አዲስ ሎጎ ጫን
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFileUpload(e, 'policeLogo')}
                  className="hidden"
                />
              </label>
            </div>

            {/* 1.2. Watermark Logo */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-bold text-[#0B2240] flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-[#B45309]" /> የዋተር ማርክ ሎጎ (በክብ ውስጥ እንዳለ)
                  </span>
                  <span className="text-[10px] text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    ክብ ዋተር ማርክ
                  </span>
                </div>
                <p className="text-xs text-slate-600 mb-4">
                  በሰርቲፊኬቱ እና በመታወቂያው ጀርባ ላይ ሳይቆረጥ በክብ ውስጥ የሚቀመጥ ይፋዊ ዋተርማርክ
                </p>
                <div className="flex items-center justify-center rounded-xl bg-slate-50 p-3 border border-slate-200 h-36 relative overflow-hidden">
                  <div className="h-28 w-28 overflow-hidden rounded-full flex items-center justify-center bg-white border border-slate-200">
                    <img
                      src={
                        !branding.policeLogo.startsWith('data:image/svg+xml')
                          ? branding.policeLogo
                          : branding.watermarkLogo || branding.policeLogo
                      }
                      alt="Watermark Logo"
                      className="h-full w-full rounded-full object-cover object-center"
                    />
                  </div>
                  <span className="absolute bottom-1 right-2 text-[9px] font-bold text-slate-400">
                    የክብ እይታ (Circular View)
                  </span>
                </div>
              </div>
              <div className="mt-4 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={handleAutoConvertWatermark}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-amber-50 border border-amber-300 py-2 text-xs font-bold text-amber-900 hover:bg-amber-100 transition"
                >
                  <Wand2 className="h-4 w-4 text-[#B45309]" /> ዋናውን ሎጎ እንዳለ ወደ ክብ ዋተርማርክ አድስ
                </button>
                <label className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-slate-100 border border-slate-300 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-200 transition">
                  <Upload className="h-4 w-4 text-[#0B2240]" /> የተለየ ዋተርማርክ ጫን
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleFileUpload(e, 'watermarkLogo')}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            {/* 2. BGRS Flag */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-bold text-[#0B2240] flex items-center gap-2">
                    <Flag className="h-4 w-4 text-emerald-700" /> የቤኒሻንጉል ጉሙዝ ክልል ሰንደቅ አላማ
                  </span>
                  <span className="text-[10px] text-slate-500">የግራ ራስጌ</span>
                </div>
                <p className="text-xs text-slate-600 mb-4">
                  በመታወቂያው እና በሰርቲፊኬቱ በስተግራ ራስጌ ላይ የሚቀመጥ
                </p>
                <div className="flex items-center justify-center rounded-xl bg-slate-50 p-4 border border-slate-200 h-36">
                  <img
                    src={branding.bgrsFlag}
                    alt="BGRS Flag"
                    className="max-h-full max-w-full object-contain rounded"
                  />
                </div>
              </div>
              <label className="mt-4 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-slate-100 border border-slate-300 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-200 transition">
                <Upload className="h-4 w-4 text-[#0B2240]" /> አዲስ የክልል ባንዲራ ጫን
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFileUpload(e, 'bgrsFlag')}
                  className="hidden"
                />
              </label>
            </div>

            {/* 3. Ethiopian Flag */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-bold text-[#0B2240] flex items-center gap-2">
                    <Flag className="h-4 w-4 text-amber-600" /> የኢትዮጵያ ሰንደቅ አላማ
                  </span>
                  <span className="text-[10px] text-slate-500">የቀኝ ራስጌ</span>
                </div>
                <p className="text-xs text-slate-600 mb-4">
                  በመታወቂያው እና በሰርቲፊኬቱ በስተቀኝ ራስጌ ላይ የሚቀመጥ
                </p>
                <div className="flex items-center justify-center rounded-xl bg-slate-50 p-4 border border-slate-200 h-36">
                  <img
                    src={branding.ethiopiaFlag}
                    alt="Ethiopia Flag"
                    className="max-h-full max-w-full object-contain rounded"
                  />
                </div>
              </div>
              <label className="mt-4 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-slate-100 border border-slate-300 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-200 transition">
                <Upload className="h-4 w-4 text-[#0B2240]" /> አዲስ የሀገር ባንዲራ ጫን
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFileUpload(e, 'ethiopiaFlag')}
                  className="hidden"
                />
              </label>
            </div>

            {/* 4. Approver Signature */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-bold text-[#0B2240] flex items-center gap-2">
                    <PenTool className="h-4 w-4 text-[#0B2240]" /> የኮማንደር / የስራ ሂደት ሃላፊ ፊርማ
                  </span>
                  <span className="text-[10px] text-slate-500">ኦፊሴላዊ ማረጋገጫ</span>
                </div>
                <p className="text-xs text-slate-600 mb-4">
                  ሃላፊው ሲያጸድቅ በመታወቂያው እና በሰርቲፊኬቱ ላይ በራስ-ሰር የሚተገበር
                </p>
                <div className="flex items-center justify-center rounded-xl bg-slate-50 p-4 border border-slate-200 h-36">
                  <img
                    src={branding.defaultApproverSignature}
                    alt="Approver Signature"
                    className="max-h-full max-w-full object-contain"
                  />
                </div>
              </div>
              <label className="mt-4 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-slate-100 border border-slate-300 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-200 transition">
                <Upload className="h-4 w-4 text-[#0B2240]" /> አዲስ የሃላፊ ፊርማ ጫን
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFileUpload(e, 'defaultApproverSignature')}
                  className="hidden"
                />
              </label>
            </div>

            {/* 5. Registrar Signature */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-bold text-[#0B2240] flex items-center gap-2">
                    <PenTool className="h-4 w-4 text-[#0B2240]" /> የመዝጋቢው ፖሊስ ባለስልጣን ፊርማ
                  </span>
                  <span className="text-[10px] text-slate-500">የመዝጋቢ ፊርማ</span>
                </div>
                <p className="text-xs text-slate-600 mb-4">
                  በምዝገባ ሰርቲፊኬት እና ሰነዶች ላይ በመዝጋቢነት የሚቀመጥ ፊርማ
                </p>
                <div className="flex items-center justify-center rounded-xl bg-slate-50 p-4 border border-slate-200 h-36">
                  <img
                    src={branding.defaultRegistrarSignature}
                    alt="Registrar Signature"
                    className="max-h-full max-w-full object-contain"
                  />
                </div>
              </div>
              <label className="mt-4 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-slate-100 border border-slate-300 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-200 transition">
                <Upload className="h-4 w-4 text-[#0B2240]" /> አዲስ የመዝጋቢ ፊርማ ጫን
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFileUpload(e, 'defaultRegistrarSignature')}
                  className="hidden"
                />
              </label>
            </div>

            {/* 6. Official Stamp & Seal */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-bold text-[#0B2240] flex items-center gap-2">
                    <Shield className="h-4 w-4 text-rose-600" /> የፖሊስ ኮሚሽኑ ይፋዊ ማህተም
                  </span>
                  <span className="text-[10px] text-rose-700 font-bold bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                    ቀይ ማህተም
                  </span>
                </div>
                <p className="text-xs text-slate-600 mb-4">
                  በምዝገባ ሰርቲፊኬት እና ሰነዶች ላይ ህጋዊ ማህተም ሆኖ በራስ-ሰር የሚተገበር
                </p>
                <div className="flex items-center justify-center rounded-xl bg-slate-50 p-4 border border-slate-200 h-36">
                  <img
                    src={branding.officialStampSeal}
                    alt="Official Stamp Seal"
                    className="max-h-full max-w-full object-contain"
                  />
                </div>
              </div>
              <label className="mt-4 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-slate-100 border border-slate-300 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-200 transition">
                <Upload className="h-4 w-4 text-[#0B2240]" /> አዲስ ይፋዊ ማህተም ጫን
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFileUpload(e, 'officialStampSeal')}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {/* Emergency Contact Phone Config */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h3 className="text-sm font-bold text-[#0B2240] mb-2 flex items-center gap-2">
              <Phone className="h-4 w-4 text-[#B45309]" /> በመታወቂያው ጀርባ ላይ የሚታተም የፖሊስ ኮሚሽን ስልክ ቁጥር
            </h3>
            <p className="text-xs text-slate-600 mb-4">
              በመታወቂያው ጀርባ ላይ በጥብቅ ማሳሰቢያው ስር የሚጻፈው ስልክ ቁጥር
            </p>
            <form onSubmit={handleSavePhone} className="flex gap-3 max-w-md">
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="flex-1 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2 text-sm text-slate-900 focus:border-[#0B2240] focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-xl bg-[#0B2240] px-5 py-2 text-xs font-bold text-white hover:bg-[#13345E] transition cursor-pointer"
              >
                አስቀምጥ
              </button>
            </form>
          </div>
        </>
      )}
    </div>
  );
};
