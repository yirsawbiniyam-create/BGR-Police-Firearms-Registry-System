import React, { useState } from 'react';
import { useSystem } from '../context/SystemContext.tsx';
import { evaluatePermitExpiry } from '../utils/permitExpiry.ts';
import { 
  Shield, 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  Crosshair, 
  Layers, 
  Send, 
  Calendar, 
  BarChart3, 
  Users, 
  FileSpreadsheet, 
  Printer, 
  Search, 
  ArrowUpRight,
  Sparkles,
  Warehouse,
  FileBarChart2,
  IdCard
} from 'lucide-react';
import { FirearmRegistration } from '../types/index.ts';

interface DashboardProps {
  onNavigateToRecord: (record: FirearmRegistration, targetView: 'idCard' | 'certificate') => void;
  onNavigateToDispatch: () => void;
  onNavigateToApprovals: () => void;
  onNavigateToArmory?: () => void;
  onNavigateToReports?: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  onNavigateToRecord,
  onNavigateToDispatch,
  onNavigateToApprovals,
  onNavigateToArmory,
  onNavigateToReports,
}) => {
  const {
    records,
    armoryWeapons,
    ammunitionStock,
    policeDigitalIds,
    credentials,
    branding,
    user,
    sendWarningNotice,
    renewRegistration,
  } = useSystem();
  const [selectedMonth, setSelectedMonth] = useState<string>('all');
  const [warningFeedback, setWarningFeedback] = useState<string | null>(null);

  // Today
  const today = new Date();

  // Metrics calculation
  const totalFirearms = records.length;
  const approvedCount = records.filter(r => r.status === 'የጸደቀ').length;
  const pendingCount = records.filter(r => r.status === 'በሂደት ላይ').length;
  const suspendedCount = records.filter(r => r.status === 'የታገደ').length;
  const surrenderedCount = records.filter(r => r.status === 'ገቢ የተደረገ' || r.isSurrendered).length;

  // Commission Armory Metrics
  const armoryActiveStrength = armoryWeapons.filter(w => w.status !== 'ከሃይል የተቀነሰ').length;
  const armoryInStore = armoryWeapons.filter(w => w.status === 'በስቶር').length;
  const armoryInCustody = armoryWeapons.filter(w => w.status === 'በሰው እጅ').length;
  const armoryPendingDispatch = armoryWeapons.filter(w => w.status === 'የወጪ ጥያቄ').length;
  const armoryDamaged = armoryWeapons.filter(w => w.status === 'የተበላሸ').length;
  const armoryLost = armoryWeapons.filter(w => w.status === 'የጠፋ').length;
  const armoryDeducted = armoryWeapons.filter(w => w.status === 'ከሃይል የተቀነሰ').length;
  const totalDutyBulletsFired = armoryWeapons.reduce((sum, w) => sum + (w.totalBulletsFired || 0), 0);
  const totalStoreAmmo = ammunitionStock.reduce((sum, a) => sum + (a.inStoreBullets || 0), 0);
  const readyFromArmory = records.filter(r => r.armoryApproved && r.needsLicenseCompletion);
  const issuedFromPrevention = armoryWeapons.filter(w => w.status === 'በሰው እጅ' && w.printedInLicensing);
  const totalPendingForApproval = armoryPendingDispatch;

  // Total bullets and magazines
  const totalBullets = records.reduce((sum, r) => sum + (Number(r.bulletCount) || 0), 0);
  const totalMagazines = records.reduce((sum, r) => sum + (Number(r.magazineCount) || 0), 0);

  // Expired records (Police Digital ID-linked permits follow Police ID validity rather than fixed 1-yr timer)
  const expiredRecords = records.filter(r => {
    return evaluatePermitExpiry(r, policeDigitalIds, today).isExpired;
  });

  // Expiring soon (within 30 days) — uses effectiveExpiryDate for Police-linked permits
  const expiringSoonRecords = records.filter(r => {
    const evalRes = evaluatePermitExpiry(r, policeDigitalIds, today);
    if (evalRes.isExpired || !evalRes.effectiveExpiryDate) return false;
    const exp = new Date(evalRes.effectiveExpiryDate);
    if (isNaN(exp.getTime())) return false;
    const diffDays = Math.ceil((exp.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    return diffDays >= 0 && diffDays <= 30;
  });

  // Group by firearm type
  const typeMap: { [key: string]: { count: number; bullets: number; magazines: number; govt: number; private: number } } = {};
  records.forEach(r => {
    const type = r.firearmType || 'ሌላ';
    if (!typeMap[type]) {
      typeMap[type] = { count: 0, bullets: 0, magazines: 0, govt: 0, private: 0 };
    }
    typeMap[type].count += 1;
    typeMap[type].bullets += Number(r.bulletCount) || 0;
    typeMap[type].magazines += Number(r.magazineCount) || 0;
    if (r.ownership === 'የመንግስት') {
      typeMap[type].govt += 1;
    } else {
      typeMap[type].private += 1;
    }
  });

  // Group by Ownership
  const govtCount = records.filter(r => r.ownership === 'የመንግስት').length;
  const privateCount = records.filter(r => r.ownership === 'የግል').length;

  // Monthly breakdown
  const monthlyData = [
    { month: 'መስከረም / Sep', count: 18, bullets: 420 },
    { month: 'ጥቅምት / Oct', count: 24, bullets: 680 },
    { month: 'ህዳር / Nov', count: 31, bullets: 890 },
    { month: 'ታህሳስ / Dec', count: 27, bullets: 710 },
    { month: 'ጥር / Jan', count: 35, bullets: 1100 },
    { month: 'የካቲት / Feb', count: 42, bullets: 1450 },
    { month: 'መጋቢት / Mar', count: records.length, bullets: totalBullets },
  ];

  const handleSendWarning = (id: string, name: string) => {
    sendWarningNotice(id);
    setWarningFeedback(`የማደሻ ማስጠንቀቂያ ደብዳቤ/መልእክት ለ${name} እና ለመዝጋቢ ፖሊስ ተልኳል!`);
    setTimeout(() => setWarningFeedback(null), 4000);
  };

  return (
    <div className="space-y-6">
      {/* Top Welcome & Command Bar */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs gap-4">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="rounded-md bg-[#0B2240] px-2.5 py-1 text-[11px] font-bold text-amber-300">
              {branding.processNameAm}
            </span>
            <span className="text-xs text-slate-500 font-mono">
              {today.toLocaleDateString('am-ET', { dateStyle: 'full' })}
            </span>
          </div>
          <h1 className="mt-2 text-2xl font-black text-[#0B2240] tracking-tight">
            የኮሚሽኑ ግምጃ ቤት እና የጦር መሳሪያ ቁጥጥር ዳሽቦርድ
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">
            እንኳን ደህና መጡ <b className="text-slate-900">{user?.fullName}</b> ({user?.role === 'OFFICIAL' ? 'የግዥ እና ንብረት አስተዳደር ሃላፊ' : 'የግምጃ ቤት አድሚን'})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {user?.role === 'OFFICIAL' ? (
            <button
              onClick={onNavigateToApprovals}
              className="flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-xs font-extrabold text-white shadow-xs hover:bg-emerald-800 transition cursor-pointer"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>የወጪ ማጽደቂያ መድረክ ({totalPendingForApproval} ጥያቄዎች)</span>
            </button>
          ) : (
            <>
              {totalPendingForApproval > 0 && (
                <button
                  onClick={onNavigateToApprovals}
                  className="flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-bold text-amber-900 hover:bg-amber-100 transition cursor-pointer"
                >
                  <Clock className="h-4 w-4 text-amber-700" />
                  <span>{totalPendingForApproval} ወደ ሃላፊው የተላኩ</span>
                </button>
              )}

              {onNavigateToArmory && (
                <button
                  onClick={onNavigateToArmory}
                  className="flex items-center gap-2 rounded-xl border border-[#0B2240]/20 bg-slate-50 px-4 py-2.5 text-xs font-extrabold text-[#0B2240] hover:bg-slate-100 transition cursor-pointer"
                >
                  <Warehouse className="h-4 w-4 text-[#0B2240]" />
                  <span>ግምጃ ቤት / ስቶር</span>
                </button>
              )}

              <button
                onClick={onNavigateToDispatch}
                className="flex items-center gap-2 rounded-xl bg-[#0B2240] px-5 py-2.5 text-xs font-extrabold text-white shadow-xs hover:bg-[#13345E] transition cursor-pointer"
              >
                <Send className="h-4 w-4 text-amber-400" />
                + ወጪ ማድረጊያ ፎርም
              </button>
            </>
          )}
        </div>
      </div>

      {/* Warning Feedback Banner */}
      {warningFeedback && (
        <div className="flex items-center justify-between rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-bold text-emerald-900 shadow-xs">
          <span>{warningFeedback}</span>
          <button onClick={() => setWarningFeedback(null)} className="text-emerald-700 hover:text-emerald-950 cursor-pointer">✕</button>
        </div>
      )}

      {/* ============================================================== */}
      {/* 1. COMMISSION ARMORY & INVENTORY OVERVIEW (PRIMARY SECTION)    */}
      {/* ============================================================== */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0B2240] text-amber-400">
              <Warehouse className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-[#0B2240]">
                የኮሚሽኑ ግምጃ ቤት እና ተተኳሽ ክምችት ማጠቃለያ (Commission Armory Overview)
              </h3>
              <p className="text-xs text-slate-500">
                በስቶር ያሉ፣ ወጪ ሆነው በሰው እጅ ያሉ፣ የተበላሹ እና የጠፉ የኮሚሽኑ መሳሪያዎች
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {onNavigateToArmory && (
              <button
                onClick={onNavigateToArmory}
                className="rounded-xl bg-[#0B2240] px-4 py-2 text-xs font-bold text-white hover:bg-[#13345E] transition cursor-pointer"
              >
                ግምጃ ቤት ክፈት
              </button>
            )}
            {onNavigateToReports && (
              <button
                onClick={onNavigateToReports}
                className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 transition cursor-pointer"
              >
                <FileBarChart2 className="h-3.5 w-3.5 text-amber-600" />
                <span>ሪፖርት</span>
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 text-xs">
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
            <span className="text-[11px] font-semibold text-slate-500 block">በሃይል ላይ ያለ</span>
            <span className="mt-1 block text-2xl font-black text-slate-900 tabular-nums">{armoryActiveStrength}</span>
          </div>
          <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-3.5">
            <span className="text-[11px] font-semibold text-emerald-800 block">የሚሰሩ (በስቶር)</span>
            <span className="mt-1 block text-2xl font-black text-emerald-700 tabular-nums">{armoryInStore}</span>
          </div>
          <div className="rounded-xl bg-sky-50/70 border border-sky-200 p-3.5">
            <span className="text-[11px] font-semibold text-sky-900 block">በሰው እጅ ያሉ</span>
            <span className="mt-1 block text-2xl font-black text-sky-800 tabular-nums">{armoryInCustody}</span>
          </div>
          <div className="rounded-xl bg-amber-50/70 border border-amber-200 p-3.5">
            <span className="text-[11px] font-semibold text-amber-900 block">የተበላሹ (ብልሽት)</span>
            <span className="mt-1 block text-2xl font-black text-amber-700 tabular-nums">{armoryDamaged}</span>
          </div>
          <div className="rounded-xl bg-rose-50/70 border border-rose-200 p-3.5">
            <span className="text-[11px] font-semibold text-rose-900 block">የተሰረቀ / የጠፋ</span>
            <span className="mt-1 block text-2xl font-black text-rose-700 tabular-nums">{armoryLost}</span>
          </div>
          <div className="rounded-xl bg-slate-100 border border-slate-300 p-3.5">
            <span className="text-[11px] font-semibold text-slate-700 block">ከሃይል የተቀነሰ</span>
            <span className="mt-1 block text-2xl font-black text-slate-900 tabular-nums">{armoryDeducted}</span>
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
            <span className="text-[11px] font-semibold text-slate-600 block">በስቶር ያለ ጥይት</span>
            <span className="mt-1 block text-2xl font-black text-[#0B2240] tabular-nums">{totalStoreAmmo.toLocaleString()}</span>
            {totalDutyBulletsFired > 0 && (
              <span className="text-[10px] font-bold text-amber-700 block mt-0.5 tabular-nums">
                በስራ የተተኮሰ፡ {totalDutyBulletsFired}
              </span>
            )}
          </div>
        </div>

        {(readyFromArmory.length > 0 || issuedFromPrevention.length > 0) && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-emerald-900 font-bold">
              <IdCard className="h-4 w-4 text-emerald-700 shrink-0" />
              <span>
                ወደ ወንጀል መከላከል የተላኩ፡ {readyFromArmory.length} ፎርም በመጠባበቅ ላይ • {issuedFromPrevention.length} መታወቂያ ተሰጥቷቸዋል (View-Only)
              </span>
            </div>
            <button
              onClick={onNavigateToDispatch}
              className="rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-800 cursor-pointer shrink-0"
            >
              የወጪ እና መታወቂያ ዝርዝር እይ
            </button>
          </div>
        )}

        {user?.role === 'ADMIN' && !credentials.official.isConfigured && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs font-bold text-amber-900">
            ማሳሰቢያ፡ የሃላፊው (Official) የተጠቃሚ ስም እና የይለፍ ቃል ገና አልተፈጠረም! በግራ በኩል "ቅንብር → የደህንነትና የይለፍ ቃል" ውስጥ ገብተው የሃላፊውን መለያ ይፍጠሩ፡፡
          </div>
        )}
      </div>

      {/* ============================================================== */}
      {/* 2. LICENSED & SYNCED FIREARMS KPI STRIP                        */}
      {/* ============================================================== */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold">የፈቃድ መዝገቦች (Synced)</span>
            <Shield className="h-4 w-4 text-[#0B2240]" />
          </div>
          <div className="text-3xl font-black text-slate-900 tabular-nums">{totalFirearms}</div>
          <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-600 border-t border-slate-100 pt-2 gap-1 tabular-nums">
            <span>የጸደቁ፡ <b className="text-emerald-700">{approvedCount}</b></span>
            <span>ገቢ፡ <b className="text-rose-700">{surrenderedCount}</b></span>
            <span>በሂደት፡ <b className="text-amber-700">{pendingCount}</b></span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold">በፈቃድ የተመዘገበ ጥይት</span>
            <Crosshair className="h-4 w-4 text-emerald-700" />
          </div>
          <div className="text-3xl font-black text-emerald-700 tabular-nums">{totalBullets.toLocaleString()}</div>
          <div className="mt-2.5 text-[11px] text-slate-600 border-t border-slate-100 pt-2 tabular-nums">
            ጠቅላላ የካርታ ብዛት፡ <b className="text-slate-900">{totalMagazines} ካርታዎች</b>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold">የመሳሪያ ንብረትነት</span>
            <Users className="h-4 w-4 text-[#0B2240]" />
          </div>
          <div className="flex items-baseline gap-2.5 tabular-nums">
            <div className="text-2xl font-black text-[#0B2240]">{govtCount}</div>
            <span className="text-xs text-slate-600">የመንግስት</span>
            <span className="text-slate-300">|</span>
            <div className="text-2xl font-black text-amber-700">{privateCount}</div>
            <span className="text-xs text-slate-600">የግል</span>
          </div>
          <div className="mt-2.5 text-[11px] text-slate-600 border-t border-slate-100 pt-2 tabular-nums">
            የመንግስት ድርሻ: {totalFirearms > 0 ? Math.round((govtCount / totalFirearms) * 100) : 0}%
          </div>
        </div>

        <div className={`rounded-2xl border p-5 shadow-xs ${
          expiredRecords.length > 0 
            ? 'border-rose-300 bg-rose-50/70' 
            : 'border-slate-200 bg-white'
        }`}>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-700">ቀነ-ገደብ ያለፈባቸው</span>
            <AlertTriangle className={`h-4 w-4 ${expiredRecords.length > 0 ? 'text-rose-600' : 'text-slate-400'}`} />
          </div>
          <div className="text-3xl font-black text-rose-700 tabular-nums">{expiredRecords.length}</div>
          <div className="mt-2.5 text-[11px] text-slate-600 border-t border-rose-200/70 pt-2 tabular-nums">
            በ1 ወር ውስጥ የሚታደሱ፡ <b className="text-amber-800">{expiringSoonRecords.length}</b>
          </div>
        </div>
      </div>

      {/* ============================================================== */}
      {/* 3. OVERDUE RENEWAL TRACKER & WARNING DISPATCH TABLE            */}
      {/* ============================================================== */}
      {expiredRecords.length > 0 && (
        <div className="rounded-2xl border border-rose-300 bg-white p-6 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-rose-100 pb-3 gap-2">
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0" />
              <div>
                <h3 className="text-base font-black text-rose-900">
                  ቀነ-ገደብ ያለፈባቸው የጦር መሳሪያዎች (ማስጠንቀቂያ የሚያስፈልጋቸው)
                </h3>
                <p className="text-xs text-slate-600">
                  መሳሪያዉ ከተፈቀደለት 1 አመት ስላለፈው ታግዷል፤ ባለመሳሪያው ቀርቦ እንዲያድስ ማስጠንቀቂያ ይላኩ
                </p>
              </div>
            </div>
            <span className="rounded-lg bg-rose-100 px-3 py-1 text-xs font-bold text-rose-800 border border-rose-200 tabular-nums">
              {expiredRecords.length} የታገዱ መሳሪያዎች
            </span>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2.5">የመታወቂያ ቁጥር</th>
                  <th className="py-2.5">የባለመሳሪያው ስም</th>
                  <th className="py-2.5">የመሳሪያው አይነት</th>
                  <th className="py-2.5">ንምራ ቁጥር</th>
                  <th className="py-2.5">ያበቃበት ቀን</th>
                  <th className="py-2.5 text-right">እርምጃ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {expiredRecords.map(r => {
                  const expiryEval = evaluatePermitExpiry(r, policeDigitalIds, today);
                  return (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="py-3 font-mono font-bold text-[#0B2240]">{r.idCardNumber}</td>
                    <td className="py-3 font-bold text-slate-900">{r.fullName}</td>
                    <td className="py-3 text-slate-700">{r.firearmType}</td>
                    <td className="py-3 font-mono text-slate-700">{r.serialNumber}</td>
                    <td className="py-3 font-semibold text-rose-700 tabular-nums">
                      {expiryEval.effectiveExpiryDate || r.expiryDate}{' '}
                      {expiryEval.isPoliceLinked ? '(ዲጂታል መታወቂያ ያበቃ)' : '(ያለፈበት)'}
                    </td>
                    <td className="py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleSendWarning(r.id, r.fullName)}
                          className={`rounded-lg px-3 py-1.5 text-xs font-bold transition flex items-center gap-1 cursor-pointer ${
                            r.warningNoticeSent
                              ? 'bg-slate-100 text-slate-600 border border-slate-200'
                              : 'bg-rose-600 text-white hover:bg-rose-700'
                          }`}
                        >
                          <Send className="h-3 w-3" />
                          {r.warningNoticeSent ? 'ማስጠንቀቂያ ተልኳል' : 'ማስጠንቀቂያ ላክ'}
                        </button>
                        <button
                          onClick={() => renewRegistration(r.id)}
                          className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-800 transition cursor-pointer"
                        >
                          ፈቃድ አድስ
                        </button>
                        <button
                          onClick={() => onNavigateToRecord(r, 'idCard')}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          እይ
                        </button>
                      </div>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 4. FIREARMS BREAKDOWN BY TYPE WITH VISUAL BAR CHARTS            */}
      {/* ============================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
            <div>
              <h3 className="text-base font-black text-[#0B2240]">
                የተመዘገቡ የጦር መሳሪያዎች በዓይነትና ጥይት ብዛት (Firearm Types Breakdown)
              </h3>
              <p className="text-xs text-slate-500">
                ተመሳሳይ መሳሪያዎች ተለይተው በጠቅላላ ድምር ቀርበዋል
              </p>
            </div>
            <BarChart3 className="h-5 w-5 text-amber-600" />
          </div>

          <div className="space-y-3.5">
            {Object.entries(typeMap).map(([type, stats]) => {
              const percentage = totalFirearms > 0 ? Math.round((stats.count / totalFirearms) * 100) : 0;
              return (
                <div key={type} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                  <div className="flex items-center justify-between text-xs mb-2">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900">{type}</span>
                      <span className="rounded-md bg-white border border-slate-200 px-2 py-0.5 text-[10px] font-bold text-[#0B2240] tabular-nums">
                        {stats.count} መሳሪያዎች
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-[11px] tabular-nums">
                      <span className="text-emerald-700 font-bold">{stats.bullets} ጥይቶች</span>
                      <span className="text-slate-600">{stats.magazines} ካርታዎች</span>
                      <span className="font-black text-[#0B2240]">{percentage}%</span>
                    </div>
                  </div>

                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-[#0B2240] transition-all duration-500"
                      style={{ width: `${Math.max(percentage, 5)}%` }}
                    />
                  </div>

                  <div className="mt-2 flex items-center justify-between text-[10.5px] text-slate-500 tabular-nums">
                    <span>የመንግስት፡ {stats.govt} | የግል፡ {stats.private}</span>
                    <span className="font-medium">ንብረትነት</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right 1 Col: Monthly Report & Summary */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
              <h3 className="text-base font-black text-[#0B2240]">
                የወርሃዊ ሪፖርት ማጠቃለያ
              </h3>
              <Calendar className="h-5 w-5 text-amber-600" />
            </div>

            <div className="space-y-2.5">
              {monthlyData.slice(-4).map((m, idx) => (
                <div key={idx} className="flex items-center justify-between rounded-xl bg-slate-50 p-3 text-xs border border-slate-200">
                  <span className="font-semibold text-slate-700">{m.month}</span>
                  <div className="flex items-center gap-3 tabular-nums">
                    <span className="font-bold text-slate-900">{m.count} መሳሪያ</span>
                    <span className="text-emerald-700 font-bold text-[11px]">{m.bullets} ጥይት</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 border-t border-slate-200 pt-4">
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-xs text-slate-700">
              <p className="font-bold text-[#0B2240]">ኦፊሴላዊ የኮሚሽኑ ሪፖርት</p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                ሪፖርቱ በግምጃ ቤት ያሉ፣ በሰው እጅ ያሉ፣ የተበላሹና የጠፉ መሳሪያዎችን ዝርዝር ያካትታል፡፡
              </p>
            </div>
            {onNavigateToReports ? (
              <button
                onClick={onNavigateToReports}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B2240] py-2.5 text-xs font-bold text-white hover:bg-[#13345E] transition cursor-pointer"
              >
                <FileBarChart2 className="h-4 w-4 text-amber-400" />
                ሙሉ የግምጃ ቤት ሪፖርት ክፈት
              </button>
            ) : (
              <button
                onClick={() => window.print()}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B2240] py-2.5 text-xs font-bold text-white hover:bg-[#13345E] transition cursor-pointer"
              >
                <Printer className="h-4 w-4 text-amber-400" />
                የወሩን ሪፖርት ፕሪንት አድርግ
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
