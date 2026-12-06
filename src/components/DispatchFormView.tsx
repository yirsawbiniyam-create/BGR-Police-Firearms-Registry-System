import React, { useEffect, useMemo, useState } from 'react';
import { useSystem } from '../context/SystemContext.tsx';
import { ArmoryWeapon, FirearmRegistration } from '../types/index.ts';
import { SignatureModal } from './SignatureModal.tsx';
import {
  Send,
  ShieldCheck,
  CheckCircle2,
  Clock,
  IdCard,
  FileBadge,
  PenTool,
  Search,
  PackageOpen,
  ArrowRight,
  AlertCircle,
  Lock,
  UserCheck,
} from 'lucide-react';

const CUSTOM_OPTION = '__CUSTOM__';

const ZONE_OPTIONS = ['አሶሳ ዞን', 'መተከል ዞን', 'ካማሺ ዞን', 'ማኦ ኮሞ ልዩ ወረዳ', 'ኮሚሽን ዋና መ/ቤት'];
const AMMO_TYPE_OPTIONS = ['7.62×39mm (ክላሽ)', '9×19mm (ሽጉጥ)', '7.62×54mmR (ብሬን/ስናይፐር)', '12.7mm (ዲሽቃ)'];
const ISSUE_REASON_OPTIONS = ['ለመደበኛ የስራ ግዳጅ', 'ለጥበቃ እና ፀጥታ ስራ', 'ለልዩ ኦፕሬሽን / ግዳጅ', 'ለአመራር / ለሃላፊ የተመደበ'];

interface DispatchFormViewProps {
  preselectedWeaponId?: string | null;
  onClearPreselected?: () => void;
  onViewRecord: (record: FirearmRegistration, mode: 'idCard' | 'certificate') => void;
  onNavigateToApproval: () => void;
  onNavigateToArmory: () => void;
}

