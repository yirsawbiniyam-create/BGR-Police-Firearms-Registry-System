import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { 
  FirearmRegistration, 
  SystemBranding, 
  AuthUser,
  UserRole,
  SystemCredentials,
  UserCredential,
  ArmoryWeapon,
  AmmunitionStock,
  ArmoryMovementEvent,
  GovernmentVerificationResult,
  PoliceDigitalIdRecord,
  PoliceIdFirebaseConfig,
  RecipientCategory,
} from '../types/index.ts';
import { 
  DEFAULT_BGRS_FLAG, 
  DEFAULT_ETHIOPIAN_FLAG, 
  DEFAULT_POLICE_LOGO, 
  DEFAULT_POLICE_WATERMARK,
  DEFAULT_OFFICIAL_STAMP,
  DEFAULT_APPROVER_SIGNATURE,
  DEFAULT_REGISTRAR_SIGNATURE,
  DEFAULT_SAMPLE_PHOTO
} from '../utils/assets.ts';
import { convertLogoToWhiteWatermark } from '../utils/watermarkProcessor.ts';
import {
  db,
  partnerDb,
  isPartnerSyncEnabled,
  envPoliceIdFirebaseConfig,
  initPoliceIdFirebaseClient,
  getPoliceIdDb,
  getPoliceIdAuth,
  ensurePoliceIdSignedIn,
  signInPoliceIdAuth,
  signOutPoliceIdAuth,
} from '../firebase.ts';
import { onAuthStateChanged } from 'firebase/auth';
import { 
  collection, 
  doc, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  onSnapshot, 
  getDoc,
  getDocs,
  getDocFromServer,
  getDocsFromServer,
  query,
  where,
  limit,
  writeBatch 
} from 'firebase/firestore';
import { idbGet, idbSet } from '../utils/indexedDbStorage.ts';
import { compressImage } from '../utils/imageCompressor.ts';
import { sanitizeForFirestore } from '../utils/firestoreHelper.ts';
import { 
  DEFAULT_CREDENTIALS, 
  hashPassword, 
  verifyPassword, 
  generateSalt, 
  getLockoutStatus, 
  recordFailedAttempt, 
  resetFailedAttempts,
  sanitizeObjectStrings,
  saveSessionEnvelope,
  readSessionEnvelope,
  clearSessionEnvelope,
  touchSessionActivity,
  IDLE_TIMEOUT_MS,
} from '../utils/security.ts';

interface SystemContextType {
  user: AuthUser | null;
  credentials: SystemCredentials;
  login: (username: string, password: string) => Promise<{ success: boolean; message: string }>;
  logout: () => void;
  updateAdminCredentials: (newUsername: string, currentPassword: string, newPassword?: string) => Promise<{ success: boolean; message: string }>;
  updateOfficialCredentials: (newUsername: string, newPassword?: string, newFullName?: string, newTitle?: string) => Promise<{ success: boolean; message: string }>;
  updateOwnOfficialCredentials: (newUsername: string, currentPassword: string, newPassword?: string, newFullName?: string, newTitle?: string) => Promise<{ success: boolean; message: string }>;
  resetCredentialsToDefault: () => Promise<{ success: boolean; message: string }>;
  records: FirearmRegistration[];
  armoryWeapons: ArmoryWeapon[];
  ammunitionStock: AmmunitionStock[];
  policeDigitalIds: PoliceDigitalIdRecord[];
  policeIdConnection: PoliceIdFirebaseConfig;
  policeIdSyncStatus: 'synced' | 'syncing' | 'offline' | 'internal';
  policeIdError: string | null;
  policeIdAuthEmail: string | null;
  signInPoliceIdSystem: (email: string, password: string) => Promise<{ success: boolean; message: string }>;
  signOutPoliceIdSystem: () => Promise<void>;
  branding: SystemBranding;
  firestoreStatus: 'synced' | 'syncing' | 'offline';
  partnerSyncStatus: 'synced' | 'syncing' | 'offline' | 'disabled';
  isRefreshing: boolean;
  refreshFromFirestore: () => Promise<void>;
  updateBranding: (branding: Partial<SystemBranding>) => Promise<boolean>;
  resetBrandingToDefaults: () => Promise<boolean>;
  addRegistration: (formData: Omit<FirearmRegistration, 'id' | 'idCardNumber' | 'certNumber' | 'createdAt' | 'updatedAt' | 'status'>, options?: { preApproved?: boolean; armoryWeaponId?: string; armoryRegistryNumber?: string; needsLicenseCompletion?: boolean }) => FirearmRegistration;
  updateRegistration: (id: string, updates: Partial<FirearmRegistration>) => void;
  deleteRegistration: (id: string) => void;
  approveRegistration: (id: string, approverName?: string, notes?: string) => void;
  rejectRegistration: (id: string, reason: string) => void;
  suspendRegistration: (id: string, reason: string) => void;
  renewRegistration: (id: string) => void;
  sendWarningNotice: (id: string) => void;
  surrenderFirearm: (id: string, reason: string, officerName: string, referenceLetterNo?: string, depotLocation?: string) => Promise<boolean>;
  replaceFirearm: (id: string, newFirearmData: Partial<FirearmRegistration>, reason: string, officerName: string, referenceLetterNo?: string) => Promise<boolean>;
  increaseAmmunition: (id: string, addBullets: number, addMagazines: number, reason: string, officerName: string, referenceLetterNo?: string) => Promise<boolean>;
  reissueFirearm: (id: string, newFirearmData: Partial<FirearmRegistration>, reason: string, officerName: string, referenceLetterNo?: string) => Promise<boolean>;
  getNextIdCardNumber: () => string;
  getNextCertNumber: () => string;
  getNextArmoryRegistryNumber: () => string;
  addArmoryWeapon: (data: Omit<ArmoryWeapon, 'id' | 'registryNumber' | 'status' | 'createdAt' | 'updatedAt' | 'history'> & { initialStatus?: 'በስቶር' | 'የተበላሸ' | 'የጠፋ' }) => ArmoryWeapon;
  updateArmoryWeapon: (id: string, updates: Partial<ArmoryWeapon>) => void;
  deleteArmoryWeapon: (id: string) => void;
  requestWeaponDispatch: (
    weaponId: string,
    dispatchData: {
      issuedToName: string;
      issuedToPhone?: string;
      issuedToRankOrRole?: string;
      issuedToZone?: string;
      issuedToWoreda?: string;
      issuedToIdNumber?: string;
      issueReason: string;
      issueRefLetter?: string;
      issuedBullets: number;
      issuedMagazines: number;
      issuedAmmoType: string;
      grantLicensePermit: boolean;
      requestedBy?: string;
      requesterSignature?: string;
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
    }
  ) => boolean;
  approveWeaponDispatch: (
    weaponId: string,
    approverName?: string,
    approverSignature?: string,
    notes?: string
  ) => { success: boolean; linkedPermit?: FirearmRegistration };
  rejectWeaponDispatch: (weaponId: string, reason: string, officerName?: string) => boolean;
  returnWeaponToStore: (
    weaponId: string,
    officerName: string,
    reason: string,
    depotLocation?: string,
    returnedBullets?: number,
    returnedMagazines?: number
  ) => boolean;
  markArmoryWeaponLost: (weaponId: string, officerName: string, reason: string, lostLocation?: string) => boolean;
  markArmoryWeaponDamaged: (weaponId: string, officerName: string, reason: string) => boolean;
  repairArmoryWeapon: (weaponId: string, officerName: string, depotLocation?: string, notes?: string) => boolean;
  recordDutyShotsFired: (
    weaponId: string,
    bulletsFired: number,
    officerName: string,
    reason: string,
    incidentDate?: string,
    refLetter?: string
  ) => boolean;
  deductWeaponFromStrength: (
    weaponId: string,
    category: string,
    officerName: string,
    reason: string,
    orderRef?: string,
    options?: {
      scope?: 'FULL_WEAPON' | 'AMMO_ONLY';
      deductedBullets?: number;
      deductedMagazines?: number;
      updatePermitInPrevention?: boolean;
    }
  ) => boolean;
  requestAmmoSupplement: (
    weaponId: string,
    data: {
      addBullets: number;
      addMagazines: number;
      ammoType: string;
      reason: string;
      refLetter?: string;
      requestedBy?: string;
      requesterSignature?: string;
      updatePermitInPrevention?: boolean;
    }
  ) => boolean;
  approveAmmoSupplement: (
    weaponId: string,
    approverName?: string,
    approverSignature?: string
  ) => boolean;
  lookupPoliceDigitalId: (digitalIdNumber: string) => Promise<PoliceDigitalIdRecord | null>;
  addOrUpdatePoliceDigitalId: (
    data: Omit<PoliceDigitalIdRecord, 'id' | 'updatedAt'> & { id?: string }
  ) => PoliceDigitalIdRecord;
  renewPoliceDigitalId: (digitalIdNumber: string, newExpiryDate: string, status?: 'ACTIVE' | 'EXPIRED' | 'SUSPENDED') => boolean;
  connectPoliceIdDatabase: (config: PoliceIdFirebaseConfig) => Promise<boolean>;
  addOrUpdateAmmunitionStock: (data: Omit<AmmunitionStock, 'id' | 'updatedAt'> & { id?: string }) => AmmunitionStock;
  verifyGovernmentSerial: (serialNumber: string) => GovernmentVerificationResult;
}

const STORAGE_KEYS = {
  RECORDS: 'bgrs_firearms_records_v1',
  ARMORY: 'bgrs_commission_armory_v1',
  AMMO: 'bgrs_ammunition_stock_v1',
  POLICE_IDS: 'bgrs_police_digital_ids_v1',
  POLICE_ID_CONN: 'bgrs_police_id_connection_v1',
  BRANDING: 'bgrs_armory_branding_v2',
  SESSION: 'bgrs_firearms_session_v1',
  CREDENTIALS: 'bgrs_armory_credentials_v2',
};

const DEFAULT_BRANDING: SystemBranding = {
  policeLogo: DEFAULT_POLICE_LOGO,
  watermarkLogo: DEFAULT_POLICE_WATERMARK,
  bgrsFlag: DEFAULT_BGRS_FLAG,
  ethiopiaFlag: DEFAULT_ETHIOPIAN_FLAG,
  officialStampSeal: DEFAULT_OFFICIAL_STAMP,
  defaultApproverSignature: DEFAULT_APPROVER_SIGNATURE,
  defaultRegistrarSignature: DEFAULT_REGISTRAR_SIGNATURE,
  commissionNameAm: 'የቤኒሻንጉል ጉሙዝ ክልል ፖሊስ ኮሚሽን',
  commissionNameEn: 'Benishangul Gumuz Regional Police Commission',
  processNameAm: 'የግዥ እና ንብረት አስተዳደር ደጋፊ የስራ ሂደት',
  processNameEn: 'Procurement & Property Administration Support Process',
  contactPhone: '0577750952',
};

// Seed initial realistic data for instant testability
const INITIAL_SEED_RECORDS: FirearmRegistration[] = [
  {
    id: 'rec-0001',
    fullName: 'ታደሰ ገብረማሪያም ወልደየስ',
    region: 'ቤኒሻንጉል ጉሙዝ',
    zone: 'አሶሳ ዞን',
    woreda: 'አሶሳ ከተማ',
    kebele: 'ቀበሌ 03',
    houseNumber: '142',
    nationality: 'ኢትዮጵያዊ',
    age: 44,
    occupation: 'የዞን አስተዳደር ሰራተኛ',
    positionRole: 'ዋና የደህንነት አስተባባሪ',
    phoneNumber: '0911425890',
    nationalIdNumber: 'አሶ/10492/2014',
    nationalIdIssueDate: '2014-04-12',
    firearmType: 'ክላሽንኮቭ (AK-47)',
    serialNumber: 'AK47-7892110-ET',
    weaponCode: 'መ/ቁ 0421',
    bulletCount: 60,
    magazineCount: 2,
    ownership: 'የመንግስት',
    mechanism: 'አውቶማቲክ',
    countryOfOrigin: 'ሩሲያ',
    manufactureYear: '1988',
    idCardNumber: 'ቤጉፖ-ጦመ-0001',
    certNumber: '00001/ጦመ-2026',
    registrationDate: '2026-03-10',
    registrationPlace: 'አሶሳ',
    expiryDate: '2027-03-10', // 1 year validity
    photoUrl: DEFAULT_SAMPLE_PHOTO,
    ownerSignature: DEFAULT_REGISTRAR_SIGNATURE,
    registrarName: 'ኢንስፔክተር አለሙ ከበደ',
    registrarSignature: DEFAULT_REGISTRAR_SIGNATURE,
    approverName: 'ኮማንደር መንግስቱ በቀለ',
    approverSignature: DEFAULT_APPROVER_SIGNATURE,
    status: 'የጸደቀ',
    approvedAt: '2026-03-11T14:30:00Z',
    approvedBy: 'ኮማንደር መንግስቱ በቀለ (admin2026)',
    createdAt: '2026-03-10T09:15:00Z',
    updatedAt: '2026-03-11T14:30:00Z',
  },
  {
    id: 'rec-0002',
    fullName: 'ሙባረክ አህመድ ሀሰን',
    region: 'ቤኒሻንጉል ጉሙዝ',
    zone: 'መተከል ዞን',
    woreda: 'ማንኩሽ (ጉባ)',
    kebele: 'ቀበሌ 01',
    houseNumber: '085',
    nationality: 'ኢትዮጵያዊ',
    age: 38,
    occupation: 'ነጋዴ',
    positionRole: 'የንግድ ማህበር ሊቀመንበር',
    phoneNumber: '0912345678',
    nationalIdNumber: 'መት/55410/2015',
    nationalIdIssueDate: '2015-08-20',
    firearmType: 'ሽጉጥ (Makarov 9mm)',
    serialNumber: 'MK-5590123-RU',
    weaponCode: 'መ/ቁ 0893',
    bulletCount: 16,
    magazineCount: 2,
    ownership: 'የግል',
    mechanism: 'ግማሽ አውቶማቲክ',
    countryOfOrigin: 'ሩሲያ',
    manufactureYear: '1995',
    idCardNumber: 'ቤጉፖ-ጦመ-0002',
    certNumber: '00002/ጦመ-2026',
    registrationDate: '2026-09-18',
    registrationPlace: 'ጊልገል በለስ',
    expiryDate: '2027-09-18',
    photoUrl: DEFAULT_SAMPLE_PHOTO,
    ownerSignature: DEFAULT_REGISTRAR_SIGNATURE,
    registrarName: 'ሳጅን ፍቃዱ ተስፋዬ',
    registrarSignature: DEFAULT_REGISTRAR_SIGNATURE,
    approverName: 'ኮማንደር መንግስቱ በቀለ',
    approverSignature: DEFAULT_APPROVER_SIGNATURE,
    status: 'በሂደት ላይ', // Waiting for Approver review!
    createdAt: '2026-09-18T11:20:00Z',
    updatedAt: '2026-09-18T11:20:00Z',
  },
  {
    id: 'rec-0003',
    fullName: 'አብርሃም ገላው ሀይሌ',
    region: 'ቤኒሻንጉል ጉሙዝ',
    zone: 'ካማሺ ዞን',
    woreda: 'ካማሺ ወረዳ',
    kebele: 'ቀበሌ 02',
    houseNumber: '210',
    nationality: 'ኢትዮጵያዊ',
    age: 52,
    occupation: 'አርሶ አደር',
    positionRole: 'የአካባቢ ሰላም ኮሚቴ አባል',
    phoneNumber: '0922889900',
    nationalIdNumber: 'ካማ/22901/2013',
    nationalIdIssueDate: '2013-02-15',
    firearmType: 'ክላሽንኮቭ (AK-47)',
    serialNumber: 'AK47-3301984-BG',
    weaponCode: 'መ/ቁ 0115',
    bulletCount: 30,
    magazineCount: 1,
    ownership: 'የግል',
    mechanism: 'አውቶማቲክ',
    countryOfOrigin: 'ሩማንያ',
    manufactureYear: '1984',
    idCardNumber: 'ቤጉፖ-ጦመ-0003',
    certNumber: '00003/ጦመ-2025',
    registrationDate: '2025-02-10',
    registrationPlace: 'ካማሺ',
    expiryDate: '2026-02-10', // EXPIRED! Demonstrates the required red suspension alert!
    photoUrl: DEFAULT_SAMPLE_PHOTO,
    ownerSignature: DEFAULT_REGISTRAR_SIGNATURE,
    registrarName: 'ኢንስፔክተር አለሙ ከበደ',
    registrarSignature: DEFAULT_REGISTRAR_SIGNATURE,
    approverName: 'ኮማንደር መንግስቱ በቀለ',
    approverSignature: DEFAULT_APPROVER_SIGNATURE,
    status: 'የጸደቀ',
    approvedAt: '2025-02-12T10:00:00Z',
    approvedBy: 'ኮማንደር መንግስቱ በቀለ',
    createdAt: '2025-02-10T08:30:00Z',
    updatedAt: '2026-02-15T09:00:00Z',
  },
  {
    id: 'rec-0004',
    fullName: 'ዮናስ ተክሌ ካሳ',
    region: 'ቤኒሻንጉል ጉሙዝ',
    zone: 'ማኦ ኮሞ ልዩ ወረዳ',
    woreda: 'ቶንጎ',
    kebele: 'ቀበሌ 01',
    houseNumber: '018',
    nationality: 'ኢትዮጵያዊ',
    age: 41,
    occupation: 'የፖሊስ አባል',
    positionRole: 'የልዩ ጥበቃ አዛዥ',
    phoneNumber: '0933776655',
    nationalIdNumber: 'ማኮ/88120/2015',
    nationalIdIssueDate: '2015-11-05',
    firearmType: 'ስናይፐር (SVD Dragunov)',
    serialNumber: 'SVD-9921408-RU',
    weaponCode: 'መ/ቁ 0304',
    bulletCount: 40,
    magazineCount: 4,
    ownership: 'የመንግስት',
    mechanism: 'ግማሽ አውቶማቲክ',
    countryOfOrigin: 'ሩሲያ',
    manufactureYear: '1992',
    idCardNumber: 'ቤጉፖ-ጦመ-0004',
    certNumber: '00004/ጦመ-2026',
    registrationDate: '2026-05-14',
    registrationPlace: 'ቶንጎ',
    expiryDate: '2027-05-14',
    photoUrl: DEFAULT_SAMPLE_PHOTO,
    ownerSignature: DEFAULT_REGISTRAR_SIGNATURE,
    registrarName: 'ኢንስፔክተር አለሙ ከበደ',
    registrarSignature: DEFAULT_REGISTRAR_SIGNATURE,
    approverName: 'ኮማንደር መንግስቱ በቀለ',
    approverSignature: DEFAULT_APPROVER_SIGNATURE,
    status: 'የጸደቀ',
    approvedAt: '2026-05-15T16:00:00Z',
    approvedBy: 'ኮማንደር መንግስቱ በቀለ',
    createdAt: '2026-05-14T10:00:00Z',
    updatedAt: '2026-05-15T16:00:00Z',
  }
];

const INITIAL_SEED_ARMORY: ArmoryWeapon[] = [
  {
    id: 'arm-0001',
    registryNumber: 'ቤጉፖ-ንብ-0001',
    firearmType: 'ክላሽንኮቭ (AK-47)',
    serialNumber: 'AK47-7892110-ET',
    weaponCode: 'መ/ቁ 0421',
    mechanism: 'አውቶማቲክ',
    countryOfOrigin: 'ሩሲያ',
    manufactureYear: '1988',
    depotLocation: 'ዋና ግምጃ ቤት (አሶሳ)',
    condition: 'ጥሩ',
    ammoType: 'የክላሽንኮቭ (7.62×39mm)',
    bulletCount: 60,
    magazineCount: 2,
    accessories: 'ቀበቶ እና ማጽጃ',
    status: 'በሰው እጅ',
    registrarName: 'ኢንስፔክተር አለሙ ከበደ',
    registrarSignature: DEFAULT_REGISTRAR_SIGNATURE,
    registeredDate: '2026-03-10',
    issuedToName: 'ታደሰ ገብረማሪያም ወልደየስ',
    issuedToPhone: '0911425890',
    issuedToRankOrRole: 'ዋና የደህንነት አስተባባሪ',
    issuedToZone: 'አሶሳ ዞን',
    issuedToWoreda: 'አሶሳ ከተማ',
    issuedBullets: 60,
    issuedMagazines: 2,
    issuedAmmoType: 'የክላሽንኮቭ (7.62×39mm)',
    approvedBy: 'የስራ ሂደት ሃላፊ',
    approverSignature: DEFAULT_APPROVER_SIGNATURE,
    approvedAt: '2026-03-11',
    grantLicensePermit: true,
    linkedPermitRecordId: 'rec-0001',
    history: [
      {
        id: 'aevt-1',
        action: 'REGISTERED_IN_STORE',
        title: 'በኮሚሽኑ ግምጃ ቤት ተመዘገበ',
        date: '2026-03-10',
        timestamp: '2026-03-10T09:00:00Z',
        actorName: 'ኢንስፔክተር አለሙ ከበደ',
      },
      {
        id: 'aevt-2',
        action: 'DISPATCH_APPROVED',
        title: 'ወጪ ሆኖ ለሰው ተሰጠ',
        date: '2026-03-11',
        timestamp: '2026-03-11T14:30:00Z',
        actorName: 'የስራ ሂደት ሃላፊ',
        recipientName: 'ታደሰ ገብረማሪያም ወልደየስ',
        bulletCount: 60,
        magazineCount: 2,
        ammoType: 'የክላሽንኮቭ (7.62×39mm)',
      },
    ],
    createdAt: '2026-03-10T09:00:00Z',
    updatedAt: '2026-03-11T14:30:00Z',
  },
  {
    id: 'arm-0002',
    registryNumber: 'ቤጉፖ-ንብ-0002',
    firearmType: 'ክላሽንኮቭ (AK-47)',
    serialNumber: 'AK47-5501290-BG',
    weaponCode: 'መ/ቁ 0512',
    mechanism: 'አውቶማቲክ',
    countryOfOrigin: 'ሩሲያ',
    manufactureYear: '1991',
    depotLocation: 'ዋና ግምጃ ቤት (አሶሳ)',
    condition: 'አዲስ',
    ammoType: 'የክላሽንኮቭ (7.62×39mm)',
    bulletCount: 90,
    magazineCount: 3,
    accessories: 'ባዮኔት እና ቀበቶ',
    status: 'በስቶር',
    registrarName: 'ኢንስፔክተር አለሙ ከበደ',
    registrarSignature: DEFAULT_REGISTRAR_SIGNATURE,
    registeredDate: '2026-04-02',
    history: [
      {
        id: 'aevt-3',
        action: 'REGISTERED_IN_STORE',
        title: 'በኮሚሽኑ ግምጃ ቤት ተመዘገበ',
        date: '2026-04-02',
        timestamp: '2026-04-02T08:00:00Z',
        actorName: 'ኢንስፔክተር አለሙ ከበደ',
      },
    ],
    createdAt: '2026-04-02T08:00:00Z',
    updatedAt: '2026-04-02T08:00:00Z',
  },
  {
    id: 'arm-0003',
    registryNumber: 'ቤጉፖ-ንብ-0003',
    firearmType: 'ብሬን (Bren Gun)',
    serialNumber: 'BREN-112904-ET',
    weaponCode: 'መ/ቁ 0610',
    mechanism: 'አውቶማቲክ',
    countryOfOrigin: 'ዩናይትድ ኪንግደም',
    manufactureYear: '1985',
    depotLocation: 'መተከል ዞን ስቶር',
    condition: 'ጥሩ',
    ammoType: 'የብሬን (7.62×51mm / .303)',
    bulletCount: 200,
    magazineCount: 5,
    accessories: 'መቆሚያ እግር (Bipod) እና መለዋወጫ ቱቦ',
    status: 'በስቶር',
    registrarName: 'ሳጅን ፍቃዱ ተስፋዬ',
    registrarSignature: DEFAULT_REGISTRAR_SIGNATURE,
    registeredDate: '2026-05-01',
    history: [
      {
        id: 'aevt-4',
        action: 'REGISTERED_IN_STORE',
        title: 'በኮሚሽኑ ግምጃ ቤት ተመዘገበ',
        date: '2026-05-01',
        timestamp: '2026-05-01T10:00:00Z',
        actorName: 'ሳጅን ፍቃዱ ተስፋዬ',
      },
    ],
    createdAt: '2026-05-01T10:00:00Z',
    updatedAt: '2026-05-01T10:00:00Z',
  },
];

