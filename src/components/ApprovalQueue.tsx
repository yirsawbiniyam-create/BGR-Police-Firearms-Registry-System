import React, { useState } from 'react';
import { useSystem } from '../context/SystemContext.tsx';
import { FirearmRegistration, ArmoryWeapon } from '../types/index.ts';
import { SignatureModal } from './SignatureModal.tsx';
import {
  CheckCircle,
  FileText,
  IdCard,
  AlertCircle,
  Lock,
  Warehouse,
  Edit3,
  Send,
  Sparkles,
  X,
  CheckCircle2,
  Clock,
  BadgeCheck,
  Users,
  PlusCircle,
} from 'lucide-react';

interface ApprovalQueueProps {
  onViewRecord: (record: FirearmRegistration, targetView: 'idCard' | 'certificate') => void;
}

export const ApprovalQueue: React.FC<ApprovalQueueProps> = ({
  onViewRecord,
}) => {
  const {
    records,
    armoryWeapons,
    approveWeaponDispatch,
    rejectWeaponDispatch,
    approveAmmoSupplement,
    updateArmoryWeapon,
    branding,
    credentials,
    user,
  } = useSystem();

  const [actionSuccessMsg, setActionSuccessMsg] = useState<string | null>(null);
  const [createdPermitFromArmory, setCreatedPermitFromArmory] = useState<FirearmRegistration | null>(null);

  // Official Signature for Armory Dispatches
  const [approverSig, setApproverSig] = useState<string>(branding.defaultApproverSignature || '');
  const [isSigModalOpen, setIsSigModalOpen] = useState(false);

  // Inline Rejection Modal State
  const [rejectModal, setRejectModal] = useState<{
    id: string;
    label: string;
  } | null>(null);
  const [rejectReasonInput, setRejectReasonInput] = useState('');

  // Optional Image Preview Modal for Fayda / Police ID attachments
  const [previewAttachment, setPreviewAttachment] = useState<{ title: string; url: string } | null>(null);

  const pendingDispatches = armoryWeapons.filter((w) => w.status === 'የወጪ ጥያቄ');
  const pendingAmmoSupplements = armoryWeapons.filter((w) => Boolean(w.pendingAmmoSupplement));
  const sentFromArmory = records.filter((r) => r.armoryApproved);
  const isOfficialUser = user?.role === 'OFFICIAL';

  const handleApproveArmoryDispatch = (weapon: ArmoryWeapon) => {
    const res = approveWeaponDispatch(
      weapon.id,
      user?.fullName || credentials.official.fullName || 'የግዥ እና ንብረት አስተዳደር ሃላፊ',
      approverSig || branding.defaultApproverSignature,
      `በ${user?.fullName || 'የግዥ እና ንብረት ሃላፊ'} ጸድቆ ወጪ ሆኗል`
    );
    if (res.success) {
      setCreatedPermitFromArmory(res.linkedPermit || null);
      setActionSuccessMsg(
        res.linkedPermit
          ? `✅ ${weapon.registryNumber} (${weapon.firearmType}) በይፋ ጸድቆ ለ${weapon.issuedToName} ወጪ ሆኗል! ፋይሉ ቀጥታ ወደ ወንጀል መከላከል የፈቃድ ሲስተም (${res.linkedPermit.idCardNumber}) ተልኳል፡፡`
          : `✅ ${weapon.registryNumber} (${weapon.firearmType}) በይፋ ጸድቆ ለ${weapon.issuedToName} ወጪ ሆኗል! ከስቶር ቀንሶ በሰው እጅ ተመዝግቧል፡፡`
      );
      setTimeout(() => setActionSuccessMsg(null), 7000);
    }
  };

  const handleApproveAmmoSupplement = (weapon: ArmoryWeapon) => {
    const ok = approveAmmoSupplement(
      weapon.id,
      user?.fullName || credentials.official.fullName || 'የግዥ እና ንብረት አስተዳደር ሃላፊ',
      approverSig || branding.defaultApproverSignature
    );
    if (ok) {
      setCreatedPermitFromArmory(null);
      setActionSuccessMsg(
        `✅ ለ${weapon.registryNumber} (${weapon.issuedToName || ''}) የተጠየቀው ተጨማሪ ጥይት ወጪ ጸድቆ ወደ ወንጀል መከላከል መታወቂያ/ሰርቲፊኬት ማስተካከያ ተልኳል!`
      );
      setTimeout(() => setActionSuccessMsg(null), 7000);
    }
  };

  const handleRejectAmmoSupplement = (weapon: ArmoryWeapon) => {
    updateArmoryWeapon(weapon.id, { pendingAmmoSupplement: undefined });
    setActionSuccessMsg(`የ${weapon.registryNumber} ተጨማሪ ጥይት ወጪ ጥያቄ ተመልሷል፡፡`);
    setTimeout(() => setActionSuccessMsg(null), 5000);
  };

  const handleConfirmReject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectModal || !rejectReasonInput.trim()) return;

    rejectWeaponDispatch(rejectModal.id, rejectReasonInput.trim(), user?.fullName);
    setActionSuccessMsg(`የ${rejectModal.label} የግምጃ ቤት ወጪ ጥያቄ ተመልሷል፡፡`);
    setRejectModal(null);
    setRejectReasonInput('');
    setTimeout(() => setActionSuccessMsg(null), 5000);
  };

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-[#0B2240] px-2.5 py-1 text-[11px] font-bold text-amber-300">
              {branding.processNameAm}
            </span>
            <span className="text-xs text-slate-500 font-mono">
              Armory Dispatch Approval Portal
            </span>
          </div>
          <h2 className="mt-1.5 text-xl font-black text-[#0B2240] tracking-tight">
            የግምጃ ቤት መሳሪያ ወጪ ማጽደቂያ መድረክ (Armory Approval Queue)
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            በግምጃ ቤት አድሚን በስምና ፊርማ ተሞልቶ የቀረበን የመሳሪያ ወይም የጥይት ወጪ የግዥ እና ንብረት አስተዳደር ሃላፊ ሲያጸድቁ ቀጥታ ወደ ወንጀል መከላከል ይላካል
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 tabular-nums">
          <span className="rounded-xl border border-[#0B2240]/20 bg-slate-50 px-3.5 py-2 text-xs font-bold text-[#0B2240]">
            {pendingDispatches.length} የመሳሪያ ወጪ ጥያቄ
          </span>
          {pendingAmmoSupplements.length > 0 && (
            <span className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-900">
              {pendingAmmoSupplements.length} ተጨማሪ ጥይት ጥያቄ
            </span>
          )}
          <span className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-900">
            {sentFromArmory.length} ወደ መከላከል የተላኩ
          </span>
        </div>
      </div>

      {actionSuccessMsg && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-bold text-emerald-900 shadow-xs">
          <div className="flex items-center gap-2">
            <CheckCircle className="h-5 w-5 text-emerald-700 shrink-0" />
            <span>{actionSuccessMsg}</span>
          </div>
          {createdPermitFromArmory && (
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => onViewRecord(createdPermitFromArmory, 'idCard')}
                className="rounded-xl bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-800 cursor-pointer"
              >
                መታወቂያ እይ (View-Only)
              </button>
            </div>
          )}
        </div>
      )}

      {/* Role permission alert */}
      {!isOfficialUser && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="h-5 w-5 text-amber-700 shrink-0" />
            <div>
              <b>የግምጃ ቤት አድሚን እይታ፡</b> ማጽደቅ የሚችሉት የግዥ እና ንብረት አስተዳደር ደጋፊ የስራ ሂደት ባለቤት (
              <b>{credentials.official.fullName || 'ሃላፊ'}</b>) ብቻ ናቸው፡፡ አድሚኑ በስሙና ፊርማው ሞልቶ ያቀርባል፤ ሃላፊው አጽድቆ ወጪ ይፈቅዳል፡፡
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* SECTION 1: COMMISSION ARMORY DISPATCH APPROVALS                   */}
      {/* ================================================================= */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="text-base font-black text-[#0B2240] flex items-center gap-2">
            <Warehouse className="h-5 w-5 text-[#0B2240]" />
            1. የግዥ እና ንብረት አስተዳደር — የመሳሪያ ወጪ ማጽደቂያ ({pendingDispatches.length})
          </h3>

          {isOfficialUser && (pendingDispatches.length > 0 || pendingAmmoSupplements.length > 0) && (
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs shadow-2xs">
              <span className="text-slate-600 font-semibold">የሃላፊ ፊርማ፡</span>
              <div className="h-7 w-20 rounded border border-slate-200 bg-slate-50 p-0.5 flex items-center justify-center">
                {approverSig ? (
                  <img src={approverSig} alt="Approver Sig" className="max-h-full object-contain" />
                ) : (
                  <span className="text-[9px] text-slate-400">የለም</span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setIsSigModalOpen(true)}
                className="flex items-center gap-1 rounded-lg bg-[#0B2240] px-2.5 py-1 font-bold text-white hover:bg-[#13345E] cursor-pointer"
              >
                <Edit3 className="h-3 w-3" /> ፊርማ ቀይር
              </button>
            </div>
          )}
        </div>

        {pendingDispatches.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500 shadow-xs">
            በአሁኑ ሰዓት ማጽደቂያ የሚጠብቅ የግምጃ ቤት የመሳሪያ ወጪ ጥያቄ የለም፡፡
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {pendingDispatches.map((w) => (
              <div
                key={w.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between border-b border-slate-200 pb-3 mb-3">
                    <div>
                      <span className="font-mono text-xs font-black text-[#0B2240] bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                        {w.registryNumber}
                      </span>
                      <h4 className="mt-1.5 text-base font-black text-slate-900">{w.firearmType}</h4>
                      <p className="text-xs font-mono text-slate-500">ንምራ፡ {w.serialNumber}</p>
                    </div>
                    <span className="rounded-lg bg-sky-50 px-2.5 py-1 text-[10.5px] font-bold text-sky-900 border border-sky-200">
                      {w.depotLocation}
                    </span>
                  </div>

                  {/* Recipient Type Verification Badge */}
                  {w.recipientCategory === 'POLICE_MEMBER' ? (
                    <div className="mb-3 rounded-xl border border-blue-200 bg-blue-50/70 p-2.5 text-[11px] flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 font-bold text-blue-950">
                        <BadgeCheck className="h-4 w-4 text-blue-700 shrink-0" />
                        <span>
                          የፖሊስ አባል • ዲጂታል ID: <span className="font-mono">{w.policeDigitalIdNumber || w.issuedToIdNumber}</span>
                        </span>
                      </div>
                      <span className="rounded bg-white px-2 py-0.5 text-[10px] font-bold text-blue-800 border border-blue-200">
                        የፖሊስ ID እድሳት ጋር የተያያዘ ({w.policeIdExpiryDate || '-'})
                      </span>
                    </div>
                  ) : w.recipientCategory === 'NON_POLICE' ? (
                    <div className="mb-3 rounded-xl border border-amber-200 bg-amber-50/70 p-2.5 text-[11px] space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 font-bold text-amber-950">
                        <div className="flex items-center gap-2">
                          <Users className="h-4 w-4 text-amber-700 shrink-0" />
                          <span>
                            ከፖሊስ ውጪ ({w.recipientCustomRole || 'ሌላ'}) • ፋይዳ ID:{' '}
                            <span className="font-mono">{w.faydaIdNumber || w.issuedToIdNumber || '-'}</span>
                          </span>
                        </div>
                      </div>
                      {(w.faydaFrontPhotoUrl || w.faydaBackPhotoUrl) && (
                        <div className="flex items-center gap-2">
                          {w.faydaFrontPhotoUrl && (
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewAttachment({
                                  title: `የፋይዳ መታወቂያ (የፊት ገጽ) — ${w.issuedToName}`,
                                  url: w.faydaFrontPhotoUrl!,
                                })
                              }
                              className="flex items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-2 py-1 text-[10px] font-bold text-slate-700 hover:bg-amber-100 cursor-pointer"
                            >
                              <img src={w.faydaFrontPhotoUrl} alt="Front" className="h-5 w-8 rounded object-cover" />
                              <span>የፊት ገጽ</span>
                            </button>
                          )}
                          {w.faydaBackPhotoUrl && (
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewAttachment({
                                  title: `የፋይዳ መታወቂያ (የኋላ ገጽ) — ${w.issuedToName}`,
                                  url: w.faydaBackPhotoUrl!,
                                })
                              }
                              className="flex items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-2 py-1 text-[10px] font-bold text-slate-700 hover:bg-amber-100 cursor-pointer"
                            >
                              <img src={w.faydaBackPhotoUrl} alt="Back" className="h-5 w-8 rounded object-cover" />
                              <span>የኋላ ገጽ</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  ) : null}

                  <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3.5 text-xs border border-slate-200">
                    <div>
                      <span className="text-slate-500 text-[10.5px] block">ተረካቢ ሙሉ ስም</span>
                      <span className="font-black text-slate-900">{w.issuedToName}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 text-[10.5px] block">ማዕረግ / ስልክ</span>
                      <span className="text-slate-800 font-medium">
                        {w.issuedToRankOrRole || '-'} {w.issuedToPhone ? `(${w.issuedToPhone})` : ''}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 text-[10.5px] block">የሚወጣው ጥይትና ካርታ</span>
                      <span className="font-bold text-emerald-700 tabular-nums">
                        {w.issuedBullets ?? w.bulletCount} ጥይት | {w.issuedMagazines ?? w.magazineCount} ካርታ
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 text-[10.5px] block">ደብዳቤ / ምክንያት</span>
                      <span className="text-slate-700">
                        {w.issueRefLetter ? `${w.issueRefLetter} — ` : ''}{w.issueReason || '-'}
                      </span>
                    </div>
                  </div>

                  {/* Admin Name + Digital Signature Verification Box */}
                  <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2.5 text-xs">
                    <div>
                      <span className="text-[10px] font-semibold text-slate-500 block">
                        ወጪ ያዘጋጀው የግምጃ ቤት አድሚን
                      </span>
                      <span className="font-bold text-[#0B2240]">
                        {w.requestedBy || w.registrarName}
                      </span>
                      {w.requestedAt && (
                        <span className="ml-2 text-[10px] text-slate-400 font-mono">
                          ({w.requestedAt.split('T')[0]})
                        </span>
                      )}
                    </div>
                    {w.requesterSignature && (
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-emerald-700 font-bold">የአድሚን ፊርማ፡</span>
                        <div className="h-9 w-24 rounded-lg border border-slate-200 bg-white p-1 flex items-center justify-center">
                          <img
                            src={w.requesterSignature}
                            alt="Admin Signature"
                            className="max-h-full object-contain"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {w.grantLicensePermit && (
                    <div className="mt-3 flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-[11px] font-bold text-emerald-900">
                      <Sparkles className="h-4 w-4 text-emerald-700 shrink-0" />
                      <span>ሲጸድቅ ቀጥታ ወደ ወንጀል መከላከል የፈቃድ ሲስተም ተልኮ መታወቂያ ይሰጠዋል (ድጋሚ ማጽደቅ አያስፈልግም)</span>
                    </div>
                  )}
                </div>

                <div className="border-t border-slate-200 pt-3 flex items-center justify-end gap-2">
                  {isOfficialUser ? (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          setRejectModal({
                            id: w.id,
                            label: `${w.registryNumber} (${w.issuedToName || ''})`,
                          });
                          setRejectReasonInput('');
                        }}
                        className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
                      >
                        መልስ / ከልክል
                      </button>
                      <button
                        onClick={() => handleApproveArmoryDispatch(w)}
                        className="flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-800 cursor-pointer"
                      >
                        <Send className="h-3.5 w-3.5" />
                        <span>አጽድቅ እና ከስቶር አውጣ</span>
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 rounded-xl bg-amber-50 px-3 py-1.5 border border-amber-200 text-[11px] font-semibold text-amber-900">
                      <Lock className="h-3.5 w-3.5 text-amber-700" />
                      <span>የግዥ እና ንብረት ሃላፊ ማጽደቂያ በመጠባበቅ ላይ</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ================================================================= */}
      {/* SECTION 1B: SUPPLEMENTARY AMMUNITION DISPATCH APPROVALS           */}
      {/* ================================================================= */}
      {pendingAmmoSupplements.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-base font-black text-amber-800 flex items-center gap-2">
            <PlusCircle className="h-5 w-5 text-amber-600" />
            1B. ከሃይል ቅነሳ / በስራ ምክንያት የተጠየቀ ተጨማሪ ጥይት ወጪ ማጽደቂያ ({pendingAmmoSupplements.length})
          </h3>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {pendingAmmoSupplements.map((w) => {
              const supp = w.pendingAmmoSupplement!;
              const currentBullets = w.issuedBullets ?? w.bulletCount ?? 0;
              const currentMags = w.issuedMagazines ?? w.magazineCount ?? 0;
              return (
                <div
                  key={w.id}
                  className="rounded-2xl border border-amber-200 bg-white p-5 shadow-xs space-y-3"
                >
                  <div className="flex items-start justify-between border-b border-slate-200 pb-2.5">
                    <div>
                      <span className="font-mono text-xs font-black text-[#B45309]">{w.registryNumber}</span>
                      <h4 className="text-sm font-black text-slate-900 mt-0.5">
                        {w.firearmType} — {w.issuedToName || '-'}
                      </h4>
                      <p className="text-[11px] font-mono text-slate-500">ንምራ፡ {w.serialNumber}</p>
                    </div>
                    <span className="rounded-lg bg-amber-100 border border-amber-300 px-2.5 py-1 text-[10.5px] font-bold text-amber-900">
                      ተጨማሪ ጥይት ጥያቄ
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-xs border border-slate-200 text-center">
                    <div>
                      <span className="block text-[10px] text-slate-500">አሁን በእጅ ያለ</span>
                      <span className="font-bold text-slate-800">{currentBullets} ጥይት / {currentMags} ካርታ</span>
                    </div>
                    <div>
                      <span className="block text-[10px] text-emerald-700">ከስቶር የሚጨመር</span>
                      <span className="font-black text-emerald-700">+{supp.addBullets} ጥይት / +{supp.addMagazines} ካርታ</span>
                    </div>
                    <div>
                      <span className="block text-[10px] text-[#0B2240]">አዲስ ድምር</span>
                      <span className="font-black text-[#0B2240]">
                        {currentBullets + supp.addBullets} ጥይት / {currentMags + supp.addMagazines} ካርታ
                      </span>
                    </div>
                  </div>

                  <div className="text-xs text-slate-700 space-y-1">
                    <div>
                      <b>ምክንያት፡</b> {supp.reason} {supp.refLetter ? `• ደብዳቤ: ${supp.refLetter}` : ''}
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span>አቅራቢ አድሚን፡ <b className="text-slate-800">{supp.requestedBy}</b></span>
                      {supp.requesterSignature && (
                        <img src={supp.requesterSignature} alt="Sig" className="h-6 object-contain border border-slate-200 rounded px-1 bg-white" />
                      )}
                    </div>
                  </div>

                  <div className="border-t border-slate-200 pt-3 flex items-center justify-end gap-2">
                    {isOfficialUser ? (
                      <>
                        <button
                          onClick={() => handleRejectAmmoSupplement(w)}
                          className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
                        >
                          መልስ / ሰርዝ
                        </button>
                        <button
                          onClick={() => handleApproveAmmoSupplement(w)}
                          className="flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800 cursor-pointer"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>አጽድቅ እና ጥይት ወጪ አድርግ</span>
                        </button>
                      </>
                    ) : (
                      <div className="flex items-center gap-1.5 rounded-xl bg-amber-50 px-3 py-1.5 border border-amber-200 text-[11px] font-semibold text-amber-900">
                        <Lock className="h-3.5 w-3.5 text-amber-700" />
                        <span>የሃላፊ ማጽደቂያ በመጠባበቅ ላይ</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* SECTION 2: DISPATCHED TO CRIME PREVENTION & ISSUED ID STATUS       */}
      {/* ================================================================= */}
      <div className="space-y-4">
        <h3 className="text-base font-black text-emerald-800 flex items-center gap-2">
          <IdCard className="h-5 w-5 text-emerald-700" />
          2. ወደ ወንጀል መከላከል ክፍል የተላኩ እና መታወቂያ የተሰጣቸው ({sentFromArmory.length})
        </h3>
        {sentFromArmory.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500 shadow-xs">
            እስካሁን ወደ ወንጀል መከላከል የተላከ ወጪ መሳሪያ የለም፡፡
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sentFromArmory.map((rec) => {
              const isIssued = rec.needsLicenseCompletion === false;
              return (
                <div
                  key={rec.id}
                  className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-black text-[#0B2240]">{rec.idCardNumber}</span>
                      {isIssued ? (
                        <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                          <CheckCircle2 className="h-3 w-3" />
                          በወንጀል መከላከል መታወቂያ ታትሟል
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-md bg-blue-50 border border-blue-200 px-2 py-0.5 text-[10px] font-bold text-blue-800">
                          <Clock className="h-3 w-3" />
                          ወደ መከላከል ተልኳል — ፎርም/ማስተካከያ በመጠባበቅ ላይ
                        </span>
                      )}
                      {rec.expiryLinkedToPoliceId && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-sky-50 border border-sky-200 px-2 py-0.5 text-[10px] font-bold text-sky-900">
                          የፖሊስ ID: {rec.policeDigitalIdNumber}
                        </span>
                      )}
                    </div>
                    <div className="mt-1 text-sm font-black text-slate-900">{rec.fullName}</div>
                    <div className="text-xs text-slate-600">
                      {rec.firearmType} • ንምራ {rec.serialNumber} • {rec.bulletCount} ጥይት
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => onViewRecord(rec, 'idCard')}
                      title="በግምጃ ቤት ለመመልከት ብቻ (View-Only)"
                      className="flex items-center gap-1 rounded-xl bg-[#0B2240] px-3 py-2 text-xs font-bold text-white hover:bg-[#13345E] cursor-pointer"
                    >
                      <IdCard className="h-3.5 w-3.5 text-amber-300" />
                      <span>መታወቂያ እይ</span>
                    </button>
                    <button
                      onClick={() => onViewRecord(rec, 'certificate')}
                      title="ሰርቲፊኬት (ለመመልከት ብቻ)"
                      className="flex items-center gap-1 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                    >
                      <FileText className="h-3.5 w-3.5 text-emerald-700" />
                      <span>ሰርቲፊኬት</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Reject Reason Modal */}
      {rejectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
              <h4 className="text-sm font-black text-rose-700">
                የወጪ ጥያቄ መመለሻ / መከልከያ ({rejectModal.label})
              </h4>
              <button
                onClick={() => setRejectModal(null)}
                className="rounded-lg p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleConfirmReject} className="space-y-3 text-xs">
              <label className="block font-bold text-slate-700">
                የተመለሰበትን ወይም ማስተካከያ የሚያስፈልገውን ምክንያት ያስገቡ *
              </label>
              <textarea
                required
                rows={3}
                value={rejectReasonInput}
                onChange={(e) => setRejectReasonInput(e.target.value)}
                placeholder="ምክንያቱን እዚህ ይጻፉ..."
                className="w-full rounded-xl border border-slate-300 bg-slate-50 p-3 text-slate-900 focus:border-rose-500 focus:bg-white focus:outline-none"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRejectModal(null)}
                  className="rounded-xl px-4 py-2 font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  ተመለስ
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-rose-600 px-4 py-2 font-bold text-white hover:bg-rose-700 cursor-pointer"
                >
                  መልስ / ከልክል
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Fayda Attachment Preview Modal */}
      {previewAttachment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <h4 className="text-xs font-black text-[#0B2240]">{previewAttachment.title}</h4>
              <button
                onClick={() => setPreviewAttachment(null)}
                className="rounded-lg p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <img
              src={previewAttachment.url}
              alt={previewAttachment.title}
              className="w-full max-h-[70vh] object-contain rounded-xl border border-slate-200 bg-slate-50"
            />
          </div>
        </div>
      )}

      <SignatureModal
        isOpen={isSigModalOpen}
        onClose={() => setIsSigModalOpen(false)}
        title="የግዥ እና ንብረት አስተዳደር ሃላፊ ዲጂታል ፊርማ"
        onSignatureSaved={(sig) => {
          setApproverSig(sig);
          setIsSigModalOpen(false);
        }}
      />
    </div>
  );
};
