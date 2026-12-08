import { FirearmRegistration, PoliceDigitalIdRecord } from '../types/index.ts';

export interface PermitExpiryEvaluation {
  isExpired: boolean;
  isPoliceLinked: boolean;
  effectiveExpiryDate: string;
  policeIdStatus?: 'ACTIVE' | 'EXPIRED' | 'SUSPENDED';
  linkedPoliceId?: PoliceDigitalIdRecord;
  shortLabel: string;
  detailLabel: string;
}

/**
 * Evaluates whether a firearm permit is expired.
 * - For Police Members (`recipientCategory === 'POLICE_MEMBER'` or `expiryLinkedToPoliceId`):
 *   Validity is tied directly to their Police Digital ID card. It does NOT expire independently
 *   on a fixed 1-year timer while their Police Digital ID remains active/renewed. If the Police
 *   Digital ID expires without renewal (or is suspended), the firearm permit expires automatically.
 * - For Non-Police / Private holders:
 *   Uses Crime Prevention's standard 1-year `expiryDate`.
 */
export function evaluatePermitExpiry(
  record: FirearmRegistration,
  policeDigitalIds: PoliceDigitalIdRecord[] = [],
  now: Date = new Date()
): PermitExpiryEvaluation {
  const isPoliceLinked = Boolean(
    record.expiryLinkedToPoliceId ||
      record.recipientCategory === 'POLICE_MEMBER' ||
      record.policeDigitalIdNumber
  );

  if (isPoliceLinked) {
    const idKey = (record.policeDigitalIdNumber || record.nationalIdNumber || '').trim().toLowerCase();
    const linked = idKey
      ? policeDigitalIds.find((p) => (p.digitalIdNumber || '').trim().toLowerCase() === idKey)
      : undefined;

    const effectiveDate = linked
      ? (linked.expiryDate || '')
      : (record.policeIdExpiryDate || (record.policeIdStatus === 'ACTIVE' ? '' : record.expiryDate) || '');
    const effectiveStatus = linked?.status || record.policeIdStatus;
    const parsedExp = effectiveDate ? new Date(effectiveDate) : null;
    const datePast = Boolean(parsedExp && !isNaN(parsedExp.getTime()) && parsedExp < now);

    // Police permit only expires if the linked Police Digital ID is explicitly EXPIRED/SUSPENDED or past its own expiryDate
    const isExpired = effectiveStatus === 'EXPIRED' || effectiveStatus === 'SUSPENDED' || datePast;

    return {
      isExpired,
      isPoliceLinked: true,
      effectiveExpiryDate: effectiveDate,
      policeIdStatus: effectiveStatus || (datePast ? 'EXPIRED' : 'ACTIVE'),
      linkedPoliceId: linked,
      shortLabel: isExpired
        ? 'የፖሊስ ዲጂታል መታወቂያ ጊዜው አልፏል / ታግዷል'
        : 'በፖሊስ ዲጂታል መታወቂያ የሚታደስ',
      detailLabel: isExpired
        ? `የፖሊስ ዲጂታል መታወቂያው${effectiveDate ? ` (${effectiveDate})` : ''} ስላበቃ ወይም ስለታገደ ፈቃዱ አብሮ ታግዷል`
        : `ከፖሊስ ዲጂታል መታወቂያ ጋር የተያያዘ (${effectiveDate || 'ንቁ'}) — መታወቂያው ንቁ ሆኖ እስካለ ድረስ አይቋረጥም`,
    };
  }

  const parsedExp = record.expiryDate ? new Date(record.expiryDate) : null;
  const isExpired = Boolean(parsedExp && !isNaN(parsedExp.getTime()) && parsedExp < now);

  return {
    isExpired,
    isPoliceLinked: false,
    effectiveExpiryDate: record.expiryDate,
    shortLabel: `${record.expiryDate} (1 አመት)`,
    detailLabel: isExpired
      ? `${record.expiryDate} — ጊዜው አልፎበታል (በወንጀል መከላከል መታደስ አለበት)`
      : `${record.expiryDate} (በወንጀል መከላከል መደበኛ የ1 አመት ገደብ)`,
  };
}