const INITIAL_SEED_AMMO: AmmunitionStock[] = [
  {
    id: 'ammo-ak47',
    ammoType: 'የክላሽንኮቭ (AK-47)',
    caliber: '7.62×39mm',
    depotLocation: 'ዋና ግምጃ ቤት (አሶሳ)',
    inStoreBullets: 4800,
    issuedBullets: 60,
    inStoreMagazines: 120,
    issuedMagazines: 2,
    otherAccessories: 'ቀበቶ 45፣ ማጽጃ ኪት 30',
    registrarName: 'ኢንስፔክተር አለሙ ከበደ',
    updatedAt: '2026-04-02T08:00:00Z',
  },
  {
    id: 'ammo-bren',
    ammoType: 'የብሬን (Bren LMG)',
    caliber: '7.62×51mm / .303',
    depotLocation: 'ዋና ግምጃ ቤት (አሶሳ)',
    inStoreBullets: 2400,
    issuedBullets: 0,
    inStoreMagazines: 48,
    issuedMagazines: 0,
    otherAccessories: 'የብሬን ሳጥን 12',
    registrarName: 'ኢንስፔክተር አለሙ ከበደ',
    updatedAt: '2026-04-02T08:00:00Z',
  },
  {
    id: 'ammo-dshk',
    ammoType: 'የዲሽቃ (DShK)',
    caliber: '12.7×108mm',
    depotLocation: 'ልዩ ኃይል ግምጃ ቤት',
    inStoreBullets: 1200,
    issuedBullets: 0,
    inStoreMagazines: 24,
    issuedMagazines: 0,
    otherAccessories: 'የጥይት ሰንሰለት (Belt) 24',
    registrarName: 'ኢንስፔክተር አለሙ ከበደ',
    updatedAt: '2026-04-02T08:00:00Z',
  },
  {
    id: 'ammo-pistol',
    ammoType: 'የሽጉጥ (Makarov / Star / Glock)',
    caliber: '9×18mm / 9×19mm',
    depotLocation: 'ዋና ግምጃ ቤት (አሶሳ)',
    inStoreBullets: 1500,
    issuedBullets: 0,
    inStoreMagazines: 60,
    issuedMagazines: 0,
    otherAccessories: 'የሽጉጥ ማቀፊያ (Holster) 25',
    registrarName: 'ኢንስፔክተር አለሙ ከበደ',
    updatedAt: '2026-04-02T08:00:00Z',
  },
  {
    id: 'ammo-svd',
    ammoType: 'የስናይፐር (SVD Dragunov)',
    caliber: '7.62×54mmR',
    depotLocation: 'ዋና ግምጃ ቤት (አሶሳ)',
    inStoreBullets: 800,
    issuedBullets: 40,
    inStoreMagazines: 30,
    issuedMagazines: 4,
    otherAccessories: 'የስናይፐር ቴሌስኮፕ 10',
    registrarName: 'ኢንስፔክተር አለሙ ከበደ',
    updatedAt: '2026-05-15T16:00:00Z',
  },
];

const INITIAL_SEED_POLICE_IDS: PoliceDigitalIdRecord[] = [
  {
    id: 'pol-0001',
    digitalIdNumber: 'BGRS-POL-0001',
    fullName: 'ዮናስ ተክሌ ካሳ',
    rank: 'ዋና ሳጅን',
    department: 'የልዩ ጥበቃ እና ኦፕሬሽን መምሪያ',
    zone: 'አሶሳ ዞን',
    woreda: 'አሶሳ ከተማ',
    kebele: 'ቀበሌ 01',
    phoneNumber: '0933776655',
    bloodGroup: 'O+',
    photoUrl: DEFAULT_SAMPLE_PHOTO,
    signatureUrl: DEFAULT_REGISTRAR_SIGNATURE,
    issueDate: '2025-05-14',
    expiryDate: '2029-05-14',
    status: 'ACTIVE',
    lastRenewedAt: '2026-05-14T08:00:00Z',
    updatedAt: '2026-05-14T08:00:00Z',
  },
  {
    id: 'pol-0002',
    digitalIdNumber: 'BGRS-POL-0002',
    fullName: 'ኢንስፔክተር አለሙ ከበደ',
    rank: 'ኢንስፔክተር',
    department: 'የወንጀል መከላከል ዘርፍ',
    zone: 'አሶሳ ዞን',
    woreda: 'አሶሳ ከተማ',
    kebele: 'ቀበሌ 02',
    phoneNumber: '0911654321',
    bloodGroup: 'A+',
    photoUrl: DEFAULT_SAMPLE_PHOTO,
    signatureUrl: DEFAULT_REGISTRAR_SIGNATURE,
    issueDate: '2025-01-10',
    expiryDate: '2028-01-10',
    status: 'ACTIVE',
    lastRenewedAt: '2026-01-10T09:00:00Z',
    updatedAt: '2026-01-10T09:00:00Z',
  },
  {
    id: 'pol-0003',
    digitalIdNumber: 'BGRS-POL-0003',
    fullName: 'ረዳት ኢንስፔክተር ቢኒያም ይርሳው',
    rank: 'ረዳት ኢንስፔክተር',
    department: 'የክልል አመራር እና ኮሚሽን ጥበቃ',
    zone: 'አሶሳ ዞን',
    woreda: 'አሶሳ ከተማ',
    kebele: 'ቀበሌ 04',
    phoneNumber: '0927145171',
    bloodGroup: 'B+',
    photoUrl: DEFAULT_SAMPLE_PHOTO,
    signatureUrl: DEFAULT_REGISTRAR_SIGNATURE,
    issueDate: '2025-10-08',
    expiryDate: '2028-10-08',
    status: 'ACTIVE',
    lastRenewedAt: '2025-10-08T10:00:00Z',
    updatedAt: '2025-10-08T10:00:00Z',
  },
  {
    id: 'pol-0004',
    digitalIdNumber: 'BGRS-POL-0004',
    fullName: 'ሳጅን በላይነህ ሞላ',
    rank: 'ሳጅን',
    department: 'መተከል ዞን ፖሊስ መምሪያ',
    zone: 'መተከል ዞን',
    woreda: 'ጊልገል በለስ',
    kebele: 'ቀበሌ 01',
    phoneNumber: '0918442211',
    bloodGroup: 'AB+',
    photoUrl: DEFAULT_SAMPLE_PHOTO,
    signatureUrl: DEFAULT_REGISTRAR_SIGNATURE,
    issueDate: '2022-03-01',
    expiryDate: '2026-03-01',
    status: 'EXPIRED',
    updatedAt: '2026-03-02T08:00:00Z',
  },
];

const normalizeRecordIdPrefix = (rec: FirearmRegistration): FirearmRegistration => {
  if (rec.idCardNumber && rec.idCardNumber.includes('ቤጌፖ')) {
    return { ...rec, idCardNumber: rec.idCardNumber.replace(/ቤጌፖ/g, 'ቤጉፖ') };
  }
  return rec;
};

const SystemContext = createContext<SystemContextType | undefined>(undefined);

