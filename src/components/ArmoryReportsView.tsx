import React, { useState } from 'react';
import { useSystem } from '../context/SystemContext.tsx';
import {
  Printer,
  FileBarChart2,
  Warehouse,
  Package,
  ShieldAlert,
  CheckCircle2,
  Wrench,
  ArchiveX,
  Flame,
  Folder,
  FolderOpen,
  ChevronDown,
  ChevronRight,
  Layers,
} from 'lucide-react';

interface TypeSummaryRow {
  firearmType: string;
  total: number;
  activeStrength: number;
  inStore: number;
  inCustody: number;
  pending: number;
  damaged: number;
  lost: number;
  deducted: number;
  bullets: number;
  magazines: number;
  firedBullets: number;
}

type ReportFolderId = 'typeSummary' | 'intakeSummary' | 'weaponsList' | 'ammoBalance';

export const ArmoryReportsView: React.FC = () => {
  const { armoryWeapons, ammunitionStock, records, branding } = useSystem();
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'በስቶር' | 'በሰው እጅ' | 'የተበላሸ' | 'የጠፋ' | 'ከሃይል የተቀነሰ'
  >('all');
  const [depotFilter, setDepotFilter] = useState<string>('all');
  const [openFolders, setOpenFolders] = useState<Record<ReportFolderId, boolean>>({
    typeSummary: false,
    intakeSummary: false,
    weaponsList: false,
    ammoBalance: false,
  });

  const toggleFolder = (id: ReportFolderId) => {
    setOpenFolders((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const anyFolderOpen = Object.values(openFolders).some(Boolean);
  const allFoldersOpen = Object.values(openFolders).every(Boolean);

  const setAllFolders = (open: boolean) => {
    setOpenFolders({
      typeSummary: open,
      intakeSummary: open,
      weaponsList: open,
      ammoBalance: open,
    });
  };

  const uniqueDepots = Array.from(new Set(armoryWeapons.map((w) => w.depotLocation)));

  const filteredWeapons = armoryWeapons.filter((w) => {
    if (statusFilter !== 'all' && w.status !== statusFilter) return false;
    if (depotFilter !== 'all' && w.depotLocation !== depotFilter) return false;
    return true;
  });

  const activeStrengthWeapons = armoryWeapons.filter((w) => w.status !== 'ከሃይል የተቀነሰ').length;
  const inStoreWeapons = armoryWeapons.filter((w) => w.status === 'በስቶር').length;
  const inCustodyWeapons = armoryWeapons.filter((w) => w.status === 'በሰው እጅ').length;
  const pendingWeapons = armoryWeapons.filter((w) => w.status === 'የወጪ ጥያቄ').length;
  const damagedWeapons = armoryWeapons.filter((w) => w.status === 'የተበላሸ').length;
  const lostWeapons = armoryWeapons.filter((w) => w.status === 'የጠፋ').length;
  const deductedWeapons = armoryWeapons.filter((w) => w.status === 'ከሃይል የተቀነሰ').length;
  const totalDutyFired = armoryWeapons.reduce((s, w) => s + (w.totalBulletsFired || 0), 0);

  const totalStoreBullets = ammunitionStock.reduce((s, a) => s + (a.inStoreBullets || 0), 0);
  const totalIssuedBullets = ammunitionStock.reduce((s, a) => s + (a.issuedBullets || 0), 0);
  const totalStoreMags = ammunitionStock.reduce((s, a) => s + (a.inStoreMagazines || 0), 0);
  const totalIssuedMags = ammunitionStock.reduce((s, a) => s + (a.issuedMagazines || 0), 0);

  // Concise Summary by Firearm Type
  const typeSummaryMap = new Map<string, TypeSummaryRow>();
  armoryWeapons.forEach((w) => {
    const key = w.firearmType || 'ያልተገለጸ';
    const cur = typeSummaryMap.get(key) || {
      firearmType: key,
      total: 0,
      activeStrength: 0,
      inStore: 0,
      inCustody: 0,
      pending: 0,
      damaged: 0,
      lost: 0,
      deducted: 0,
      bullets: 0,
      magazines: 0,
      firedBullets: 0,
    };
    cur.total += 1;
    if (w.status !== 'ከሃይል የተቀነሰ') cur.activeStrength += 1;

    if (w.status === 'በስቶር') cur.inStore += 1;
    else if (w.status === 'በሰው እጅ') cur.inCustody += 1;
    else if (w.status === 'የወጪ ጥያቄ') cur.pending += 1;
    else if (w.status === 'የተበላሸ') cur.damaged += 1;
    else if (w.status === 'የጠፋ') cur.lost += 1;
    else if (w.status === 'ከሃይል የተቀነሰ') cur.deducted += 1;

    cur.bullets += (w.status === 'በሰው እጅ' ? w.issuedBullets : w.bulletCount) ?? 0;
    cur.magazines += (w.status === 'በሰው እጅ' ? w.issuedMagazines : w.magazineCount) ?? 0;
    cur.firedBullets += w.totalBulletsFired || 0;
    typeSummaryMap.set(key, cur);
  });
  const typeSummaries = Array.from(typeSummaryMap.values()).sort((a, b) => b.total - a.total);

  // Intake Reason Summary
  const intakeSummaryMap = new Map<string, number>();
  armoryWeapons.forEach((w) => {
    const reason = w.intakeReason?.trim() || 'ያልተገለጸ';
    intakeSummaryMap.set(reason, (intakeSummaryMap.get(reason) || 0) + 1);
  });
  const intakeSummaries = Array.from(intakeSummaryMap.entries()).sort((a, b) => b[1] - a[1]);

  const todayStr = new Date().toLocaleDateString('am-ET', { dateStyle: 'full' });

  const folderCards: Array<{
    id: ReportFolderId;
    num: string;
    title: string;
    subtitle: string;
    countLabel: string;
    accent: string;
  }> = [
    {
      id: 'typeSummary',
      num: '1',
      title: 'በመሳሪያ አይነት እና ሁኔታ ማጠቃለያ',
      subtitle: 'Summary by Firearm Type',
      countLabel: `${typeSummaries.length} አይነቶች`,
      accent: 'text-amber-600 bg-amber-50 border-amber-200',
    },
    {
      id: 'intakeSummary',
      num: '2',
      title: 'በገቢ ምክንያት ማጠቃለያ',
      subtitle: 'Intake Reason Summary',
      countLabel: `${intakeSummaries.length} ምክንያቶች`,
      accent: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    },
    {
      id: 'weaponsList',
      num: '3',
      title: 'የኮሚሽኑ ጦር መሳሪያዎች ዝርዝር',
      subtitle: 'Detailed Weapons Roster',
      countLabel: `${filteredWeapons.length} መሳሪያዎች`,
      accent: 'text-blue-700 bg-blue-50 border-blue-200',
    },
    {
      id: 'ammoBalance',
      num: '4',
      title: 'የጥይት፣ ካርታ እና ተተኳሾች ሚዛን',
      subtitle: 'Ammunition & Magazines Balance',
      countLabel: `${ammunitionStock.length} ምድቦች`,
      accent: 'text-indigo-700 bg-indigo-50 border-indigo-200',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header & Print Controls */}
      <div className="no-print flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-2xl border border-[#1E3A5F] bg-[#0B2240] p-6 text-white shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-white/10 px-2.5 py-1 text-[11px] font-bold text-amber-300 border border-white/15 flex items-center gap-1.5">
              <FileBarChart2 className="h-3.5 w-3.5" />
              ይፋዊ የጦር መሳሪያ እና ጥይት ሪፖርት
            </span>
          </div>
          <h2 className="mt-2 text-xl font-bold text-white">
            አጠቃላይ የኮሚሽኑ ጦር መሳሪያዎች፣ ተተኳሾች እና የሃይል ሚዛን ሪፖርት
          </h2>
          <p className="text-xs text-slate-300 mt-0.5">
            እያንዳንዱ የሪፖርት ክፍል በፎልደር ተደራጅቷል — የሚፈልጉትን ፎልደር ክሊክ በማድረግ ይክፈቱ እና ይመልከቱ
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={() => setAllFolders(!allFoldersOpen)}
            className="flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/20 transition cursor-pointer"
          >
            <Layers className="h-4 w-4 text-amber-300" />
            <span>{allFoldersOpen ? 'ሁሉንም ፎልደሮች ዝጋ' : 'ሁሉንም ፎልደሮች ክፈት'}</span>
          </button>
          <button
            onClick={() => {
              if (!anyFolderOpen) {
                setAllFolders(true);
                setTimeout(() => window.print(), 100);
              } else {
                window.print();
              }
            }}
            className="flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-2.5 text-xs font-bold text-slate-950 hover:bg-amber-400 transition cursor-pointer shadow-xs"
          >
            <Printer className="h-4 w-4" />
            <span>ሪፖርቱን ፕሪንት አድርግ (Print)</span>
          </button>
        </div>
      </div>

      {/* Filters (Screen Only) */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-wrap gap-1.5">
          {(['all', 'በስቶር', 'በሰው እጅ', 'የተበላሸ', 'የጠፋ', 'ከሃይል የተቀነሰ'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer transition ${
                statusFilter === st
                  ? 'bg-[#0B2240] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {st === 'all'
                ? 'ሁሉም የኮሚሽኑ መሳሪያዎች'
                : st === 'በስቶር'
                ? 'የሚሰሩ (በስቶር)'
                : st === 'የጠፋ'
                ? 'የተሰረቀ / የጠፋ'
                : st}
            </button>
          ))}
        </div>

        <select
          value={depotFilter}
          onChange={(e) => setDepotFilter(e.target.value)}
          className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs text-slate-900 font-medium"
        >
          <option value="all">ሁሉም ግምጃ ቤቶች (All Depots)</option>
          {uniqueDepots.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
      </div>

      {/* Printable Official Report Sheet */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 md:p-8 shadow-xs space-y-6 print:border-0 print:p-0 print:shadow-none">
        {/* Official Print Header */}
        <div className="flex items-center justify-between border-b border-slate-200 pb-4">
          <div className="flex items-center gap-3.5">
            <div className="h-16 w-16 shrink-0 overflow-hidden rounded-full border-2 border-amber-500/80 bg-white p-0.5 shadow-sm flex items-center justify-center">
              <img
                src={branding.policeLogo}
                alt="Logo"
                className={`h-full w-full rounded-full bg-white ${
                  branding.policeLogo.startsWith('data:image/svg+xml')
                    ? 'object-contain'
                    : 'object-cover object-center'
                }`}
              />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#0B2240]">
                {branding.commissionNameAm} — {branding.processNameAm}
              </h3>
              <p className="text-xs text-slate-600">
                አጠቃላይ የጦር መሳሪያ ግምጃ ቤት፣ ወጪ፣ ቀሪ፣ የተበላሹ፣ የተሰረቁ/የጠፉ፣ ከሃይል የተቀነሱ እና የጥይት ክምችት ሪፖርት
              </p>
            </div>
          </div>
          <div className="text-right text-xs text-slate-600">
            <div>የሪፖርቱ ቀን፡ {todayStr}</div>
            <div className="font-mono tabular-nums">የፈቃድ መዝገቦች (Licensing): {records.length}</div>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-600">
              <span>በሃይል ላይ ያለ</span>
              <Warehouse className="h-4 w-4 text-[#0B2240]" />
            </div>
            <div className="mt-1 text-2xl font-bold text-[#0B2240] tabular-nums">
              {activeStrengthWeapons}
            </div>
            <div className="text-[10px] text-slate-500">
              ጠቅላላ መዝገብ፡ {armoryWeapons.length} ({pendingWeapons} ጥያቄ)
            </div>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5">
            <div className="flex items-center justify-between text-[11px] font-bold text-emerald-800">
              <span>የሚሰሩ (በስቶር)</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            </div>
            <div className="mt-1 text-2xl font-bold text-emerald-700 tabular-nums">
              {inStoreWeapons}
            </div>
            <div className="text-[10px] text-emerald-700/80">በግምጃ ቤት የተቀመጡ</div>
          </div>

          <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3.5">
            <div className="flex items-center justify-between text-[11px] font-bold text-blue-800">
              <span>በሰው እጅ (Issued)</span>
              <Package className="h-4 w-4 text-blue-600" />
            </div>
            <div className="mt-1 text-2xl font-bold text-blue-700 tabular-nums">
              {inCustodyWeapons}
            </div>
            <div className="text-[10px] text-blue-700/80">ወጪ ሆነው የተሰጡ</div>
          </div>

          <div className="rounded-xl border border-orange-200 bg-orange-50/70 p-3.5">
            <div className="flex items-center justify-between text-[11px] font-bold text-orange-800">
              <span>የተበላሹ</span>
              <Wrench className="h-4 w-4 text-orange-600" />
            </div>
            <div className="mt-1 text-2xl font-bold text-orange-700 tabular-nums">
              {damagedWeapons}
            </div>
            <div className="text-[10px] text-orange-700/80">ጥገና የሚፈልጉ</div>
          </div>

          <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3.5">
            <div className="flex items-center justify-between text-[11px] font-bold text-rose-800">
              <span>የተሰረቀ / የጠፋ</span>
              <ShieldAlert className="h-4 w-4 text-rose-600" />
            </div>
            <div className="mt-1 text-2xl font-bold text-rose-700 tabular-nums">
              {lostWeapons}
            </div>
            <div className="text-[10px] text-rose-700/80">በእገዳ ላይ ያሉ</div>
          </div>

          <div className="rounded-xl border border-slate-300 bg-slate-100 p-3.5">
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-700">
              <span>ከሃይል የተቀነሰ</span>
              <ArchiveX className="h-4 w-4 text-slate-700" />
            </div>
            <div className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
              {deductedWeapons}
            </div>
            <div className="text-[10px] text-slate-600">የተወሰደ / የወደመ</div>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5">
            <div className="flex items-center justify-between text-[11px] font-bold text-amber-900">
              <span>በስቶር ያለ ጥይት</span>
              <Flame className="h-4 w-4 text-amber-700" />
            </div>
            <div className="mt-1 text-2xl font-bold text-amber-800 tabular-nums">
              {totalStoreBullets.toLocaleString()}
            </div>
            <div className="text-[10px] text-amber-800/80 tabular-nums">
              ወጪ፡ {totalIssuedBullets.toLocaleString()} • የተተኮሰ፡ {totalDutyFired.toLocaleString()}
            </div>
          </div>
        </div>

        {/* Clickable Report Folders Grid */}
        <div className="no-print space-y-2">
          <div className="text-xs font-bold text-slate-600">
            የሪፖርት ፎልደሮች (ለማየት የሚፈልጉትን ፎልደር ክሊክ ያድርጉ)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {folderCards.map((folder) => {
              const isOpen = openFolders[folder.id];
              return (
                <button
                  key={folder.id}
                  type="button"
                  onClick={() => toggleFolder(folder.id)}
                  className={`flex items-start justify-between gap-3 rounded-2xl border-2 p-4 text-left transition cursor-pointer ${
                    isOpen
                      ? 'border-[#0B2240] bg-[#0B2240] text-white shadow-md'
                      : 'border-slate-200 bg-slate-50/80 text-slate-800 hover:border-amber-400 hover:bg-amber-50/40'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
                        isOpen ? 'bg-amber-500 text-slate-950 border-amber-400' : folder.accent
                      }`}
                    >
                      {isOpen ? (
                        <FolderOpen className="h-5 w-5" />
                      ) : (
                        <Folder className="h-5 w-5" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-black leading-snug">
                        {folder.num}. {folder.title}
                      </div>
                      <div
                        className={`text-[10px] mt-0.5 truncate ${
                          isOpen ? 'text-sky-200' : 'text-slate-500'
                        }`}
                      >
                        {folder.subtitle}
                      </div>
                      <span
                        className={`mt-2 inline-block rounded-md px-2 py-0.5 text-[10px] font-bold tabular-nums ${
                          isOpen
                            ? 'bg-white/15 text-amber-300'
                            : 'bg-white border border-slate-200 text-slate-700'
                        }`}
                      >
                        {folder.countLabel}
                      </span>
                    </div>
                  </div>
                  <div className="shrink-0 mt-1">
                    {isOpen ? (
                      <ChevronDown className="h-4 w-4 text-amber-300" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-slate-400" />
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Folder 1 Content: Summary by Firearm Type */}
        {openFolders.typeSummary && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50/20 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-[#0B2240] flex items-center gap-2">
                <FolderOpen className="h-4 w-4 text-amber-600" />
                <span>1. በመሳሪያ አይነት እና ሁኔታ አጠቃላይ ማጠቃለያ (Summary by Firearm Type)</span>
              </h4>
              <button
                type="button"
                onClick={() => toggleFolder('typeSummary')}
                className="no-print text-[11px] font-bold text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                ፎልደር ዝጋ ✕
              </button>
            </div>
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-100 text-slate-700 font-bold">
                    <th className="py-2.5 px-3">የመሳሪያው አይነት</th>
                    <th className="py-2.5 px-3 text-right">የሚሰሩ (በስቶር)</th>
                    <th className="py-2.5 px-3 text-right">በሰው እጅ</th>
                    <th className="py-2.5 px-3 text-right">የወጪ ጥያቄ</th>
                    <th className="py-2.5 px-3 text-right">የተበላሹ</th>
                    <th className="py-2.5 px-3 text-right">የተሰረቀ/የጠፋ</th>
                    <th className="py-2.5 px-3 text-right">ከሃይል የተቀነሰ</th>
                    <th className="py-2.5 px-3 text-right">በሃይል ላይ ያለ</th>
                    <th className="py-2.5 px-3 text-right">ተጓዳኝ / የተተኮሰ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {typeSummaries.map((row) => (
                    <tr key={row.firearmType} className="hover:bg-slate-50">
                      <td className="py-2.5 px-3 font-bold text-slate-900">{row.firearmType}</td>
                      <td className="py-2.5 px-3 text-right font-bold text-emerald-700 tabular-nums">{row.inStore}</td>
                      <td className="py-2.5 px-3 text-right font-bold text-blue-700 tabular-nums">{row.inCustody}</td>
                      <td className="py-2.5 px-3 text-right font-semibold text-amber-700 tabular-nums">{row.pending}</td>
                      <td className="py-2.5 px-3 text-right font-bold text-orange-700 tabular-nums">{row.damaged}</td>
                      <td className="py-2.5 px-3 text-right font-bold text-rose-700 tabular-nums">{row.lost}</td>
                      <td className="py-2.5 px-3 text-right font-bold text-slate-700 tabular-nums">{row.deducted}</td>
                      <td className="py-2.5 px-3 text-right font-bold text-[#0B2240] tabular-nums">{row.activeStrength}</td>
                      <td className="py-2.5 px-3 text-right font-mono text-slate-700 tabular-nums">
                        {row.bullets} ጥይት / {row.magazines} ካርታ
                        {row.firedBullets > 0 && (
                          <div className="text-[10px] font-bold text-amber-700">
                            የተተኮሰ፡ {row.firedBullets}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-slate-100 font-bold text-slate-900">
                    <td className="py-2.5 px-3">ጠቅላላ ድምር</td>
                    <td className="py-2.5 px-3 text-right text-emerald-700 tabular-nums">{inStoreWeapons}</td>
                    <td className="py-2.5 px-3 text-right text-blue-700 tabular-nums">{inCustodyWeapons}</td>
                    <td className="py-2.5 px-3 text-right text-amber-700 tabular-nums">{pendingWeapons}</td>
                    <td className="py-2.5 px-3 text-right text-orange-700 tabular-nums">{damagedWeapons}</td>
                    <td className="py-2.5 px-3 text-right text-rose-700 tabular-nums">{lostWeapons}</td>
                    <td className="py-2.5 px-3 text-right text-slate-800 tabular-nums">{deductedWeapons}</td>
                    <td className="py-2.5 px-3 text-right text-[#0B2240] tabular-nums">{activeStrengthWeapons}</td>
                    <td className="py-2.5 px-3 text-right text-amber-800 tabular-nums">
                      {totalDutyFired > 0 ? `የተተኮሰ፡ ${totalDutyFired} ጥይት` : '-'}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Folder 2 Content: Intake Reason Summary */}
        {openFolders.intakeSummary && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/20 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-[#0B2240] flex items-center gap-2">
                <FolderOpen className="h-4 w-4 text-emerald-700" />
                <span>2. በገቢ ምክንያት ማጠቃለያ (Intake Reason Summary)</span>
              </h4>
              <button
                type="button"
                onClick={() => toggleFolder('intakeSummary')}
                className="no-print text-[11px] font-bold text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                ፎልደር ዝጋ ✕
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
              {intakeSummaries.map(([reason, count]) => (
                <div
                  key={reason}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 flex items-center justify-between"
                >
                  <span className="text-xs font-semibold text-slate-700 truncate pr-2">{reason}</span>
                  <span className="text-sm font-bold text-[#0B2240] tabular-nums">{count}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Folder 3 Content: Weapons Inventory Table */}
        {openFolders.weaponsList && (
          <div className="rounded-2xl border border-blue-200 bg-blue-50/20 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-[#0B2240] flex items-center gap-2">
                <FolderOpen className="h-4 w-4 text-blue-700" />
                <span>3. የኮሚሽኑ ጦር መሳሪያዎች ዝርዝር ({filteredWeapons.length})</span>
              </h4>
              <button
                type="button"
                onClick={() => toggleFolder('weaponsList')}
                className="no-print text-[11px] font-bold text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                ፎልደር ዝጋ ✕
              </button>
            </div>
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-100 text-slate-700 font-bold">
                    <th className="py-2.5 px-3">መዝገብ ቁጥር</th>
                    <th className="py-2.5 px-3">የመሳሪያ አይነት</th>
                    <th className="py-2.5 px-3">ንምራ ቁጥር</th>
                    <th className="py-2.5 px-3">ግምጃ ቤት</th>
                    <th className="py-2.5 px-3">የገቢ ምክንያት</th>
                    <th className="py-2.5 px-3">ሁኔታ</th>
                    <th className="py-2.5 px-3">ተረካቢ / ማብራሪያ</th>
                    <th className="py-2.5 px-3">ጥይት / የተተኮሰ</th>
                    <th className="py-2.5 px-3">መዝጋቢ / አጽዳቂ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredWeapons.map((w) => (
                    <tr key={w.id}>
                      <td className="py-2.5 px-3 font-mono font-bold text-[#0B2240] tabular-nums whitespace-nowrap">
                        {w.registryNumber}
                      </td>
                      <td className="py-2.5 px-3 font-semibold text-slate-900 whitespace-nowrap">{w.firearmType}</td>
                      <td className="py-2.5 px-3 font-mono text-slate-700 whitespace-nowrap">{w.serialNumber}</td>
                      <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">{w.depotLocation}</td>
                      <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">{w.intakeReason || '-'}</td>
                      <td className="py-2.5 px-3 font-bold text-slate-900 whitespace-nowrap">
                        {w.status === 'የጠፋ' ? 'የተሰረቀ / የጠፋ' : w.status}
                      </td>
                      <td className="py-2.5 px-3 text-slate-700">
                        {w.status === 'ከሃይል የተቀነሰ'
                          ? `${w.deductionCategory || 'ከሃይል የተቀነሰ'}: ${w.deductionReason || '-'}${w.deductionOrderRef ? ` (${w.deductionOrderRef})` : ''}`
                          : w.status === 'የተበላሸ'
                          ? w.damageReason || 'የተበላሸ'
                          : w.status === 'የጠፋ'
                          ? `${w.lostReason || 'የተሰረቀ/የጠፋ'}${w.lostLocation ? ` (${w.lostLocation})` : ''}`
                          : w.issuedToName || '-'}
                      </td>
                      <td className="py-2.5 px-3 font-mono tabular-nums text-slate-800 whitespace-nowrap">
                        <div>
                          {(w.status === 'በሰው እጅ' ? w.issuedBullets : w.bulletCount) ?? 0} ጥይት /{' '}
                          {(w.status === 'በሰው እጅ' ? w.issuedMagazines : w.magazineCount) ?? 0} ካርታ
                        </div>
                        {(w.totalBulletsFired || 0) > 0 && (
                          <div className="text-[10px] font-bold text-amber-700">
                            በስራ የተተኮሰ፡ {w.totalBulletsFired}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-[11px] text-slate-700">
                        <div>መዝጋቢ፡ {w.registrarName}</div>
                        {w.approvedBy && (
                          <div className="text-emerald-700">
                            አጽዳቂ፡ {w.approvedBy} ({w.approvedAt})
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Folder 4 Content: Ammunition & Magazines Balance Sheet */}
        {openFolders.ammoBalance && (
          <div className="rounded-2xl border border-indigo-200 bg-indigo-50/20 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-[#0B2240] flex items-center gap-2">
                <FolderOpen className="h-4 w-4 text-indigo-700" />
                <span>4. የጥይት፣ ካርታ እና ተተኳሾች ክምችት እና ወጪ ሚዛን</span>
              </h4>
              <button
                type="button"
                onClick={() => toggleFolder('ammoBalance')}
                className="no-print text-[11px] font-bold text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                ፎልደር ዝጋ ✕
              </button>
            </div>
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-100 text-slate-700 font-bold">
                    <th className="py-2.5 px-3">የጥይት አይነት</th>
                    <th className="py-2.5 px-3">ካሊበር</th>
                    <th className="py-2.5 px-3 text-right">በስቶር ያለ ጥይት</th>
                    <th className="py-2.5 px-3 text-right">ወጪ የሆነ ጥይት</th>
                    <th className="py-2.5 px-3 text-right">በስቶር ያለ ካርታ</th>
                    <th className="py-2.5 px-3 text-right">ወጪ የሆነ ካርታ</th>
                    <th className="py-2.5 px-3">ተጨማሪ ዕቃዎች</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {ammunitionStock.map((a) => (
                    <tr key={a.id}>
                      <td className="py-2.5 px-3 font-bold text-slate-900">{a.ammoType}</td>
                      <td className="py-2.5 px-3 font-mono text-slate-700">{a.caliber}</td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold text-emerald-700 tabular-nums">
                        {a.inStoreBullets.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold text-blue-700 tabular-nums">
                        {a.issuedBullets.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-800">
                        {a.inStoreMagazines.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-800">
                        {a.issuedMagazines.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 text-[11px] text-slate-600">{a.otherAccessories || '-'}</td>
                    </tr>
                  ))}
                  <tr className="bg-slate-100 font-bold text-slate-900">
                    <td colSpan={2} className="py-2.5 px-3">ጠቅላላ ድምር (Grand Total)</td>
                    <td className="py-2.5 px-3 text-right font-mono text-emerald-700 tabular-nums">
                      {totalStoreBullets.toLocaleString()}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-blue-700 tabular-nums">
                      {totalIssuedBullets.toLocaleString()}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">{totalStoreMags.toLocaleString()}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">{totalIssuedMags.toLocaleString()}</td>
                    <td className="py-2.5 px-3"></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
