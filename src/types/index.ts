export type UserRole = 'ADMIN' | 'OFFICIAL' | 'PUBLIC';

export interface AuthUser {
  username: string;
  role: UserRole;
  fullName: string;
  title: string;
}

export interface UserCredential {
  username: string;
  passwordHash: string; // Salted SHA-256 hash
  salt: string;
  fullName: string;
  title: string;
  isConfigured?: boolean;
  updatedAt?: string;
}

export interface SystemCredentials {
  admin: UserCredential;
  official: UserCredential;
}

export type FirearmOwnership = 'የመንግስት' | 'የግል';

export type FirearmMechanism = 
  | 'አውቶማቲክ' 
  | 'ግማሽ አውቶማቲክ' 
  | 'አንድ በአንድ የሚተኩስ' 
  | 'ሌላ';

export type RegistrationStatus = 
  | 'በሂደት ላይ'    // Pending Approval
  | 'የጸደቀ'         // Approved
  | 'የተከለከለ'       // Rejected
  | 'የታገደ'        // Suspended / Revoked
  | 'ገቢ የተደረገ';   // Surrendered / Returned to Custody

export type LifecycleActionType = 
  | 'WEAPON_SURRENDER'      // መሳሪያ ገቢ ማድረግ (Surrender / Return to Depot)
  | 'WEAPON_REPLACE'        // መሳሪያ መቀየር (Replace / Exchange Firearm)
  | 'AMMO_INCREASE'         // ጥይት እና ካርት መጨመር (Increase Ammo & Magazines)
  | 'WEAPON_REISSUE'        // ገቢ የተደረገውን ሌላ ማውጣት / ማደስ (Re-issue after surrender)
  | 'RECORD_UPDATE';        // መረጃ ማስተካከል (General Update)

export interface FirearmLifecycleEvent {
  id: string;
  actionType: LifecycleActionType;
  actionTitle: string;            // e.g. "መሳሪያ ገቢ ተደርጓል", "መሳሪያ ተቀይሯል", "ጥይትና ካርት ተጨምሯል"
  date: string;                   // Date of action (YYYY-MM-DD or Eth date)
  timestamp: string;              // ISO timestamp
  reason: string;                 // ምክንያት (Compulsory Reason/Justification)
  officerName: string;            // የፈቀደው / የተረከበው ኃላፊ
  referenceLetterNo?: string;     // የማመልከቻ / የደብዳቤ / የደረሰኝ ቁጥር
  depotLocation?: string;         // መሳሪያው የተቀመጠበት ግምጃ ቤት
  // Before & After snapshots
  previousFirearm?: {
    firearmType: string;
    serialNumber: string;
    weaponCode: string;
    bulletCount: number;
    magazineCount: number;
    mechanism?: string;
    countryOfOrigin?: string;
    manufactureYear?: string;
  };
  newFirearm?: {
    firearmType: string;
    serialNumber: string;
    weaponCode: string;
    bulletCount: number;
    magazineCount: number;
    mechanism?: string;
    countryOfOrigin?: string;
    manufactureYear?: string;
  };
  ammoAdjustment?: {
    addedBullets: number;
    addedMagazines: number;
    previousBullets: number;
    newTotalBullets: number;
    previousMagazines: number;
    newTotalMagazines: number;
  };
  notes?: string;
}

export type RecipientCategory = 'POLICE_MEMBER' | 'NON_POLICE';

export interface PoliceDigitalIdRecord {
  id: string;
  digitalIdNumber: string;       // e.g. BGRS-POL-0001
  fullName: string;
  rank: string;                  // ማዕረግ e.g. ኢንስፔክተር, ዋና ሳጅን
  department: string;            // የስራ ክፍል / መምሪያ
  zone: string;
  woreda: string;
  kebele?: string;
  phoneNumber: string;
  bloodGroup?: string;
  photoUrl: string;
  frontCardImageUrl?: string;    // Optional uploaded front card scan
  backCardImageUrl?: string;     // Optional uploaded back card scan
  signatureUrl?: string;
  issueDate: string;
  expiryDate: string;            // Linked firearm permit tracks this date
  status: 'ACTIVE' | 'EXPIRED' | 'SUSPENDED';
  lastRenewedAt?: string;
  updatedAt: string;
}