export const SystemProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Authentication State (sessionStorage with browser integrity + idle expiry)
  const [user, setUser] = useState<AuthUser | null>(() => {
    return readSessionEnvelope<AuthUser>();
  });

  // System Authentication & Credentials State (Salted SHA-256 protected)
  const [credentials, setCredentials] = useState<SystemCredentials>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.CREDENTIALS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.admin?.username && parsed?.official) {
          return parsed;
        }
      }
    } catch (e) {
      console.warn('Failed to parse local credentials', e);
    }
    return DEFAULT_CREDENTIALS;
  });

  // Records state
  const [records, setRecords] = useState<FirearmRegistration[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.RECORDS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed.map(normalizeRecordIdPrefix);
      }
    } catch (e) {
      console.warn('Failed to load local records, falling back to seed', e);
    }
    return INITIAL_SEED_RECORDS;
  });

  // Commission Armory Inventory state
  const [armoryWeapons, setArmoryWeapons] = useState<ArmoryWeapon[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.ARMORY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.warn('Failed to load local armory weapons', e);
    }
    return INITIAL_SEED_ARMORY;
  });

  // Ammunition Stock state
  const [ammunitionStock, setAmmunitionStock] = useState<AmmunitionStock[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.AMMO);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.warn('Failed to load local ammo stock', e);
    }
    return INITIAL_SEED_AMMO;
  });

  // Police Digital IDs state (auto-synced across Firestore & external Police ID DB)
  const [policeDigitalIds, setPoliceDigitalIds] = useState<PoliceDigitalIdRecord[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.POLICE_IDS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return INITIAL_SEED_POLICE_IDS;
  });

  const [policeIdConnection, setPoliceIdConnection] = useState<PoliceIdFirebaseConfig>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.POLICE_ID_CONN);
      if (saved) {
        const parsed = JSON.parse(saved) as PoliceIdFirebaseConfig;
        if (parsed && parsed.enabled && parsed.apiKey && parsed.projectId) {
          if (parsed.projectId === 'bg-police-id-system' && (!parsed.collectionName || parsed.collectionName === 'police_digital_ids')) {
            return { ...parsed, collectionName: 'ids' };
          }
          return parsed;
        }
      }
    } catch {}
    return envPoliceIdFirebaseConfig;
  });

  const [policeIdSyncStatus, setPoliceIdSyncStatus] = useState<'synced' | 'syncing' | 'offline' | 'internal'>(
    envPoliceIdFirebaseConfig.enabled ? 'syncing' : 'internal'
  );
  const [policeIdError, setPoliceIdError] = useState<string | null>(null);
  const [policeIdAuthEmail, setPoliceIdAuthEmail] = useState<string | null>(null);
  const [policeIdAuthRevision, setPoliceIdAuthRevision] = useState<number>(0);

  // Branding & Assets state
  const [branding, setBranding] = useState<SystemBranding>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.BRANDING);
      if (saved) {
        const parsed = JSON.parse(saved);
        return { 
          ...DEFAULT_BRANDING, 
          ...parsed, 
          watermarkLogo: parsed.watermarkLogo || DEFAULT_POLICE_WATERMARK 
        };
      }
    } catch (e) {
      console.warn('Failed to load branding', e);
    }
    return DEFAULT_BRANDING;
  });

  // Firestore Connection & Sync Status
  const [firestoreStatus, setFirestoreStatus] = useState<'synced' | 'syncing' | 'offline'>('syncing');
  const [partnerSyncStatus, setPartnerSyncStatus] = useState<'synced' | 'syncing' | 'offline' | 'disabled'>(
    isPartnerSyncEnabled ? 'syncing' : 'disabled'
  );
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isHydrated, setIsHydrated] = useState(false);

  // Bidirectional Cross-System Sync State Maps
  const primaryMapRef = useRef<Map<string, FirearmRegistration>>(new Map());
  const partnerMapRef = useRef<Map<string, FirearmRegistration>>(new Map());
  const partnerInitialLoadedRef = useRef<boolean>(false);
  const locallyDeletedIdsRef = useRef<Set<string>>(new Set());
  const partnerDeletedIdsRef = useRef<Set<string>>(new Set());

  const armoryPrimaryMapRef = useRef<Map<string, ArmoryWeapon>>(new Map());
  const armoryPartnerMapRef = useRef<Map<string, ArmoryWeapon>>(new Map());
  const armoryPartnerLoadedRef = useRef<boolean>(false);
  const armoryLocallyDeletedRef = useRef<Set<string>>(new Set());

  const ammoPrimaryMapRef = useRef<Map<string, AmmunitionStock>>(new Map());
  const ammoPartnerMapRef = useRef<Map<string, AmmunitionStock>>(new Map());
  const ammoPartnerLoadedRef = useRef<boolean>(false);

  const policeIdPrimaryMapRef = useRef<Map<string, PoliceDigitalIdRecord>>(new Map());
  const policeIdExternalMapRef = useRef<Map<string, PoliceDigitalIdRecord>>(new Map());

  // Fast Startup Hydration: Read unlimited-size IndexedDB cache instantly on mount
  useEffect(() => {
    let isMounted = true;
    (async () => {
      try {
        const [cachedRecords, cachedArmory, cachedAmmo, cachedPoliceIds, cachedPoliceConn, cachedBranding, cachedCreds] = await Promise.all([
          idbGet<FirearmRegistration[]>('firearms_records'),
          idbGet<ArmoryWeapon[]>('commission_armory'),
          idbGet<AmmunitionStock[]>('ammunition_stock'),
          idbGet<PoliceDigitalIdRecord[]>('police_digital_ids'),
          idbGet<PoliceIdFirebaseConfig>('police_id_connection'),
          idbGet<SystemBranding>('armory_branding_v2'),
          idbGet<SystemCredentials>('armory_auth_credentials_v2'),
        ]);

        if (isMounted) {
          if (cachedRecords && Array.isArray(cachedRecords) && cachedRecords.length > 0) {
            setRecords(cachedRecords.map(normalizeRecordIdPrefix));
          }
          if (cachedArmory && Array.isArray(cachedArmory) && cachedArmory.length > 0) {
            setArmoryWeapons(cachedArmory);
          }
          if (cachedAmmo && Array.isArray(cachedAmmo) && cachedAmmo.length > 0) {
            setAmmunitionStock(cachedAmmo);
          }
          if (cachedPoliceIds && Array.isArray(cachedPoliceIds) && cachedPoliceIds.length > 0) {
            setPoliceDigitalIds(cachedPoliceIds);
          }
          if (cachedPoliceConn && cachedPoliceConn.projectId) {
            setPoliceIdConnection(
              cachedPoliceConn.projectId === 'bg-police-id-system' &&
                (!cachedPoliceConn.collectionName || cachedPoliceConn.collectionName === 'police_digital_ids')
                ? { ...cachedPoliceConn, collectionName: 'ids' }
                : cachedPoliceConn
            );
          }
          if (cachedBranding && Object.keys(cachedBranding).length > 0) {
            setBranding((prev) => ({
              ...prev,
              ...cachedBranding,
              watermarkLogo: cachedBranding.watermarkLogo || prev.watermarkLogo || DEFAULT_POLICE_WATERMARK,
            }));
          }
          if (cachedCreds?.admin?.username && cachedCreds?.official) {
            setCredentials(cachedCreds);
          }
          setIsHydrated(true);
        }
      } catch (err) {
        console.warn('IndexedDB initial hydration notice:', err);
        if (isMounted) setIsHydrated(true);
      }
    })();

    return () => {
      isMounted = false;
    };
  }, []);

  // Helper to apply system_config snapshot (branding, logos, credentials, connection) cleanly
  const applySystemConfigSnapshot = (snapshot: {
    forEach: (cb: (docSnap: { id: string; data: () => Record<string, any> }) => void) => void;
    metadata?: { fromCache?: boolean };
  }) => {
    let mergedBranding: Partial<SystemBranding> = {};
    let hasArmoryBrandingDoc = false;
    let hasArmoryCredsDoc = false;

    const assetDocMap: Record<string, keyof SystemBranding> = {
      asset_policeLogo: 'policeLogo',
      asset_watermarkLogo: 'watermarkLogo',
      asset_bgrsFlag: 'bgrsFlag',
      asset_ethiopiaFlag: 'ethiopiaFlag',
      asset_officialStampSeal: 'officialStampSeal',
      asset_approverSig: 'defaultApproverSignature',
      asset_registrarSig: 'defaultRegistrarSignature',
    };

    snapshot.forEach((docSnap) => {
      if (docSnap.id === 'armory_branding') {
        hasArmoryBrandingDoc = true;
        const data = docSnap.data();
        if (data) {
          Object.assign(mergedBranding, data);
        }
      } else if (docSnap.id === 'armory_auth_credentials') {
        hasArmoryCredsDoc = true;
        const credData = docSnap.data();
        if (credData?.admin?.username && credData?.official) {
          setCredentials(credData as SystemCredentials);
          idbSet('armory_auth_credentials_v2', credData);
          try {
            localStorage.setItem(STORAGE_KEYS.CREDENTIALS, JSON.stringify(credData));
          } catch {}
        }
      } else if (docSnap.id === 'police_id_connection') {
        const rawConn = docSnap.data() as PoliceIdFirebaseConfig;
        if (rawConn && typeof rawConn.enabled === 'boolean') {
          const connData =
            rawConn.projectId === 'bg-police-id-system' &&
            (!rawConn.collectionName || rawConn.collectionName === 'police_digital_ids')
              ? { ...rawConn, collectionName: 'ids' }
              : rawConn;
          setPoliceIdConnection(connData);
          idbSet('police_id_connection', connData);
          try {
            localStorage.setItem(STORAGE_KEYS.POLICE_ID_CONN, JSON.stringify(connData));
          } catch {}
        }
      }
    });

    // Apply asset_* overrides AFTER armory_branding so large split assets always win
    snapshot.forEach((docSnap) => {
      if (docSnap.id in assetDocMap) {
        const fieldKey = assetDocMap[docSnap.id];
        const val = docSnap.data()?.value;
        if (val && typeof val === 'string') {
          (mergedBranding as any)[fieldKey] = val;
        }
      }
    });

    if (Object.keys(mergedBranding).length > 0) {
      setBranding((prev) => {
        const updated = {
          ...prev,
          ...mergedBranding,
          watermarkLogo: mergedBranding.watermarkLogo || prev.watermarkLogo || DEFAULT_POLICE_WATERMARK,
        };
        idbSet('armory_branding_v2', updated);
        try {
          localStorage.setItem(STORAGE_KEYS.BRANDING, JSON.stringify(updated));
        } catch {}
        return updated;
      });
    }

    if (db && !snapshot.metadata?.fromCache) {
      if (!hasArmoryBrandingDoc) {
        setDoc(doc(db, 'system_config', 'armory_branding'), {
          commissionNameAm: DEFAULT_BRANDING.commissionNameAm,
          commissionNameEn: DEFAULT_BRANDING.commissionNameEn,
          processNameAm: DEFAULT_BRANDING.processNameAm,
          processNameEn: DEFAULT_BRANDING.processNameEn,
          contactPhone: DEFAULT_BRANDING.contactPhone,
        }).catch((e) => {
          console.warn('Initial armory branding cloud seed notice:', e);
        });
      }

      if (!hasArmoryCredsDoc) {
        setDoc(doc(db, 'system_config', 'armory_auth_credentials'), DEFAULT_CREDENTIALS).catch((e) => {
          console.warn('Initial armory auth credentials cloud seed notice:', e);
        });
      }
    }
  };

  // Firestore Real-Time Listener for Armory System Branding & Isolated Armory Credentials
  useEffect(() => {
    if (!db) return;
    let unsubscribeBranding: (() => void) | null = null;
    try {
      const configCol = collection(db, 'system_config');
      unsubscribeBranding = onSnapshot(
        configCol,
        (snapshot) => {
          applySystemConfigSnapshot(snapshot);
        },
        (error) => {
          console.warn('Branding cloud sync notice (using cached defaults):', error);
        }
      );

      // Force an immediate server fetch so a newly switched computer never stays on stale cache
      getDocsFromServer(configCol)
        .then((serverSnap) => {
          if (!serverSnap.empty) {
            applySystemConfigSnapshot(serverSnap);
          }
        })
        .catch(() => {});
    } catch (err) {
      console.warn('Branding listener error:', err);
    }

    return () => {
      if (unsubscribeBranding) unsubscribeBranding();
    };
  }, []);

  // Helpers for Cross-System Bidirectional Sync (Last-Write-Wins by updatedAt)
  const getRecordTimestampMs = (rec?: { updatedAt?: string; createdAt?: string } | null): number => {
    if (!rec) return 0;
    const ts = rec.updatedAt || rec.createdAt;
    const ms = ts ? new Date(ts).getTime() : 0;
    return Number.isFinite(ms) ? ms : 0;
  };

  const syncMergedRecordsToState = () => {
    const mergedMap = new Map<string, FirearmRegistration>();
    primaryMapRef.current.forEach((rec, id) => {
      if (!locallyDeletedIdsRef.current.has(id) && !partnerDeletedIdsRef.current.has(id)) {
        mergedMap.set(id, normalizeRecordIdPrefix(rec));
      }
    });
    partnerMapRef.current.forEach((rec, id) => {
      if (locallyDeletedIdsRef.current.has(id) || partnerDeletedIdsRef.current.has(id)) return;
      const existing = mergedMap.get(id);
      if (!existing || getRecordTimestampMs(rec) > getRecordTimestampMs(existing)) {
        mergedMap.set(id, normalizeRecordIdPrefix(rec));
      }
    });

    const mergedList = Array.from(mergedMap.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    if (mergedList.length > 0) {
      setRecords(mergedList);
      idbSet('firearms_records', mergedList);
      try {
        localStorage.setItem(STORAGE_KEYS.RECORDS, JSON.stringify(mergedList));
      } catch {}
    }
  };

  const writeRecordToBothDatabases = (
    id: string,
    payload: Partial<FirearmRegistration> | Record<string, any>,
    fullRecord?: FirearmRegistration
  ) => {
    locallyDeletedIdsRef.current.delete(id);
    partnerDeletedIdsRef.current.delete(id);
    if (fullRecord) {
      const normalized = normalizeRecordIdPrefix(fullRecord);
      primaryMapRef.current.set(id, normalized);
      partnerMapRef.current.set(id, normalized);
    }

    const sanitizedPayload = sanitizeForFirestore(fullRecord || payload) as Record<string, any>;

    if (db) {
      try {
        setDoc(doc(db, 'firearms_records', id), sanitizedPayload, { merge: true })
          .then(() => setFirestoreStatus('synced'))
          .catch((e) => {
            console.warn('Primary Firestore write notice (local state maintained):', e);
            setFirestoreStatus('offline');
          });
      } catch (e) {
        console.warn('Primary Firestore write notice:', e);
      }
    }

    if (partnerDb) {
      try {
        setDoc(doc(partnerDb, 'firearms_records', id), sanitizedPayload, { merge: true }).catch((e) => {
          console.warn('Partner Firestore sync write notice:', e);
        });
      } catch (e) {
        console.warn('Partner Firestore sync write notice:', e);
      }
    }
  };

  // Firestore Real-Time Listeners for Firearms Records (Primary + Cross-System Partner Sync)
  useEffect(() => {
    let unsubscribePrimary: (() => void) | null = null;
    let unsubscribePartner: (() => void) | null = null;
    const partnerClient = partnerDb;

    if (db) {
      try {
        const recordsCol = collection(db, 'firearms_records');
        unsubscribePrimary = onSnapshot(
          recordsCol,
          async (snapshot) => {
            if (!snapshot.empty) {
              const nextPrimaryMap = new Map<string, FirearmRegistration>();
              snapshot.forEach((docSnap) => {
                const rawRec = docSnap.data() as FirearmRegistration;
                const normRec = normalizeRecordIdPrefix(rawRec);
                if (normRec.idCardNumber !== rawRec.idCardNumber) {
                  setDoc(doc(db, 'firearms_records', normRec.id), { idCardNumber: normRec.idCardNumber }, { merge: true }).catch(() => {});
                }
                nextPrimaryMap.set(normRec.id, normRec);
              });

              primaryMapRef.current = nextPrimaryMap;
              syncMergedRecordsToState();
              setFirestoreStatus('synced');

              // Push newer or missing records from Primary -> Partner
              if (partnerClient && partnerInitialLoadedRef.current) {
                nextPrimaryMap.forEach((rec, id) => {
                  if (partnerDeletedIdsRef.current.has(id) || locallyDeletedIdsRef.current.has(id)) return;
                  const partnerRec = partnerMapRef.current.get(id);
                  if (!partnerRec || getRecordTimestampMs(rec) > getRecordTimestampMs(partnerRec)) {
                    partnerMapRef.current.set(id, rec);
                    setDoc(doc(partnerClient, 'firearms_records', id), sanitizeForFirestore(rec) as Record<string, any>, { merge: true }).catch((e) => {
                      console.warn('Primary->Partner sync warning:', e);
                    });
                  }
                });
              }
            } else {
              // Never seed from a cold local cache snapshot before server responds
              if (snapshot.metadata.fromCache) return;

              // Primary is empty: check Partner DB first so existing partner records sync in without seed collisions
              const partnerSnap = partnerClient
                ? await getDocs(collection(partnerClient, 'firearms_records')).catch(() => null)
                : null;

              if (partnerSnap && !partnerSnap.empty) {
                partnerSnap.forEach((docSnap) => {
                  const rec = normalizeRecordIdPrefix(docSnap.data() as FirearmRegistration);
                  primaryMapRef.current.set(rec.id, rec);
                  setDoc(doc(db, 'firearms_records', rec.id), sanitizeForFirestore(rec) as Record<string, any>, { merge: true }).catch(() => {});
                });
                syncMergedRecordsToState();
              } else {
                const localCached = await idbGet<FirearmRegistration[]>('firearms_records');
                if (localCached && localCached.length > 0) {
                  for (const rec of localCached) {
                    try {
                      await setDoc(doc(db, 'firearms_records', rec.id), sanitizeForFirestore(rec) as Record<string, any>);
                    } catch (e) {
                      console.warn('Local-to-cloud sync warning:', e);
                    }
                  }
                } else {
                  INITIAL_SEED_RECORDS.forEach(async (seedRec) => {
                    try {
                      await setDoc(doc(db, 'firearms_records', seedRec.id), sanitizeForFirestore(seedRec) as Record<string, any>);
                    } catch (err) {
                      console.warn('Seed write warning', err);
                    }
                  });
                }
              }
              setFirestoreStatus('synced');
            }
          },
          (error) => {
            console.warn('Primary Firestore subscription notice (offline fallback active):', error);
            setFirestoreStatus('offline');
          }
        );
      } catch (e) {
        console.warn('Primary Firestore connection notice:', e);
        setFirestoreStatus('offline');
      }
    } else {
      setFirestoreStatus('offline');
    }

    if (partnerClient) {
      try {
        const partnerCol = collection(partnerClient, 'firearms_records');
        unsubscribePartner = onSnapshot(
          partnerCol,
          (snapshot) => {
            if (partnerInitialLoadedRef.current) {
              snapshot.docChanges().forEach((change) => {
                if (change.type === 'removed') {
                  const removedId = change.doc.id;
                  partnerDeletedIdsRef.current.add(removedId);
                  partnerMapRef.current.delete(removedId);
                  primaryMapRef.current.delete(removedId);
                  if (db) {
                    deleteDoc(doc(db, 'firearms_records', removedId)).catch(() => {});
                  }
                }
              });
            }

            const nextPartnerMap = new Map<string, FirearmRegistration>();
            snapshot.forEach((docSnap) => {
              const rawRec = docSnap.data() as FirearmRegistration;
              const normRec = normalizeRecordIdPrefix(rawRec);
              nextPartnerMap.set(normRec.id, normRec);
            });
            partnerMapRef.current = nextPartnerMap;

            // Pull newer or missing records from Partner -> Primary
            nextPartnerMap.forEach((rec, id) => {
              if (locallyDeletedIdsRef.current.has(id) || partnerDeletedIdsRef.current.has(id)) return;
              const primaryRec = primaryMapRef.current.get(id);
              if (!primaryRec || getRecordTimestampMs(rec) > getRecordTimestampMs(primaryRec)) {
                primaryMapRef.current.set(id, rec);
                if (db) {
                  setDoc(doc(db, 'firearms_records', id), sanitizeForFirestore(rec) as Record<string, any>, { merge: true }).catch((e) => {
                    console.warn('Partner->Primary sync warning:', e);
                  });
                }
              }
            });

            // Push any Primary records missing or newer in Partner -> Partner
            primaryMapRef.current.forEach((pRec, id) => {
              if (locallyDeletedIdsRef.current.has(id) || partnerDeletedIdsRef.current.has(id)) return;
              const partnerRec = nextPartnerMap.get(id);
              if (!partnerRec || getRecordTimestampMs(pRec) > getRecordTimestampMs(partnerRec)) {
                partnerMapRef.current.set(id, pRec);
                setDoc(doc(partnerClient, 'firearms_records', id), sanitizeForFirestore(pRec) as Record<string, any>, { merge: true }).catch((e) => {
                  console.warn('Primary->Partner reconcile warning:', e);
                });
              }
            });

            partnerInitialLoadedRef.current = true;
            setPartnerSyncStatus('synced');
            syncMergedRecordsToState();
          },
          (error) => {
            console.warn('Partner Firestore sync notice:', error);
            setPartnerSyncStatus('offline');
          }
        );
      } catch (e) {
        console.warn('Partner Firestore connection notice:', e);
        setPartnerSyncStatus('offline');
      }
    }

    return () => {
      if (unsubscribePrimary) unsubscribePrimary();
      if (unsubscribePartner) unsubscribePartner();
    };
  }, []);

  // Sync Commission Armory Weapons & Ammunition Stock (Primary + Partner Bidirectional)
  const syncMergedArmoryToState = () => {
    const mergedMap = new Map<string, ArmoryWeapon>();
    armoryPrimaryMapRef.current.forEach((w, id) => {
      if (!armoryLocallyDeletedRef.current.has(id)) mergedMap.set(id, w);
    });
    armoryPartnerMapRef.current.forEach((w, id) => {
      if (armoryLocallyDeletedRef.current.has(id)) return;
      const existing = mergedMap.get(id);
      if (!existing || getRecordTimestampMs(w) > getRecordTimestampMs(existing)) {
        mergedMap.set(id, w);
      }
    });
    const list = Array.from(mergedMap.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    if (list.length > 0) {
      setArmoryWeapons(list);
      idbSet('commission_armory', list);
      try {
        localStorage.setItem(STORAGE_KEYS.ARMORY, JSON.stringify(list));
      } catch {}
    }
  };

  const syncMergedAmmoToState = () => {
    const mergedMap = new Map<string, AmmunitionStock>();
    ammoPrimaryMapRef.current.forEach((a, id) => mergedMap.set(id, a));
    ammoPartnerMapRef.current.forEach((a, id) => {
      const existing = mergedMap.get(id);
      const aTs = new Date(a.updatedAt || 0).getTime() || 0;
      const eTs = existing ? new Date(existing.updatedAt || 0).getTime() || 0 : 0;
      if (!existing || aTs > eTs) {
        mergedMap.set(id, a);
      }
    });
    const list = Array.from(mergedMap.values());
    if (list.length > 0) {
      setAmmunitionStock(list);
      idbSet('ammunition_stock', list);
      try {
        localStorage.setItem(STORAGE_KEYS.AMMO, JSON.stringify(list));
      } catch {}
    }
  };

  const writeArmoryToBothDatabases = (id: string, weapon: ArmoryWeapon) => {
    armoryLocallyDeletedRef.current.delete(id);
    armoryPrimaryMapRef.current.set(id, weapon);
    armoryPartnerMapRef.current.set(id, weapon);
    const payload = sanitizeForFirestore(weapon) as Record<string, any>;
    if (db) {
      setDoc(doc(db, 'commission_armory', id), payload, { merge: true })
        .then(() => setFirestoreStatus('synced'))
        .catch((e) => {
          console.warn('Primary armory write warning:', e);
          setFirestoreStatus('offline');
        });
    }
    if (partnerDb) {
      setDoc(doc(partnerDb, 'commission_armory', id), payload, { merge: true }).catch((e) =>
        console.warn('Partner armory sync warning:', e)
      );
    }
  };

  const writeAmmoToBothDatabases = (id: string, stock: AmmunitionStock) => {
    ammoPrimaryMapRef.current.set(id, stock);
    ammoPartnerMapRef.current.set(id, stock);
    const payload = sanitizeForFirestore(stock) as Record<string, any>;
    if (db) {
      setDoc(doc(db, 'ammunition_stock', id), payload, { merge: true })
        .then(() => setFirestoreStatus('synced'))
        .catch((e) => {
          console.warn('Primary ammo write warning:', e);
          setFirestoreStatus('offline');
        });
    }
    if (partnerDb) {
      setDoc(doc(partnerDb, 'ammunition_stock', id), payload, { merge: true }).catch((e) =>
        console.warn('Partner ammo sync warning:', e)
      );
    }
  };

  useEffect(() => {
    let unsubArmPrimary: (() => void) | null = null;
    let unsubArmPartner: (() => void) | null = null;
    let unsubAmmoPrimary: (() => void) | null = null;
    let unsubAmmoPartner: (() => void) | null = null;
    const partnerClient = partnerDb;

    if (db) {
      try {
        unsubArmPrimary = onSnapshot(
          collection(db, 'commission_armory'),
          async (snapshot) => {
            if (!snapshot.empty) {
              const nextMap = new Map<string, ArmoryWeapon>();
              snapshot.forEach((d) => {
                const w = d.data() as ArmoryWeapon;
                nextMap.set(w.id, w);
              });
              armoryPrimaryMapRef.current = nextMap;
              syncMergedArmoryToState();
              if (partnerClient && armoryPartnerLoadedRef.current) {
                nextMap.forEach((w, id) => {
                  const pt = armoryPartnerMapRef.current.get(id);
                  if (!pt || getRecordTimestampMs(w) > getRecordTimestampMs(pt)) {
                    armoryPartnerMapRef.current.set(id, w);
                    setDoc(doc(partnerClient, 'commission_armory', id), sanitizeForFirestore(w) as Record<string, any>, { merge: true }).catch(() => {});
                  }
                });
              }
            } else {
              if (snapshot.metadata.fromCache) return;
              const pSnap = partnerClient ? await getDocs(collection(partnerClient, 'commission_armory')).catch(() => null) : null;
              if (pSnap && !pSnap.empty) {
                pSnap.forEach((d) => {
                  const w = d.data() as ArmoryWeapon;
                  armoryPrimaryMapRef.current.set(w.id, w);
                  setDoc(doc(db, 'commission_armory', w.id), sanitizeForFirestore(w) as Record<string, any>, { merge: true }).catch(() => {});
                });
                syncMergedArmoryToState();
              } else {
                INITIAL_SEED_ARMORY.forEach((w) => {
                  armoryPrimaryMapRef.current.set(w.id, w);
                  setDoc(doc(db, 'commission_armory', w.id), sanitizeForFirestore(w) as Record<string, any>).catch(() => {});
                });
              }
            }
          },
          () => {}
        );

        unsubAmmoPrimary = onSnapshot(
          collection(db, 'ammunition_stock'),
          async (snapshot) => {
            if (!snapshot.empty) {
              const nextMap = new Map<string, AmmunitionStock>();
              snapshot.forEach((d) => {
                const a = d.data() as AmmunitionStock;
                nextMap.set(a.id, a);
              });
              ammoPrimaryMapRef.current = nextMap;
              syncMergedAmmoToState();
            } else {
              if (snapshot.metadata.fromCache) return;
              const pSnap = partnerClient ? await getDocs(collection(partnerClient, 'ammunition_stock')).catch(() => null) : null;
              if (pSnap && !pSnap.empty) {
                pSnap.forEach((d) => {
                  const a = d.data() as AmmunitionStock;
                  ammoPrimaryMapRef.current.set(a.id, a);
                  setDoc(doc(db, 'ammunition_stock', a.id), sanitizeForFirestore(a) as Record<string, any>, { merge: true }).catch(() => {});
                });
                syncMergedAmmoToState();
              } else {
                INITIAL_SEED_AMMO.forEach((a) => {
                  ammoPrimaryMapRef.current.set(a.id, a);
                  setDoc(doc(db, 'ammunition_stock', a.id), sanitizeForFirestore(a) as Record<string, any>).catch(() => {});
                });
              }
            }
          },
          () => {}
        );

        // Fetch authoritative server state on startup so another computer sees latest work & reports immediately
        getDocsFromServer(collection(db, 'commission_armory'))
          .then((srvSnap) => {
            if (!srvSnap.empty) {
              const nextMap = new Map<string, ArmoryWeapon>();
              srvSnap.forEach((d) => {
                const w = d.data() as ArmoryWeapon;
                nextMap.set(w.id, w);
              });
              armoryPrimaryMapRef.current = nextMap;
              syncMergedArmoryToState();
            }
          })
          .catch(() => {});

        getDocsFromServer(collection(db, 'ammunition_stock'))
          .then((srvSnap) => {
            if (!srvSnap.empty) {
              const nextMap = new Map<string, AmmunitionStock>();
              srvSnap.forEach((d) => {
                const a = d.data() as AmmunitionStock;
                nextMap.set(a.id, a);
              });
              ammoPrimaryMapRef.current = nextMap;
              syncMergedAmmoToState();
            }
          })
          .catch(() => {});
      } catch {}
    }

    if (partnerClient) {
      try {
        unsubArmPartner = onSnapshot(
          collection(partnerClient, 'commission_armory'),
          (snapshot) => {
            const nextMap = new Map<string, ArmoryWeapon>();
            snapshot.forEach((d) => {
              const w = d.data() as ArmoryWeapon;
              nextMap.set(w.id, w);
            });
            armoryPartnerMapRef.current = nextMap;
            nextMap.forEach((w, id) => {
              if (armoryLocallyDeletedRef.current.has(id)) return;
              const pW = armoryPrimaryMapRef.current.get(id);
              if (!pW || getRecordTimestampMs(w) > getRecordTimestampMs(pW)) {
                armoryPrimaryMapRef.current.set(id, w);
                if (db) {
                  setDoc(doc(db, 'commission_armory', id), sanitizeForFirestore(w) as Record<string, any>, { merge: true }).catch(() => {});
                }
              }
            });
            armoryPrimaryMapRef.current.forEach((pW, id) => {
              const ptW = nextMap.get(id);
              if (!ptW || getRecordTimestampMs(pW) > getRecordTimestampMs(ptW)) {
                armoryPartnerMapRef.current.set(id, pW);
                setDoc(doc(partnerClient, 'commission_armory', id), sanitizeForFirestore(pW) as Record<string, any>, { merge: true }).catch(() => {});
              }
            });
            armoryPartnerLoadedRef.current = true;
            syncMergedArmoryToState();
          },
          () => {}
        );

        unsubAmmoPartner = onSnapshot(
          collection(partnerClient, 'ammunition_stock'),
          (snapshot) => {
            const nextMap = new Map<string, AmmunitionStock>();
            snapshot.forEach((d) => {
              const a = d.data() as AmmunitionStock;
              nextMap.set(a.id, a);
            });
            ammoPartnerMapRef.current = nextMap;
            nextMap.forEach((a, id) => {
              const pA = ammoPrimaryMapRef.current.get(id);
              const aTs = new Date(a.updatedAt || 0).getTime() || 0;
              const pTs = pA ? new Date(pA.updatedAt || 0).getTime() || 0 : 0;
              if (!pA || aTs > pTs) {
                ammoPrimaryMapRef.current.set(id, a);
                if (db) {
                  setDoc(doc(db, 'ammunition_stock', id), sanitizeForFirestore(a) as Record<string, any>, { merge: true }).catch(() => {});
                }
              }
            });
            ammoPartnerLoadedRef.current = true;
            syncMergedAmmoToState();
          },
          () => {}
        );
      } catch {}
    }

    return () => {
      if (unsubArmPrimary) unsubArmPrimary();
      if (unsubArmPartner) unsubArmPartner();
      if (unsubAmmoPrimary) unsubAmmoPrimary();
      if (unsubAmmoPartner) unsubAmmoPartner();
    };
  }, []);

  // Police Digital ID Sync (Primary Firestore + External bg-police-id-system Firebase DB)
  const syncMergedPoliceIdsToState = () => {
    const mergedMap = new Map<string, PoliceDigitalIdRecord>();
    policeIdPrimaryMapRef.current.forEach((rec, key) => mergedMap.set(key, rec));
    policeIdExternalMapRef.current.forEach((rec, key) => {
      const existing = mergedMap.get(key);
      const rTs = new Date(rec.updatedAt || 0).getTime() || 0;
      const eTs = existing ? new Date(existing.updatedAt || 0).getTime() || 0 : 0;
      if (!existing || rTs >= eTs || rec.fullName) {
        mergedMap.set(key, rec);
      }
    });
    const list = Array.from(mergedMap.values()).sort((a, b) =>
      (a.digitalIdNumber || '').localeCompare(b.digitalIdNumber || '')
    );
    if (list.length > 0) {
      setPoliceDigitalIds(list);
      idbSet('police_digital_ids', list);
      try {
        localStorage.setItem(STORAGE_KEYS.POLICE_IDS, JSON.stringify(list));
      } catch {}
    }
  };

  const normalizeRawPoliceIdDoc = (docId: string, raw: Record<string, any>): PoliceDigitalIdRecord => {
    const digitalIdNumber = String(
      raw.id_number ||
        raw.digitalIdNumber ||
        raw.policeIdNumber ||
        raw.policeDigitalIdNumber ||
        raw.idNumber ||
        raw.badge_number ||
        raw.badgeNumber ||
        raw.badgeId ||
        raw.memberId ||
        raw.officerId ||
        docId
    ).trim();

    const expiryDate = String(
      raw.expiryDate || raw.expiry_date || raw.expiresAt || raw.expireDate || raw.validUntil || raw.validTo || ''
    ).trim();

    const parsedExp = expiryDate ? new Date(expiryDate) : null;
    const isPast = Boolean(parsedExp && !isNaN(parsedExp.getTime()) && parsedExp < new Date());
    const rawStatus = String(raw.status || raw.cardStatus || raw.state || '').trim().toUpperCase();

    const status: 'ACTIVE' | 'EXPIRED' | 'SUSPENDED' =
      raw.deleted === true ||
      rawStatus === 'SUSPENDED' ||
      rawStatus === 'REVOKED' ||
      rawStatus === 'INACTIVE' ||
      rawStatus === 'REJECTED' ||
      rawStatus === 'PENDING' ||
      rawStatus === 'NEEDS_CORRECTION' ||
      rawStatus === 'ታግዷል'
        ? 'SUSPENDED'
        : rawStatus === 'EXPIRED' || rawStatus === 'ያለፈበት' || isPast
        ? 'EXPIRED'
        : 'ACTIVE';

    const rawIssueDate =
      raw.issueDate ||
      raw.issue_date ||
      raw.issuedAt ||
      raw.approved_at ||
      raw.created_at ||
      '';
    const issueDate = rawIssueDate ? String(rawIssueDate).split('T')[0] : '2025-01-01';

    return {
      id: String(raw.id || docId),
      digitalIdNumber,
      fullName: String(
        raw.full_name_am ||
          raw.fullName ||
          raw.full_name ||
          raw.full_name_en ||
          raw.amharicName ||
          raw.nameAm ||
          raw.name ||
          ''
      ).trim(),
      rank: String(raw.rank_am || raw.rank || raw.rank_en || raw.title || raw.position || 'የፖሊስ አባል').trim(),
      department: String(
        raw.responsibility_am ||
          raw.department ||
          raw.responsibility_en ||
          raw.division ||
          raw.unit ||
          raw.station ||
          'የቤ/ጉ/ክ ፖሊስ ኮሚሽን'
      ).trim(),
      zone: String(raw.zone || 'አሶሳ ዞን'),
      woreda: String(raw.woreda || 'አሶሳ ከተማ'),
      kebele: raw.kebele ? String(raw.kebele) : undefined,
      phoneNumber: String(raw.phone || raw.phoneNumber || raw.mobile || raw.tel || '').trim(),
      bloodGroup:
        raw.blood_type || raw.bloodGroup || raw.bloodType
          ? String(raw.blood_type || raw.bloodGroup || raw.bloodType).trim()
          : undefined,
      photoUrl: String(raw.photo_url || raw.photoUrl || raw.photo || raw.avatar || raw.imageUrl || DEFAULT_SAMPLE_PHOTO),
      frontCardImageUrl:
        raw.frontCardImageUrl || raw.frontIdImageUrl || raw.frontImage || raw.frontPhoto || undefined,
      backCardImageUrl:
        raw.backCardImageUrl || raw.backIdImageUrl || raw.backImage || raw.backPhoto || undefined,
      signatureUrl: raw.commissioner_signature || raw.signatureUrl || raw.signature || undefined,
      issueDate,
      expiryDate,
      status,
      lastRenewedAt: raw.lastRenewedAt ? String(raw.lastRenewedAt) : undefined,
      updatedAt: String(raw.updatedAt || raw.approved_at || raw.created_at || new Date().toISOString()),
    };
  };

  useEffect(() => {
    let unsubPrimaryPolice: (() => void) | null = null;
    let unsubExternalAuth: (() => void) | null = null;
    const unsubExternalList: Array<() => void> = [];
    let cancelled = false;

    if (db) {
      try {
        unsubPrimaryPolice = onSnapshot(
          collection(db, 'police_digital_ids'),
          (snap) => {
            if (snap.empty) {
              if (snap.metadata.fromCache) return;
              INITIAL_SEED_POLICE_IDS.forEach((item) => {
                policeIdPrimaryMapRef.current.set(item.digitalIdNumber.toLowerCase(), item);
                setDoc(doc(db, 'police_digital_ids', item.id), sanitizeForFirestore(item) as Record<string, any>).catch(() => {});
              });
            } else {
              const nextMap = new Map<string, PoliceDigitalIdRecord>();
              snap.forEach((d) => {
                const raw = d.data();
                if (raw?.deleted === true) return;
                const rec = normalizeRawPoliceIdDoc(d.id, raw);
                nextMap.set(rec.digitalIdNumber.toLowerCase(), rec);
              });
              policeIdPrimaryMapRef.current = nextMap;
              syncMergedPoliceIdsToState();
            }
          },
          () => {}
        );
      } catch {}
    }

    (async () => {
      if (policeIdConnection.enabled && policeIdConnection.apiKey && policeIdConnection.projectId) {
        setPoliceIdSyncStatus('syncing');
        setPoliceIdError(null);
        const extDb = await initPoliceIdFirebaseClient(policeIdConnection);
        if (cancelled) return;
        const extAuth = getPoliceIdAuth();
        if (extAuth) {
          if (!extAuth.currentUser) {
            await ensurePoliceIdSignedIn();
          }
          const initialEmail =
            extAuth.currentUser && !extAuth.currentUser.isAnonymous
              ? extAuth.currentUser.email || null
              : null;
          setPoliceIdAuthEmail(initialEmail);
          unsubExternalAuth = onAuthStateChanged(extAuth, (fbUser) => {
            setPoliceIdAuthEmail(fbUser && !fbUser.isAnonymous ? fbUser.email || null : null);
          });
        }
        if (extDb) {
          const isBgPoliceId = policeIdConnection.projectId === 'bg-police-id-system';
          const primaryCol = policeIdConnection.collectionName?.trim() || 'ids';
          const candidateCols = Array.from(
            new Set(
              isBgPoliceId
                ? ['ids', primaryCol]
                : [
                    primaryCol,
                    'ids',
                    'police_digital_ids',
                    'digital_ids',
                    'police_members',
                    'officers',
                    'members',
                    'employees',
                  ]
            )
          );
          const isNamedExtStaff = Boolean(extAuth?.currentUser && !extAuth.currentUser.isAnonymous);

          if (!isNamedExtStaff && isBgPoliceId) {
            // Anonymous QR/Armory verification mode: bg-police-id-system strictly caps list queries to limit(1).
            // Probe a single limit(1) read rather than attempting an unbounded collection listener.
            try {
              await getDocs(query(collection(extDb, primaryCol), limit(1)));
              if (!cancelled) {
                setPoliceIdSyncStatus('synced');
                setPoliceIdError(null);
              }
            } catch (err: any) {
              if (!cancelled) {
                if (err?.code === 'permission-denied') {
                  setPoliceIdError(
                    `ከውጪው የፖሊስ ዲጂታል መታወቂያ ዳታቤዝ (${policeIdConnection.projectId}/${primaryCol}) ማንበብ ተከልክሏል (permission-denied)፡፡`
                  );
                }
                setPoliceIdSyncStatus('offline');
              }
            }
          } else {
            const perColMaps = new Map<string, Map<string, PoliceDigitalIdRecord>>();
            let anySuccess = false;
            let lastErrCode: string | null = null;

            const rebuildExternalMap = () => {
              const combined = new Map<string, PoliceDigitalIdRecord>();
              perColMaps.forEach((m) => m.forEach((v, k) => combined.set(k, v)));
              policeIdExternalMapRef.current = combined;
              setPoliceIdSyncStatus('synced');
              setPoliceIdError(null);
              syncMergedPoliceIdsToState();
            };

            candidateCols.forEach((colName) => {
              try {
                const unsub = onSnapshot(
                  collection(extDb, colName),
                  (snap) => {
                    anySuccess = true;
                    const colMap = new Map<string, PoliceDigitalIdRecord>();
                    snap.forEach((d) => {
                      const raw = d.data();
                      if (raw?.deleted === true) return;
                      const rec = normalizeRawPoliceIdDoc(d.id, raw);
                      if (rec.digitalIdNumber && rec.fullName) {
                        colMap.set(rec.digitalIdNumber.toLowerCase(), rec);
                      }
                    });
                    perColMaps.set(colName, colMap);
                    rebuildExternalMap();
                  },
                  async (err: any) => {
                    lastErrCode = err?.code || err?.message || 'unknown';
                    if (!anySuccess && colName === primaryCol) {
                      if (lastErrCode === 'permission-denied') {
                        // Fallback check: can we perform limit(1) lookup even if full collection list is restricted?
                        try {
                          await getDocs(query(collection(extDb, primaryCol), limit(1)));
                          if (!cancelled) {
                            setPoliceIdSyncStatus('synced');
                            setPoliceIdError(null);
                          }
                          return;
                        } catch {}
                        if (!cancelled) {
                          setPoliceIdError(
                            `ከውጪው የፖሊስ ዲጂታል መታወቂያ ዳታቤዝ (${policeIdConnection.projectId}/${colName}) ማንበብ ተከልክሏል (permission-denied)፡፡`
                          );
                        }
                      }
                      if (!cancelled) setPoliceIdSyncStatus('offline');
                    }
                  }
                );
                unsubExternalList.push(unsub);
              } catch {}
            });
          }
        } else {
          setPoliceIdSyncStatus('offline');
        }
      } else {
        setPoliceIdSyncStatus('internal');
      }
    })();

    return () => {
      cancelled = true;
      if (unsubPrimaryPolice) unsubPrimaryPolice();
      if (unsubExternalAuth) unsubExternalAuth();
      unsubExternalList.forEach((u) => u());
    };
  }, [
    policeIdConnection.enabled,
    policeIdConnection.apiKey,
    policeIdConnection.projectId,
    policeIdConnection.collectionName,
    policeIdAuthRevision,
  ]);

  // Auto-sync Police Digital ID Renewals / Expirations onto linked Firearm Permits & Armory Weapons
  useEffect(() => {
    if (!isHydrated || policeDigitalIds.length === 0 || records.length === 0) return;

    const nowIso = new Date().toISOString();
    const recordUpdates: Array<{ id: string; updates: Partial<FirearmRegistration>; full: FirearmRegistration }> = [];

    for (const rec of records) {
      const isPoliceLinked = Boolean(
        rec.expiryLinkedToPoliceId || rec.recipientCategory === 'POLICE_MEMBER' || rec.policeDigitalIdNumber
      );
      if (!isPoliceLinked) continue;

      const lookupKey = (rec.policeDigitalIdNumber || rec.nationalIdNumber || '').trim().toLowerCase();
      if (!lookupKey) continue;

      const liveId = policeDigitalIds.find(
        (p) => (p.digitalIdNumber || '').trim().toLowerCase() === lookupKey
      );
      if (!liveId) continue;

      const needsSync =
        rec.expiryDate !== liveId.expiryDate ||
        rec.policeIdExpiryDate !== liveId.expiryDate ||
        rec.policeIdStatus !== liveId.status ||
        !rec.expiryLinkedToPoliceId;

      if (needsSync) {
        const updates: Partial<FirearmRegistration> = {
          expiryDate: liveId.expiryDate,
          policeDigitalIdNumber: liveId.digitalIdNumber,
          policeIdIssueDate: liveId.issueDate,
          policeIdExpiryDate: liveId.expiryDate,
          policeIdStatus: liveId.status,
          expiryLinkedToPoliceId: true,
          warningNoticeSent: liveId.status === 'ACTIVE' ? false : rec.warningNoticeSent,
          updatedAt: nowIso,
        };
        recordUpdates.push({ id: rec.id, updates, full: { ...rec, ...updates } });
      }
    }

    if (recordUpdates.length > 0) {
      const mapById = new Map(recordUpdates.map((u) => [u.id, u.full]));
      setRecords((prev) => prev.map((r) => mapById.get(r.id) || r));
      recordUpdates.forEach(({ id, updates, full }) => {
        writeRecordToBothDatabases(id, updates, full);
      });
    }

    // Also keep ArmoryWeapon policeIdExpiryDate/Status updated
    const armoryUpdates: ArmoryWeapon[] = [];
    for (const w of armoryWeapons) {
      if (!w.policeDigitalIdNumber) continue;
      const liveId = policeDigitalIds.find(
        (p) => (p.digitalIdNumber || '').trim().toLowerCase() === w.policeDigitalIdNumber!.trim().toLowerCase()
      );
      if (!liveId) continue;
      if (w.policeIdExpiryDate !== liveId.expiryDate || w.policeIdStatus !== liveId.status) {
        armoryUpdates.push({
          ...w,
          policeIdExpiryDate: liveId.expiryDate,
          policeIdStatus: liveId.status,
          updatedAt: nowIso,
        });
      }
    }
    if (armoryUpdates.length > 0) {
      const wMap = new Map(armoryUpdates.map((w) => [w.id, w]));
      setArmoryWeapons((prev) => prev.map((w) => wMap.get(w.id) || w));
      armoryUpdates.forEach((w) => writeArmoryToBothDatabases(w.id, w));
    }
  }, [policeDigitalIds, records, armoryWeapons, isHydrated]);

  useEffect(() => {
    if (!isHydrated) return;
    idbSet('police_digital_ids', policeDigitalIds);
    try {
      localStorage.setItem(STORAGE_KEYS.POLICE_IDS, JSON.stringify(policeDigitalIds));
    } catch {}
  }, [policeDigitalIds, isHydrated]);

  // Save armory and ammo locally after hydration
  useEffect(() => {
    if (!isHydrated) return;
    idbSet('commission_armory', armoryWeapons);
    try {
      localStorage.setItem(STORAGE_KEYS.ARMORY, JSON.stringify(armoryWeapons));
    } catch {}
  }, [armoryWeapons, isHydrated]);

  useEffect(() => {
    if (!isHydrated) return;
    idbSet('ammunition_stock', ammunitionStock);
    try {
      localStorage.setItem(STORAGE_KEYS.AMMO, JSON.stringify(ammunitionStock));
    } catch {}
  }, [ammunitionStock, isHydrated]);

  // Save records locally as instant fallback (ONLY AFTER HYDRATION)
  useEffect(() => {
    if (!isHydrated) return;
    idbSet('firearms_records', records);
    try {
      localStorage.setItem(STORAGE_KEYS.RECORDS, JSON.stringify(records));
    } catch {}
  }, [records, isHydrated]);

  // Save branding on modification (ONLY AFTER HYDRATION)
  useEffect(() => {
    if (!isHydrated) return;
    idbSet('armory_branding_v2', branding);
    try {
      localStorage.setItem(STORAGE_KEYS.BRANDING, JSON.stringify(branding));
    } catch {}
  }, [branding, isHydrated]);

  // Save session securely in sessionStorage + auto-logout after 30 minutes idle
  useEffect(() => {
    saveSessionEnvelope(user);
    if (!user) return;

    let idleTimer: number | null = null;
    const resetIdleTimer = () => {
      touchSessionActivity();
      if (idleTimer) window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(() => {
        clearSessionEnvelope();
        setUser(null);
      }, IDLE_TIMEOUT_MS);
    };

    resetIdleTimer();
    const events = ['mousemove', 'keydown', 'mousedown', 'scroll'];
    events.forEach((ev) => window.addEventListener(ev, resetIdleTimer, { passive: true }));

    return () => {
      if (idleTimer) window.clearTimeout(idleTimer);
      events.forEach((ev) => window.removeEventListener(ev, resetIdleTimer));
    };
  }, [user]);

  // Sequential numbering helpers
  const getNextIdCardNumber = (): string => {
    let maxNum = 0;
    records.forEach(r => {
      // Format: ቤጉፖ-ጦመ-0001
      const match = r.idCardNumber?.match(/(\d+)$/);
      if (match) {
        const num = parseInt(match[1], 10);
        if (!isNaN(num) && num > maxNum) maxNum = num;
      }
    });
    const next = maxNum + 1;
    return `ቤጉፖ-ጦመ-${String(next).padStart(4, '0')}`;
  };

  const getNextCertNumber = (): string => {
    let maxNum = 0;
    const currentYear = new Date().getFullYear();
    records.forEach(r => {
      // Format: 00001/ጦመ-2026
      const match = r.certNumber?.match(/^(\d+)\/ጦመ/);
      if (match) {
        const num = parseInt(match[1], 10);
        if (!isNaN(num) && num > maxNum) maxNum = num;
      }
    });
    const next = maxNum + 1;
    return `${String(next).padStart(5, '0')}/ጦመ-${currentYear}`;
  };

  // Save credentials locally on modification (ONLY AFTER HYDRATION)
  useEffect(() => {
    if (!isHydrated) return;
    idbSet('armory_auth_credentials_v2', credentials);
    try {
      localStorage.setItem(STORAGE_KEYS.CREDENTIALS, JSON.stringify(credentials));
    } catch {}
  }, [credentials, isHydrated]);

  // High-Grade Cryptographic Auth & Anti-Brute-Force Protection
  // Protected with salted SHA-256 and automatic lockout after 5 failed attempts
  const login = async (username: string, password: string): Promise<{ success: boolean; message: string }> => {
    const cleanUser = username.trim();
    const cleanPass = password.trim();

    // 1. Anti-Brute Force Lockout Check
    const lockout = getLockoutStatus();
    if (lockout.isLocked) {
      return {
        success: false,
        message: `⚠️ ጥብቅ የደህንነት እገዳ፡ በርካታ የተሳሳቱ የይለፍ ቃሎች ተሞክረዋል! ሲስተሙን ከጥቃት ለመጠበቅ ለ${lockout.remainingSeconds} ሰከንድ ተቆልፏል፡፡ እባክዎ በትዕግስት ይጠብቁ፡፡`,
      };
    }

    if (!cleanUser || !cleanPass) {
      return {
        success: false,
        message: 'እባክዎ የተጠቃሚ ስም እና የይለፍ ቃል ያስገቡ!',
      };
    }

    // 2. Verify Admin Account (Default: admin / admin)
    const adminCred = credentials.admin;
    if (cleanUser.toLowerCase() === adminCred.username.toLowerCase()) {
      let isMatch = false;
      if (adminCred.passwordHash && adminCred.salt) {
        isMatch = await verifyPassword(cleanPass, adminCred.salt, adminCred.passwordHash);
      }
      if (!isMatch && adminCred.username === 'admin' && cleanPass === 'admin' && !adminCred.updatedAt) {
        isMatch = true;
      }

      if (isMatch) {
        resetFailedAttempts();
        const adminUser: AuthUser = {
          username: adminCred.username,
          role: 'ADMIN',
          fullName: adminCred.fullName || 'የግምጃ ቤት ዋና አድሚን',
          title: adminCred.title || 'የግዥ እና ንብረት አስተዳደር ግምጃ ቤት ባለሙያ',
        };
        setUser(adminUser);
        return { success: true, message: 'እንኳን ደህና መጡ! የግምጃ ቤት ዋና አድሚን በተሳካ ሁኔታ ገብተዋል፡፡' };
      }
    }

    // 3. Verify Official / Approver Account (Must be created by Admin first)
    const officialCred = credentials.official;
    if (officialCred.username && cleanUser.toLowerCase() === officialCred.username.toLowerCase()) {
      let isMatch = false;
      if (officialCred.passwordHash && officialCred.salt) {
        isMatch = await verifyPassword(cleanPass, officialCred.salt, officialCred.passwordHash);
      }

      if (isMatch) {
        resetFailedAttempts();
        const officialUser: AuthUser = {
          username: officialCred.username,
          role: 'OFFICIAL',
          fullName: officialCred.fullName || 'የግዥ እና ንብረት አስተዳደር ሃላፊ',
          title: officialCred.title || 'የግዥ እና ንብረት አስተዳደር ደጋፊ የስራ ሂደት ባለቤት',
        };
        setUser(officialUser);
        return { success: true, message: 'እንኳን ደህና መጡ! የተከበሩ የስራ ሂደት ሃላፊ በተሳካ ሁኔታ ገብተዋል፡፡' };
      }
    }

    // 4. Record Failed Attempt and apply brute force lockout penalty if exceeded
    const newLockout = recordFailedAttempt();
    if (newLockout.isLocked) {
      return {
        success: false,
        message: '⚠️ ጥብቅ የደህንነት ማስጠንቀቂያ፡ 5 ተከታታይ የተሳሳቱ የይለፍ ቃሎች ተሞክረዋል! ሲስተሙን ከጥቃት ለመጠበቅ ለ30 ሰከንድ ተቆልፏል፡፡',
      };
    }

    const remaining = 5 - newLockout.attemptsCount;
    return {
      success: false,
      message: `የተሳሳተ የተጠቃሚ ስም ወይም የይለፍ ቃል! (ከ${remaining} የተሳሳቱ ሙከራዎች በኋላ ሲስተሙ በራስ-ሰር ይቆለፋል)`,
    };
  };

  const logout = () => {
    clearSessionEnvelope();
    setUser(null);
  };

  // Change Admin Credentials (Username and Password) - Strictly Admin only
  const updateAdminCredentials = async (
    newUsername: string,
    currentPassword: string,
    newPassword?: string
  ): Promise<{ success: boolean; message: string }> => {
    if (!user || user.role !== 'ADMIN') {
      return { success: false, message: 'ይቅርታ፤ ይህንን እርምጃ ማከናወን የሚችለው ዋና አድሚን ብቻ ነው!' };
    }

    const cleanNewUser = newUsername.trim();
    if (!cleanNewUser) {
      return { success: false, message: 'እባክዎ ትክክለኛ የአድሚን የተጠቃሚ ስም (Username) ያስገቡ!' };
    }

    let isCurrentPassValid = false;
    if (credentials.admin.passwordHash && credentials.admin.salt) {
      isCurrentPassValid = await verifyPassword(currentPassword, credentials.admin.salt, credentials.admin.passwordHash);
    }
    if (!isCurrentPassValid && credentials.admin.username === 'admin' && currentPassword === 'admin' && !credentials.admin.updatedAt) {
      isCurrentPassValid = true;
    }

    if (!isCurrentPassValid) {
      return { success: false, message: 'አሁን የሚጠቀሙበት የይለፍ ቃል (Current Password) ትክክል አይደለም!' };
    }

    let newHash = credentials.admin.passwordHash;
    let newSalt = credentials.admin.salt;
    if (newPassword && newPassword.trim()) {
      if (newPassword.trim().length < 4) {
        return { success: false, message: 'አዲሱ የይለፍ ቃል ቢያንስ 4 ፊደላት ወይም ቁጥሮች ሊኖሩት ይገባል!' };
      }
      newSalt = generateSalt();
      newHash = await hashPassword(newPassword.trim(), newSalt);
    }

    const updatedAdmin: UserCredential = {
      ...credentials.admin,
      username: cleanNewUser,
      passwordHash: newHash,
      salt: newSalt,
      isConfigured: true,
      updatedAt: new Date().toISOString(),
    };

    const updatedCreds: SystemCredentials = {
      ...credentials,
      admin: updatedAdmin,
    };

    setCredentials(updatedCreds);
    await idbSet('armory_auth_credentials_v2', updatedCreds);
    try {
      localStorage.setItem(STORAGE_KEYS.CREDENTIALS, JSON.stringify(updatedCreds));
    } catch {}

    if (db) {
      try {
        await setDoc(doc(db, 'system_config', 'armory_auth_credentials'), sanitizeForFirestore(updatedCreds), { merge: true });
        setFirestoreStatus('synced');
      } catch (e) {
        console.warn('Admin credentials cloud sync notice:', e);
      }
    }

    setUser(prev => prev ? { ...prev, username: cleanNewUser } : null);

    return { 
      success: true, 
      message: 'የአድሚን መለያ እና የይለፍ ቃል በተሳካ ሁኔታ ተቀይሮ ተቀምጧል!' 
    };
  };

  // Create or Update Official / Approver Credentials - Admin only
  const updateOfficialCredentials = async (
    newUsername: string,
    newPassword?: string,
    newFullName?: string,
    newTitle?: string
  ): Promise<{ success: boolean; message: string }> => {
    if (!user || user.role !== 'ADMIN') {
      return { success: false, message: 'ይቅርታ፤ የሃላፊውን መለያ መፍጠር ወይም መቀየር የሚችለው ዋና አድሚን ብቻ ነው!' };
    }

    const cleanNewUser = newUsername.trim();
    if (!cleanNewUser) {
      return { success: false, message: 'እባክዎ የሃላፊውን ትክክለኛ የተጠቃሚ ስም (Username) ያስገቡ!' };
    }

    if (!credentials.official.passwordHash && (!newPassword || !newPassword.trim())) {
      return { success: false, message: 'ለሃላፊው መጀመሪያ የይለፍ ቃል (Password) መሙላት ግዴታ ነው!' };
    }

    let newHash = credentials.official.passwordHash;
    let newSalt = credentials.official.salt;
    if (newPassword && newPassword.trim()) {
      if (newPassword.trim().length < 4) {
        return { success: false, message: 'አዲሱ የይለፍ ቃል ቢያንስ 4 ፊደላት ወይም ቁጥሮች ሊኖሩት ይገባል!' };
      }
      newSalt = generateSalt();
      newHash = await hashPassword(newPassword.trim(), newSalt);
    }

    const updatedOfficial: UserCredential = {
      ...credentials.official,
      username: cleanNewUser,
      fullName: newFullName?.trim() || credentials.official.fullName || 'የግዥ እና ንብረት አስተዳደር ሃላፊ',
      title: newTitle?.trim() || credentials.official.title || 'የግዥ እና ንብረት አስተዳደር ደጋፊ የስራ ሂደት ባለቤት',
      passwordHash: newHash,
      salt: newSalt,
      isConfigured: true,
      updatedAt: new Date().toISOString(),
    };

    const updatedCreds: SystemCredentials = {
      ...credentials,
      official: updatedOfficial,
    };

    setCredentials(updatedCreds);
    await idbSet('armory_auth_credentials_v2', updatedCreds);
    try {
      localStorage.setItem(STORAGE_KEYS.CREDENTIALS, JSON.stringify(updatedCreds));
    } catch {}

    if (db) {
      try {
        await setDoc(doc(db, 'system_config', 'armory_auth_credentials'), sanitizeForFirestore(updatedCreds), { merge: true });
        setFirestoreStatus('synced');
      } catch (e) {
        console.warn('Official credentials cloud sync notice:', e);
      }
    }

    return { 
      success: true, 
      message: 'የስራ ሂደት ሃላፊው መለያ እና የይለፍ ቃል በተሳካ ሁኔታ ተቀምጧል፤ ሃላፊው አሁን መግባት ይችላሉ!' 
    };
  };

  // Official updates their OWN username & password after logging in
  const updateOwnOfficialCredentials = async (
    newUsername: string,
    currentPassword: string,
    newPassword?: string,
    newFullName?: string,
    newTitle?: string
  ): Promise<{ success: boolean; message: string }> => {
    if (!user || user.role !== 'OFFICIAL') {
      return { success: false, message: 'ይህ እርምጃ ለሃላፊው ብቻ የተፈቀደ ነው!' };
    }

    const cleanNewUser = newUsername.trim();
    if (!cleanNewUser) {
      return { success: false, message: 'እባክዎ ትክክለኛ የተጠቃሚ ስም (Username) ያስገቡ!' };
    }

    const isCurrentValid =
      Boolean(credentials.official.passwordHash && credentials.official.salt) &&
      (await verifyPassword(currentPassword, credentials.official.salt, credentials.official.passwordHash));

    if (!isCurrentValid) {
      return { success: false, message: 'አሁን የሚጠቀሙበት የይለፍ ቃል (Current Password) ትክክል አይደለም!' };
    }

    let newHash = credentials.official.passwordHash;
    let newSalt = credentials.official.salt;
    if (newPassword && newPassword.trim()) {
      if (newPassword.trim().length < 4) {
        return { success: false, message: 'አዲሱ የይለፍ ቃል ቢያንስ 4 ፊደላት ወይም ቁጥሮች ሊኖሩት ይገባል!' };
      }
      newSalt = generateSalt();
      newHash = await hashPassword(newPassword.trim(), newSalt);
    }

    const updatedOfficial: UserCredential = {
      ...credentials.official,
      username: cleanNewUser,
      fullName: newFullName?.trim() || credentials.official.fullName,
      title: newTitle?.trim() || credentials.official.title,
      passwordHash: newHash,
      salt: newSalt,
      isConfigured: true,
      updatedAt: new Date().toISOString(),
    };

    const updatedCreds: SystemCredentials = {
      ...credentials,
      official: updatedOfficial,
    };

    setCredentials(updatedCreds);
    await idbSet('armory_auth_credentials_v2', updatedCreds);
    try {
      localStorage.setItem(STORAGE_KEYS.CREDENTIALS, JSON.stringify(updatedCreds));
    } catch {}

    if (db) {
      try {
        await setDoc(doc(db, 'system_config', 'armory_auth_credentials'), sanitizeForFirestore(updatedCreds), { merge: true });
        setFirestoreStatus('synced');
      } catch (e) {
        console.warn('Official self-update cloud sync notice:', e);
      }
    }

    setUser((prev) =>
      prev
        ? {
            ...prev,
            username: cleanNewUser,
            fullName: updatedOfficial.fullName,
            title: updatedOfficial.title,
          }
        : null
    );

    return {
      success: true,
      message: 'የራስዎ የተጠቃሚ ስም እና የይለፍ ቃል በተሳካ ሁኔታ ተቀይሯል!',
    };
  };

  // Reset Credentials back to factory default
  const resetCredentialsToDefault = async (): Promise<{ success: boolean; message: string }> => {
    if (!user || user.role !== 'ADMIN') {
      return { success: false, message: 'ይቅርታ፤ ይህንን ማድረግ የሚችለው ዋና አድሚን ብቻ ነው!' };
    }
    setCredentials(DEFAULT_CREDENTIALS);
    await idbSet('armory_auth_credentials_v2', DEFAULT_CREDENTIALS);
    try {
      localStorage.setItem(STORAGE_KEYS.CREDENTIALS, JSON.stringify(DEFAULT_CREDENTIALS));
    } catch {}
    try {
      await setDoc(doc(db, 'system_config', 'armory_auth_credentials'), sanitizeForFirestore(DEFAULT_CREDENTIALS), { merge: true });
      setFirestoreStatus('synced');
    } catch (e) {
      console.warn('Reset credentials cloud notice:', e);
    }
    return { success: true, message: 'የተጠቃሚ መለያዎች እና የይለፍ ቃሎች ወደ ነባሪ (Default) ተመልሰዋል፡፡' };
  };

  const updateBranding = async (newBranding: Partial<SystemBranding>): Promise<boolean> => {
    let finalUpdate = { ...newBranding };
    // Automatically convert logo to a pure white background watermark if policeLogo was updated without watermarkLogo
    if (newBranding.policeLogo && !newBranding.watermarkLogo) {
      try {
        const whiteWatermark = await convertLogoToWhiteWatermark(newBranding.policeLogo);
        finalUpdate.watermarkLogo = whiteWatermark;
      } catch (err) {
        console.warn('Auto watermark generation notice:', err);
      }
    }

    // Ensure every asset string safely fits within Firestore's 1MB single-document limit
    const assetKeys: Array<keyof SystemBranding> = [
      'policeLogo',
      'watermarkLogo',
      'bgrsFlag',
      'ethiopiaFlag',
      'officialStampSeal',
      'defaultApproverSignature',
      'defaultRegistrarSignature',
    ];
    for (const k of assetKeys) {
      const val = finalUpdate[k];
      if (typeof val === 'string' && val.startsWith('data:image/') && !val.startsWith('data:image/svg+xml') && val.length > 650000) {
        try {
          (finalUpdate as any)[k] = await compressImage(val, 640, 640, 0.84);
        } catch {}
      }
    }

    const updated = { ...branding, ...finalUpdate };
    setBranding(updated);

    // Save to IndexedDB immediately (instant, zero quota limit)
    await idbSet('armory_branding_v2', updated);
    try {
      localStorage.setItem(STORAGE_KEYS.BRANDING, JSON.stringify(updated));
    } catch {}

    if (!db) {
      setFirestoreStatus('offline');
      return false;
    }

    // Save to Firestore with individual asset document protection to guarantee no 1MB limit blockage
    try {
      const assetMap: Array<{ key: keyof SystemBranding; docId: string }> = [
        { key: 'policeLogo', docId: 'asset_policeLogo' },
        { key: 'watermarkLogo', docId: 'asset_watermarkLogo' },
        { key: 'bgrsFlag', docId: 'asset_bgrsFlag' },
        { key: 'ethiopiaFlag', docId: 'asset_ethiopiaFlag' },
        { key: 'officialStampSeal', docId: 'asset_officialStampSeal' },
        { key: 'defaultApproverSignature', docId: 'asset_approverSig' },
        { key: 'defaultRegistrarSignature', docId: 'asset_registrarSig' },
      ];

      const nowIso = new Date().toISOString();
      for (const item of assetMap) {
        if (finalUpdate[item.key]) {
          await setDoc(
            doc(db, 'system_config', item.docId),
            { value: finalUpdate[item.key], updatedAt: nowIso },
            { merge: true }
          );
        }
      }

      // Safe clean metadata document without giant base64 images to prevent 1MB overflow
      const metaDoc = {
        commissionNameAm: updated.commissionNameAm,
        commissionNameEn: updated.commissionNameEn,
        processNameAm: updated.processNameAm,
        processNameEn: updated.processNameEn,
        contactPhone: updated.contactPhone,
        updatedAt: nowIso,
      };
      await setDoc(doc(db, 'system_config', 'armory_branding'), metaDoc, { merge: true });
      setFirestoreStatus('synced');
      return true;
    } catch (err) {
      console.warn('Firestore branding update notice:', err);
      setFirestoreStatus('offline');
      return false;
    }
  };

  const resetBrandingToDefaults = async (): Promise<boolean> => {
    setBranding(DEFAULT_BRANDING);
    await idbSet('armory_branding_v2', DEFAULT_BRANDING);
    try {
      localStorage.setItem(STORAGE_KEYS.BRANDING, JSON.stringify(DEFAULT_BRANDING));
    } catch {}

    if (!db) {
      setFirestoreStatus('offline');
      return false;
    }

    try {
      const assetMap: Array<{ key: keyof SystemBranding; docId: string }> = [
        { key: 'policeLogo', docId: 'asset_policeLogo' },
        { key: 'watermarkLogo', docId: 'asset_watermarkLogo' },
        { key: 'bgrsFlag', docId: 'asset_bgrsFlag' },
        { key: 'ethiopiaFlag', docId: 'asset_ethiopiaFlag' },
        { key: 'officialStampSeal', docId: 'asset_officialStampSeal' },
        { key: 'defaultApproverSignature', docId: 'asset_approverSig' },
        { key: 'defaultRegistrarSignature', docId: 'asset_registrarSig' },
      ];

      const nowIso = new Date().toISOString();
      for (const item of assetMap) {
        await setDoc(
          doc(db, 'system_config', item.docId),
          { value: DEFAULT_BRANDING[item.key], updatedAt: nowIso },
          { merge: true }
        );
      }

      await setDoc(doc(db, 'system_config', 'armory_branding'), {
        commissionNameAm: DEFAULT_BRANDING.commissionNameAm,
        commissionNameEn: DEFAULT_BRANDING.commissionNameEn,
        processNameAm: DEFAULT_BRANDING.processNameAm,
        processNameEn: DEFAULT_BRANDING.processNameEn,
        contactPhone: DEFAULT_BRANDING.contactPhone,
        updatedAt: nowIso,
      }, { merge: true });

      setFirestoreStatus('synced');
      return true;
    } catch (err) {
      console.warn('Firestore branding reset notice:', err);
      setFirestoreStatus('offline');
      return false;
    }
  };

  const refreshFromFirestore = async (): Promise<void> => {
    setIsRefreshing(true);
    setFirestoreStatus('syncing');
    if (partnerDb) setPartnerSyncStatus('syncing');
    try {
      const fetchColServerFirst = (client: any, colName: string) =>
        getDocsFromServer(collection(client, colName)).catch(() => getDocs(collection(client, colName))).catch(() => null);

      const [
        primarySnap,
        partnerSnap,
        armPrimarySnap,
        armPartnerSnap,
        ammoPrimarySnap,
        ammoPartnerSnap,
        configSnap,
        policePrimarySnap,
      ] = await Promise.all([
        db ? fetchColServerFirst(db, 'firearms_records') : Promise.resolve(null),
        partnerDb ? fetchColServerFirst(partnerDb, 'firearms_records') : Promise.resolve(null),
        db ? fetchColServerFirst(db, 'commission_armory') : Promise.resolve(null),
        partnerDb ? fetchColServerFirst(partnerDb, 'commission_armory') : Promise.resolve(null),
        db ? fetchColServerFirst(db, 'ammunition_stock') : Promise.resolve(null),
        partnerDb ? fetchColServerFirst(partnerDb, 'ammunition_stock') : Promise.resolve(null),
        db ? fetchColServerFirst(db, 'system_config') : Promise.resolve(null),
        db ? fetchColServerFirst(db, 'police_digital_ids') : Promise.resolve(null),
      ]);

      if (primarySnap) {
        const nextPrimary = new Map<string, FirearmRegistration>();
        primarySnap.forEach((docSnap) => {
          const rec = normalizeRecordIdPrefix(docSnap.data() as FirearmRegistration);
          nextPrimary.set(rec.id, rec);
        });
        primaryMapRef.current = nextPrimary;
        setFirestoreStatus('synced');
      }

      if (partnerSnap) {
        const nextPartner = new Map<string, FirearmRegistration>();
        partnerSnap.forEach((docSnap) => {
          const rec = normalizeRecordIdPrefix(docSnap.data() as FirearmRegistration);
          nextPartner.set(rec.id, rec);
        });
        partnerMapRef.current = nextPartner;
        setPartnerSyncStatus('synced');

        nextPartner.forEach((rec, id) => {
          const pRec = primaryMapRef.current.get(id);
          if (!pRec || getRecordTimestampMs(rec) > getRecordTimestampMs(pRec)) {
            primaryMapRef.current.set(id, rec);
            if (db) setDoc(doc(db, 'firearms_records', id), sanitizeForFirestore(rec), { merge: true }).catch(() => {});
          }
        });
        primaryMapRef.current.forEach((pRec, id) => {
          const ptRec = partnerMapRef.current.get(id);
          if (!ptRec || getRecordTimestampMs(pRec) > getRecordTimestampMs(ptRec)) {
            partnerMapRef.current.set(id, pRec);
            if (partnerDb) setDoc(doc(partnerDb, 'firearms_records', id), sanitizeForFirestore(pRec), { merge: true }).catch(() => {});
          }
        });
      }

      syncMergedRecordsToState();

      if (armPrimarySnap) {
        const nextArm = new Map<string, ArmoryWeapon>();
        armPrimarySnap.forEach((d) => {
          const w = d.data() as ArmoryWeapon;
          nextArm.set(w.id, w);
        });
        armoryPrimaryMapRef.current = nextArm;
      }
      if (armPartnerSnap) {
        const nextArmPt = new Map<string, ArmoryWeapon>();
        armPartnerSnap.forEach((d) => {
          const w = d.data() as ArmoryWeapon;
          nextArmPt.set(w.id, w);
        });
        armoryPartnerMapRef.current = nextArmPt;
      }
      if (armPrimarySnap || armPartnerSnap) {
        syncMergedArmoryToState();
      }

      if (ammoPrimarySnap) {
        const nextAmmo = new Map<string, AmmunitionStock>();
        ammoPrimarySnap.forEach((d) => {
          const a = d.data() as AmmunitionStock;
          nextAmmo.set(a.id, a);
        });
        ammoPrimaryMapRef.current = nextAmmo;
      }
      if (ammoPartnerSnap) {
        const nextAmmoPt = new Map<string, AmmunitionStock>();
        ammoPartnerSnap.forEach((d) => {
          const a = d.data() as AmmunitionStock;
          nextAmmoPt.set(a.id, a);
        });
        ammoPartnerMapRef.current = nextAmmoPt;
      }
      if (ammoPrimarySnap || ammoPartnerSnap) {
        syncMergedAmmoToState();
      }

      if (policePrimarySnap) {
        const nextPol = new Map<string, PoliceDigitalIdRecord>();
        policePrimarySnap.forEach((d) => {
          const raw = d.data();
          if (raw?.deleted === true) return;
          const rec = normalizeRawPoliceIdDoc(d.id, raw);
          nextPol.set(rec.digitalIdNumber.toLowerCase(), rec);
        });
        policeIdPrimaryMapRef.current = nextPol;
        syncMergedPoliceIdsToState();
      }

      if (configSnap) {
        applySystemConfigSnapshot(configSnap);
      }
    } catch (err) {
      console.warn('Manual refresh notice:', err);
      setFirestoreStatus('offline');
      if (partnerDb) setPartnerSyncStatus('offline');
    } finally {
      setIsRefreshing(false);
    }
  };

  const addRegistration = (
    formData: Omit<FirearmRegistration, 'id' | 'idCardNumber' | 'certNumber' | 'createdAt' | 'updatedAt' | 'status'>,
    options?: {
      preApproved?: boolean;
      armoryWeaponId?: string;
      armoryRegistryNumber?: string;
      needsLicenseCompletion?: boolean;
    }
  ): FirearmRegistration => {
    const cleanFormData = sanitizeObjectStrings(formData);
    const nextIdCard = getNextIdCardNumber();
    const nextCert = getNextCertNumber();
    const now = new Date().toISOString();
    const isPreApproved = Boolean(options?.preApproved);

    const newRecord: FirearmRegistration = {
      ...cleanFormData,
      id: `rec-${Date.now()}`,
      idCardNumber: nextIdCard,
      certNumber: nextCert,
      status: isPreApproved ? 'የጸደቀ' : 'በሂደት ላይ',
      armoryApproved: isPreApproved,
      armoryWeaponId: options?.armoryWeaponId || cleanFormData.armoryWeaponId,
      armoryRegistryNumber: options?.armoryRegistryNumber || cleanFormData.armoryRegistryNumber,
      needsLicenseCompletion: options?.needsLicenseCompletion ?? false,
      ...(isPreApproved
        ? {
            approvedAt: now,
            approvedBy: cleanFormData.approverName || 'የግምጃ ቤት እና ስራ ሂደት ሃላፊ',
          }
        : {}),
      createdAt: now,
      updatedAt: now,
    };

    setRecords((prev) => {
      const updated = [newRecord, ...prev];
      idbSet('firearms_records', updated);
      try {
        localStorage.setItem(STORAGE_KEYS.RECORDS, JSON.stringify(updated));
      } catch {}
      return updated;
    });

    // Persist to Primary & Partner Firestore
    writeRecordToBothDatabases(newRecord.id, newRecord, newRecord);

    return newRecord;
  };

  const updateRegistration = (id: string, updates: Partial<FirearmRegistration>) => {
    const cleanUpdates = sanitizeObjectStrings(updates);
    const now = new Date().toISOString();
    const existing = records.find(item => item.id === id);
    const fullUpdated = existing ? { ...existing, ...cleanUpdates, updatedAt: now } : undefined;

    setRecords(prev => {
      const updated = prev.map(item =>
        item.id === id
          ? {
              ...item,
              ...cleanUpdates,
              updatedAt: now,
            }
          : item
      );
      idbSet('firearms_records', updated);
      try {
        localStorage.setItem(STORAGE_KEYS.RECORDS, JSON.stringify(updated));
      } catch {}
      return updated;
    });

    writeRecordToBothDatabases(id, { ...cleanUpdates, updatedAt: now }, fullUpdated);
  };

  const deleteRegistration = (id: string) => {
    if (user?.role !== 'ADMIN') {
      console.warn('RBAC guard: Only ADMIN can delete registrations.');
      return;
    }
    locallyDeletedIdsRef.current.add(id);
    primaryMapRef.current.delete(id);
    partnerMapRef.current.delete(id);

    setRecords(prev => {
      const updated = prev.filter(item => item.id !== id);
      idbSet('firearms_records', updated);
      try {
        localStorage.setItem(STORAGE_KEYS.RECORDS, JSON.stringify(updated));
      } catch {}
      return updated;
    });
    if (db) {
      try {
        deleteDoc(doc(db, 'firearms_records', id)).catch(() => {});
      } catch {}
    }
    if (partnerDb) {
      try {
        deleteDoc(doc(partnerDb, 'firearms_records', id)).catch(() => {});
      } catch {}
    }
  };

  const approveRegistration = (id: string, approverName?: string, notes?: string) => {
    if (user?.role !== 'OFFICIAL') {
      console.warn('RBAC guard: Only OFFICIAL can approve registrations.');
      return;
    }
    const now = new Date().toISOString();
    const existing = records.find(item => item.id === id);
    const updates = {
      status: 'የጸደቀ' as const,
      approvedAt: now,
      approvedBy: approverName || user?.fullName || 'ኮማንደር መንግስቱ በቀለ',
      approverSignature: branding.defaultApproverSignature,
      notes: sanitizeObjectStrings(notes) || existing?.notes || '',
      updatedAt: now,
    };
    const fullUpdated = existing ? { ...existing, ...updates } : undefined;

    setRecords(prev => {
      const updated = prev.map(item => {
        if (item.id === id) {
          return {
            ...item,
            ...updates,
            notes: updates.notes || item.notes,
          };
        }
        return item;
      });
      idbSet('firearms_records', updated);
      try {
        localStorage.setItem(STORAGE_KEYS.RECORDS, JSON.stringify(updated));
      } catch {}
      return updated;
    });

    writeRecordToBothDatabases(id, updates, fullUpdated);
  };

  const rejectRegistration = (id: string, reason: string) => {
    if (user?.role !== 'OFFICIAL') {
      console.warn('RBAC guard: Only OFFICIAL can reject registrations.');
      return;
    }
    const now = new Date().toISOString();
    const existing = records.find(item => item.id === id);
    const updates = {
      status: 'የተከለከለ' as const,
      rejectionReason: sanitizeObjectStrings(reason),
      updatedAt: now,
    };
    const fullUpdated = existing ? { ...existing, ...updates } : undefined;

    setRecords(prev => {
      const updated = prev.map(item =>
        item.id === id
          ? {
              ...item,
              ...updates,
            }
          : item
      );
      idbSet('firearms_records', updated);
      try {
        localStorage.setItem(STORAGE_KEYS.RECORDS, JSON.stringify(updated));
      } catch {}
      return updated;
    });

    writeRecordToBothDatabases(id, updates, fullUpdated);
  };

  const suspendRegistration = (id: string, reason: string) => {
    if (user?.role !== 'OFFICIAL' && user?.role !== 'ADMIN') {
      console.warn('RBAC guard: Authentication required to suspend registrations.');
      return;
    }
    const now = new Date().toISOString();
    const existing = records.find(item => item.id === id);
    const updates = {
      status: 'የታገደ' as const,
      rejectionReason: sanitizeObjectStrings(reason),
      updatedAt: now,
    };
    const fullUpdated = existing ? { ...existing, ...updates } : undefined;

    setRecords(prev => {
      const updated = prev.map(item =>
        item.id === id
          ? {
              ...item,
              ...updates,
            }
          : item
      );
      idbSet('firearms_records', updated);
      try {
        localStorage.setItem(STORAGE_KEYS.RECORDS, JSON.stringify(updated));
      } catch {}
      return updated;
    });

    writeRecordToBothDatabases(id, updates, fullUpdated);
  };

  const renewRegistration = (id: string) => {
    const now = new Date();
    const nextYear = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);
    const dateStr = nextYear.toISOString().split('T')[0];
    const updateTime = now.toISOString();
    const existing = records.find(item => item.id === id);

    const updates = {
      expiryDate: dateStr,
      status: 'የጸደቀ' as const,
      updatedAt: updateTime,
      warningNoticeSent: false,
    };
    const fullUpdated = existing ? { ...existing, ...updates } : undefined;

    setRecords(prev => {
      const updated = prev.map(item =>
        item.id === id
          ? {
              ...item,
              ...updates,
            }
          : item
      );
      idbSet('firearms_records', updated);
      try {
        localStorage.setItem(STORAGE_KEYS.RECORDS, JSON.stringify(updated));
      } catch {}
      return updated;
    });

    writeRecordToBothDatabases(id, updates, fullUpdated);
  };

  const sendWarningNotice = (id: string) => {
    const now = new Date().toISOString();
    const existing = records.find(item => item.id === id);
    const updates = {
      warningNoticeSent: true,
      updatedAt: now,
    };
    const fullUpdated = existing ? { ...existing, ...updates } : undefined;

    setRecords(prev => {
      const updated = prev.map(item =>
        item.id === id
          ? {
              ...item,
              ...updates,
            }
          : item
      );
      idbSet('firearms_records', updated);
      try {
        localStorage.setItem(STORAGE_KEYS.RECORDS, JSON.stringify(updated));
      } catch {}
      return updated;
    });

    writeRecordToBothDatabases(id, updates, fullUpdated);
  };

  // 1. መሣሪያ ገቢ ማድረግ (Surrender / Return Firearm to Depot/Custody)
  const surrenderFirearm = async (
    id: string,
    reason: string,
    officerName: string,
    referenceLetterNo?: string,
    depotLocation?: string
  ): Promise<boolean> => {
    const target = records.find(r => r.id === id);
    if (!target) return false;

    const now = new Date().toISOString();
    const dateStr = now.split('T')[0];
    const defaultDepot = depotLocation || 'የቤ/ጉ/ክ/ፖ/ኮ ዋና የጦር መሳሪያ ግምጃ ቤት (አሶሳ)';

    const event = {
      id: `evt-${Date.now()}`,
      actionType: 'WEAPON_SURRENDER' as const,
      actionTitle: 'መሳሪያ ገቢ ተደረገ (Surrendered / Returned)',
      date: dateStr,
      timestamp: now,
      reason,
      officerName: officerName || user?.fullName || 'የፖሊስ ኃላፊ',
      referenceLetterNo: referenceLetterNo || '',
      depotLocation: defaultDepot,
      previousFirearm: {
        firearmType: target.firearmType,
        serialNumber: target.serialNumber,
        weaponCode: target.weaponCode,
        bulletCount: target.bulletCount,
        magazineCount: target.magazineCount,
        mechanism: target.mechanism,
        countryOfOrigin: target.countryOfOrigin,
        manufactureYear: target.manufactureYear,
      },
      notes: `መሳሪያው በ${officerName || 'ኃላፊ'} ተረክቦ ወደ "${defaultDepot}" ገቢ ተደርጓል፡፡ መታወቂያ ቁጥር ${target.idCardNumber} ለተመዝጋቢው እንደተጠበቀ ይቆያል፡፡`,
    };

    const updates: Partial<FirearmRegistration> = {
      status: 'ገቢ የተደረገ',
      isSurrendered: true,
      surrenderedAt: now,
      surrenderReason: reason,
      surrenderOfficer: officerName,
      surrenderReceiptNo: referenceLetterNo || '',
      depotLocation: defaultDepot,
      lifecycleHistory: [event, ...(target.lifecycleHistory || [])],
      updatedAt: now,
    };
    const fullUpdated = { ...target, ...updates };

    setRecords(prev => {
      const updated = prev.map(item => item.id === id ? { ...item, ...updates } : item);
      idbSet('firearms_records', updated);
      try {
        localStorage.setItem(STORAGE_KEYS.RECORDS, JSON.stringify(updated));
      } catch {}
      return updated;
    });

    writeRecordToBothDatabases(id, updates, fullUpdated);
    return true;
  };

  // 2. መሣሪያ መቀየር (Replace / Exchange Firearm)
  // Keeps existing ID card number strictly preserved (መታወቂያ ቁጥሩ እንዳለ ሆኖ!)
  const replaceFirearm = async (
    id: string,
    newFirearmData: Partial<FirearmRegistration>,
    reason: string,
    officerName: string,
    referenceLetterNo?: string
  ): Promise<boolean> => {
    const target = records.find(r => r.id === id);
    if (!target) return false;

    const now = new Date().toISOString();
    const dateStr = now.split('T')[0];

    const event = {
      id: `evt-${Date.now()}`,
      actionType: 'WEAPON_REPLACE' as const,
      actionTitle: 'መሳሪያ ተቀይሯል (Firearm Replaced)',
      date: dateStr,
      timestamp: now,
      reason,
      officerName: officerName || user?.fullName || 'የፖሊስ ኃላፊ',
      referenceLetterNo: referenceLetterNo || '',
      previousFirearm: {
        firearmType: target.firearmType,
        serialNumber: target.serialNumber,
        weaponCode: target.weaponCode,
        bulletCount: target.bulletCount,
        magazineCount: target.magazineCount,
        mechanism: target.mechanism,
        countryOfOrigin: target.countryOfOrigin,
        manufactureYear: target.manufactureYear,
      },
      newFirearm: {
        firearmType: newFirearmData.firearmType || target.firearmType,
        serialNumber: newFirearmData.serialNumber || target.serialNumber,
        weaponCode: newFirearmData.weaponCode || target.weaponCode,
        bulletCount: newFirearmData.bulletCount ?? target.bulletCount,
        magazineCount: newFirearmData.magazineCount ?? target.magazineCount,
        mechanism: newFirearmData.mechanism || target.mechanism,
        countryOfOrigin: newFirearmData.countryOfOrigin || target.countryOfOrigin,
        manufactureYear: newFirearmData.manufactureYear || target.manufactureYear,
      },
      notes: `የነበረው መሳሪያ (${target.firearmType} - ንምራ ${target.serialNumber}) ተቀይሮ አዲስ መሳሪያ (${newFirearmData.firearmType || target.firearmType} - ንምራ ${newFirearmData.serialNumber || target.serialNumber}) ተመዝግቧል፡፡ መታወቂያ ቁጥር፡ ${target.idCardNumber} ሳይቀየር እንዳለ ቀጥሏል፡፡`,
    };

    const updates: Partial<FirearmRegistration> = {
      firearmType: newFirearmData.firearmType || target.firearmType,
      serialNumber: newFirearmData.serialNumber || target.serialNumber,
      weaponCode: newFirearmData.weaponCode || target.weaponCode,
      bulletCount: newFirearmData.bulletCount ?? target.bulletCount,
      magazineCount: newFirearmData.magazineCount ?? target.magazineCount,
      ownership: newFirearmData.ownership || target.ownership,
      mechanism: newFirearmData.mechanism || target.mechanism,
      countryOfOrigin: newFirearmData.countryOfOrigin || target.countryOfOrigin,
      manufactureYear: newFirearmData.manufactureYear || target.manufactureYear,
      isSurrendered: false, // Active in hand
      status: target.status === 'ገቢ የተደረገ' ? 'የጸደቀ' : target.status,
      lastReplacedAt: now,
      lifecycleHistory: [event, ...(target.lifecycleHistory || [])],
      updatedAt: now,
    };

    const fullUpdated = { ...target, ...updates };
    setRecords(prev => {
      const updated = prev.map(item => item.id === id ? { ...item, ...updates } : item);
      idbSet('firearms_records', updated);
      try {
        localStorage.setItem(STORAGE_KEYS.RECORDS, JSON.stringify(updated));
      } catch {}
      return updated;
    });

    writeRecordToBothDatabases(id, updates, fullUpdated);
    return true;
  };

  // 3. ጥይትና ካርት መጨመር (Add Bullets & Magazines / Quota Increase)
  const increaseAmmunition = async (
    id: string,
    addBullets: number,
    addMagazines: number,
    reason: string,
    officerName: string,
    referenceLetterNo?: string
  ): Promise<boolean> => {
    const target = records.find(r => r.id === id);
    if (!target) return false;

    const now = new Date().toISOString();
    const dateStr = now.split('T')[0];
    const prevBullets = target.bulletCount || 0;
    const prevMags = target.magazineCount || 0;
    const newTotalBullets = prevBullets + Number(addBullets);
    const newTotalMagazines = prevMags + Number(addMagazines);

    const event = {
      id: `evt-${Date.now()}`,
      actionType: 'AMMO_INCREASE' as const,
      actionTitle: 'ጥይት እና ካርት ተጨምሯል (Ammunition Quota Increase)',
      date: dateStr,
      timestamp: now,
      reason,
      officerName: officerName || user?.fullName || 'የፖሊስ ኃላፊ',
      referenceLetterNo: referenceLetterNo || '',
      ammoAdjustment: {
        addedBullets: Number(addBullets),
        addedMagazines: Number(addMagazines),
        previousBullets: prevBullets,
        newTotalBullets,
        previousMagazines: prevMags,
        newTotalMagazines,
      },
      notes: `ተጨማሪ +${addBullets} ጥይት እና +${addMagazines} ካርት ተፈቅዶ አጠቃላይ ብዛት ወደ ${newTotalBullets} ጥይት እና ${newTotalMagazines} ካርት ከፍ ብሏል፡፡`,
    };

    const updates: Partial<FirearmRegistration> = {
      bulletCount: newTotalBullets,
      magazineCount: newTotalMagazines,
      lastAmmoIncreaseAt: now,
      lifecycleHistory: [event, ...(target.lifecycleHistory || [])],
      updatedAt: now,
    };

    const fullUpdated = { ...target, ...updates };
    setRecords(prev => {
      const updated = prev.map(item => item.id === id ? { ...item, ...updates } : item);
      idbSet('firearms_records', updated);
      try {
        localStorage.setItem(STORAGE_KEYS.RECORDS, JSON.stringify(updated));
      } catch {}
      return updated;
    });

    writeRecordToBothDatabases(id, updates, fullUpdated);
    return true;
  };

  // 4. ገቢ አድርጎ ሌላ ማውጣት / ማደስ (Re-issue New Weapon after Surrender)
  // Preserving previous ID card number (በድሮው መታወቂያ ቁጥር እንዳለ ሆኖ ሌላ ማውጣት/ማስተካከል)
  const reissueFirearm = async (
    id: string,
    newFirearmData: Partial<FirearmRegistration>,
    reason: string,
    officerName: string,
    referenceLetterNo?: string
  ): Promise<boolean> => {
    const target = records.find(r => r.id === id);
    if (!target) return false;

    const now = new Date().toISOString();
    const dateStr = now.split('T')[0];

    const event = {
      id: `evt-${Date.now()}`,
      actionType: 'WEAPON_REISSUE' as const,
      actionTitle: 'ገቢ የተደረገው ተነስቶ ሌላ መሳሪያ ወጥቷል (Re-issued After Surrender)',
      date: dateStr,
      timestamp: now,
      reason,
      officerName: officerName || user?.fullName || 'የፖሊስ ኃላፊ',
      referenceLetterNo: referenceLetterNo || '',
      previousFirearm: {
        firearmType: target.firearmType,
        serialNumber: target.serialNumber,
        weaponCode: target.weaponCode,
        bulletCount: target.bulletCount,
        magazineCount: target.magazineCount,
        mechanism: target.mechanism,
        countryOfOrigin: target.countryOfOrigin,
        manufactureYear: target.manufactureYear,
      },
      newFirearm: {
        firearmType: newFirearmData.firearmType || target.firearmType,
        serialNumber: newFirearmData.serialNumber || target.serialNumber,
        weaponCode: newFirearmData.weaponCode || target.weaponCode,
        bulletCount: newFirearmData.bulletCount ?? target.bulletCount,
        magazineCount: newFirearmData.magazineCount ?? target.magazineCount,
        mechanism: newFirearmData.mechanism || target.mechanism,
        countryOfOrigin: newFirearmData.countryOfOrigin || target.countryOfOrigin,
        manufactureYear: newFirearmData.manufactureYear || target.manufactureYear,
      },
      notes: `በድሮው መታወቂያ ቁጥር (${target.idCardNumber}) ስር ገቢ ተደርጎ የቆየው ሰነድ ታድሶ አዲስ መሳሪያ ወጥቷል፡፡`,
    };

    const updates: Partial<FirearmRegistration> = {
      firearmType: newFirearmData.firearmType || target.firearmType,
      serialNumber: newFirearmData.serialNumber || target.serialNumber,
      weaponCode: newFirearmData.weaponCode || target.weaponCode,
      bulletCount: newFirearmData.bulletCount ?? target.bulletCount,
      magazineCount: newFirearmData.magazineCount ?? target.magazineCount,
      ownership: newFirearmData.ownership || target.ownership,
      mechanism: newFirearmData.mechanism || target.mechanism,
      countryOfOrigin: newFirearmData.countryOfOrigin || target.countryOfOrigin,
      manufactureYear: newFirearmData.manufactureYear || target.manufactureYear,
      isSurrendered: false, // Reactivated!
      status: 'የጸደቀ',
      reissuedAt: now,
      lifecycleHistory: [event, ...(target.lifecycleHistory || [])],
      updatedAt: now,
    };

    const fullUpdated = { ...target, ...updates };
    setRecords(prev => {
      const updated = prev.map(item => item.id === id ? { ...item, ...updates } : item);
      idbSet('firearms_records', updated);
      try {
        localStorage.setItem(STORAGE_KEYS.RECORDS, JSON.stringify(updated));
      } catch {}
      return updated;
    });

    writeRecordToBothDatabases(id, updates, fullUpdated);
    return true;
  };

  // =========================================================================
  // COMMISSION ARMORY INVENTORY, DISPATCH APPROVAL & AMMUNITION MANAGEMENT
  // =========================================================================
  const getNextArmoryRegistryNumber = (): string => {
    let maxNum = 0;
    armoryWeapons.forEach((w) => {
      const match = w.registryNumber?.match(/(\d+)$/);
      if (match) {
        const num = parseInt(match[1], 10);
        if (!isNaN(num) && num > maxNum) maxNum = num;
      }
    });
    return `ቤጉፖ-ንብ-${String(maxNum + 1).padStart(4, '0')}`;
  };

  const adjustAmmoStock = (ammoType: string, deltaInStoreBullets: number, deltaIssuedBullets: number, deltaInStoreMags: number, deltaIssuedMags: number, actorName: string) => {
    const cleanType = (ammoType || '').toLowerCase();
    setAmmunitionStock((prev) => {
      let matchedIndex = prev.findIndex((a) => {
        const t = a.ammoType.toLowerCase();
        return t === cleanType || cleanType.includes(t.split(' ')[0]) || t.includes(cleanType.split(' ')[0]);
      });

      const now = new Date().toISOString();
      let updatedList: AmmunitionStock[];

      if (matchedIndex === -1 && ammoType) {
        const newStock: AmmunitionStock = {
          id: `ammo-${Date.now()}`,
          ammoType,
          caliber: ammoType,
          depotLocation: 'ዋና ግምጃ ቤት (አሶሳ)',
          inStoreBullets: Math.max(0, deltaInStoreBullets),
          issuedBullets: Math.max(0, deltaIssuedBullets),
          inStoreMagazines: Math.max(0, deltaInStoreMags),
          issuedMagazines: Math.max(0, deltaIssuedMags),
          registrarName: actorName,
          lastUpdatedBy: actorName,
          updatedAt: now,
        };
        updatedList = [newStock, ...prev];
        writeAmmoToBothDatabases(newStock.id, newStock);
      } else if (matchedIndex >= 0) {
        const current = prev[matchedIndex];
        const nextStock: AmmunitionStock = {
          ...current,
          inStoreBullets: Math.max(0, current.inStoreBullets + deltaInStoreBullets),
          issuedBullets: Math.max(0, current.issuedBullets + deltaIssuedBullets),
          inStoreMagazines: Math.max(0, current.inStoreMagazines + deltaInStoreMags),
          issuedMagazines: Math.max(0, current.issuedMagazines + deltaIssuedMags),
          lastUpdatedBy: actorName,
          updatedAt: now,
        };
        updatedList = prev.map((item, idx) => (idx === matchedIndex ? nextStock : item));
        writeAmmoToBothDatabases(nextStock.id, nextStock);
      } else {
        updatedList = prev;
      }
      return updatedList;
    });
  };

  const addArmoryWeapon = (
    data: Omit<ArmoryWeapon, 'id' | 'registryNumber' | 'status' | 'createdAt' | 'updatedAt' | 'history'> & {
      initialStatus?: 'በስቶር' | 'የተበላሸ' | 'የጠፋ';
    }
  ): ArmoryWeapon => {
    const { initialStatus, ...rawWeaponData } = data;
    const cleanData = sanitizeObjectStrings(rawWeaponData);
    const now = new Date().toISOString();
    const regNum = getNextArmoryRegistryNumber();
    const targetStatus = initialStatus || (cleanData.condition === 'የተበላሸ' ? 'የተበላሸ' : 'በስቶር');
    const actor = cleanData.registrarName || user?.fullName || 'መዝጋቢ ባለሙያ';
    const dateVal = cleanData.registeredDate || now.split('T')[0];

    const initialAction: ArmoryMovementEvent['action'] =
      targetStatus === 'የጠፋ'
        ? 'MARKED_LOST'
        : targetStatus === 'የተበላሸ'
        ? 'MARKED_DAMAGED'
        : 'REGISTERED_IN_STORE';

    const initialTitle =
      targetStatus === 'የጠፋ'
        ? 'የጠፋ መሳሪያ በቀጥታ ተመዘገበ'
        : targetStatus === 'የተበላሸ'
        ? 'የተበላሸ መሳሪያ በግምጃ ቤት ተመዘገበ'
        : 'በኮሚሽኑ ግምጃ ቤት (ስቶር) ገቢ ተመዘገበ';

    const reasonText = cleanData.intakeReason ? ` [የገቢ ምክንያት: ${cleanData.intakeReason}]` : '';
    const detailText =
      targetStatus === 'የጠፋ'
        ? cleanData.lostReason || 'የጠፋ ተብሎ የተመዘገበ'
        : targetStatus === 'የተበላሸ'
        ? cleanData.damageReason || cleanData.intakeNotes || 'ብልሽት ያለበት'
        : `ንምራ ቁጥር ${cleanData.serialNumber} ወደ ${cleanData.depotLocation} ስቶር ገቢ ተደርጎ ተመዝግቧል፡፡`;

    const newWeapon: ArmoryWeapon = {
      ...cleanData,
      id: `arm-${Date.now()}`,
      registryNumber: regNum,
      status: targetStatus,
      ...(targetStatus === 'የጠፋ' ? { lostReportedAt: now } : {}),
      ...(targetStatus === 'የተበላሸ' ? { damageReportedAt: now } : {}),
      history: [
        {
          id: `aevt-${Date.now()}`,
          action: initialAction,
          title: initialTitle,
          date: dateVal,
          timestamp: now,
          actorName: actor,
          actorSignature: cleanData.registrarSignature,
          bulletCount: cleanData.bulletCount,
          magazineCount: cleanData.magazineCount,
          ammoType: cleanData.ammoType,
          notes: `${detailText}${reasonText}`,
        },
      ],
      createdAt: now,
      updatedAt: now,
    };

    setArmoryWeapons((prev) => [newWeapon, ...prev]);
    writeArmoryToBothDatabases(newWeapon.id, newWeapon);

    // Add weapon's store ammo/magazines into serviceable store stock only when registered into working store
    if (targetStatus === 'በስቶር' && (cleanData.bulletCount > 0 || cleanData.magazineCount > 0)) {
      adjustAmmoStock(
        cleanData.ammoType,
        cleanData.bulletCount || 0,
        0,
        cleanData.magazineCount || 0,
        0,
        actor
      );
    }

    return newWeapon;
  };

  const updateArmoryWeapon = (id: string, updates: Partial<ArmoryWeapon>) => {
    const cleanUpdates = sanitizeObjectStrings(updates);
    const now = new Date().toISOString();
    const target = armoryWeapons.find((w) => w.id === id);
    if (!target) return;
    const updatedWeapon: ArmoryWeapon = { ...target, ...cleanUpdates, updatedAt: now };
    setArmoryWeapons((prev) => prev.map((w) => (w.id === id ? updatedWeapon : w)));
    writeArmoryToBothDatabases(id, updatedWeapon);
  };

  const deleteArmoryWeapon = (id: string) => {
    if (user?.role !== 'ADMIN') {
      console.warn('RBAC guard: Only ADMIN can delete armory weapons.');
      return;
    }
    armoryLocallyDeletedRef.current.add(id);
    armoryPrimaryMapRef.current.delete(id);
    armoryPartnerMapRef.current.delete(id);
    setArmoryWeapons((prev) => prev.filter((w) => w.id !== id));
    if (db) deleteDoc(doc(db, 'commission_armory', id)).catch(() => {});
    if (partnerDb) deleteDoc(doc(partnerDb, 'commission_armory', id)).catch(() => {});
  };

  const requestWeaponDispatch = (
    weaponId: string,
    dispatchData: {
      issuedToName: string;
      issuedToPhone?: string;
      issuedToRankOrRole?: string;
      issuedToZone?: string;
      issuedToWoreda?: string;
      issuedToIdNumber?: string;
      issueReason: string;
      issueRefLetter?: string;
      issuedBullets: number;
      issuedMagazines: number;
      issuedAmmoType: string;
      grantLicensePermit: boolean;
      requestedBy?: string;
      requesterSignature?: string;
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
    }
  ): boolean => {
    if (!user) return false;
    const cleanDispatch = sanitizeObjectStrings(dispatchData);
    const target = armoryWeapons.find((w) => w.id === weaponId);
    if (!target) return false;
    const now = new Date().toISOString();
    const actor = cleanDispatch.requestedBy || user?.fullName || 'የግምጃ ቤት ባለሙያ';
    const actorSig = cleanDispatch.requesterSignature || branding.defaultRegistrarSignature;

    const categoryDesc =
      cleanDispatch.recipientCategory === 'POLICE_MEMBER'
        ? `የፖሊስ አባል (ዲጂታል መታወቂያ፡ ${cleanDispatch.policeDigitalIdNumber || cleanDispatch.issuedToIdNumber || '-'})`
        : `${cleanDispatch.recipientCustomRole || 'ከፖሊስ ውጪ'} (ፋይዳ፡ ${cleanDispatch.faydaIdNumber || cleanDispatch.issuedToIdNumber || '-'})`;

    const event: ArmoryMovementEvent = {
      id: `aevt-${Date.now()}`,
      action: 'DISPATCH_REQUESTED',
      title: 'የወጪ ፎርም ተሞልቶ ለስራ ሂደት ሃላፊ ቀረበ',
      date: now.split('T')[0],
      timestamp: now,
      actorName: actor,
      actorSignature: actorSig,
      recipientName: cleanDispatch.issuedToName,
      bulletCount: cleanDispatch.issuedBullets,
      magazineCount: cleanDispatch.issuedMagazines,
      ammoType: cleanDispatch.issuedAmmoType,
      referenceLetterNo: cleanDispatch.issueRefLetter,
      notes: `ለ ${cleanDispatch.issuedToName} [${categoryDesc}] እንዲወጣ ለግዥ እና ንብረት አስተዳደር ሃላፊ ማጽደቂያ ተልኳል፡፡`,
    };

    const updatedWeapon: ArmoryWeapon = {
      ...target,
      ...cleanDispatch,
      status: 'የወጪ ጥያቄ',
      requestedBy: actor,
      requesterSignature: actorSig,
      requestedAt: now,
      history: [event, ...(target.history || [])],
      updatedAt: now,
    };

    setArmoryWeapons((prev) => prev.map((w) => (w.id === weaponId ? updatedWeapon : w)));
    writeArmoryToBothDatabases(weaponId, updatedWeapon);
    return true;
  };

  const approveWeaponDispatch = (
    weaponId: string,
    approverName?: string,
    approverSignature?: string,
    notes?: string
  ): { success: boolean; linkedPermit?: FirearmRegistration } => {
    if (user?.role !== 'OFFICIAL') {
      console.warn('RBAC guard: Only OFFICIAL can approve weapon dispatch.');
      return { success: false };
    }
    const target = armoryWeapons.find((w) => w.id === weaponId);
    if (!target) return { success: false };

    const now = new Date().toISOString();
    const dateStr = now.split('T')[0];
    const finalApprover = sanitizeObjectStrings(approverName || user?.fullName || credentials.official.fullName || 'የግዥ እና ንብረት አስተዳደር ሃላፊ');
    const finalSig = approverSignature || branding.defaultApproverSignature;
    const cleanNotes = sanitizeObjectStrings(notes || '');
    const bulletsOut = target.issuedBullets ?? target.bulletCount ?? 0;
    const magsOut = target.issuedMagazines ?? target.magazineCount ?? 0;
    const ammoOutType = target.issuedAmmoType || target.ammoType;

    const isPoliceMember =
      target.recipientCategory === 'POLICE_MEMBER' ||
      Boolean(target.policeDigitalIdNumber) ||
      Boolean(target.expiryLinkedToPoliceId);

    const livePoliceId = target.policeDigitalIdNumber
      ? policeDigitalIds.find(
          (p) => (p.digitalIdNumber || '').trim().toLowerCase() === target.policeDigitalIdNumber!.trim().toLowerCase()
        )
      : undefined;

    const events: ArmoryMovementEvent[] = [
      {
        id: `aevt-${Date.now()}`,
        action: 'DISPATCH_APPROVED',
        title: 'በግዥ እና ንብረት አስተዳደር ሃላፊ ጸድቆ ከስቶር ወጪ ሆነ (በሰው እጅ)',
        date: dateStr,
        timestamp: now,
        actorName: finalApprover,
        actorSignature: finalSig,
        recipientName: target.issuedToName,
        bulletCount: bulletsOut,
        magazineCount: magsOut,
        ammoType: ammoOutType,
        referenceLetterNo: target.issueRefLetter,
        notes: cleanNotes || `መሳሪያው ከ${target.depotLocation} ወጪ ሆኖ ለ${target.issuedToName} ተሰጥቷል፡፡`,
      },
    ];

    let linkedPermit: FirearmRegistration | undefined;

    if (target.grantLicensePermit && target.issuedToName) {
      const existingPermit = records.find(
        (r) =>
          r.id === target.linkedPermitRecordId ||
          (r.serialNumber || '').trim().toLowerCase() === (target.serialNumber || '').trim().toLowerCase()
      );

      // Police members link directly to their Police Digital ID expiry/renewal cycle;
      // Non-police recipients receive Crime Prevention's standard 1-year validity period.
      const nextExpDate = new Date();
      nextExpDate.setFullYear(nextExpDate.getFullYear() + 1);
      const standardExpStr = nextExpDate.toISOString().split('T')[0];
      const finalExpiryDate = isPoliceMember
        ? (livePoliceId ? livePoliceId.expiryDate || '' : target.policeIdExpiryDate || '')
        : standardExpStr;
      const finalPoliceStatus = livePoliceId?.status || target.policeIdStatus || (isPoliceMember ? 'ACTIVE' : undefined);

      const linkMetadata: Partial<FirearmRegistration> = {
        recipientCategory: target.recipientCategory || (isPoliceMember ? 'POLICE_MEMBER' : 'NON_POLICE'),
        recipientCustomRole: target.recipientCustomRole,
        policeDigitalIdNumber: target.policeDigitalIdNumber,
        policeIdIssueDate: livePoliceId?.issueDate || target.policeIdIssueDate,
        policeIdExpiryDate: livePoliceId?.expiryDate || target.policeIdExpiryDate,
        policeIdStatus: finalPoliceStatus,
        policeIdFrontPhotoUrl: target.policeIdFrontPhotoUrl,
        policeIdBackPhotoUrl: target.policeIdBackPhotoUrl,
        faydaIdNumber: target.faydaIdNumber,
        faydaFrontPhotoUrl: target.faydaFrontPhotoUrl,
        faydaBackPhotoUrl: target.faydaBackPhotoUrl,
        expiryLinkedToPoliceId: isPoliceMember,
      };

      if (existingPermit) {
        const permitUpdates: Partial<FirearmRegistration> = {
          ...linkMetadata,
          fullName: target.issuedToName,
          phoneNumber: target.issuedToPhone || existingPermit.phoneNumber,
          zone: target.issuedToZone || existingPermit.zone,
          woreda: target.issuedToWoreda || existingPermit.woreda,
          positionRole: target.issuedToRankOrRole || existingPermit.positionRole,
          nationalIdNumber: target.policeDigitalIdNumber || target.faydaIdNumber || target.issuedToIdNumber || existingPermit.nationalIdNumber,
          photoUrl: target.policeIdPhotoUrl || existingPermit.photoUrl,
          firearmType: target.firearmType,
          serialNumber: target.serialNumber,
          weaponCode: target.weaponCode,
          bulletCount: bulletsOut,
          magazineCount: magsOut,
          ammoType: ammoOutType,
          ownership: 'የመንግስት',
          mechanism: target.mechanism,
          countryOfOrigin: target.countryOfOrigin,
          manufactureYear: target.manufactureYear,
          approverName: finalApprover,
          approverSignature: finalSig,
          approvedAt: now,
          approvedBy: finalApprover,
          status: 'የጸደቀ',
          isSurrendered: false,
          armoryApproved: true,
          armoryWeaponId: target.id,
          armoryRegistryNumber: target.registryNumber,
          armoryRequestedBy: target.requestedBy,
          armoryRequesterSignature: target.requesterSignature,
          armoryApprovedBy: finalApprover,
          armoryApprovedAt: dateStr,
          needsLicenseCompletion: true,
          expiryDate: finalExpiryDate,
          updatedAt: now,
        };
        updateRegistration(existingPermit.id, permitUpdates);
        linkedPermit = { ...existingPermit, ...permitUpdates };
      } else {
        linkedPermit = addRegistration(
          {
            ...linkMetadata,
            fullName: target.issuedToName,
            region: 'ቤኒሻንጉል ጉሙዝ',
            zone: target.issuedToZone || 'አሶሳ ዞን',
            woreda: target.issuedToWoreda || 'አሶሳ ከተማ',
            kebele: livePoliceId?.kebele || 'ቀበሌ 01',
            houseNumber: '-',
            nationality: 'ኢትዮጵያዊ',
            age: 35,
            occupation: isPoliceMember
              ? 'የፖሊስ አባል'
              : target.recipientCustomRole || 'የመንግስት / ሌላ ተቋም',
            positionRole: target.issuedToRankOrRole || 'ባለመሳሪያ',
            phoneNumber: target.issuedToPhone || '',
            nationalIdNumber:
              target.policeDigitalIdNumber ||
              target.faydaIdNumber ||
              target.issuedToIdNumber ||
              target.registryNumber,
            nationalIdIssueDate: livePoliceId?.issueDate || target.policeIdIssueDate || dateStr,
            firearmType: target.firearmType,
            serialNumber: target.serialNumber,
            weaponCode: target.weaponCode,
            bulletCount: bulletsOut,
            magazineCount: magsOut,
            ammoType: ammoOutType,
            ownership: 'የመንግስት',
            mechanism: target.mechanism,
            countryOfOrigin: target.countryOfOrigin,
            manufactureYear: target.manufactureYear,
            registrationDate: dateStr,
            registrationPlace: 'አሶሳ',
            expiryDate: finalExpiryDate,
            photoUrl: target.policeIdPhotoUrl || DEFAULT_SAMPLE_PHOTO,
            ownerSignature: DEFAULT_REGISTRAR_SIGNATURE,
            registrarName: target.requestedBy || target.registrarName || user?.fullName || 'የግምጃ ቤት ባለሙያ',
            registrarSignature: target.requesterSignature || target.registrarSignature || DEFAULT_REGISTRAR_SIGNATURE,
            approverName: finalApprover,
            approverSignature: finalSig,
            armoryRequestedBy: target.requestedBy,
            armoryRequesterSignature: target.requesterSignature,
            armoryApprovedBy: finalApprover,
            armoryApprovedAt: dateStr,
            notes: isPoliceMember
              ? `ከግምጃ ቤት (${target.registryNumber}) በፖሊስ ዲጂታል መታወቂያ (${target.policeDigitalIdNumber}) ወጪ ሆኖ የተላከ — የፈቃድ ጊዜ ከፖሊስ ዲጂታል መታወቂያ ጋር የተያያዘ ነው`
              : `ከግምጃ ቤት (${target.registryNumber}) በግዥ እና ንብረት አስተዳደር ሃላፊ ፈቃድ ወጪ ሆኖ ወደ ወንጀል መከላከል የተላከ — ድጋሚ ማጽደቅ አያስፈልግም`,
          },
          {
            preApproved: true,
            armoryWeaponId: target.id,
            armoryRegistryNumber: target.registryNumber,
            needsLicenseCompletion: true,
          }
        );
      }

      events.unshift({
        id: `aevt-${Date.now() + 1}`,
        action: 'SENT_TO_LICENSING',
        title: 'ቀጥታ ወደ ወንጀል መከላከል የፈቃድ ሲስተም ተላከ',
        date: dateStr,
        timestamp: now,
        actorName: finalApprover,
        recipientName: target.issuedToName,
        notes: `የመታወቂያ ቁጥር ${linkedPermit.idCardNumber} — የወንጀል መከላከል ክፍል ፎቶ እና ቅጽ ሞልቶ ቀጥታ መታወቂያና ሰርቲፊኬት ያትማል፡፡`,
      });
    }

    // Decrease store ammo stock and record issued ammo
    adjustAmmoStock(ammoOutType, -bulletsOut, bulletsOut, -magsOut, magsOut, finalApprover);

    const updatedWeapon: ArmoryWeapon = {
      ...target,
      status: 'በሰው እጅ',
      bulletCount: bulletsOut,
      magazineCount: magsOut,
      expiryLinkedToPoliceId: isPoliceMember,
      policeIdExpiryDate: livePoliceId?.expiryDate || target.policeIdExpiryDate,
      policeIdStatus: livePoliceId?.status || target.policeIdStatus,
      approvedBy: finalApprover,
      approverSignature: finalSig,
      approvedAt: dateStr,
      linkedPermitRecordId: linkedPermit?.id || target.linkedPermitRecordId,
      issuedIdCardNumber: linkedPermit?.idCardNumber || target.issuedIdCardNumber,
      issuedCertNumber: linkedPermit?.certNumber || target.issuedCertNumber,
      printedInLicensing: false,
      notes: cleanNotes || target.notes,
      history: [...events, ...(target.history || [])],
      updatedAt: now,
    };

    setArmoryWeapons((prev) => prev.map((w) => (w.id === weaponId ? updatedWeapon : w)));
    writeArmoryToBothDatabases(weaponId, updatedWeapon);

    return { success: true, linkedPermit };
  };

  // Automatically reconcile Crime Prevention issued/printed ID cards & certificates back onto Armory weapons
  useEffect(() => {
    if (!isHydrated || records.length === 0 || armoryWeapons.length === 0) return;

    const updatesToApply: Array<{ weapon: ArmoryWeapon }> = [];
    const now = new Date().toISOString();
    const dateStr = now.split('T')[0];

    for (const w of armoryWeapons) {
      const serialLower = (w.serialNumber || '').trim().toLowerCase();
      const linked = records.find(
        (r) =>
          (w.linkedPermitRecordId && r.id === w.linkedPermitRecordId) ||
          r.armoryWeaponId === w.id ||
          (w.status === 'በሰው እጅ' && serialLower && (r.serialNumber || '').trim().toLowerCase() === serialLower)
      );
      if (!linked) continue;

      const isCompletedInPrevention = linked.armoryApproved
        ? linked.needsLicenseCompletion === false
        : Boolean(linked.idCardNumber && linked.status === 'የጸደቀ');

      const needsLinkUpdate = w.linkedPermitRecordId !== linked.id;
      const needsIdCardUpdate = (linked.idCardNumber || '') !== (w.issuedIdCardNumber || '');
      const needsCertUpdate = (linked.certNumber || '') !== (w.issuedCertNumber || '');
      const needsPrintedUpdate = isCompletedInPrevention && !w.printedInLicensing;

      if (needsLinkUpdate || needsIdCardUpdate || needsCertUpdate || needsPrintedUpdate) {
        const nextHistory = [...(w.history || [])];
        if (needsPrintedUpdate && !nextHistory.some((ev) => ev.action === 'LICENSE_PRINTED_SYNC' && ev.notes?.includes(linked.idCardNumber))) {
          nextHistory.unshift({
            id: `aevt-sync-${Date.now()}-${w.id.slice(-4)}`,
            action: 'LICENSE_PRINTED_SYNC',
            title: 'በወንጀል መከላከል መታወቂያ እና ሰርቲፊኬት ታትሞ ተመዝግቧል',
            date: dateStr,
            timestamp: now,
            actorName: linked.registrarName || 'የወንጀል መከላከል ሲስተም',
            recipientName: linked.fullName,
            notes: `መታወቂያ ቁጥር ${linked.idCardNumber} • ሰርቲፊኬት ${linked.certNumber} ተሰጥቶ ወደ ግምጃ ቤት ተመልሶ ታይቷል፡፡`,
          });
        }

        updatesToApply.push({
          weapon: {
            ...w,
            linkedPermitRecordId: linked.id,
            issuedIdCardNumber: linked.idCardNumber || w.issuedIdCardNumber,
            issuedCertNumber: linked.certNumber || w.issuedCertNumber,
            printedInLicensing: isCompletedInPrevention ? true : w.printedInLicensing,
            printedAt: needsPrintedUpdate ? dateStr : w.printedAt,
            history: nextHistory,
            updatedAt: now,
          },
        });
      }
    }

    if (updatesToApply.length > 0) {
      const updatedMap = new Map(updatesToApply.map((u) => [u.weapon.id, u.weapon]));
      setArmoryWeapons((prev) => prev.map((w) => updatedMap.get(w.id) || w));
      updatesToApply.forEach(({ weapon }) => {
        writeArmoryToBothDatabases(weapon.id, weapon);
      });
    }
  }, [records, armoryWeapons, isHydrated]);

  const rejectWeaponDispatch = (weaponId: string, reason: string, officerName?: string): boolean => {
    if (user?.role !== 'OFFICIAL') {
      console.warn('RBAC guard: Only OFFICIAL can reject weapon dispatch.');
      return false;
    }
    const target = armoryWeapons.find((w) => w.id === weaponId);
    if (!target) return false;
    const now = new Date().toISOString();
    const actor = sanitizeObjectStrings(officerName || user?.fullName || 'የስራ ሂደት ሃላፊ');
    const cleanReason = sanitizeObjectStrings(reason);

    const event: ArmoryMovementEvent = {
      id: `aevt-${Date.now()}`,
      action: 'DISPATCH_REJECTED',
      title: 'የወጪ ጥያቄ ተመለሰ / ተከለከለ',
      date: now.split('T')[0],
      timestamp: now,
      actorName: actor,
      recipientName: target.issuedToName,
      notes: cleanReason,
    };

    const updatedWeapon: ArmoryWeapon = {
      ...target,
      status: 'በስቶር',
      issuedToName: undefined,
      issuedToPhone: undefined,
      issuedToRankOrRole: undefined,
      issueReason: undefined,
      grantLicensePermit: false,
      history: [event, ...(target.history || [])],
      updatedAt: now,
    };

    setArmoryWeapons((prev) => prev.map((w) => (w.id === weaponId ? updatedWeapon : w)));
    writeArmoryToBothDatabases(weaponId, updatedWeapon);
    return true;
  };

  const returnWeaponToStore = (
    weaponId: string,
    officerName: string,
    reason: string,
    depotLocation?: string,
    returnedBullets?: number,
    returnedMagazines?: number
  ): boolean => {
    if (!user) return false;
    const target = armoryWeapons.find((w) => w.id === weaponId);
    if (!target) return false;
    const now = new Date().toISOString();
    const depot = sanitizeObjectStrings(depotLocation || target.depotLocation || 'ዋና ግምጃ ቤት (አሶሳ)');
    const cleanReason = sanitizeObjectStrings(reason);
    const cleanActor = sanitizeObjectStrings(officerName || user?.fullName || 'የግምጃ ቤት ባለሙያ');
    const retBullets = returnedBullets ?? target.issuedBullets ?? target.bulletCount ?? 0;
    const retMags = returnedMagazines ?? target.issuedMagazines ?? target.magazineCount ?? 0;
    const ammoT = target.issuedAmmoType || target.ammoType;

    const event: ArmoryMovementEvent = {
      id: `aevt-${Date.now()}`,
      action: 'RETURNED_TO_STORE',
      title: 'መሳሪያ ከሰው እጅ ወደ ስቶር (ግምጃ ቤት) ተመለሰ',
      date: now.split('T')[0],
      timestamp: now,
      actorName: cleanActor,
      recipientName: target.issuedToName,
      bulletCount: retBullets,
      magazineCount: retMags,
      ammoType: ammoT,
      notes: `${cleanReason} — ወደ "${depot}" ገቢ ተደርጓል፡፡`,
    };

    // Return ammo back to store
    adjustAmmoStock(ammoT, retBullets, -retBullets, retMags, -retMags, cleanActor);

    const updatedWeapon: ArmoryWeapon = {
      ...target,
      status: 'በስቶር',
      depotLocation: depot,
      intakeReason: 'ከተረካቢ ተመላሽ',
      bulletCount: retBullets,
      magazineCount: retMags,
      issuedToName: undefined,
      issuedToPhone: undefined,
      issuedToRankOrRole: undefined,
      issuedToZone: undefined,
      issuedToWoreda: undefined,
      issuedBullets: 0,
      issuedMagazines: 0,
      history: [event, ...(target.history || [])],
      updatedAt: now,
    };

    setArmoryWeapons((prev) => prev.map((w) => (w.id === weaponId ? updatedWeapon : w)));
    writeArmoryToBothDatabases(weaponId, updatedWeapon);

    // If there is a linked permit record in licensing, mark it surrendered
    if (target.linkedPermitRecordId) {
      surrenderFirearm(target.linkedPermitRecordId, cleanReason, cleanActor, target.issueRefLetter, depot);
    }

    return true;
  };

  const markArmoryWeaponLost = (weaponId: string, officerName: string, reason: string, lostLocation?: string): boolean => {
    if (!user) return false;
    const target = armoryWeapons.find((w) => w.id === weaponId);
    if (!target) return false;
    const now = new Date().toISOString();
    const cleanActor = sanitizeObjectStrings(officerName || user?.fullName || 'ባለሙያ');
    const cleanReason = sanitizeObjectStrings(reason);
    const cleanLocation = sanitizeObjectStrings(lostLocation || '');

    const event: ArmoryMovementEvent = {
      id: `aevt-${Date.now()}`,
      action: 'MARKED_LOST',
      title: 'የጠፋ መሳሪያ ተብሎ ሪፖርት ተመዘገበ (LOST ALERT)',
      date: now.split('T')[0],
      timestamp: now,
      actorName: cleanActor,
      recipientName: target.issuedToName,
      notes: cleanLocation ? `${cleanReason} (ቦታ: ${cleanLocation})` : cleanReason,
    };

    const updatedWeapon: ArmoryWeapon = {
      ...target,
      status: 'የጠፋ',
      lostReportedAt: now,
      lostReason: cleanReason,
      ...(cleanLocation ? { lostLocation: cleanLocation } : {}),
      history: [event, ...(target.history || [])],
      updatedAt: now,
    };

    setArmoryWeapons((prev) => prev.map((w) => (w.id === weaponId ? updatedWeapon : w)));
    writeArmoryToBothDatabases(weaponId, updatedWeapon);

    // Also suspend any linked permit record across both systems
    if (target.linkedPermitRecordId) {
      suspendRegistration(target.linkedPermitRecordId, `የኮሚሽኑ መሳሪያ የጠፋ ተብሎ ተመዝግቧል፡ ${cleanReason}`);
    }

    return true;
  };

  const markArmoryWeaponDamaged = (weaponId: string, officerName: string, reason: string): boolean => {
    if (!user) return false;
    const target = armoryWeapons.find((w) => w.id === weaponId);
    if (!target) return false;
    const now = new Date().toISOString();
    const cleanActor = sanitizeObjectStrings(officerName || user?.fullName || 'የግምጃ ቤት ባለሙያ');
    const cleanReason = sanitizeObjectStrings(reason);

    const event: ArmoryMovementEvent = {
      id: `aevt-${Date.now()}`,
      action: 'MARKED_DAMAGED',
      title: 'የተበላሸ / ጥገና የሚፈልግ ተብሎ ተመዘገበ',
      date: now.split('T')[0],
      timestamp: now,
      actorName: cleanActor,
      recipientName: target.issuedToName,
      notes: cleanReason,
    };

    // If it was in person's custody, return attached ammo tracking and bring weapon into damaged registry
    if (target.status === 'በሰው እጅ' && ((target.issuedBullets || 0) > 0 || (target.issuedMagazines || 0) > 0)) {
      adjustAmmoStock(
        target.issuedAmmoType || target.ammoType,
        target.issuedBullets || 0,
        -(target.issuedBullets || 0),
        target.issuedMagazines || 0,
        -(target.issuedMagazines || 0),
        cleanActor
      );
    }

    const updatedWeapon: ArmoryWeapon = {
      ...target,
      status: 'የተበላሸ',
      condition: 'የተበላሸ',
      damageReportedAt: now,
      damageReason: cleanReason,
      issuedToName: undefined,
      issuedToPhone: undefined,
      issuedToRankOrRole: undefined,
      issuedToZone: undefined,
      issuedToWoreda: undefined,
      issuedBullets: 0,
      issuedMagazines: 0,
      history: [event, ...(target.history || [])],
      updatedAt: now,
    };

    setArmoryWeapons((prev) => prev.map((w) => (w.id === weaponId ? updatedWeapon : w)));
    writeArmoryToBothDatabases(weaponId, updatedWeapon);
    return true;
  };

  const repairArmoryWeapon = (weaponId: string, officerName: string, depotLocation?: string, notes?: string): boolean => {
    if (!user) return false;
    const target = armoryWeapons.find((w) => w.id === weaponId);
    if (!target) return false;
    const now = new Date().toISOString();
    const cleanActor = sanitizeObjectStrings(officerName || user?.fullName || 'የግምጃ ቤት ባለሙያ');
    const depot = sanitizeObjectStrings(depotLocation || target.depotLocation || 'ዋና ግምጃ ቤት (አሶሳ)');
    const cleanNotes = sanitizeObjectStrings(notes || 'ጥገና ተጠናቆ ወደ የሚሰሩ መሳሪያዎች ስቶር ገብቷል፡፡');

    const event: ArmoryMovementEvent = {
      id: `aevt-${Date.now()}`,
      action: 'REPAIRED_TO_STORE',
      title: 'ተጠግኖ ወደ የሚሰሩ መሳሪያዎች (በስቶር) ተመለሰ',
      date: now.split('T')[0],
      timestamp: now,
      actorName: cleanActor,
      notes: cleanNotes,
    };

    const updatedWeapon: ArmoryWeapon = {
      ...target,
      status: 'በስቶር',
      condition: 'ጥሩ',
      depotLocation: depot,
      damageReason: undefined,
      history: [event, ...(target.history || [])],
      updatedAt: now,
    };

    setArmoryWeapons((prev) => prev.map((w) => (w.id === weaponId ? updatedWeapon : w)));
    writeArmoryToBothDatabases(weaponId, updatedWeapon);
    return true;
  };

  const recordDutyShotsFired = (
    weaponId: string,
    bulletsFired: number,
    officerName: string,
    reason: string,
    incidentDate?: string,
    refLetter?: string
  ): boolean => {
    if (!user) return false;
    const target = armoryWeapons.find((w) => w.id === weaponId);
    if (!target || bulletsFired <= 0) return false;

    const now = new Date().toISOString();
    const dateStr = incidentDate || now.split('T')[0];
    const cleanActor = sanitizeObjectStrings(officerName || user?.fullName || 'የግምጃ ቤት ባለሙያ');
    const cleanReason = sanitizeObjectStrings(reason || 'በስራ ግዳጅ ላይ የተተኮሰ');
    const cleanRef = sanitizeObjectStrings(refLetter || '');

    const currentIssued = target.issuedBullets ?? target.bulletCount ?? 0;
    const deductedCount = Math.min(currentIssued, Math.max(0, Math.floor(bulletsFired)));
    const remainingBullets = Math.max(0, currentIssued - Math.floor(bulletsFired));
    const totalFired = (target.totalBulletsFired || 0) + Math.floor(bulletsFired);
    const ammoT = target.issuedAmmoType || target.ammoType;

    // Reduce active issued ammo stock by the expended bullets
    if (deductedCount > 0) {
      adjustAmmoStock(ammoT, 0, -deductedCount, 0, 0, cleanActor);
    }

    const event: ArmoryMovementEvent = {
      id: `aevt-${Date.now()}`,
      action: 'SHOTS_FIRED',
      title: `በስራ ላይ ተኩስ ተመዘገበ (${Math.floor(bulletsFired)} ጥይት ተተኩሷል)`,
      date: dateStr,
      timestamp: now,
      actorName: cleanActor,
      recipientName: target.issuedToName,
      bulletCount: Math.floor(bulletsFired),
      ammoType: ammoT,
      referenceLetterNo: cleanRef || undefined,
      notes: `${cleanReason} • ቀሪ ጥይት በተረካቢው እጅ፡ ${remainingBullets}`,
    };

    const updatedWeapon: ArmoryWeapon = {
      ...target,
      ...(target.status === 'በሰው እጅ' ? { issuedBullets: remainingBullets } : {}),
      bulletCount: remainingBullets,
      totalBulletsFired: totalFired,
      lastFiredAt: dateStr,
      lastFiredReason: cleanReason,
      history: [event, ...(target.history || [])],
      updatedAt: now,
    };

    setArmoryWeapons((prev) => prev.map((w) => (w.id === weaponId ? updatedWeapon : w)));
    writeArmoryToBothDatabases(weaponId, updatedWeapon);

    // Reflect remaining bullets in linked permit record if present
    if (target.linkedPermitRecordId) {
      updateRegistration(target.linkedPermitRecordId, {
        bulletCount: remainingBullets,
        updatedAt: now,
      });
    }

    return true;
  };

  const deductWeaponFromStrength = (
    weaponId: string,
    category: string,
    officerName: string,
    reason: string,
    orderRef?: string,
    options?: {
      scope?: 'FULL_WEAPON' | 'AMMO_ONLY';
      deductedBullets?: number;
      deductedMagazines?: number;
      updatePermitInPrevention?: boolean;
    }
  ): boolean => {
    if (!user) return false;
    const target = armoryWeapons.find((w) => w.id === weaponId);
    if (!target) return false;

    const now = new Date().toISOString();
    const dateStr = now.split('T')[0];
    const cleanCategory = sanitizeObjectStrings(category || 'ተወስዷል / ወድሟል');
    const cleanActor = sanitizeObjectStrings(officerName || user?.fullName || 'የግምጃ ቤት ባለሙያ');
    const cleanReason = sanitizeObjectStrings(reason);
    const cleanOrderRef = sanitizeObjectStrings(orderRef || '');
    const ammoT = target.issuedAmmoType || target.ammoType;

    const scope = options?.scope || 'FULL_WEAPON';
    const currentHeldBullets =
      target.status === 'በሰው እጅ' || target.status === 'የወጪ ጥያቄ'
        ? target.issuedBullets ?? target.bulletCount ?? 0
        : target.bulletCount || 0;
    const currentHeldMags =
      target.status === 'በሰው እጅ' || target.status === 'የወጪ ጥያቄ'
        ? target.issuedMagazines ?? target.magazineCount ?? 0
        : target.magazineCount || 0;

    const bulletsToDeduct =
      options?.deductedBullets !== undefined
        ? Math.min(currentHeldBullets, Math.max(0, Math.floor(options.deductedBullets)))
        : currentHeldBullets;
    const magsToDeduct =
      options?.deductedMagazines !== undefined
        ? Math.min(currentHeldMags, Math.max(0, Math.floor(options.deductedMagazines)))
        : scope === 'FULL_WEAPON'
        ? currentHeldMags
        : 0;

    const remainingBullets = Math.max(0, currentHeldBullets - bulletsToDeduct);
    const remainingMags = Math.max(0, currentHeldMags - magsToDeduct);

    // Adjust ammo stock tracking by the deducted bullets/magazines
    if (target.status === 'በሰው እጅ' || target.status === 'የወጪ ጥያቄ') {
      if (bulletsToDeduct > 0 || magsToDeduct > 0) {
        adjustAmmoStock(ammoT, 0, -bulletsToDeduct, 0, -magsToDeduct, cleanActor);
      }
    } else if (target.status === 'በስቶር') {
      if (bulletsToDeduct > 0 || magsToDeduct > 0) {
        adjustAmmoStock(ammoT, -bulletsToDeduct, 0, -magsToDeduct, 0, cleanActor);
      }
    }

    const isAmmoOnly = scope === 'AMMO_ONLY';
    const event: ArmoryMovementEvent = {
      id: `aevt-${Date.now()}`,
      action: 'DEDUCTED_FROM_STRENGTH',
      title: isAmmoOnly
        ? `ጥይት ከሃይል ተቀነሰ (${bulletsToDeduct} ጥይት ተቀንሶ ${remainingBullets} ቀሪ)`
        : `ከኮሚሽኑ ሃይል ተቀነሰ (${cleanCategory})`,
      date: dateStr,
      timestamp: now,
      actorName: cleanActor,
      recipientName: target.issuedToName,
      bulletCount: bulletsToDeduct,
      magazineCount: magsToDeduct,
      ammoType: ammoT,
      referenceLetterNo: cleanOrderRef || undefined,
      notes: `${cleanCategory}: ${cleanReason} • የነበረው ጥይት ${currentHeldBullets} → የተቀነሰው ${bulletsToDeduct} → ቀሪ ${remainingBullets}`,
    };

    const updatedWeapon: ArmoryWeapon = {
      ...target,
      status: isAmmoOnly ? target.status : 'ከሃይል የተቀነሰ',
      deductedFromStrengthAt: dateStr,
      deductionCategory: cleanCategory,
      deductionReason: cleanReason,
      deductionOrderRef: cleanOrderRef || undefined,
      deductedBy: cleanActor,
      lastStrengthDeductedBullets: bulletsToDeduct,
      lastStrengthDeductedMagazines: magsToDeduct,
      issuedBullets: isAmmoOnly ? remainingBullets : 0,
      issuedMagazines: isAmmoOnly ? remainingMags : 0,
      bulletCount: isAmmoOnly ? remainingBullets : 0,
      magazineCount: isAmmoOnly ? remainingMags : 0,
      history: [event, ...(target.history || [])],
      updatedAt: now,
    };

    setArmoryWeapons((prev) => prev.map((w) => (w.id === weaponId ? updatedWeapon : w)));
    writeArmoryToBothDatabases(weaponId, updatedWeapon);

    // Sync to Crime Prevention:
    // - If AMMO_ONLY (or updatePermitInPrevention requested), update remaining bullet count & flag permit for ID/Cert adjustment
    // - If FULL_WEAPON without permit change request, suspend linked permit across both systems
    if (target.linkedPermitRecordId) {
      if (isAmmoOnly || options?.updatePermitInPrevention) {
        updateRegistration(target.linkedPermitRecordId, {
          bulletCount: remainingBullets,
          magazineCount: remainingMags,
          needsLicenseCompletion: true,
          notes: `ከሃይል ቅነሳ (${cleanCategory}) በኋላ ቀሪ ጥይት ወደ ${remainingBullets} ተስተካክሏል — መታወቂያና ሰርቲፊኬት በወንጀል መከላከል እንዲስተካከል ተልኳል፡፡`,
          updatedAt: now,
        });
      } else {
        suspendRegistration(
          target.linkedPermitRecordId,
          `መሳሪያው ከሃይል ተቀንሷል (${cleanCategory})፡ ${cleanReason}${cleanOrderRef ? ` [ውሳኔ ቁጥር፡ ${cleanOrderRef}]` : ''}`
        );
      }
    }

    return true;
  };

  const requestAmmoSupplement = (
    weaponId: string,
    data: {
      addBullets: number;
      addMagazines: number;
      ammoType: string;
      reason: string;
      refLetter?: string;
      requestedBy?: string;
      requesterSignature?: string;
      updatePermitInPrevention?: boolean;
    }
  ): boolean => {
    if (!user) return false;
    const target = armoryWeapons.find((w) => w.id === weaponId);
    if (!target || (data.addBullets <= 0 && data.addMagazines <= 0)) return false;

    const now = new Date().toISOString();
    const actor = sanitizeObjectStrings(data.requestedBy || user.fullName || 'የግምጃ ቤት አድሚን');
    const actorSig = data.requesterSignature || branding.defaultRegistrarSignature;
    const cleanReason = sanitizeObjectStrings(data.reason || 'በሃይል ቅነሳ / በስራ ምክንያት ተጨማሪ ጥይት');
    const cleanRef = sanitizeObjectStrings(data.refLetter || '');

    const event: ArmoryMovementEvent = {
      id: `aevt-${Date.now()}`,
      action: 'AMMO_SUPPLEMENT_REQUESTED',
      title: `ተጨማሪ ጥይት/ካርታ ወጪ ጥያቄ (+${data.addBullets} ጥይት / +${data.addMagazines} ካርታ)`,
      date: now.split('T')[0],
      timestamp: now,
      actorName: actor,
      actorSignature: actorSig,
      recipientName: target.issuedToName,
      bulletCount: data.addBullets,
      magazineCount: data.addMagazines,
      ammoType: data.ammoType,
      referenceLetterNo: cleanRef || undefined,
      notes: cleanReason,
    };

    const updatedWeapon: ArmoryWeapon = {
      ...target,
      pendingAmmoSupplement: {
        addBullets: Math.max(0, Math.floor(data.addBullets)),
        addMagazines: Math.max(0, Math.floor(data.addMagazines)),
        ammoType: sanitizeObjectStrings(data.ammoType || target.issuedAmmoType || target.ammoType),
        reason: cleanReason,
        refLetter: cleanRef || undefined,
        requestedBy: actor,
        requesterSignature: actorSig,
        requestedAt: now,
        updatePermitInPrevention: data.updatePermitInPrevention ?? true,
      },
      history: [event, ...(target.history || [])],
      updatedAt: now,
    };

    setArmoryWeapons((prev) => prev.map((w) => (w.id === weaponId ? updatedWeapon : w)));
    writeArmoryToBothDatabases(weaponId, updatedWeapon);
    return true;
  };

  const approveAmmoSupplement = (
    weaponId: string,
    approverName?: string,
    approverSignature?: string
  ): boolean => {
    if (user?.role !== 'OFFICIAL') return false;
    const target = armoryWeapons.find((w) => w.id === weaponId);
    if (!target || !target.pendingAmmoSupplement) return false;

    const supp = target.pendingAmmoSupplement;
    const now = new Date().toISOString();
    const dateStr = now.split('T')[0];
    const finalApprover = sanitizeObjectStrings(
      approverName || user.fullName || credentials.official.fullName || 'የግዥ እና ንብረት አስተዳደር ሃላፊ'
    );
    const finalSig = approverSignature || branding.defaultApproverSignature;

    const newTotalBullets = (target.issuedBullets ?? target.bulletCount ?? 0) + supp.addBullets;
    const newTotalMags = (target.issuedMagazines ?? target.magazineCount ?? 0) + supp.addMagazines;

    adjustAmmoStock(
      supp.ammoType,
      -supp.addBullets,
      supp.addBullets,
      -supp.addMagazines,
      supp.addMagazines,
      finalApprover
    );

    const event: ArmoryMovementEvent = {
      id: `aevt-${Date.now()}`,
      action: 'AMMO_SUPPLEMENT_APPROVED',
      title: `ተጨማሪ ጥይት ወጪ ጸደቀ (+${supp.addBullets} ጥይት → አዲስ ድምር ${newTotalBullets})`,
      date: dateStr,
      timestamp: now,
      actorName: finalApprover,
      actorSignature: finalSig,
      recipientName: target.issuedToName,
      bulletCount: supp.addBullets,
      magazineCount: supp.addMagazines,
      ammoType: supp.ammoType,
      referenceLetterNo: supp.refLetter,
      notes: `${supp.reason} • ወደ ወንጀል መከላከል መታወቂያ ማስተካከያ ተልኳል`,
    };

    const updatedWeapon: ArmoryWeapon = {
      ...target,
      issuedBullets: newTotalBullets,
      bulletCount: newTotalBullets,
      issuedMagazines: newTotalMags,
      magazineCount: newTotalMags,
      pendingAmmoSupplement: undefined,
      history: [event, ...(target.history || [])],
      updatedAt: now,
    };

    setArmoryWeapons((prev) => prev.map((w) => (w.id === weaponId ? updatedWeapon : w)));
    writeArmoryToBothDatabases(weaponId, updatedWeapon);

    if (target.linkedPermitRecordId) {
      updateRegistration(target.linkedPermitRecordId, {
        bulletCount: newTotalBullets,
        magazineCount: newTotalMags,
        needsLicenseCompletion: supp.updatePermitInPrevention ?? true,
        notes: `ከግምጃ ቤት በጸደቀ ተጨማሪ ወጪ (+${supp.addBullets} ጥይት) አዲስ ድምር ${newTotalBullets} ጥይት ተስተካክሏል — መታወቂያ/ሰርቲፊኬት በወንጀል መከላከል እንዲታተም ተልኳል`,
        updatedAt: now,
      });
    }

    return true;
  };

  const lookupPoliceDigitalId = async (digitalIdNumber: string): Promise<PoliceDigitalIdRecord | null> => {
    const rawTrimmed = (digitalIdNumber || '').trim();
    const clean = rawTrimmed.toLowerCase();
    if (!clean) return null;
    const cleanCompact = clean.replace(/[\s\-_]/g, '');
    setPoliceIdError(null);

    const localMatch =
      policeDigitalIds.find((p) => (p.digitalIdNumber || '').trim().toLowerCase() === clean) ||
      policeDigitalIds.find(
        (p) => (p.digitalIdNumber || '').trim().toLowerCase().replace(/[\s\-_]/g, '') === cleanCompact
      );

    // Ensure external Police Digital ID Firebase client & anonymous/staff auth are ready
    let extDb = getPoliceIdDb();
    if (!extDb && policeIdConnection.enabled && policeIdConnection.apiKey && policeIdConnection.projectId) {
      extDb = await initPoliceIdFirebaseClient(policeIdConnection);
    }
    if (extDb) {
      await ensurePoliceIdSignedIn();
    }

    const isBgPoliceId = policeIdConnection.projectId === 'bg-police-id-system';
    const dbsToCheck: Array<{ client: any; cols: string[]; isExternal: boolean }> = [];
    if (extDb) {
      const configuredCol = policeIdConnection.collectionName?.trim() || 'ids';
      dbsToCheck.push({
        client: extDb,
        isExternal: true,
        cols: isBgPoliceId
          ? [configuredCol || 'ids', 'ids']
          : [
              configuredCol,
              'ids',
              'police_digital_ids',
              'digital_ids',
              'police_members',
              'officers',
              'members',
              'employees',
            ],
      });
    }
    if (db) dbsToCheck.push({ client: db, cols: ['police_digital_ids'], isExternal: false });
    if (partnerDb) dbsToCheck.push({ client: partnerDb, cols: ['police_digital_ids'], isExternal: false });

    const candidates = Array.from(new Set([rawTrimmed, rawTrimmed.toUpperCase(), rawTrimmed.toLowerCase()]));
    let lastExtPermissionError: string | null = null;
    let anyExternalQueryAllowed = false;

    const cacheAndReturn = (matched: PoliceDigitalIdRecord): PoliceDigitalIdRecord => {
      policeIdExternalMapRef.current.set(matched.digitalIdNumber.toLowerCase(), matched);
      setPoliceDigitalIds((prev) => {
        const exists = prev.some(
          (p) => p.digitalIdNumber.toLowerCase() === matched.digitalIdNumber.toLowerCase()
        );
        return exists
          ? prev.map((p) =>
              p.digitalIdNumber.toLowerCase() === matched.digitalIdNumber.toLowerCase() ? matched : p
            )
          : [matched, ...prev];
      });
      setPoliceIdError(null);
      setPoliceIdSyncStatus('synced');
      return matched;
    };

    for (const target of dbsToCheck) {
      for (const colName of Array.from(new Set(target.cols))) {
        const colRef = collection(target.client, colName);

        // 1. Targeted indexed queries strictly capped with limit(1) (matches bg-police-id-system rules)
        const queryFields =
          target.isExternal && isBgPoliceId
            ? ['id_number', 'badge_number']
            : ['id_number', 'digitalIdNumber', 'badge_number', 'policeIdNumber', 'idNumber'];
        for (const field of queryFields) {
          for (const cand of candidates) {
            try {
              const qSnap = await getDocs(query(colRef, where(field, '==', cand), limit(1)));
              if (target.isExternal) anyExternalQueryAllowed = true;
              if (!qSnap.empty) {
                for (const d of qSnap.docs) {
                  const raw = d.data();
                  if (raw?.deleted === true) continue;
                  const norm = normalizeRawPoliceIdDoc(d.id, raw);
                  if (norm.digitalIdNumber) {
                    return cacheAndReturn(norm);
                  }
                }
              }
            } catch (err: any) {
              if (target.isExternal && err?.code === 'permission-denied') {
                lastExtPermissionError = err?.code;
              }
            }
          }
        }

        // 2. Direct document ID lookup (/ids/{id_number})
        for (const cand of candidates) {
          try {
            const dRef = doc(target.client, colName, cand);
            const dSnap = await getDocFromServer(dRef).catch(() => getDoc(dRef));
            if (target.isExternal) anyExternalQueryAllowed = true;
            if (dSnap.exists()) {
              const raw = dSnap.data();
              if (raw?.deleted !== true) {
                const norm = normalizeRawPoliceIdDoc(dSnap.id, raw);
                if (norm.digitalIdNumber) {
                  return cacheAndReturn(norm);
                }
              }
            }
          } catch (err: any) {
            if (target.isExternal && err?.code === 'permission-denied') {
              lastExtPermissionError = err?.code;
            }
          }
        }

        // 3. Full collection scan fallback (for staff / primary DB)
        try {
          const snap = await getDocsFromServer(colRef).catch(() => getDocs(colRef));
          if (target.isExternal) anyExternalQueryAllowed = true;
          let matched: PoliceDigitalIdRecord | null = null;
          snap.forEach((d) => {
            if (matched) return;
            const raw = d.data();
            if (raw?.deleted === true) return;
            const norm = normalizeRawPoliceIdDoc(d.id, raw);
            const normId = norm.digitalIdNumber.toLowerCase();
            const badge = String(raw?.badge_number || '').trim().toLowerCase();
            if (
              normId === clean ||
              badge === clean ||
              normId.replace(/[\s\-_]/g, '') === cleanCompact
            ) {
              matched = norm;
            }
          });
          if (matched) {
            return cacheAndReturn(matched);
          }
        } catch (err: any) {
          if (target.isExternal && err?.code === 'permission-denied') {
            lastExtPermissionError = err?.code;
          }
        }
      }
    }

    if (localMatch) {
      return localMatch;
    }

    if (anyExternalQueryAllowed) {
      setPoliceIdSyncStatus('synced');
      setPoliceIdError(null);
    } else if (lastExtPermissionError === 'permission-denied') {
      setPoliceIdError(
        `ከውጪው የፖሊስ ዲጂታል መታወቂያ ዳታቤዝ (${policeIdConnection.projectId}) ማንበብ ተከልክሏል (Firestore permission-denied)፡፡ በbg-police-id-system Firestore Rules ውስጥ '/ids' ለማንበብ እንዲፈቀድ ያድርጉ፡፡`
      );
      setPoliceIdSyncStatus('offline');
    }

    return null;
  };

  const addOrUpdatePoliceDigitalId = (
    data: Omit<PoliceDigitalIdRecord, 'id' | 'updatedAt'> & { id?: string }
  ): PoliceDigitalIdRecord => {
    const clean = sanitizeObjectStrings(data);
    const now = new Date().toISOString();
    const existing = policeDigitalIds.find(
      (p) =>
        (clean.id && p.id === clean.id) ||
        p.digitalIdNumber.trim().toLowerCase() === clean.digitalIdNumber.trim().toLowerCase()
    );

    const record: PoliceDigitalIdRecord = {
      ...clean,
      id: existing?.id || `pol-${Date.now()}`,
      updatedAt: now,
    };

    setPoliceDigitalIds((prev) =>
      existing ? prev.map((p) => (p.id === existing.id ? record : p)) : [record, ...prev]
    );

    if (db) {
      setDoc(doc(db, 'police_digital_ids', record.id), sanitizeForFirestore(record) as Record<string, any>, {
        merge: true,
      }).catch(() => {});
    }
    const extDb = getPoliceIdDb();
    if (extDb) {
      const colName = policeIdConnection.collectionName?.trim() || 'police_digital_ids';
      setDoc(doc(extDb, colName, record.id), sanitizeForFirestore(record) as Record<string, any>, {
        merge: true,
      }).catch(() => {});
    }

    return record;
  };

  const renewPoliceDigitalId = (
    digitalIdNumber: string,
    newExpiryDate: string,
    status: 'ACTIVE' | 'EXPIRED' | 'SUSPENDED' = 'ACTIVE'
  ): boolean => {
    const clean = (digitalIdNumber || '').trim().toLowerCase();
    const existing = policeDigitalIds.find((p) => p.digitalIdNumber.trim().toLowerCase() === clean);
    if (!existing) return false;
    const now = new Date().toISOString();
    addOrUpdatePoliceDigitalId({
      ...existing,
      expiryDate: newExpiryDate,
      status,
      lastRenewedAt: status === 'ACTIVE' ? now : existing.lastRenewedAt,
    });
    return true;
  };

  const signInPoliceIdSystem = async (
    email: string,
    password: string
  ): Promise<{ success: boolean; message: string }> => {
    if (!policeIdConnection.enabled) {
      return { success: false, message: 'የውጪው የፖሊስ ዲጂታል መታወቂያ ግንኙነት አልነቃም፡፡' };
    }
    if (!getPoliceIdDb()) {
      await initPoliceIdFirebaseClient(policeIdConnection);
    }
    const res = await signInPoliceIdAuth(email, password);
    if (res.ok) {
      setPoliceIdAuthEmail(res.email || email.trim());
      setPoliceIdError(null);
      setPoliceIdAuthRevision((n) => n + 1);
      return {
        success: true,
        message: `በ${res.email || email.trim()} ወደ bg-police-id-system በተሳካ ሁኔታ ተገብቷል!`,
      };
    }
    return {
      success: false,
      message:
        res.error === 'auth/invalid-credential' || res.error === 'auth/wrong-password' || res.error === 'auth/user-not-found'
          ? 'የbg-police-id-system ኢሜይል ወይም የይለፍ ቃል ትክክል አይደለም፡፡'
          : `መግባት አልተቻለም (${res.error || 'ስህተት'})`,
    };
  };

  const signOutPoliceIdSystem = async (): Promise<void> => {
    await signOutPoliceIdAuth();
    setPoliceIdAuthEmail(null);
    setPoliceIdAuthRevision((n) => n + 1);
  };

  const connectPoliceIdDatabase = async (config: PoliceIdFirebaseConfig): Promise<boolean> => {
    setPoliceIdConnection(config);
    idbSet('police_id_connection', config);
    try {
      localStorage.setItem(STORAGE_KEYS.POLICE_ID_CONN, JSON.stringify(config));
    } catch {}
    if (db) {
      await setDoc(doc(db, 'system_config', 'police_id_connection'), sanitizeForFirestore(config) as Record<string, any>, {
        merge: true,
      }).catch(() => {});
    }
    if (config.enabled) {
      const client = await initPoliceIdFirebaseClient(config);
      return Boolean(client);
    }
    await initPoliceIdFirebaseClient(config);
    return true;
  };

  const addOrUpdateAmmunitionStock = (
    data: Omit<AmmunitionStock, 'id' | 'updatedAt'> & { id?: string }
  ): AmmunitionStock => {
    const cleanData = sanitizeObjectStrings(data);
    const now = new Date().toISOString();
    const existing = cleanData.id ? ammunitionStock.find((a) => a.id === cleanData.id) : undefined;
    const stockItem: AmmunitionStock = {
      ...cleanData,
      id: existing ? existing.id : `ammo-${Date.now()}`,
      updatedAt: now,
    };

    setAmmunitionStock((prev) => {
      if (existing) {
        return prev.map((a) => (a.id === existing.id ? stockItem : a));
      }
      return [stockItem, ...prev];
    });
    writeAmmoToBothDatabases(stockItem.id, stockItem);
    return stockItem;
  };

  const verifyGovernmentSerial = (serialNumber: string): GovernmentVerificationResult => {
    const clean = (serialNumber || '').trim().toLowerCase();
    if (!clean) {
      return {
        status: 'NOT_FOUND_IN_ARMORY',
        message: 'ንምራ ቁጥር አልገባም',
      };
    }

    const match = armoryWeapons.find(
      (w) => (w.serialNumber || '').trim().toLowerCase() === clean
    );

    if (!match) {
      return {
        status: 'NOT_FOUND_IN_ARMORY',
        message: '⚠️ ይህ የመንግስት መሳሪያ (ንምራ ቁጥር) በኮሚሽኑ ግምጃ ቤት መዝገብ ውስጥ አልተገኘም!',
      };
    }

    if (match.status === 'የጠፋ') {
      return {
        status: 'LOST',
        weapon: match,
        seizeRecommended: true,
        message: `🚨 ጥብቅ ማስጠንቀቂያ (የተሰረቀ / የጠፋ — ወዲያውኑ ይያዝ)፡ ይህ የኮሚሽኑ መሳሪያ (${match.registryNumber}) ከግምጃ ቤት ወይም ከተረካቢ (${match.issuedToName || 'ስቶር'}) የተሰረቀ / የጠፋ ተብሎ የተመዘገበ ነው! ፈቃድ አይሰጠውም፤ ወዲያውኑ ይያዝ!`,
      };
    }

    if (match.status === 'ከሃይል የተቀነሰ') {
      return {
        status: 'DEDUCTED_FROM_STRENGTH',
        weapon: match,
        seizeRecommended: true,
        message: `🚨 ማስጠንቀቂያ (ከሃይል የተቀነሰ — ይጣራ / ይያዝ)፡ ይህ መሳሪያ (${match.registryNumber}) «${match.deductionCategory || 'ከሃይል የተቀነሰ'}» ተብሎ ከኮሚሽኑ ሃይል የተቀነሰ ነው (${match.deductionReason || '-'})! ፈቃድ ሊሰጠው አይገባም!`,
      };
    }

    if (match.status === 'በስቶር') {
      return {
        status: 'IN_STORE_ALERT',
        weapon: match,
        seizeRecommended: true,
        message: `🚨 ጥብቅ ማስጠንቀቂያ (ያለፈቃድ ከስቶር የወጣ — ይያዝ!)፡ ይህ መሳሪያ (${match.registryNumber}) በኮሚሽኑ ${match.depotLocation} «በስቶር ውስጥ ያለ» ተብሎ የተመዘገበ ነው! ወጪ ሳይፈቀድ ከግምጃ ቤት ውጭ ከተገኘ ወይም ፈቃድ ለማውጣት ከመጣ ወዲያውኑ ይያዝ!`,
      };
    }

    if (match.status === 'የተበላሸ') {
      return {
        status: 'DAMAGED',
        weapon: match,
        seizeRecommended: true,
        message: `⚠️ ማስጠንቀቂያ (የተበላሸ / ጥገና ላይ ያለ)፡ ይህ የኮሚሽኑ መሳሪያ (${match.registryNumber}) በ ${match.depotLocation} ውስጥ «የተበላሸ» ተብሎ የተመዘገበ ነው — ከስቶር ውጭ ከተገኘ ይጣራ!`,
      };
    }

    const locationDesc =
      match.status === 'በሰው እጅ'
        ? `በህጋዊ ወጪ በ ${match.issuedToName || 'ተረካቢ'} እጅ ያለ (ከ ${match.depotLocation} የወጣ — ሌላ ሰው ይዞት ከመጣ የተሰረቀ መሆኑ ተረጋግጦ ይያዝ!)`
        : `በ ${match.depotLocation} — የወጪ ማጽደቂያ በመጠባበቅ ላይ`;

    return {
      status: 'VERIFIED_COMMISSION',
      weapon: match,
      seizeRecommended: false,
      message: `✅ የኮሚሽኑ ንብረት መሆኑ ተረጋግጧል (${match.registryNumber}) — ${locationDesc}`,
    };
  };

  return (
    <SystemContext.Provider
      value={{
        user,
        credentials,
        login,
        logout,
        updateAdminCredentials,
        updateOfficialCredentials,
        updateOwnOfficialCredentials,
        resetCredentialsToDefault,
        records,
        armoryWeapons,
        ammunitionStock,
        policeDigitalIds,
        policeIdConnection,
        policeIdSyncStatus,
        policeIdError,
        policeIdAuthEmail,
        signInPoliceIdSystem,
        signOutPoliceIdSystem,
        branding,
        firestoreStatus,
        partnerSyncStatus,
        isRefreshing,
        refreshFromFirestore,
        updateBranding,
        resetBrandingToDefaults,
        addRegistration,
        updateRegistration,
        deleteRegistration,
        approveRegistration,
        rejectRegistration,
        suspendRegistration,
        renewRegistration,
        sendWarningNotice,
        surrenderFirearm,
        replaceFirearm,
        increaseAmmunition,
        reissueFirearm,
        getNextIdCardNumber,
        getNextCertNumber,
        getNextArmoryRegistryNumber,
        addArmoryWeapon,
        updateArmoryWeapon,
        deleteArmoryWeapon,
        requestWeaponDispatch,
        approveWeaponDispatch,
        rejectWeaponDispatch,
        returnWeaponToStore,
        markArmoryWeaponLost,
        markArmoryWeaponDamaged,
        repairArmoryWeapon,
        recordDutyShotsFired,
        deductWeaponFromStrength,
        requestAmmoSupplement,
        approveAmmoSupplement,
        lookupPoliceDigitalId,
        addOrUpdatePoliceDigitalId,
        renewPoliceDigitalId,
        connectPoliceIdDatabase,
        addOrUpdateAmmunitionStock,
        verifyGovernmentSerial,
      }}
    >
      {children}
    </SystemContext.Provider>
  );
};

export const useSystem = () => {
  const context = useContext(SystemContext);
  if (!context) {
    throw new Error('useSystem must be used within a SystemProvider');
  }
  return context;
};