export const DispatchFormView: React.FC<DispatchFormViewProps> = ({
  preselectedWeaponId,
  onClearPreselected,
  onViewRecord,
  onNavigateToApproval,
  onNavigateToArmory,
}) => {
  const { user, armoryWeapons, records, branding, requestWeaponDispatch } = useSystem();
  const isOfficial = user?.role === 'OFFICIAL';

  const inStoreWeapons = useMemo(
    () => armoryWeapons.filter((w) => w.status === 'በስቶር'),
    [armoryWeapons]
  );

  const dispatchedWeapons = useMemo(
    () =>
      armoryWeapons
        .filter(
          (w) =>
            w.status === 'የወጪ ጥያቄ' ||
            w.status === 'በሰው እጅ' ||
            ((w.status === 'የጠፋ' || w.status === 'ከሃይል የተቀነሰ') && Boolean(w.approvedBy || w.issuedToName))
        )
        .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()),
    [armoryWeapons]
  );

  const [weaponSearch, setWeaponSearch] = useState('');
  const [selectedWeaponId, setSelectedWeaponId] = useState<string>('');

  const filteredStoreWeapons = useMemo(() => {
    const q = weaponSearch.trim().toLowerCase();
    if (!q) return inStoreWeapons;
    return inStoreWeapons.filter(
      (w) =>
        w.registryNumber.toLowerCase().includes(q) ||
        w.firearmType.toLowerCase().includes(q) ||
        w.serialNumber.toLowerCase().includes(q) ||
        w.depotLocation.toLowerCase().includes(q)
    );
  }, [inStoreWeapons, weaponSearch]);

  const selectedWeapon: ArmoryWeapon | undefined = useMemo(
    () => inStoreWeapons.find((w) => w.id === selectedWeaponId) || inStoreWeapons[0],
    [inStoreWeapons, selectedWeaponId]
  );

  // Form fields
  const [issuedToName, setIssuedToName] = useState('');
  const [issuedToPhone, setIssuedToPhone] = useState('');
  const [issuedToRank, setIssuedToRank] = useState('');
  const [issuedToZoneSelect, setIssuedToZoneSelect] = useState(ZONE_OPTIONS[0]);
  const [issuedToZoneCustom, setIssuedToZoneCustom] = useState('');
  const [issuedToWoreda, setIssuedToWoreda] = useState('');
  const [issuedToIdNumber, setIssuedToIdNumber] = useState('');
  const [issueRefLetter, setIssueRefLetter] = useState('');
  const [issuedAmmoTypeSelect, setIssuedAmmoTypeSelect] = useState(AMMO_TYPE_OPTIONS[0]);
  const [issuedAmmoTypeCustom, setIssuedAmmoTypeCustom] = useState('');
  const [issuedBullets, setIssuedBullets] = useState(30);
  const [issuedMagazines, setIssuedMagazines] = useState(2);
  const [issueReasonSelect, setIssueReasonSelect] = useState(ISSUE_REASON_OPTIONS[0]);
  const [issueReasonCustom, setIssueReasonCustom] = useState('');
  const [grantLicensePermit, setGrantLicensePermit] = useState(true);

  // Armory Admin requester name & digital signature (Required for Official approval)
  const [requestedBy, setRequestedBy] = useState(user?.fullName || '');
  const [requesterSignature, setRequesterSignature] = useState('');
  const [isSigModalOpen, setIsSigModalOpen] = useState(false);

  const [formBanner, setFormBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [dispatchedFilter, setDispatchedFilter] = useState<'all' | 'pending' | 'sent' | 'issued'>('all');

  // Preselect weapon if navigated from ArmoryView
  useEffect(() => {
    if (preselectedWeaponId) {
      const found = inStoreWeapons.find((w) => w.id === preselectedWeaponId);
      if (found) {
        setSelectedWeaponId(found.id);
      }
      onClearPreselected?.();
    } else if (!selectedWeaponId && inStoreWeapons.length > 0) {
      setSelectedWeaponId(inStoreWeapons[0].id);
    }
  }, [preselectedWeaponId, inStoreWeapons]);

  // Sync defaults when selected weapon changes
  useEffect(() => {
    if (!selectedWeapon) return;
    setIssuedBullets(selectedWeapon.bulletCount || 30);
    setIssuedMagazines(selectedWeapon.magazineCount || 2);
    if (AMMO_TYPE_OPTIONS.includes(selectedWeapon.ammoType)) {
      setIssuedAmmoTypeSelect(selectedWeapon.ammoType);
      setIssuedAmmoTypeCustom('');
    } else if (selectedWeapon.ammoType) {
      setIssuedAmmoTypeSelect(CUSTOM_OPTION);
      setIssuedAmmoTypeCustom(selectedWeapon.ammoType);
    }
  }, [selectedWeapon?.id]);

  useEffect(() => {
    if (user?.fullName && !requestedBy) {
      setRequestedBy(user.fullName);
    }
  }, [user?.fullName]);

  const findLinkedPermit = (w: ArmoryWeapon): FirearmRegistration | undefined => {
    if (w.linkedPermitRecordId) {
      const byId = records.find((r) => r.id === w.linkedPermitRecordId);
      if (byId) return byId;
    }
    const serial = (w.serialNumber || '').trim().toLowerCase();
    if (!serial) return undefined;
    return records.find((r) => (r.serialNumber || '').trim().toLowerCase() === serial);
  };

  const filteredDispatched = useMemo(() => {
    return dispatchedWeapons.filter((w) => {
      const linked = findLinkedPermit(w);
      const isIssuedId = Boolean(w.printedInLicensing || (linked && linked.armoryApproved && linked.needsLicenseCompletion === false));
      if (dispatchedFilter === 'pending') return w.status === 'የወጪ ጥያቄ';
      if (dispatchedFilter === 'sent') return w.status === 'በሰው እጅ' && !isIssuedId;
      if (dispatchedFilter === 'issued') return w.status === 'በሰው እጅ' && isIssuedId;
      return true;
    });
  }, [dispatchedWeapons, dispatchedFilter, records]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormBanner(null);

    if (!selectedWeapon) {
      setFormBanner({ type: 'error', text: 'በስቶር ውስጥ ለወጪ ዝግጁ የሆነ መሳሪያ የለም፡፡ መጀመሪያ ወደ ግምጃ ቤት ይመዝግቡ፡፡' });
      return;
    }

    if (!issuedToName.trim()) {
      setFormBanner({ type: 'error', text: 'እባክዎ መሳሪያውን የሚረከበውን ሰው ሙሉ ስም ያስገቡ!' });
      return;
    }

    if (!requestedBy.trim()) {
      setFormBanner({ type: 'error', text: 'እባክዎ ወጪውን ያዘጋጀውን የግምጃ ቤት አድሚን ሙሉ ስም ያስገቡ!' });
      return;
    }

    if (!requesterSignature) {
      setFormBanner({ type: 'error', text: 'ወደ ሃላፊ ከመላኩ በፊት የግምጃ ቤት አድሚኑ ዲጂታል ፊርማ መፈረም ግዴታ ነው!' });
      return;
    }

    const finalZone = issuedToZoneSelect === CUSTOM_OPTION ? issuedToZoneCustom.trim() || 'ሌላ' : issuedToZoneSelect;
    const finalAmmo = issuedAmmoTypeSelect === CUSTOM_OPTION ? issuedAmmoTypeCustom.trim() || selectedWeapon.ammoType : issuedAmmoTypeSelect;
    const finalReason = issueReasonSelect === CUSTOM_OPTION ? issueReasonCustom.trim() || 'ለስራ ግዳጅ' : issueReasonSelect;

    const ok = requestWeaponDispatch(selectedWeapon.id, {
      issuedToName: issuedToName.trim(),
      issuedToPhone: issuedToPhone.trim(),
      issuedToRankOrRole: issuedToRank.trim(),
      issuedToZone: finalZone,
      issuedToWoreda: issuedToWoreda.trim(),
      issuedToIdNumber: issuedToIdNumber.trim(),
      issueReason: finalReason,
      issueRefLetter: issueRefLetter.trim(),
      issuedBullets: Number(issuedBullets) || 0,
      issuedMagazines: Number(issuedMagazines) || 0,
      issuedAmmoType: finalAmmo,
      grantLicensePermit,
      requestedBy: requestedBy.trim(),
      requesterSignature,
    });

    if (ok) {
      setFormBanner({
        type: 'success',
        text: `✅ ${selectedWeapon.registryNumber} (${selectedWeapon.firearmType}) ለ${issuedToName.trim()} ወጪ እንዲሆን በስምዎና በፊርማዎ ተሞልቶ ወደ ግዥ እና ንብረት አስተዳደር ሃላፊ ማጽደቂያ ተልኳል!`,
      });
      setIssuedToName('');
      setIssuedToPhone('');
      setIssuedToRank('');
      setIssuedToWoreda('');
      setIssuedToIdNumber('');
      setIssueRefLetter('');
      setRequesterSignature('');
    } else {
      setFormBanner({ type: 'error', text: 'ወጪውን መላክ አልተቻለም፤ እባክዎ እንደገና ይሞክሩ፡፡' });
    }
  };

  const inputCls =
    'w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:bg-white focus:border-[#0B2240] focus:outline-none';
  const labelCls = 'block text-[11px] font-bold text-slate-700 mb-1';

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
      {/* Header */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0B2240] text-amber-300 shadow-xs">
            <Send className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-black text-[#0B2240] font-serif">
              የግምጃ ቤት መሳሪያ ወጪ ማድረጊያ ፎርም (Armory Dispatch Form)
            </h1>
            <p className="text-xs text-slate-600 mt-0.5">
              {branding.processNameAm} — የግምጃ ቤት አድሚን ወጪውን በስምና ፊርማ ሞልቶ ለሃላፊ ይልካል፤ ሃላፊው ሲያጸድቁ ቀጥታ ወደ ወንጀል መከላከል መታወቂያ ክፍል ይላካል
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={onNavigateToArmory}
            className="flex items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <PackageOpen className="h-3.5 w-3.5 text-[#0B2240]" />
            <span>ወደ ግምጃ ቤት ስቶር</span>
          </button>
          {isOfficial && (
            <button
              onClick={onNavigateToApproval}
              className="flex items-center gap-1.5 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-amber-700 cursor-pointer shadow-xs"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>የወጪ ማጽደቂያ ክፍል ክፈት</span>
            </button>
          )}
        </div>
      </div>

      {/* Workflow Stepper */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
        <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3.5 flex items-start gap-2.5">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0B2240] text-white font-bold text-[11px]">
            1
          </span>
          <div>
            <p className="font-bold text-[#0B2240]">ግምጃ ቤት አድሚን ወጪ ይሞላል</p>
            <p className="text-[11px] text-slate-600">
              የተረካቢ መረጃ፣ መሳሪያ እና የራሱን ስምና ዲጂታል ፊርማ ሞልቶ ለግዥ እና ንብረት ሃላፊ ይልካል
            </p>
          </div>
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 flex items-start gap-2.5">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-600 text-white font-bold text-[11px]">
            2
          </span>
          <div>
            <p className="font-bold text-amber-900">የግዥ እና ንብረት ሃላፊ ያጸድቃል</p>
            <p className="text-[11px] text-amber-800/80">
              ሃላፊው ሲያጸድቁ ከስቶር ይቀንሳል፤ ቀጥታ ወደ ወንጀል መከላከል የፈቃድ ሲስተም በራስ-ሰር ይደርሳል
            </p>
          </div>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 flex items-start gap-2.5">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white font-bold text-[11px]">
            3
          </span>
          <div>
            <p className="font-bold text-emerald-900">ወንጀል መከላከል መታወቂያ ያትማል</p>
            <p className="text-[11px] text-emerald-800/80">
              መከላከል ድጋሚ ማጽደቅ ሳይጠበቅ ፎቶ ሞልቶ ያትማል፤ የታተመው መታወቂያ እዚህ ወጪ ዝርዝር ላይ ይታያል
            </p>
          </div>
        </div>
      </div>

      {/* Role restriction notice for Official */}
      {isOfficial ? (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Lock className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
            <div className="text-xs text-amber-950">
              <p className="font-bold">የስራ ሂደት ሃላፊ (Official) እይታ</p>
              <p className="mt-0.5 text-amber-800">
                አዲስ የወጪ ፎርም የሚሞላው እና የሚፈርመው በግምጃ ቤት አድሚን ብቻ ነው፡፡ እርስዎ የቀረቡትን የወጪ ጥያቄዎች ከታች ወይም በማጽደቂያ ክፍል ውስጥ አይተው ማጽደቅ ይችላሉ፡፡
              </p>
            </div>
          </div>
          <button
            onClick={onNavigateToApproval}
            className="flex items-center gap-1.5 rounded-xl bg-[#0B2240] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#13345E] shrink-0 cursor-pointer"
          >
            <span>ወደ ማጽደቂያ ክፍል ሂድ</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* LEFT: Select In-Store Weapon */}
          <div className="lg:col-span-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-3">
              <div>
                <h2 className="text-sm font-black text-[#0B2240]">
                  1. ከስቶር የሚወጣ መሳሪያ ይምረጡ
                </h2>
                <p className="text-[11px] text-slate-500">
                  በስቶር ዝግጁ የሆኑ ({inStoreWeapons.length})
                </p>
              </div>
            </div>

            <div className="relative mb-3">
              <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={weaponSearch}
                onChange={(e) => setWeaponSearch(e.target.value)}
                placeholder="በንምራ ቁጥር፣ አይነት ወይም መዝገብ ይፈልጉ..."
                className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pl-8 pr-3 text-xs text-slate-900 focus:bg-white focus:border-[#0B2240] focus:outline-none"
              />
            </div>

            <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1 flex-1">
              {filteredStoreWeapons.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-xs text-slate-500">
                  በስቶር ውስጥ ለወጪ ዝግጁ የሆነ መሳሪያ አልተገኘም፡፡
                </div>
              ) : (
                filteredStoreWeapons.map((w) => {
                  const isSelected = selectedWeapon?.id === w.id;
                  return (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => setSelectedWeaponId(w.id)}
                      className={`w-full text-left rounded-xl border p-3 transition cursor-pointer ${
                        isSelected
                          ? 'border-[#0B2240] bg-blue-50/70 ring-1 ring-[#0B2240]'
                          : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-bold text-[#B45309]">
                          {w.registryNumber}
                        </span>
                        <span className="rounded-md bg-emerald-100 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                          {w.status}
                        </span>
                      </div>
                      <p className="text-xs font-bold text-slate-900 mt-1">{w.firearmType}</p>
                      <div className="flex items-center justify-between text-[11px] text-slate-500 mt-1">
                        <span className="font-mono">ንምራ: {w.serialNumber}</span>
                        <span>{w.bulletCount} ጥይት</span>
                      </div>
                      <p className="text-[10px] text-slate-500 mt-0.5 truncate">{w.depotLocation}</p>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* RIGHT: Complete Dispatch Form + Admin Signature */}
          <div className="lg:col-span-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3.5 mb-4">
              <div>
                <h2 className="text-sm font-black text-[#0B2240]">
                  2. የወጪ መረጃ፣ የተረካቢ ዝርዝር እና የአድሚን ፊርማ
                </h2>
                {selectedWeapon && (
                  <p className="text-[11px] text-slate-600 mt-0.5">
                    የተመረጠ መሳሪያ፡ <b className="text-[#0B2240]">{selectedWeapon.firearmType}</b> • መዝገብ{' '}
                    <span className="font-mono font-bold text-[#B45309]">{selectedWeapon.registryNumber}</span> • ንምራ{' '}
                    <span className="font-mono font-bold">{selectedWeapon.serialNumber}</span>
                  </p>
                )}
              </div>
            </div>

            {formBanner && (
              <div
                className={`mb-4 flex items-start gap-2.5 rounded-xl border p-3.5 text-xs font-bold ${
                  formBanner.type === 'success'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                    : 'border-rose-200 bg-rose-50 text-rose-900'
                }`}
              >
                {formBanner.type === 'success' ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 mt-0.5" />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
                )}
                <span>{formBanner.text}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="sm:col-span-2">
                  <label className={labelCls}>የተረካቢው ሙሉ ስም (መሳሪያው የሚወጣለት ሰው) *</label>
                  <input
                    type="text"
                    required
                    value={issuedToName}
                    onChange={(e) => setIssuedToName(e.target.value)}
                    placeholder="ለምሳሌ፡ ዋና ሳጅን አበበ ተስፋዬ..."
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className={labelCls}>ስልክ ቁጥር</label>
                  <input
                    type="tel"
                    value={issuedToPhone}
                    onChange={(e) => setIssuedToPhone(e.target.value)}
                    placeholder="09..."
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className={labelCls}>ማዕረግ / የስራ ድርሻ</label>
                  <input
                    type="text"
                    value={issuedToRank}
                    onChange={(e) => setIssuedToRank(e.target.value)}
                    placeholder="ለምሳሌ፡ ኢንስፔክተር / የጥበቃ ባለሙያ"
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className={labelCls}>ዞን / ክፍል</label>
                  <select
                    value={issuedToZoneSelect}
                    onChange={(e) => setIssuedToZoneSelect(e.target.value)}
                    className={inputCls}
                  >
                    {ZONE_OPTIONS.map((z) => (
                      <option key={z} value={z}>
                        {z}
                      </option>
                    ))}
                    <option value={CUSTOM_OPTION}>ሌላ / በራስዎ ይጻፉ...</option>
                  </select>
                  {issuedToZoneSelect === CUSTOM_OPTION && (
                    <input
                      type="text"
                      required
                      value={issuedToZoneCustom}
                      onChange={(e) => setIssuedToZoneCustom(e.target.value)}
                      placeholder="ዞን / ክፍሉን በራስዎ ይጻፉ..."
                      className={`${inputCls} mt-1.5`}
                    />
                  )}
                </div>

                <div>
                  <label className={labelCls}>ወረዳ / ምድብ</label>
                  <input
                    type="text"
                    value={issuedToWoreda}
                    onChange={(e) => setIssuedToWoreda(e.target.value)}
                    placeholder="ወረዳ ወይም መምሪያ..."
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className={labelCls}>የተረካቢው መታወቂያ ቁጥር</label>
                  <input
                    type="text"
                    value={issuedToIdNumber}
                    onChange={(e) => setIssuedToIdNumber(e.target.value)}
                    placeholder="የመንግስት/ፖሊስ መታወቂያ ቁጥር"
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className={labelCls}>የወጪ ደብዳቤ / ማዘዣ ቁጥር</label>
                  <input
                    type="text"
                    value={issueRefLetter}
                    onChange={(e) => setIssueRefLetter(e.target.value)}
                    placeholder="ለምሳሌ፡ ቤጉ/ግን/045/2026"
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className={labelCls}>የጥይት አይነት</label>
                  <select
                    value={issuedAmmoTypeSelect}
                    onChange={(e) => setIssuedAmmoTypeSelect(e.target.value)}
                    className={inputCls}
                  >
                    {AMMO_TYPE_OPTIONS.map((a) => (
                      <option key={a} value={a}>
                        {a}
                      </option>
                    ))}
                    <option value={CUSTOM_OPTION}>ሌላ / በራስዎ ይጻፉ...</option>
                  </select>
                  {issuedAmmoTypeSelect === CUSTOM_OPTION && (
                    <input
                      type="text"
                      required
                      value={issuedAmmoTypeCustom}
                      onChange={(e) => setIssuedAmmoTypeCustom(e.target.value)}
                      placeholder="የጥይቱን አይነት በራስዎ ይጻፉ..."
                      className={`${inputCls} mt-1.5`}
                    />
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className={labelCls}>የጥይት ብዛት</label>
                    <input
                      type="number"
                      min={0}
                      value={issuedBullets}
                      onChange={(e) => setIssuedBullets(Number(e.target.value) || 0)}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>የካርታ ብዛት</label>
                    <input
                      type="number"
                      min={0}
                      value={issuedMagazines}
                      onChange={(e) => setIssuedMagazines(Number(e.target.value) || 0)}
                      className={inputCls}
                    />
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className={labelCls}>የወጪ ምክንያት</label>
                  <select
                    value={issueReasonSelect}
                    onChange={(e) => setIssueReasonSelect(e.target.value)}
                    className={inputCls}
                  >
                    {ISSUE_REASON_OPTIONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                    <option value={CUSTOM_OPTION}>ሌላ / በራስዎ ይጻፉ...</option>
                  </select>
                  {issueReasonSelect === CUSTOM_OPTION && (
                    <input
                      type="text"
                      required
                      value={issueReasonCustom}
                      onChange={(e) => setIssueReasonCustom(e.target.value)}
                      placeholder="የወጪ ምክንያቱን በራስዎ ይጻፉ..."
                      className={`${inputCls} mt-1.5`}
                    />
                  )}
                </div>
              </div>

              {/* Cross-system auto push checkbox */}
              <label className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 cursor-pointer text-xs">
                <input
                  type="checkbox"
                  checked={grantLicensePermit}
                  onChange={(e) => setGrantLicensePermit(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-emerald-600"
                />
                <div>
                  <span className="font-bold text-emerald-900 block">
                    የግዥ እና ንብረት ሃላፊው ሲያጸድቁ ቀጥታ ወደ ወንጀል መከላከል የፈቃድ ሲስተም ተልኮ መታወቂያ እንዲሰጠው
                  </span>
                  <span className="text-[10px] text-emerald-800/80">
                    በግዥ እና ንብረት አስተዳደር ሃላፊ ከጸደቀ በኋላ የወንጀል መከላከል ክፍል ድጋሚ ማጽደቅ ሳይጠበቅበት ፎቶና ቅጽ ሞልቶ መታወቂያ እና ሰርቲፊኬት ያትማል
                  </span>
                </div>
              </label>

              {/* REQUIRED: Armory Admin Name & Digital Signature */}
              <div className="rounded-xl border-2 border-[#0B2240]/20 bg-slate-50 p-4 space-y-3">
                <div className="flex items-center gap-2 text-xs font-black text-[#0B2240]">
                  <UserCheck className="h-4 w-4 text-[#B45309]" />
                  <span>ወጪውን ያዘጋጀው የግምጃ ቤት አድሚን ስም እና ዲጂታል ፊርማ (ለሃላፊ ማረጋገጫ ግዴታ)</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                  <div>
                    <label className={labelCls}>የግምጃ ቤት አድሚን ሙሉ ስም *</label>
                    <input
                      type="text"
                      required
                      value={requestedBy}
                      onChange={(e) => setRequestedBy(e.target.value)}
                      placeholder="ስምዎን ያስገቡ"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-[#0B2240] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className={labelCls}>የግምጃ ቤት አድሚን ዲጂታል ፊርማ *</label>
                    <div className="flex items-center gap-2">
                      <div className="h-10 flex-1 rounded-xl border border-slate-300 bg-white px-2 flex items-center justify-center">
                        {requesterSignature ? (
                          <img
                            src={requesterSignature}
                            alt="Admin Signature"
                            className="max-h-8 object-contain"
                          />
                        ) : (
                          <span className="text-[11px] text-rose-600 font-bold">
                            ገና አልተፈረመም
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsSigModalOpen(true)}
                        className="flex items-center gap-1.5 rounded-xl bg-[#B45309] px-3.5 py-2.5 text-xs font-bold text-white hover:bg-[#92400E] cursor-pointer shrink-0"
                      >
                        <PenTool className="h-3.5 w-3.5" />
                        <span>{requesterSignature ? 'ፊርማ ቀይር' : 'አሁን ፈርም'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={!selectedWeapon}
                  className="flex items-center gap-2 rounded-xl bg-[#0B2240] px-6 py-3 text-xs font-black text-white hover:bg-[#13345E] transition disabled:opacity-50 cursor-pointer shadow-xs"
                >
                  <Send className="h-4 w-4 text-amber-300" />
                  <span>ለግዥ እና ንብረት አስተዳደር ሃላፊ ማጽደቂያ ላክ</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* DISPATCHED LIST & CRIME PREVENTION ISSUED ID SYNC TABLE               */}
      {/* ===================================================================== */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="border-b border-slate-200 bg-slate-50 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-black text-[#0B2240]">
              ወጪ የተደረጉ እና በወንጀል መከላከል መታወቂያ የተሰጣቸው ዝርዝር (Dispatched List)
            </h2>
            <p className="text-[11px] text-slate-500 mt-0.5">
              የወንጀል መከላከል ክፍል መታወቂያውን ሲያትም እዚህ ዝርዝር ላይ በራስ-ሰር ይመጣል (በግምጃ ቤት ለመመልከት ብቻ — ፕሪንት በመከላከል ብቻ)
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
            {[
              { id: 'all', label: `ሁሉም (${dispatchedWeapons.length})` },
              {
                id: 'pending',
                label: `ማጽደቂያ ላይ (${dispatchedWeapons.filter((w) => w.status === 'የወጪ ጥያቄ').length})`,
              },
              { id: 'sent', label: 'ወደ መከላከል የተላከ' },
              { id: 'issued', label: 'መታወቂያ የተሰጠው' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setDispatchedFilter(tab.id as any)}
                className={`rounded-lg px-3 py-1.5 cursor-pointer transition ${
                  dispatchedFilter === tab.id
                    ? 'bg-[#0B2240] text-white'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-100 text-[11px] font-bold text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">የግምጃ ቤት መ/ቁ</th>
                <th className="px-4 py-3">መሳሪያ እና ንምራ</th>
                <th className="px-4 py-3">ተረካቢ እና ክፍል</th>
                <th className="px-4 py-3">ወጪ ያዘጋጀ / ያጸደቀ</th>
                <th className="px-4 py-3">የወንጀል መከላከል መታወቂያ ሁኔታ</th>
                <th className="px-4 py-3 text-right">መታወቂያ እይታ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredDispatched.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-400">
                    ምንም ወጪ የተደረገ መሳሪያ የለም
                  </td>
                </tr>
              ) : (
                filteredDispatched.map((w) => {
                  const linked = findLinkedPermit(w);
                  const isIssued = Boolean(
                    w.printedInLicensing || (linked && linked.armoryApproved && linked.needsLicenseCompletion === false)
                  );
                  const idNum = linked?.idCardNumber || w.issuedIdCardNumber;

                  return (
                    <tr key={w.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <span className="font-mono font-bold text-[#B45309] block">{w.registryNumber}</span>
                        <span className="text-[10px] text-slate-400">{w.approvedAt || w.requestedAt?.split('T')[0]}</span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-900">{w.firearmType}</div>
                        <div className="font-mono text-[11px] text-slate-500">ንምራ: {w.serialNumber}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-900">{w.issuedToName || '-'}</div>
                        <div className="text-[11px] text-slate-500">
                          {w.issuedToRankOrRole || ''} {w.issuedToZone ? `• ${w.issuedToZone}` : ''}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-[11px] text-slate-700">
                          አድሚን: <span className="font-bold">{w.requestedBy || '-'}</span>
                          {w.requesterSignature && (
                            <span className="ml-1 inline-block rounded bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 text-[9px] text-emerald-700 font-bold">
                              ✓ ተፈርሟል
                            </span>
                          )}
                        </div>
                        {w.approvedBy && (
                          <div className="text-[11px] text-emerald-800 mt-0.5">
                            ሃላፊ: <span className="font-bold">{w.approvedBy}</span>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {w.status === 'የወጪ ጥያቄ' ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 border border-amber-200 px-2.5 py-1 text-[11px] font-bold text-amber-800">
                            <Clock className="h-3 w-3" />
                            የግዥ እና ንብረት ሃላፊ ማጽደቂያ በመጠባበቅ ላይ
                          </span>
                        ) : w.status === 'ከሃይል የተቀነሰ' ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-slate-200 border border-slate-300 px-2.5 py-1 text-[11px] font-bold text-slate-900">
                            ከሃይል የተቀነሰ ({w.deductionCategory || 'ተወስዷል/ወድሟል'})
                          </span>
                        ) : w.status === 'የጠፋ' ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-rose-50 border border-rose-200 px-2.5 py-1 text-[11px] font-bold text-rose-800">
                            የተሰረቀ / የጠፋ (ፈቃድ ታግዷል)
                          </span>
                        ) : isIssued ? (
                          <div className="space-y-0.5">
                            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-[11px] font-bold text-emerald-800">
                              <CheckCircle2 className="h-3 w-3" />
                              በወንጀል መከላከል መታወቂያ ተሰጥቷል
                            </span>
                            {idNum && (
                              <div className="font-mono text-[11px] font-bold text-[#0B2240]">
                                መታወቂያ: {idNum}
                              </div>
                            )}
                          </div>
                        ) : linked ? (
                          <div className="space-y-0.5">
                            <span className="inline-flex items-center gap-1 rounded-md bg-blue-50 border border-blue-200 px-2.5 py-1 text-[11px] font-bold text-blue-800">
                              <Send className="h-3 w-3" />
                              ወደ ወንጀል መከላከል ተልኳል (ፎርም በመጠባበቅ ላይ)
                            </span>
                            {idNum && (
                              <div className="font-mono text-[10px] text-slate-500">
                                መታወቂያ ቁጥር: {idNum}
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 border border-slate-200 px-2.5 py-1 text-[11px] font-bold text-slate-700">
                            ከስቶር ወጪ ሆኗል (ያለ ፈቃድ)
                          </span>
                        )}
                        {(w.totalBulletsFired || 0) > 0 && (
                          <div className="mt-1 text-[10px] font-bold text-amber-700">
                            በስራ ላይ የተተኮሰ፡ {w.totalBulletsFired} ጥይት
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {linked ? (
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => onViewRecord(linked, 'idCard')}
                              title="በወንጀል መከላከል የተሰጠ መታወቂያ (ለመመልከት ብቻ)"
                              className="flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#0B2240] hover:bg-slate-100 cursor-pointer"
                            >
                              <IdCard className="h-3.5 w-3.5 text-[#B45309]" />
                              <span>መታወቂያ እይ</span>
                            </button>
                            <button
                              onClick={() => onViewRecord(linked, 'certificate')}
                              title="ሰርቲፊኬት (ለመመልከት ብቻ)"
                              className="flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                            >
                              <FileBadge className="h-3.5 w-3.5 text-emerald-700" />
                              <span>ሰርቲፊኬት</span>
                            </button>
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400">-</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Admin Signature Modal */}
      <SignatureModal
        isOpen={isSigModalOpen}
        title="የግምጃ ቤት አድሚን ዲጂታል ፊርማ"
        onSignatureSaved={(sig) => {
          setRequesterSignature(sig);
          setIsSigModalOpen(false);
        }}
        onClose={() => setIsSigModalOpen(false)}
      />
    </div>
  );
};