export interface PoliceIdFirebaseConfig {
  enabled: boolean;
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  collectionName?: string;
}

export interface FirearmRegistration {
  id: string;
  // Registrant Info (የባለመሳሪያው መረጃ)
  fullName: string;                // 1. ሙሉ ስም
  region: string;                  // 2. ክልል (default: ቤኒሻንጉል ጉሙዝ)
  zone: string;                    // ዞን (e.g., አሶሳ, መተከል, ካማሺ, ማኦ ኮሞ)
  woreda: string;                  // ወረዳ
  kebele: string;                  // ቀበሌ
  houseNumber: string;             // የቤት ቁጥር
  nationality: string;             // 3. ዜግነት (default: ኢትዮጵያዊ)
  age: number;                     // 4. ዕድሜ
  occupation: string;              // 5. ስራ
  positionRole: string;            // ሃላፊነት
  phoneNumber?: string;            // የስልክ ቁጥር (Phone Number)
  nationalIdNumber: string;        // 6. መታወቂያ ቁጥር
  nationalIdIssueDate: string;     // የተሰጠበት ቀን
  
  // Firearm Info (የመሳሪያው መረጃ)
  firearmType: string;             // 7. የመሳሪያው አይነት (ክላሽንኮቭ, ሽጉጥ, ወዘተ)
  serialNumber: string;            // ንምራ ቁጥር (Serial No)
  weaponCode: string;              // የመ/ቁ (Firearm Reg Code)
  bulletCount: number;             // 8. የጥይት ብዛት
  magazineCount: number;           // የካርታ ብዛት
  ownership: FirearmOwnership;     // የመንግስት / የግል
  mechanism: FirearmMechanism;     // 9. የመሳሪያው ይዘት
  countryOfOrigin: string;         // 10. የተሰራበት ሀገር
  manufactureYear: string;         // ዓ/ም (የተሰራበት ዓ/ም)
  
  // Identification & Official Numbers
  idCardNumber: string;            // e.g. ቤጉፖ-ጦመ-0001 (Preserved across weapon changes)
  certNumber: string;              // e.g. 00001/ጦመ-2026
  
  // Registration & Validation Details
  registrationDate: string;        // የተመዘገበበት ቀንና ዓ/ም
  registrationPlace: string;       // የተመዘገበበት ቦታ (e.g., አሶሳ)
  expiryDate: string;              // የሚታደስበት ጊዜ (1 year for non-police; linked to Police Digital ID for police)
  
  // Signatures and Photos
  photoUrl: string;                // ጉርድ ፎቶ 3x4
  ownerSignature: string;          // የባለ መሳሪያው ፊርማ
  registrarName: string;           // የመዝጋቢ ባለስልጣን ስም
  registrarSignature: string;      // የመዝጋቢ ፊርማ
  approverName: string;            // የሀላፊው ስም
  approverSignature: string;       // የሀላፊው ፊርማ

  // Approval & Lifecycle State
  status: RegistrationStatus;
  approvedAt?: string;
  approvedBy?: string;
  rejectionReason?: string;
  warningNoticeSent?: boolean;
  notes?: string;

  // Surrender & Reissue lifecycle details
  isSurrendered?: boolean;
  surrenderedAt?: string;
  surrenderReason?: string;
  surrenderOfficer?: string;
  surrenderReceiptNo?: string;
  depotLocation?: string;
  reissuedAt?: string;
  lastReplacedAt?: string;
  lastAmmoIncreaseAt?: string;

  // Armory Pre-Approval & Cross-System Integration
  armoryApproved?: boolean;         // Approved by Armory Official (skips second licensing approval)
  armoryWeaponId?: string;          // Linked ArmoryWeapon.id
  armoryRegistryNumber?: string;    // Linked ArmoryWeapon.registryNumber
  armoryRequestedBy?: string;       // Armory Admin who prepared dispatch
  armoryRequesterSignature?: string;// Armory Admin digital signature on dispatch form
  armoryApprovedBy?: string;        // Armory Official who approved dispatch
  armoryApprovedAt?: string;        // Armory Official approval date
  needsLicenseCompletion?: boolean; // Sent from Armory dispatch for Licensing Officer to complete photo & details
  ammoType?: string;                // Caliber / Ammo type

