import React, { useState, useEffect } from 'react';
import { FirearmRegistration, PoliceDigitalIdRecord, SystemBranding } from '../types/index.ts';
import { ShieldAlert, CheckCircle2, XCircle, Loader2 } from 'lucide-react';
import { IdCardView } from './IdCardView.tsx';
import { db, partnerDb } from '../firebase.ts';
import { useSystem } from '../context/SystemContext.tsx';
import { evaluatePermitExpiry } from '../utils/permitExpiry.ts';
import { collection, query, where, getDocs, doc, getDoc, Firestore } from 'firebase/firestore';

interface PublicVerificationViewProps {
  registration: FirearmRegistration | null;
  idNumber: string;
  branding: SystemBranding;
}

export const PublicVerificationView: React.FC<PublicVerificationViewProps> = ({
  registration: initialRegistration,
  idNumber,
  branding: initialBranding,
}) => {
  const { policeDigitalIds, lookupPoliceDigitalId } = useSystem();
  const [record, setRecord] = useState<FirearmRegistration | null>(initialRegistration);
  const [linkedPoliceId, setLinkedPoliceId] = useState<PoliceDigitalIdRecord | null>(null);
  const [branding, setBranding] = useState<SystemBranding>(initialBranding);
  const [isLoading, setIsLoading] = useState<boolean>(!initialRegistration);

  // Fast live lookup from Primary + Partner Firestore so status is always real-time across both systems
  useEffect(() => {
    let isMounted = true;

    const lookupInDatabase = async (
      targetDb: Firestore | null,
      cleanId: string,
      normalizedId: string,
      candidates: string[]
    ): Promise<FirearmRegistration | null> => {
      if (!targetDb) return null;
      try {
        const recordsCol = collection(targetDb, 'firearms_records');
        const querySnaps = await Promise.all(
          candidates.map((cand) => getDocs(query(recordsCol, where('idCardNumber', '==', cand))).catch(() => null))
        );

        for (const snap of querySnaps) {
          if (snap && !snap.empty) {
            const found = snap.docs[0].data() as FirearmRegistration;
            return found.idCardNumber?.includes('ቤጌፖ')
              ? { ...found, idCardNumber: found.idCardNumber.replace(/ቤጌፖ/g, 'ቤጉፖ') }
              : found;
          }
        }

        const directSnap = await getDoc(doc(targetDb, 'firearms_records', cleanId)).catch(() => null);
        if (directSnap && directSnap.exists()) {
          const found = directSnap.data() as FirearmRegistration;
          return found.idCardNumber?.includes('ቤጌፖ')
            ? { ...found, idCardNumber: found.idCardNumber.replace(/ቤጌፖ/g, 'ቤጉፖ') }
            : found;
        }

        const allSnap = await getDocs(recordsCol).catch(() => null);
        if (allSnap && !allSnap.empty) {
          let matched: FirearmRegistration | null = null;
          allSnap.forEach((d) => {
            const data = d.data() as FirearmRegistration;
            const recIdLower = (data.idCardNumber || '').toLowerCase();
            const recIdNorm = recIdLower.replace(/ቤጌፖ/g, 'ቤጉፖ');
            if (recIdLower === cleanId.toLowerCase() || recIdNorm === normalizedId.toLowerCase()) {
              matched = data.idCardNumber?.includes('ቤጌፖ')
                ? { ...data, idCardNumber: data.idCardNumber.replace(/ቤጌፖ/g, 'ቤጉፖ') }
                : data;
            }
          });
          return matched;
        }
      } catch (err) {
        console.warn('Database verification lookup notice:', err);
      }
      return null;
    };

    async function verifyLiveFromFirestore() {
      try {
        const cleanId = decodeURIComponent(idNumber).trim();
        const normalizedId = cleanId.replace(/ቤጌፖ/g, 'ቤጉፖ');
        const legacyId = cleanId.replace(/ቤጉፖ/g, 'ቤጌፖ');
        const candidates = Array.from(new Set([normalizedId, cleanId, legacyId]));

        const [brandingSnap, primaryFound, partnerFound] = await Promise.all([
          db ? getDoc(doc(db, 'system_config', 'branding')).catch(() => null) : Promise.resolve(null),
          lookupInDatabase(db, cleanId, normalizedId, candidates),
          lookupInDatabase(partnerDb, cleanId, normalizedId, candidates),
        ]);

        if (!isMounted) return;

        if (brandingSnap && brandingSnap.exists()) {
          setBranding((prev) => ({ ...prev, ...(brandingSnap.data() as SystemBranding) }));
        }

        const getTs = (r: FirearmRegistration | null) =>
          r ? new Date(r.updatedAt || r.createdAt || 0).getTime() || 0 : 0;

        let resolved: FirearmRegistration | null = initialRegistration;
        if (primaryFound && partnerFound) {
          resolved = getTs(partnerFound) > getTs(primaryFound) ? partnerFound : primaryFound;
        } else if (primaryFound || partnerFound) {
          resolved = primaryFound || partnerFound;
        }

        if (resolved) {
          setRecord(resolved);
          const polId = resolved.policeDigitalIdNumber || (resolved.recipientCategory === 'POLICE_MEMBER' ? resolved.nationalIdNumber : '');
          if (polId) {
            const matchedPol = await lookupPoliceDigitalId(polId).catch(() => null);
            if (isMounted && matchedPol) {
              setLinkedPoliceId(matchedPol);
            }
          }
        }
      } catch (err) {
        console.error('Verification lookup notice:', err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    verifyLiveFromFirestore();

    return () => {
      isMounted = false;
    };
  }, [idNumber, initialRegistration]);

  // 1. Minimal Fast Loading Screen (View-only, zero navigation)
  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 p-4 text-white select-none">
        <div className="flex flex-col items-center gap-3 text-center">
          <Loader2 className="h-9 w-9 animate-spin text-amber-400" />
          <span className="text-sm font-black text-amber-300">በማረጋገጥ ላይ...</span>
        </div>
      </div>
    );
  }

  const isApproved = record?.status === 'የጸደቀ';

  // 2. Unregistered OR Not Approved by Manager -> Show NOTHING of the ID card / person details!
  if (!record || !isApproved) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 p-4 text-white select-none">
        <div className="flex max-w-sm flex-col items-center gap-3 rounded-2xl border-2 border-rose-700 bg-rose-950/60 px-6 py-7 text-center shadow-2xl">
          <XCircle className="h-12 w-12 text-rose-500" />
          <p className="text-base font-black text-rose-300">
            ያልተመዘገበ ወይም በሃላፊ ያልተፈቀደ መታወቂያ
          </p>
        </div>
      </div>
    );
  }

  const combinedPoliceIds = linkedPoliceId ? [linkedPoliceId, ...policeDigitalIds] : policeDigitalIds;
  const expiryEval = evaluatePermitExpiry(record, combinedPoliceIds);
  const isExpired = expiryEval.isExpired;
  const isSuspended = record.status === 'የታገደ';
  const isSurrendered = record.status === 'ገቢ የተደረገ' || Boolean(record.isSurrendered);
  const isInvalid = isExpired || isSuspended || isSurrendered;

  // 3. Approved & Registered -> Show ONLY Authenticity Status + Front ID Card (View-Only, Zero Extra Text/Navigation)
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-950 px-3 py-6 text-slate-100 select-none">
      {isInvalid ? (
        <div className="flex items-center gap-2 rounded-xl border-2 border-rose-600 bg-rose-950/85 px-5 py-2.5 text-center shadow-lg">
          <ShieldAlert className="h-5 w-5 shrink-0 text-rose-400" />
          <span className="text-sm font-black text-rose-200">
            {isExpired
              ? expiryEval.isPoliceLinked
                ? 'የማያገልግል መሳሪያ ፈቃድ — የፖሊስ ዲጂታል መታወቂያው ጊዜው አልፏል/ታግዷል'
                : 'የማያገልግል መሳሪያ ፈቃድ — ፈቃዱ አያገለግልም'
              : 'የማያገልግል መሳሪያ ፈቃድ — ታግዷል / ገቢ ተደርጓል'}
          </span>
        </div>
      ) : (
        <div className="flex items-center gap-2 rounded-xl border-2 border-emerald-500 bg-emerald-950/80 px-5 py-2.5 text-center shadow-lg">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
          <span className="text-sm font-black text-emerald-300">
            {expiryEval.isPoliceLinked
              ? 'ትክክለኛ እና በሃላፊ የጸደቀ መታወቂያ (በፖሊስ ዲጂታል መታወቂያ የጸና)'
              : 'ትክክለኛ እና በሃላፊ የጸደቀ መታወቂያ'}
          </span>
        </div>
      )}

      {/* Front ID Card Only — Strictly View-Only, No Back Card, No Tabs, No Buttons, No Links */}
      <IdCardView
        registration={record}
        branding={branding}
        frontOnly={true}
        showPrintActions={false}
        policeDigitalIdRecord={linkedPoliceId}
      />
    </div>
  );
};
