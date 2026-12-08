import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { PoliceDigitalIdRecord, SystemBranding } from '../types/index.ts';
import { ShieldCheck, AlertTriangle, User, Phone, Calendar, BadgeCheck } from 'lucide-react';

interface PoliceDigitalIdPreviewProps {
  record: PoliceDigitalIdRecord;
  branding: SystemBranding;
}

export const PoliceDigitalIdPreview: React.FC<PoliceDigitalIdPreviewProps> = ({
  record,
  branding,
}) => {
  const [qrUrl, setQrUrl] = useState<string>('');
  const isDateExpired = record.expiryDate ? new Date(record.expiryDate) < new Date() : false;
  const isValid = record.status === 'ACTIVE' && !isDateExpired;

  useEffect(() => {
    QRCode.toDataURL(
      `BGRS-POLICE-ID:${record.digitalIdNumber}|${record.fullName}|EXP:${record.expiryDate || record.status}`,
      {
        width: 180,
        margin: 1,
        color: { dark: '#0B2240', light: '#FFFFFF' },
      }
    )
      .then(setQrUrl)
      .catch(() => {});
  }, [record.digitalIdNumber, record.fullName, record.expiryDate]);

  return (
    <div className="space-y-3">
      {/* Validity Status Banner */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 text-xs font-bold ${
          isValid
            ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
            : 'border-rose-200 bg-rose-50 text-rose-900'
        }`}
      >
        <div className="flex items-center gap-2">
          {isValid ? (
            <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0" />
          )}
          <span>
            {isValid
              ? `✅ ትክክለኛ እና ንቁ የፖሊስ ዲጂታል መታወቂያ (${record.digitalIdNumber})`
              : `⚠️ ይህ የፖሊስ ዲጂታል መታወቂያ ጊዜው ያለፈበት ወይም የታገደ ነው${record.expiryDate ? ` (${record.expiryDate})` : ''}`}
          </span>
        </div>
        <span className="inline-flex items-center gap-1 rounded-md bg-white/80 px-2 py-0.5 text-[10px] font-mono border border-current/20">
          <Calendar className="h-3 w-3" />
          {record.expiryDate ? `የሚያበቃበት፡ ${record.expiryDate}` : isValid ? 'ሁኔታ፡ ጸድቋል / ንቁ' : 'ሁኔታ፡ የታገደ / ያልጸደቀ'}
        </span>
      </div>

      {/* Front & Back Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* FRONT SIDE (የፊት ገጽ) */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-600 px-1">
            <span>የፖሊስ ዲጂታል መታወቂያ — የፊት ገጽ (Front)</span>
            <span className="font-mono text-[#0B2240]">{record.digitalIdNumber}</span>
          </div>

          {record.frontCardImageUrl ? (
            <div className="overflow-hidden rounded-2xl border-2 border-[#0B2240]/30 bg-white shadow-md">
              <img
                src={record.frontCardImageUrl}
                alt="Police Digital ID Front"
                className="w-full h-[210px] object-cover"
              />
            </div>
          ) : (
            <div
              className="relative overflow-hidden rounded-2xl border-2 border-[#0B2240]/80 shadow-md select-none flex flex-col justify-between p-3 text-slate-900"
              style={{
                minHeight: '215px',
                background: 'linear-gradient(125deg, #dbeafe 0%, #eff6ff 55%, #ffffff 100%)',
              }}
            >
              {/* Header */}
              <div
                className="-mx-3 -mt-3 mb-2 flex items-center justify-between gap-2 px-3 py-2 text-white border-b-2 border-amber-400"
                style={{ background: 'linear-gradient(90deg, #0B2240 0%, #1d4ed8 55%, #0B2240 100%)' }}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <img
                    src={branding.policeLogo}
                    alt="Logo"
                    className="h-8 w-8 rounded-full bg-white object-contain border border-amber-300 shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="text-[10px] font-black text-amber-300 truncate">
                      {branding.commissionNameAm}
                    </div>
                    <div className="text-[8.5px] font-bold text-sky-100">
                      የፖሊስ አባል ዲጂታል መታወቂያ (POLICE DIGITAL ID)
                    </div>
                  </div>
                </div>
                <BadgeCheck className="h-5 w-5 text-amber-300 shrink-0" />
              </div>

              {/* Body */}
              <div className="flex items-center gap-3 flex-1">
                <div className="h-24 w-20 shrink-0 overflow-hidden rounded-xl border-2 border-[#0B2240]/40 bg-white flex items-center justify-center shadow-xs">
                  {record.photoUrl ? (
                    <img
                      src={record.photoUrl}
                      alt={record.fullName}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <User className="h-8 w-8 text-slate-400" />
                  )}
                </div>

                <div className="flex-1 space-y-1 text-[11px] min-w-0">
                  <div className="inline-block rounded bg-[#0B2240] px-2 py-0.5 font-mono text-[10px] font-black text-amber-300">
                    {record.digitalIdNumber}
                  </div>
                  <div className="font-black text-sm text-[#0B2240] leading-tight truncate">
                    {record.rank} {record.fullName}
                  </div>
                  <div className="text-[10px] font-bold text-slate-700 truncate">
                    ክፍል፡ {record.department}
                  </div>
                  <div className="text-[10px] text-slate-600 truncate">
                    አድራሻ፡ {record.zone} • {record.woreda}
                  </div>
                  <div className="flex items-center gap-2 text-[10px] font-mono text-slate-800 pt-0.5">
                    <span className="inline-flex items-center gap-1">
                      <Phone className="h-3 w-3 text-blue-700" />
                      {record.phoneNumber}
                    </span>
                    {record.bloodGroup && (
                      <span className="rounded bg-rose-100 px-1.5 py-0.2 text-[9px] font-black text-rose-800">
                        ደም፡ {record.bloodGroup}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="mt-2 flex items-center justify-between border-t border-blue-900/20 pt-1.5 text-[9.5px] font-bold">
                <span className="text-slate-600">የተሰጠበት፡ {record.issueDate || '-'}</span>
                <span className={isValid ? 'text-emerald-800' : 'text-rose-700'}>
                  {record.expiryDate ? `የሚያበቃበት፡ ${record.expiryDate}` : isValid ? 'ሁኔታ፡ ንቁ / የጸደቀ' : 'ሁኔታ፡ የታገደ / ያልጸደቀ'}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* BACK SIDE (የኋላ ገጽ) */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-600 px-1">
            <span>የፖሊስ ዲጂታል መታወቂያ — የኋላ ገጽ (Back)</span>
            <span className={isValid ? 'text-emerald-700' : 'text-rose-700'}>
              {isValid ? 'ንቁ (ACTIVE)' : record.status}
            </span>
          </div>

          {record.backCardImageUrl ? (
            <div className="overflow-hidden rounded-2xl border-2 border-slate-300 bg-white shadow-md">
              <img
                src={record.backCardImageUrl}
                alt="Police Digital ID Back"
                className="w-full h-[210px] object-cover"
              />
            </div>
          ) : (
            <div
              className="relative overflow-hidden rounded-2xl border-2 border-slate-700 bg-white shadow-md select-none flex flex-col justify-between p-3 text-slate-900"
              style={{ minHeight: '215px' }}
            >
              <div className="flex items-center justify-between border-b border-slate-200 pb-1.5 text-[9.5px] font-black text-[#0B2240]">
                <span>{branding.commissionNameAm}</span>
                <span className="font-mono text-slate-600">ስልክ፡ {branding.contactPhone}</span>
              </div>

              <div className="flex items-center gap-3 my-2 flex-1">
                <div className="h-24 w-24 shrink-0 rounded-xl border border-slate-300 bg-white p-1 flex items-center justify-center">
                  {qrUrl ? (
                    <img src={qrUrl} alt="Police ID QR" className="h-full w-full object-contain" />
                  ) : (
                    <div className="h-full w-full bg-slate-100 animate-pulse" />
                  )}
                </div>
                <div className="flex-1 space-y-1 text-[9.5px] leading-snug text-slate-700">
                  <p className="font-black text-[#0B2240] underline">ማረጋገጫ እና መመሪያ</p>
                  <p>
                    1. የዚህ መታወቂያ ባለቤት በኮሚሽኑ ንቁ የፖሊስ አባል ስለመሆናቸው በዲጂታል ዳታቤዝ የተረጋገጠ ነው።
                  </p>
                  <p>
                    2. ከግምጃ ቤት በዚህ መታወቂያ የሚወጣ መሳሪያ ፈቃድ ከዚህ ዲጂታል መታወቂያ እድሳት ጋር በቀጥታ የተያያዘ ነው።
                  </p>
                  {record.lastRenewedAt && (
                    <p className="text-[9px] font-bold text-emerald-700">
                      መጨረሻ የታደሰበት፡ {record.lastRenewedAt.split('T')[0]}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-slate-200 pt-1.5 text-[9px] font-bold text-slate-600">
                <span>ሁኔታ፡ {isValid ? 'ጸድቋል / ንቁ' : 'ጊዜው አልፏል / ታግዷል'}</span>
                <span className="font-mono text-[#0B2240] font-black">{record.digitalIdNumber}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