  // Recipient Type & Police Digital ID / Fayda Verification Link
  recipientCategory?: RecipientCategory;
  recipientCustomRole?: string;
  policeDigitalIdNumber?: string;
  policeIdIssueDate?: string;
  policeIdExpiryDate?: string;
  policeIdStatus?: 'ACTIVE' | 'EXPIRED' | 'SUSPENDED';
  policeIdFrontPhotoUrl?: string;
  policeIdBackPhotoUrl?: string;
  faydaIdNumber?: string;
  faydaFrontPhotoUrl?: string;
  faydaBackPhotoUrl?: string;
  expiryLinkedToPoliceId?: boolean;

  // Audit trail of all weapon surrenders, swaps, ammo adjustments
  lifecycleHistory?: FirearmLifecycleEvent[];

  createdAt: string;
  updatedAt: string;
}

export type ArmoryWeaponStatus =
  | 'በስቶር'           // In Store / Armory Depot
  | 'የወጪ ጥያቄ'       // Pending Official Approval for Dispatch
  | 'በሰው እጅ'         // Issued / In Person's Custody
  | 'የጠፋ'            // Lost / Stolen
  | 'የተበላሸ'         // Damaged / Out of Service
  | 'ከሃይል የተቀነሰ';   // Deducted from Force Strength (Taken / Destroyed / Written Off)

export interface ArmoryMovementEvent {
  id: string;
  action:
    | 'REGISTERED_IN_STORE'
    | 'DISPATCH_REQUESTED'
    | 'DISPATCH_APPROVED'
    | 'DISPATCH_REJECTED'
    | 'RETURNED_TO_STORE'
    | 'SHOTS_FIRED'
    | 'DEDUCTED_FROM_STRENGTH'
    | 'AMMO_SUPPLEMENT_REQUESTED'
    | 'AMMO_SUPPLEMENT_APPROVED'
    | 'MARKED_LOST'
    | 'MARKED_DAMAGED'
    | 'REPAIRED_TO_STORE'
    | 'SENT_TO_LICENSING'
    | 'LICENSE_PRINTED_SYNC';
  title: string;
  date: string;
  timestamp: string;
  actorName: string;
  actorSignature?: string;
  recipientName?: string;
  bulletCount?: number;
  magazineCount?: number;
  ammoType?: string;
  referenceLetterNo?: string;
  notes?: string;
}

export interface ArmoryWeapon {
  id: string;
  registryNumber: string;         // Auto-generated e.g. ቤጉፖ-ንብ-0001
  firearmType: string;            // የመሳሪያው ስም / አይነት
  serialNumber: string;           // ንምራ ቁጥር
  weaponCode: string;             // የመሳሪያ ኮድ / መለያ
  mechanism: FirearmMechanism;
  countryOfOrigin: string;
  manufactureYear: string;
  depotLocation: string;          // ግምጃ ቤት / ስቶር
  condition: 'አዲስ' | 'ጥሩ' | 'መካከለኛ' | 'ጥገና የሚፈልግ' | 'የተበላሸ';
  ammoType: string;               // የጥይት አይነት
  bulletCount: number;            // የጥይት ብዛት
  magazineCount: number;          // የካርታ ብዛት
  accessories?: string;           // ሌሎች መገልገያዎች
  intakeReason?: string;          // የገቢ ምክንያት (በግዢ፣ በውርስ፣ የተገኘ፣ በብልሽት፣ ለመቀየር፣ ወይም ሌላ)
  intakeNotes?: string;           // ተጨማሪ የገቢ ማብራሪያ
  status: ArmoryWeaponStatus;
  registrarName: string;          // መዝጋቢ ባለሙያ ስም
  registrarSignature?: string;
  registeredDate: string;

  // Dispatch / Custody Info
  recipientCategory?: RecipientCategory;
  recipientCustomRole?: string;
  policeDigitalIdNumber?: string;
  policeIdIssueDate?: string;
  policeIdExpiryDate?: string;
  policeIdStatus?: 'ACTIVE' | 'EXPIRED' | 'SUSPENDED';
  policeIdPhotoUrl?: string;
  policeIdFrontPhotoUrl?: string;
  policeIdBackPhotoUrl?: string;
  faydaIdNumber?: string;
  faydaFrontPhotoUrl?: string;
  faydaBackPhotoUrl?: string;
  expiryLinkedToPoliceId?: boolean;

