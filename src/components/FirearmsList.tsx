import React, { useState } from 'react';
import { useSystem } from '../context/SystemContext.tsx';
import { FirearmRegistration } from '../types/index.ts';
import { evaluatePermitExpiry } from '../utils/permitExpiry.ts';
import { FirearmLifecycleModal } from './FirearmLifecycleModal.tsx';
import {
  Search,
  IdCard,
  FileText,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Trash2,
  Lock,
  RefreshCw,
  ArrowRightLeft,
  Archive,
  X,
  Eye,
  Phone,
  MapPin,
  Shield,
} from 'lucide-react';

interface FirearmsListProps {
  onSelectRecord: (record: FirearmRegistration, targetView: 'idCard' | 'certificate') => void;
}

export const FirearmsList: React.FC<FirearmsListProps> = ({
  onSelectRecord,
}) => {
  const { records, armoryWeapons, policeDigitalIds, deleteRegistration, renewRegistration, user } = useSystem();
  const [activeTab, setActiveTab] = useState<'all' | 'idCards' | 'certificates' | 'surrendered' | 'expired'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [filterOwnership, setFilterOwnership] = useState('all');
  const [selectedLifecycleRecord, setSelectedLifecycleRecord] = useState<FirearmRegistration | null>(null);
  const [detailRecord, setDetailRecord] = useState<FirearmRegistration | null>(null);

  const today = new Date();

  const filteredRecords = records.filter((r) => {
    const term = searchTerm.toLowerCase();
    const matchesSearch =
      r.fullName.toLowerCase().includes(term) ||
      r.idCardNumber.toLowerCase().includes(term) ||
      r.serialNumber.toLowerCase().includes(term) ||
      r.woreda.toLowerCase().includes(term) ||
      r.firearmType.toLowerCase().includes(term);

    if (!matchesSearch) return false;
    if (filterType !== 'all' && !r.firearmType.includes(filterType)) return false;
    if (filterOwnership !== 'all' && r.ownership !== filterOwnership) return false;

    if (activeTab === 'surrendered') {
      return r.status === 'ገቢ የተደረገ' || r.isSurrendered;
    }
    if (activeTab === 'expired') {
      return evaluatePermitExpiry(r, policeDigitalIds, today).isExpired;
    }
    return true;
  });

  const getArmoryMatch = (r: FirearmRegistration) =>
    armoryWeapons.find(
      (w) =>
        w.id === r.armoryWeaponId ||
        (r.serialNumber &&
          w.serialNumber.trim().toLowerCase() === r.serialNumber.trim().toLowerCase())
    );

  return (
    <div className="space-y-5">
      {/* Top Header & Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#0B2240]">
            የተመዘገቡ ሰዎችና ሰነዶች ማህደር (Firearms Registry Files)
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            ከፈቃድና መታወቂያ ሲስተም ጋር የተገናኙ መዝገቦች — ሙሉውን መረጃና እርምጃ ለማየት በማንኛውም መስመር ላይ ክሊክ ያድርጉ
          </p>
        </div>

        <div className="relative w-full md:w-80">
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
            <Search className="h-4 w-4" />
          </div>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="በስም፣ በመታወቂያ ቁጥር፣ በንምራ..."
            className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pl-10 pr-4 text-xs text-slate-900 placeholder-slate-400 focus:border-[#0B2240] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* Tabs & Secondary Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap rounded-xl bg-white p-1.5 border border-slate-200 shadow-xs gap-1">
          <button
            onClick={() => setActiveTab('all')}
            className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
              activeTab === 'all'
                ? 'bg-[#0B2240] text-white'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            ጠቅላላ ማህደር ({records.length})
          </button>
          <button
            onClick={() => setActiveTab('idCards')}
            className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
              activeTab === 'idCards'
                ? 'bg-[#0B2240] text-white'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <IdCard className="h-3.5 w-3.5" />
            የመታወቂያ ካርዶች ለብቻ
          </button>
          <button
            onClick={() => setActiveTab('certificates')}
            className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
              activeTab === 'certificates'
                ? 'bg-[#0B2240] text-white'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <FileText className="h-3.5 w-3.5" />
            የምስክር ወረቀቶች ለብቻ
          </button>
          <button
            onClick={() => setActiveTab('surrendered')}
            className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
              activeTab === 'surrendered'
                ? 'bg-rose-600 text-white'
                : 'text-slate-600 hover:bg-rose-50 hover:text-rose-700'
            }`}
          >
            <Archive className="h-3.5 w-3.5" />
            ገቢ የተደረጉ ({records.filter(r => r.status === 'ገቢ የተደረገ' || r.isSurrendered).length})
          </button>
          <button
            onClick={() => setActiveTab('expired')}
            className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
              activeTab === 'expired'
                ? 'bg-rose-600 text-white'
                : 'text-slate-600 hover:bg-rose-50 hover:text-rose-700'
            }`}
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            ቀነ-ገደብ ያለፈባቸው ({records.filter(r => evaluatePermitExpiry(r, policeDigitalIds, today).isExpired).length})
          </button>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 font-medium shadow-xs"
          >
            <option value="all">ሁሉም የመሳሪያ አይነቶች</option>
            <option value="ክላሽንኮቭ">ክላሽንኮቭ (AK-47)</option>
            <option value="ሽጉጥ">ሽጉጥ (Pistol)</option>
            <option value="ስናይፐር">ስናይፐር</option>
          </select>

          <select
            value={filterOwnership}
            onChange={(e) => setFilterOwnership(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 font-medium shadow-xs"
          >
            <option value="all">ሁሉም ንብረትነት</option>
            <option value="የግል">የግል ንብረት</option>
            <option value="የመንግስት">የመንግስት ንብረት</option>
          </select>
        </div>
      </div>

      {/* Compact Single-Line Records Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[11px]">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-bold whitespace-nowrap">
                <th className="py-2.5 px-3">ፎቶ</th>
                <th className="py-2.5 px-3">መታወቂያ ቁ.</th>
                <th className="py-2.5 px-3">ሙሉ ስም</th>
                <th className="py-2.5 px-3">አድራሻ እና ስልክ</th>
                <th className="py-2.5 px-3">መሳሪያ (ንምራ)</th>
                <th className="py-2.5 px-3">ጥይት/ካርታ</th>
                <th className="py-2.5 px-3">ሁኔታ</th>
                <th className="py-2.5 px-3 text-right">ዝርዝር</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-500 text-xs">
                    ምንም የተመዘገበ ሰነድ አልተገኘም፡፡
                  </td>
                </tr>
              ) : (
                filteredRecords.map((r) => {
                  const expiryEval = evaluatePermitExpiry(r, policeDigitalIds, today);
                  const isExpired = expiryEval.isExpired;
                  const isApproved = r.status === 'የጸደቀ';
                  const armoryMatch = getArmoryMatch(r);
                  const hasArmoryAlert =
                    armoryMatch &&
                    (armoryMatch.status === 'የጠፋ' ||
                      armoryMatch.status === 'ከሃይል የተቀነሰ' ||
                      (armoryMatch.status === 'በስቶር' && !r.isSurrendered && isApproved));

                  return (
                    <tr
                      key={r.id}
                      onClick={() => setDetailRecord(r)}
                      className="transition hover:bg-amber-50/50 cursor-pointer whitespace-nowrap"
                    >
                      <td className="py-2 px-3">
                        <div className="h-7 w-7 overflow-hidden rounded-md border border-slate-300 bg-slate-100 shrink-0">
                          <img
                            src={r.photoUrl}
                            alt={r.fullName}
                            className="h-full w-full object-cover"
                          />
                        </div>
                      </td>

                      <td className="py-2 px-3 font-mono font-bold text-[#0B2240] tabular-nums">
                        {r.idCardNumber}
                      </td>

                      <td className="py-2 px-3 font-bold text-slate-900 max-w-[170px] truncate">
                        {r.fullName}
                      </td>

                      <td className="py-2 px-3 text-slate-600 max-w-[190px] truncate">
                        {r.woreda}፣ {r.kebele}
                        {r.phoneNumber ? ` • ${r.phoneNumber}` : ''}
                      </td>

                      <td className="py-2 px-3 max-w-[200px] truncate">
                        <span className="font-semibold text-slate-800">{r.firearmType}</span>{' '}
                        <span className="font-mono text-slate-500">({r.serialNumber})</span>
                      </td>

                      <td className="py-2 px-3 font-mono font-bold text-emerald-700 tabular-nums">
                        {r.bulletCount} / {r.magazineCount}
                      </td>

                      <td className="py-2 px-3">
                        <div className="inline-flex items-center gap-1">
                          <span
                            className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-bold border ${
                              r.status === 'ገቢ የተደረገ' || r.isSurrendered
                                ? 'bg-rose-50 text-rose-700 border-rose-200'
                                : !isApproved
                                ? 'bg-amber-50 text-amber-800 border-amber-200'
                                : isExpired
                                ? 'bg-rose-50 text-rose-700 border-rose-200'
                                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            }`}
                          >
                            {r.status === 'ገቢ የተደረገ' || r.isSurrendered
                              ? 'ገቢ የተደረገ'
                              : !isApproved
                              ? 'በሂደት ላይ'
                              : isExpired
                              ? 'የታገደ'
                              : 'የጸደቀ'}
                          </span>
                          {expiryEval.isPoliceLinked && (
                            <span
                              title={expiryEval.detailLabel}
                              className="inline-flex items-center rounded bg-indigo-50 px-1.5 py-0.5 text-[9px] font-bold text-indigo-800 border border-indigo-200"
                            >
                              ፖ.ዲ.መ
                            </span>
                          )}
                          {hasArmoryAlert && (
                            <span
                              title="የግምጃ ቤት ማስጠንቀቂያ አለ"
                              className="inline-flex items-center rounded bg-rose-600 px-1.5 py-0.5 text-[9px] font-black text-white"
                            >
                              !
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-2 px-3 text-right" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => setDetailRecord(r)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#0B2240] px-2.5 py-1 text-[10px] font-bold text-white hover:bg-[#13345E] transition cursor-pointer"
                        >
                          <Eye className="h-3 w-3 text-amber-300" />
                          <span>ክፈት</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Full Record Detail & Operations Modal */}
      {detailRecord && (() => {
        const liveRecord = records.find((x) => x.id === detailRecord.id) || detailRecord;
        const expiryEval = evaluatePermitExpiry(liveRecord, policeDigitalIds, today);
        const isExpired = expiryEval.isExpired;
        const isApproved = liveRecord.status === 'የጸደቀ';
        const armoryMatch = getArmoryMatch(liveRecord);

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
            <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl space-y-5">
              {/* Modal Header */}
              <div className="flex items-start justify-between border-b border-slate-200 pb-4">
                <div className="flex items-center gap-4">
                  <div className="h-20 w-16 overflow-hidden rounded-xl border-2 border-slate-200 bg-slate-100 shrink-0 shadow-xs">
                    <img
                      src={liveRecord.photoUrl}
                      alt={liveRecord.fullName}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-black text-[#B45309] bg-amber-50 border border-amber-200 px-2 py-0.5 rounded">
                        {liveRecord.idCardNumber}
                      </span>
                      <span className="font-mono text-[11px] text-slate-500">
                        {liveRecord.certNumber}
                      </span>
                    </div>
                    <h3 className="text-lg font-black text-[#0B2240] mt-1">
                      {liveRecord.fullName}
                    </h3>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 mt-1">
                      <span className="flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-slate-400" />
                        {liveRecord.zone}፣ {liveRecord.woreda}፣ {liveRecord.kebele}
                      </span>
                      {liveRecord.phoneNumber && (
                        <span className="flex items-center gap-1 font-mono text-[#B45309] font-semibold">
                          <Phone className="h-3.5 w-3.5" />
                          {liveRecord.phoneNumber}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => setDetailRecord(null)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Armory Cross-System Sync Alert if applicable */}
              {armoryMatch && (
                <div
                  className={`rounded-xl border p-3.5 text-xs font-bold ${
                    armoryMatch.status === 'የጠፋ' ||
                    armoryMatch.status === 'ከሃይል የተቀነሰ' ||
                    (armoryMatch.status === 'በስቶር' && !liveRecord.isSurrendered && isApproved)
                      ? 'border-rose-300 bg-rose-50 text-rose-900'
                      : armoryMatch.status === 'የተበላሸ'
                      ? 'border-orange-300 bg-orange-50 text-orange-900'
                      : 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  }`}
                >
                  {armoryMatch.status === 'የጠፋ'
                    ? `🚨 የግምጃ ቤት ማስጠንቀቂያ (${armoryMatch.registryNumber})፡ ይህ መሳሪያ «የተሰረቀ / የጠፋ» ተብሎ ተመዝግቧል — ወዲያውኑ ይያዝ!`
                    : armoryMatch.status === 'ከሃይል የተቀነሰ'
                    ? `⚠️ የግምጃ ቤት ማስጠንቀቂያ (${armoryMatch.registryNumber})፡ ከሃይል የተቀነሰ (${armoryMatch.deductionCategory || 'ተወስዷል/ወድሟል'})`
                    : armoryMatch.status === 'በስቶር' && !liveRecord.isSurrendered && isApproved
                    ? `🚨 የግምጃ ቤት ማስጠንቀቂያ (${armoryMatch.registryNumber})፡ መሳሪያው በግምጃ ቤት ውስጥ «በስቶር» ያለ ነው — ያለፈቃድ ከወጣ ይያዝ!`
                    : armoryMatch.status === 'የተበላሸ'
                    ? `⚠️ የግምጃ ቤት ሁኔታ (${armoryMatch.registryNumber})፡ የተበላሸ / ጥገና ላይ`
                    : `✅ የግምጃ ቤት ትስስር (${armoryMatch.registryNumber})፡ በህጋዊ ወጪ በ${armoryMatch.issuedToName || liveRecord.fullName} እጅ ያለ`}
                </div>
              )}

              {/* Full Details Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                  <span className="text-[10px] text-slate-500 block">የመሳሪያው አይነት</span>
                  <span className="font-bold text-slate-900">{liveRecord.firearmType}</span>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                  <span className="text-[10px] text-slate-500 block">ንምራ ቁጥር (Serial)</span>
                  <span className="font-mono font-bold text-[#0B2240]">{liveRecord.serialNumber}</span>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                  <span className="text-[10px] text-slate-500 block">ንብረትነት</span>
                  <span className="font-bold text-slate-900">{liveRecord.ownership}</span>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                  <span className="text-[10px] text-slate-500 block">ጥይት እና ካርታ</span>
                  <span className="font-bold text-emerald-700 tabular-nums">
                    {liveRecord.bulletCount} ጥይት • {liveRecord.magazineCount} ካርታ
                  </span>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                  <span className="text-[10px] text-slate-500 block">የሚያበቃበት ቀን</span>
                  <span className={`font-bold tabular-nums ${isExpired ? 'text-rose-600' : expiryEval.isPoliceLinked ? 'text-indigo-800' : 'text-slate-900'}`}>
                    {expiryEval.isPoliceLinked
                      ? expiryEval.shortLabel
                      : `${liveRecord.expiryDate}${isExpired ? ' (ያለፈበት)' : ''}`}
                  </span>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                  <span className="text-[10px] text-slate-500 block">ሁኔታ (Status)</span>
                  <span className="font-bold text-[#0B2240] flex items-center gap-1">
                    <Shield className="h-3.5 w-3.5 text-amber-600" />
                    {liveRecord.status}
                  </span>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                  <span className="text-[10px] text-slate-500 block">ስራ እና ሃላፊነት</span>
                  <span className="font-semibold text-slate-800">
                    {liveRecord.occupation} • {liveRecord.positionRole}
                  </span>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                  <span className="text-[10px] text-slate-500 block">መዝጋቢ እና አጽዳቂ</span>
                  <span className="font-semibold text-slate-800">
                    {liveRecord.registrarName} / {liveRecord.approverName || '-'}
                  </span>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                  <span className="text-[10px] text-slate-500 block">ብሔራዊ መታወቂያ</span>
                  <span className="font-mono text-slate-800">{liveRecord.nationalIdNumber}</span>
                </div>
              </div>

              {liveRecord.armoryApproved && (
                <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-3 text-xs text-indigo-900 font-semibold">
                  {liveRecord.needsLicenseCompletion
                    ? 'ከግምጃ ቤት በጸደቀ ወጪ የተላከ — በወንጀል መከላከል መታወቂያ መታተም በመጠባበቅ ላይ'
                    : 'በወንጀል መከላከል መታወቂያ እና ሰርቲፊኬት ተሰጥቷል (View-Only)'}
                </div>
              )}

              {/* Modal Actions */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => {
                      setDetailRecord(null);
                      setSelectedLifecycleRecord(liveRecord);
                    }}
                    className="flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition border bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border-indigo-200 cursor-pointer"
                  >
                    <ArrowRightLeft className="h-3.5 w-3.5" />
                    <span>ቅየራ / ገቢ / ጥይት</span>
                  </button>

                  <button
                    onClick={() => {
                      setDetailRecord(null);
                      onSelectRecord(liveRecord, 'idCard');
                    }}
                    className="flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition border bg-amber-50 text-amber-900 hover:bg-amber-100 border-amber-300 cursor-pointer"
                  >
                    <IdCard className="h-3.5 w-3.5" />
                    <span>መታወቂያ እይ</span>
                    {!isApproved && <Lock className="h-3 w-3 text-amber-600" />}
                  </button>

                  <button
                    onClick={() => {
                      setDetailRecord(null);
                      onSelectRecord(liveRecord, 'certificate');
                    }}
                    className="flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition border bg-slate-100 text-[#0B2240] hover:bg-slate-200 border-slate-300 cursor-pointer"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    <span>ሰርቲፊኬት እይ</span>
                    {!isApproved && <Lock className="h-3 w-3 text-amber-600" />}
                  </button>

                  {isExpired && (
                    <button
                      onClick={() => renewRegistration(liveRecord.id)}
                      className="flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-500 cursor-pointer"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>ፈቃድ አድስ</span>
                    </button>
                  )}
                </div>

                {user?.role === 'ADMIN' && (
                  <button
                    onClick={() => {
                      if (confirm(`የ${liveRecord.fullName} ሰነድ በእርግጥ ይሰረዝ?`)) {
                        deleteRegistration(liveRecord.id);
                        setDetailRecord(null);
                      }
                    }}
                    className="flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>ሰርዝ</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {selectedLifecycleRecord && (
        <FirearmLifecycleModal
          registration={selectedLifecycleRecord}
          onClose={() => setSelectedLifecycleRecord(null)}
        />
      )}
    </div>
  );
};