  issuedToName?: string;
  issuedToPhone?: string;
  issuedToRankOrRole?: string;
  issuedToZone?: string;
  issuedToWoreda?: string;
  issuedToIdNumber?: string;
  issueReason?: string;
  issueRefLetter?: string;
  issuedBullets?: number;
  issuedMagazines?: number;
  issuedAmmoType?: string;
  totalBulletsFired?: number;     // በስራ ላይ የተተኮሰ ጠቅላላ ጥይት
  lastFiredAt?: string;
  lastFiredReason?: string;
  requestedBy?: string;
  requesterSignature?: string;    // ወጪ የጠየቀው ግምጃ ቤት አድሚን ፊርማ
  requestedAt?: string;
  approvedBy?: string;            // የሃላፊው ስም
  approverSignature?: string;     // የሃላፊው ፊርማ
  approvedAt?: string;            // የጸደቀበት ቀን
  grantLicensePermit?: boolean;   // መታወቂያ እንዲሰጠው ተፈቅዷል
  linkedPermitRecordId?: string;
  issuedIdCardNumber?: string;    // በወንጀል መከላከል የተሰጠ መታወቂያ ቁጥር
  issuedCertNumber?: string;      // በወንጀል መከላከል የተሰጠ ሰርቲፊኬት ቁጥር
  printedInLicensing?: boolean;
  printedAt?: string;
  lostReportedAt?: string;
  lostReason?: string;
  lostLocation?: string;
  damageReportedAt?: string;
  damageReason?: string;
  deductedFromStrengthAt?: string;
  deductionCategory?: string;     // ተወስዷል / ወድሟል / በውሳኔ ከሃይል ተቀነሰ
  deductionReason?: string;
  deductionOrderRef?: string;
  deductedBy?: string;
  lastStrengthDeductedBullets?: number;
  lastStrengthDeductedMagazines?: number;
  pendingAmmoSupplement?: {
    addBullets: number;
    addMagazines: number;
    ammoType: string;
    reason: string;
    refLetter?: string;
    requestedBy: string;
    requesterSignature?: string;
    requestedAt: string;
    updatePermitInPrevention?: boolean;
  };
  notes?: string;
  history?: ArmoryMovementEvent[];
  createdAt: string;
  updatedAt: string;
}

export interface AmmunitionStock {
  id: string;
  ammoType: string;               // e.g. የክላሽንኮቭ፣ የብሬን፣ የዲሽቃ፣ የሽጉጥ
  caliber: string;
  depotLocation: string;
  inStoreBullets: number;         // በስቶር ያለ ጥይት ብዛት
  issuedBullets: number;          // ወጪ የሆነ ጥይት ብዛት
  inStoreMagazines: number;       // በስቶር ያለ ካርታ ብዛት
  issuedMagazines: number;        // ወጪ የሆነ ካርታ ብዛት
  otherAccessories?: string;
  registrarName: string;
  lastUpdatedBy?: string;
  updatedAt: string;
}

export interface GovernmentVerificationResult {
  status:
    | 'VERIFIED_COMMISSION'
    | 'IN_STORE_ALERT'
    | 'LOST'
    | 'DAMAGED'
    | 'DEDUCTED_FROM_STRENGTH'
    | 'NOT_FOUND_IN_ARMORY';
  weapon?: ArmoryWeapon;
  seizeRecommended?: boolean;
  message: string;
}

export interface SystemBranding {
  policeLogo: string;
  watermarkLogo?: string;
  bgrsFlag: string;
  ethiopiaFlag: string;
  officialStampSeal: string;
  defaultApproverSignature: string;
  defaultRegistrarSignature: string;
  commissionNameAm: string;
  commissionNameEn: string;
  processNameAm: string;
  processNameEn: string;
  contactPhone: string;
}

export interface MonthlyStats {
  month: string;
  totalRegistered: number;
  approvedCount: number;
  expiredCount: number;
  totalBullets: number;
}
