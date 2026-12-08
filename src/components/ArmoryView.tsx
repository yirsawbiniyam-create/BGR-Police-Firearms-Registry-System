import React, { useState } from 'react';
import { useSystem } from '../context/SystemContext.tsx';
import {
  ArmoryWeapon,
  AmmunitionStock,
  FirearmMechanism,
  FirearmRegistration,
  PoliceDigitalIdRecord,
  RecipientCategory,
} from '../types/index.ts';
import { SignatureModal } from './SignatureModal.tsx';
import { PoliceDigitalIdPreview } from './PoliceDigitalIdPreview.tsx';
import { compressImage } from '../utils/imageCompressor.ts';
import { DEFAULT_REGISTRAR_SIGNATURE } from '../utils/assets.ts';
import {
  Warehouse,
  Plus,
  Search,
  Send,
  RotateCcw,
  AlertTriangle,
  History,
  CheckCircle2,
  Clock,
  Crosshair,
  ShieldCheck,
  IdCard,
  FileBarChart2,
  Package,
  Edit3,
  X,
  Trash2,
  Check,
  ShieldAlert,
  Wrench,
  Printer,
  PenTool,
  FileBadge,
  Flame,
  ArchiveX,
  Eye,
  BadgeCheck,
  Users,
  Upload,
  Image as ImageIcon,
  ArrowRight,
  ArrowLeft,
  PlusCircle,
  KeyRound,
  LogIn,
  Loader2,
} from 'lucide-react';

interface ArmoryViewProps {
  onNavigateToDispatchForm: (weaponId?: string) => void;
  onViewRecord: (record: FirearmRegistration, targetView: 'idCard' | 'certificate') => void;
  onNavigateToApprovals: () => void;
  onNavigateToReports: () => void;
}

const CUSTOM_OPTION = '__CUSTOM__';

const WEAPON_TYPE_OPTIONS = [
  'ክላሽንኮቭ (AK-47)',
  'ብሬን (Bren Gun)',
  'ዲሽቃ (DShK 12.7mm)',
  'ሽጉጥ (Makarov 9mm)',
  'ሽጉጥ (Star / Beretta / Glock)',
  'ስናይፐር (SVD Dragunov)',
  'ኤም-16 (M-16)',
  'ፒኬኤም (PKM)',
  'አርፒጂ (RPG-7)',
];

const AMMO_TYPE_OPTIONS = [
  'የክላሽንኮቭ (7.62×39mm)',
  'የብሬን (7.62×51mm / .303)',
  'የዲሽቃ (12.7×108mm)',
  'የሽጉጥ (9×18mm / 9×19mm)',
  'የስናይፐር (7.62×54mmR)',
  'የኤም-16 (5.56×45mm)',
];

const DEPOT_OPTIONS = [
  'ዋና ግምጃ ቤት (አሶሳ)',
  'ልዩ ኃይል ግምጃ ቤት',
  'አሶሳ ዞን ስቶር',
  'መተከል ዞን ስቶር',
  'ካማሺ ዞን ስቶር',
  'ማኦ ኮሞ ስቶር',
];

const INTAKE_REASON_OPTIONS = [
  'በግዢ',
  'በውርስ',
  'የተገኘ',
  'በብልሽት',
  'ለመቀየር',
  'ከተረካቢ ተመላሽ',
];

const ISSUE_REASON_OPTIONS = [
  'ለስራ ግዳጅ / ለጥበቃ አገልግሎት',
  'ለአመራር / ለግል ጥበቃ',
  'ለዞን / ለወረዳ ፖሊስ አገልግሎት',
  'በምትክ / ለመቀየር የተሰጠ',
];

const RETURN_REASON_OPTIONS = [
  'ግዳጅ በመጠናቀቁ ወደ ስቶር ተመለሰ',
  'በዝውውር / ስራ በመልቀቅ ተመለሰ',
  'ለጥገና / በብልሽት ምክንያት ተመለሰ',
  'ለመቀየር ወደ ስቶር ገቢ ተደረገ',
];

const ZONE_OPTIONS = [
  'አሶሳ ዞን',
  'መተከል ዞን',
  'ካማሺ ዞን',
  'ማኦ ኮሞ ልዩ ወረዳ',
  'ዋና ቢሮ / ልዩ ኃይል',
];

export const ArmoryView: React.FC<ArmoryViewProps> = ({
  onNavigateToDispatchForm,
  onViewRecord,
  onNavigateToApprovals,
  onNavigateToReports,
}) => {
  const {
    user,
    records,
    armoryWeapons,
    ammunitionStock,
    branding,
    policeDigitalIds,
    policeIdError,
    policeIdAuthEmail,
    signInPoliceIdSystem,
    lookupPoliceDigitalId,
    getNextArmoryRegistryNumber,
    addArmoryWeapon,
    deleteArmoryWeapon,
    requestWeaponDispatch,
    returnWeaponToStore,
    markArmoryWeaponLost,
    markArmoryWeaponDamaged,
    repairArmoryWeapon,
    recordDutyShotsFired,
    deductWeaponFromStrength,
    requestAmmoSupplement,
    addOrUpdateAmmunitionStock,
    verifyGovernmentSerial,
  } = useSystem();

  const [activeTab, setActiveTab] = useState<'weapons' | 'ammo' | 'verify'>('weapons');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Add New Weapon Modal State (supports በስቶር, የተበላሸ, የጠፋ)
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newInitialStatus, setNewInitialStatus] = useState<'በስቶር' | 'የተበላሸ' | 'የጠፋ'>('በስቶር');
  const [newWeaponTypeSelect, setNewWeaponTypeSelect] = useState(WEAPON_TYPE_OPTIONS[0]);
  const [newWeaponTypeCustom, setNewWeaponTypeCustom] = useState('');
  const [newSerial, setNewSerial] = useState('');
  const [newWeaponCode, setNewWeaponCode] = useState('');
  const [newMechanism, setNewMechanism] = useState<FirearmMechanism>('አውቶማቲክ');
  const [newOrigin, setNewOrigin] = useState('ሩሲያ');
  const [newYear, setNewYear] = useState('1992');
  const [newDepotSelect, setNewDepotSelect] = useState(DEPOT_OPTIONS[0]);
  const [newDepotCustom, setNewDepotCustom] = useState('');
  const [newCondition, setNewCondition] = useState<'አዲስ' | 'ጥሩ' | 'መካከለኛ' | 'ጥገና የሚፈልግ' | 'የተበላሸ'>('ጥሩ');
  const [newIntakeReasonSelect, setNewIntakeReasonSelect] = useState(INTAKE_REASON_OPTIONS[0]);
  const [newIntakeReasonCustom, setNewIntakeReasonCustom] = useState('');
  const [newIntakeNotes, setNewIntakeNotes] = useState('');
  const [newDamageReason, setNewDamageReason] = useState('');
  const [newLostReason, setNewLostReason] = useState('');
  const [newLostLocation, setNewLostLocation] = useState('');
  const [newAmmoTypeSelect, setNewAmmoTypeSelect] = useState(AMMO_TYPE_OPTIONS[0]);
  const [newAmmoTypeCustom, setNewAmmoTypeCustom] = useState('');
  const [newBullets, setNewBullets] = useState<number>(60);
  const [newMagazines, setNewMagazines] = useState<number>(2);
  const [newAccessories, setNewAccessories] = useState('ቀበቶ እና ማጽጃ');
  const [newNotes, setNewNotes] = useState('');
  const [newRegistrarName, setNewRegistrarName] = useState(user?.fullName || '');
  const [newRegistrarSig, setNewRegistrarSig] = useState(DEFAULT_REGISTRAR_SIGNATURE);
  const [isRegistrarSigModalOpen, setIsRegistrarSigModalOpen] = useState(false);

  // Dispatch Modal State + Recipient Verification Gate
  const [dispatchTarget, setDispatchTarget] = useState<ArmoryWeapon | null>(null);
  const [dispatchRecipientCategory, setDispatchRecipientCategory] = useState<RecipientCategory | null>(null);
  const [dispatchCustomRole, setDispatchCustomRole] = useState('');
  const [dispatchPoliceIdQuery, setDispatchPoliceIdQuery] = useState('');
  const [dispatchLookingUpPolice, setDispatchLookingUpPolice] = useState(false);
  const [dispatchVerifiedPoliceId, setDispatchVerifiedPoliceId] = useState<PoliceDigitalIdRecord | null>(null);
  const [dispatchPoliceLookupErr, setDispatchPoliceLookupErr] = useState<string | null>(null);
  const [extAuthEmail, setExtAuthEmail] = useState('');
  const [extAuthPassword, setExtAuthPassword] = useState('');
  const [extAuthLoading, setExtAuthLoading] = useState(false);
  const [extAuthFeedback, setExtAuthFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [dispatchFaydaId, setDispatchFaydaId] = useState('');
  const [dispatchFaydaFront, setDispatchFaydaFront] = useState('');
  const [dispatchFaydaBack, setDispatchFaydaBack] = useState('');
  const [dispatchNonPoliceErr, setDispatchNonPoliceErr] = useState<string | null>(null);
  const [dispatchGateConfirmed, setDispatchGateConfirmed] = useState(false);

  const [issuedToName, setIssuedToName] = useState('');
  const [issuedToPhone, setIssuedToPhone] = useState('');
  const [issuedToRank, setIssuedToRank] = useState('');
  const [issuedToZoneSelect, setIssuedToZoneSelect] = useState(ZONE_OPTIONS[0]);
  const [issuedToZoneCustom, setIssuedToZoneCustom] = useState('');
  const [issuedToWoreda, setIssuedToWoreda] = useState('አሶሳ ከተማ');
  const [issuedToIdNumber, setIssuedToIdNumber] = useState('');
  const [issueReasonSelect, setIssueReasonSelect] = useState(ISSUE_REASON_OPTIONS[0]);
  const [issueReasonCustom, setIssueReasonCustom] = useState('');
  const [issueRefLetter, setIssueRefLetter] = useState('');
  const [issuedBullets, setIssuedBullets] = useState<number>(60);
  const [issuedMagazines, setIssuedMagazines] = useState<number>(2);
  const [issuedAmmoTypeSelect, setIssuedAmmoTypeSelect] = useState(AMMO_TYPE_OPTIONS[0]);
  const [issuedAmmoTypeCustom, setIssuedAmmoTypeCustom] = useState('');
  const [grantLicensePermit, setGrantLicensePermit] = useState(true);
  const [dispatchRequesterName, setDispatchRequesterName] = useState(user?.fullName || '');
  const [dispatchRequesterSig, setDispatchRequesterSig] = useState('');
  const [isDispatchSigModalOpen, setIsDispatchSigModalOpen] = useState(false);

  // Return to Store Modal State
  const [returnTarget, setReturnTarget] = useState<ArmoryWeapon | null>(null);
  const [returnOfficer, setReturnOfficer] = useState(user?.fullName || '');
  const [returnReasonSelect, setReturnReasonSelect] = useState(RETURN_REASON_OPTIONS[0]);
  const [returnReasonCustom, setReturnReasonCustom] = useState('');
  const [returnDepotSelect, setReturnDepotSelect] = useState(DEPOT_OPTIONS[0]);
  const [returnDepotCustom, setReturnDepotCustom] = useState('');
  const [returnBullets, setReturnBullets] = useState<number>(0);
  const [returnMagazines, setReturnMagazines] = useState<number>(0);

  // Lost Report Modal State
  const [lostTarget, setLostTarget] = useState<ArmoryWeapon | null>(null);
  const [lostOfficer, setLostOfficer] = useState(user?.fullName || '');
  const [lostReason, setLostReason] = useState('');
  const [lostLocationInput, setLostLocationInput] = useState('');

  // Damaged Report Modal State
  const [damageTarget, setDamageTarget] = useState<ArmoryWeapon | null>(null);
  const [damageOfficer, setDamageOfficer] = useState(user?.fullName || '');
  const [damageReasonInput, setDamageReasonInput] = useState('');

  // Repair Back to Store Modal State
  const [repairTarget, setRepairTarget] = useState<ArmoryWeapon | null>(null);
  const [repairOfficer, setRepairOfficer] = useState(user?.fullName || '');
  const [repairDepotSelect, setRepairDepotSelect] = useState(DEPOT_OPTIONS[0]);
  const [repairDepotCustom, setRepairDepotCustom] = useState('');
  const [repairNotes, setRepairNotes] = useState('ጥገና ተጠናቆ ወደ የሚሰሩ መሳሪያዎች ስቶር ገብቷል');

  // Duty Shots Fired Modal State (በስራ ላይ የተተኮሰ ጥይት)
  const [shotsTarget, setShotsTarget] = useState<ArmoryWeapon | null>(null);
  const [shotsCount, setShotsCount] = useState<number>(1);
  const [shotsOfficer, setShotsOfficer] = useState(user?.fullName || '');
  const [shotsDate, setShotsDate] = useState(new Date().toISOString().split('T')[0]);
  const [shotsRefLetter, setShotsRefLetter] = useState('');
  const [shotsReason, setShotsReason] = useState('');

  // Deduct From Strength Modal State (ከሃይል መቀነስ - ሙሉ መሳሪያ ወይም ጥይት ብቻ)
  const [deductTarget, setDeductTarget] = useState<ArmoryWeapon | null>(null);
  const [deductScope, setDeductScope] = useState<'FULL_WEAPON' | 'AMMO_ONLY'>('FULL_WEAPON');
  const [deductBulletsCount, setDeductBulletsCount] = useState<number>(0);
  const [deductMagsCount, setDeductMagsCount] = useState<number>(0);
  const [deductUpdatePermit, setDeductUpdatePermit] = useState<boolean>(true);
  const [deductCategory, setDeductCategory] = useState<string>('በስራ ላይ ተወስዷል');
  const [deductCategoryCustom, setDeductCategoryCustom] = useState('');
  const [deductOfficer, setDeductOfficer] = useState(user?.fullName || '');
  const [deductOrderRef, setDeductOrderRef] = useState('');
  const [deductReason, setDeductReason] = useState('');

  // Supplementary Ammunition Dispatch Modal State (Modal 4F)
  const [ammoSuppTarget, setAmmoSuppTarget] = useState<ArmoryWeapon | null>(null);
  const [ammoSuppAddBullets, setAmmoSuppAddBullets] = useState<number>(15);
  const [ammoSuppAddMags, setAmmoSuppAddMags] = useState<number>(0);
  const [ammoSuppReason, setAmmoSuppReason] = useState('');
  const [ammoSuppRefLetter, setAmmoSuppRefLetter] = useState('');
  const [ammoSuppRequester, setAmmoSuppRequester] = useState(user?.fullName || '');
  const [ammoSuppSignature, setAmmoSuppSignature] = useState('');
  const [ammoSuppUpdatePermit, setAmmoSuppUpdatePermit] = useState(true);
  const [isAmmoSuppSigModalOpen, setIsAmmoSuppSigModalOpen] = useState(false);

  // History / Details Modal State
  const [detailTarget, setDetailTarget] = useState<ArmoryWeapon | null>(null);
  const [historyTarget, setHistoryTarget] = useState<ArmoryWeapon | null>(null);

  // Add/Edit Ammunition Stock Modal State
  const [isAmmoModalOpen, setIsAmmoModalOpen] = useState(false);
  const [editingAmmoId, setEditingAmmoId] = useState<string | undefined>(undefined);
  const [ammoTypeSelect, setAmmoTypeSelect] = useState(AMMO_TYPE_OPTIONS[0]);
  const [ammoTypeCustom, setAmmoTypeCustom] = useState('');
  const [caliberInput, setCaliberInput] = useState('7.62×39mm');
  const [ammoDepotSelect, setAmmoDepotSelect] = useState(DEPOT_OPTIONS[0]);
  const [ammoDepotCustom, setAmmoDepotCustom] = useState('');
  const [inStoreBulletsInput, setInStoreBulletsInput] = useState<number>(0);
  const [issuedBulletsInput, setIssuedBulletsInput] = useState<number>(0);
  const [inStoreMagsInput, setInStoreMagsInput] = useState<number>(0);
  const [issuedMagsInput, setIssuedMagsInput] = useState<number>(0);
  const [ammoAccessoriesInput, setAmmoAccessoriesInput] = useState('');

  // Quick Serial Verify Tab State
  const [verifySerialInput, setVerifySerialInput] = useState('');

  const isOfficial = user?.role === 'OFFICIAL';

  const notify = (type: 'success' | 'error', text: string) => {
    setFeedbackMsg({ type, text });
    setTimeout(() => setFeedbackMsg(null), 5000);
  };

  // KPI Metrics
  const activeStrengthCount = armoryWeapons.filter((w) => w.status !== 'ከሃይል የተቀነሰ').length;
  const inStoreCount = armoryWeapons.filter((w) => w.status === 'በስቶር').length;
  const inCustodyCount = armoryWeapons.filter((w) => w.status === 'በሰው እጅ').length;
  const pendingDispatchCount = armoryWeapons.filter((w) => w.status === 'የወጪ ጥያቄ').length;
  const damagedCount = armoryWeapons.filter((w) => w.status === 'የተበላሸ').length;
  const lostCount = armoryWeapons.filter((w) => w.status === 'የጠፋ').length;
  const deductedCount = armoryWeapons.filter((w) => w.status === 'ከሃይል የተቀነሰ').length;

  const totalStoreBullets = ammunitionStock.reduce((s, a) => s + (a.inStoreBullets || 0), 0);
  const totalIssuedBullets = ammunitionStock.reduce((s, a) => s + (a.issuedBullets || 0), 0);
  const totalStoreMags = ammunitionStock.reduce((s, a) => s + (a.inStoreMagazines || 0), 0);
  const totalIssuedMags = ammunitionStock.reduce((s, a) => s + (a.issuedMagazines || 0), 0);

  // Filtered Armory Weapons
  const filteredWeapons = armoryWeapons.filter((w) => {
    if (statusFilter !== 'all' && w.status !== statusFilter) return false;
    const term = searchTerm.trim().toLowerCase();
    if (!term) return true;
    return (
      w.registryNumber.toLowerCase().includes(term) ||
      w.firearmType.toLowerCase().includes(term) ||
      w.serialNumber.toLowerCase().includes(term) ||
      (w.weaponCode || '').toLowerCase().includes(term) ||
      (w.depotLocation || '').toLowerCase().includes(term) ||
      (w.intakeReason || '').toLowerCase().includes(term) ||
      (w.issuedToName || '').toLowerCase().includes(term)
    );
  });

  const openAddWeaponModal = (presetStatus: 'በስቶር' | 'የተበላሸ' | 'የጠፋ' = 'በስቶር') => {
    setNewInitialStatus(presetStatus);
    setNewWeaponTypeSelect(WEAPON_TYPE_OPTIONS[0]);
    setNewWeaponTypeCustom('');
    setNewSerial('');
    setNewWeaponCode('');
    setNewDepotSelect(DEPOT_OPTIONS[0]);
    setNewDepotCustom('');
    setNewAmmoTypeSelect(AMMO_TYPE_OPTIONS[0]);
    setNewAmmoTypeCustom('');
    setNewIntakeReasonCustom('');
    setNewIntakeNotes('');
    setNewDamageReason('');
    setNewLostReason('');
    setNewLostLocation('');
    setNewNotes('');
    setNewRegistrarName(user?.fullName || '');

    if (presetStatus === 'የተበላሸ') {
      setNewCondition('የተበላሸ');
      setNewIntakeReasonSelect('በብልሽት');
      setNewBullets(0);
      setNewMagazines(0);
    } else if (presetStatus === 'የጠፋ') {
      setNewCondition('ጥሩ');
      setNewIntakeReasonSelect(CUSTOM_OPTION);
      setNewIntakeReasonCustom('የጠፋ መሳሪያ ሪፖርት');
      setNewBullets(0);
      setNewMagazines(0);
    } else {
      setNewCondition('ጥሩ');
      setNewIntakeReasonSelect('በግዢ');
      setNewBullets(60);
      setNewMagazines(2);
    }
    setIsAddModalOpen(true);
  };

  const resolveOption = (selected: string, custom: string) =>
    selected === CUSTOM_OPTION ? custom.trim() : selected;

  const handleAddWeapon = (e: React.FormEvent) => {
    e.preventDefault();
    const finalWeaponType = resolveOption(newWeaponTypeSelect, newWeaponTypeCustom);
    const finalDepot = resolveOption(newDepotSelect, newDepotCustom);
    const finalAmmoType = resolveOption(newAmmoTypeSelect, newAmmoTypeCustom);
    const finalIntakeReason = resolveOption(newIntakeReasonSelect, newIntakeReasonCustom);

    if (!finalWeaponType) {
      notify('error', 'እባክዎ የመሳሪያውን አይነት ይምረጡ ወይም ይጻፉ!');
      return;
    }
    if (!finalDepot) {
      notify('error', 'እባክዎ ግምጃ ቤት / ስቶር ይምረጡ ወይም ይጻፉ!');
      return;
    }
    if (!newSerial.trim()) {
      notify('error', 'እባክዎ የመሳሪያውን ንምራ ቁጥር (Serial Number) ያስገቡ!');
      return;
    }
    if (!finalIntakeReason) {
      notify('error', 'እባክዎ የገቢ ምክንያቱን ይምረጡ ወይም በራስዎ ይጻፉ!');
      return;
    }
    if (newInitialStatus === 'የተበላሸ' && !newDamageReason.trim()) {
      notify('error', 'እባክዎ የመሳሪያውን ብልሽት ምክንያት ይግለጹ!');
      return;
    }
    if (newInitialStatus === 'የጠፋ' && !newLostReason.trim()) {
      notify('error', 'እባክዎ መሳሪያው የጠፋበትን ሁኔታ/ምክንያት ይግለጹ!');
      return;
    }

    const dup = armoryWeapons.find(
      (w) => w.serialNumber.trim().toLowerCase() === newSerial.trim().toLowerCase()
    );
    if (dup) {
      notify(
        'error',
        `ይህ ንምራ ቁጥር (${dup.serialNumber}) ቀደም ሲል በመዝገብ ቁጥር ${dup.registryNumber} ተመዝግቧል!`
      );
      return;
    }

    const saved = addArmoryWeapon({
      initialStatus: newInitialStatus,
      firearmType: finalWeaponType,
      serialNumber: newSerial.trim(),
      weaponCode: newWeaponCode.trim(),
      mechanism: newMechanism,
      countryOfOrigin: newOrigin.trim() || 'ሩሲያ',
      manufactureYear: newYear.trim() || '1990',
      depotLocation: finalDepot,
      condition: newInitialStatus === 'የተበላሸ' ? 'የተበላሸ' : newCondition,
      ammoType: finalAmmoType || 'የክላሽንኮቭ (7.62×39mm)',
      bulletCount: Number(newBullets) || 0,
      magazineCount: Number(newMagazines) || 0,
      accessories: newAccessories.trim() || undefined,
      intakeReason: finalIntakeReason,
      intakeNotes: newIntakeNotes.trim() || undefined,
      damageReason: newInitialStatus === 'የተበላሸ' ? newDamageReason.trim() : undefined,
      lostReason: newInitialStatus === 'የጠፋ' ? newLostReason.trim() : undefined,
      lostLocation: newInitialStatus === 'የጠፋ' ? newLostLocation.trim() || undefined : undefined,
      notes: newNotes.trim() || undefined,
      registrarName: newRegistrarName.trim() || user?.fullName || 'መዝጋቢ ባለሙያ',
      registrarSignature: newRegistrarSig,
      registeredDate: new Date().toISOString().split('T')[0],
    });

    const catLabel =
      newInitialStatus === 'የተበላሸ'
        ? 'በተበላሹ መሳሪያዎች'
        : newInitialStatus === 'የጠፋ'
        ? 'በጠፉ መሳሪያዎች'
        : 'በሚሰሩ መሳሪያዎች (ስቶር)';

    notify('success', `${saved.registryNumber} (${saved.firearmType}) ${catLabel} መዝገብ ተመዝግቧል!`);
    setIsAddModalOpen(false);
  };

  const openDispatchModal = (w: ArmoryWeapon) => {
    setDispatchTarget(w);
    setDispatchRecipientCategory(null);
    setDispatchCustomRole('');
    setDispatchPoliceIdQuery('');
    setDispatchVerifiedPoliceId(null);
    setDispatchPoliceLookupErr(null);
    setDispatchFaydaId('');
    setDispatchFaydaFront('');
    setDispatchFaydaBack('');
    setDispatchNonPoliceErr(null);
    setDispatchGateConfirmed(false);

    setIssuedToName('');
    setIssuedToPhone('');
    setIssuedToRank('');
    setIssuedToZoneSelect(ZONE_OPTIONS[0]);
    setIssuedToZoneCustom('');
    setIssuedToWoreda('አሶሳ ከተማ');
    setIssuedToIdNumber('');
    setIssueReasonSelect(ISSUE_REASON_OPTIONS[0]);
    setIssueReasonCustom('');
    setIssueRefLetter('');
    setIssuedBullets(w.bulletCount || 60);
    setIssuedMagazines(w.magazineCount || 2);
    const matchedAmmo = AMMO_TYPE_OPTIONS.includes(w.ammoType) ? w.ammoType : CUSTOM_OPTION;
    setIssuedAmmoTypeSelect(matchedAmmo);
    setIssuedAmmoTypeCustom(matchedAmmo === CUSTOM_OPTION ? w.ammoType : '');
    setGrantLicensePermit(true);
    setDispatchRequesterName(user?.fullName || '');
    setDispatchRequesterSig('');
  };

  const handleDispatchPoliceLookup = async () => {
    setDispatchPoliceLookupErr(null);
    setDispatchVerifiedPoliceId(null);
    if (!dispatchPoliceIdQuery.trim()) {
      setDispatchPoliceLookupErr('እባክዎ የፖሊስ ዲጂታል መታወቂያ ቁጥር ያስገቡ (ለምሳሌ BGRS-POL-0001)፡፡');
      return;
    }
    setDispatchLookingUpPolice(true);
    try {
      const found = await lookupPoliceDigitalId(dispatchPoliceIdQuery.trim());
      if (!found) {
        setDispatchPoliceLookupErr(`በቁጥር "${dispatchPoliceIdQuery.trim()}" የተመዘገበ የፖሊስ ዲጂታል መታወቂያ አልተገኘም፡፡`);
      } else {
        setDispatchVerifiedPoliceId(found);
      }
    } finally {
      setDispatchLookingUpPolice(false);
    }
  };

  const handleDispatchConfirmPolice = () => {
    if (!dispatchVerifiedPoliceId) return;
    setIssuedToName(dispatchVerifiedPoliceId.fullName || '');
    setIssuedToPhone(dispatchVerifiedPoliceId.phoneNumber || '');
    setIssuedToRank([dispatchVerifiedPoliceId.rank, dispatchVerifiedPoliceId.department].filter(Boolean).join(' — '));
    const zMatch = ZONE_OPTIONS.includes(dispatchVerifiedPoliceId.zone);
    setIssuedToZoneSelect(zMatch ? dispatchVerifiedPoliceId.zone : CUSTOM_OPTION);
    setIssuedToZoneCustom(zMatch ? '' : dispatchVerifiedPoliceId.zone);
    setIssuedToWoreda(dispatchVerifiedPoliceId.woreda || 'አሶሳ ከተማ');
    setIssuedToIdNumber(dispatchVerifiedPoliceId.digitalIdNumber);
    setDispatchGateConfirmed(true);
  };

  const handleDispatchFaydaPhoto = async (e: React.ChangeEvent<HTMLInputElement>, side: 'front' | 'back') => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImage(file, 900, 700, 0.85);
      if (side === 'front') setDispatchFaydaFront(dataUrl);
      else setDispatchFaydaBack(dataUrl);
      setDispatchNonPoliceErr(null);
    } catch {
      setDispatchNonPoliceErr('የፋይዳ ፎቶ መጫን አልተቻለም፤ እባክዎ ሌላ ፎቶ ይምረጡ፡፡');
    }
  };

  const handleDispatchConfirmNonPolice = () => {
    if (!dispatchFaydaId.trim()) {
      setDispatchNonPoliceErr('እባክዎ የፋይዳ ዲጂታል መታወቂያ ቁጥር ያስገቡ!');
      return;
    }
    if (!dispatchFaydaFront || !dispatchFaydaBack) {
      setDispatchNonPoliceErr('እባክዎ የፋይዳ መታወቂያ የፊትና የኋላ ፎቶ ከጋለሪ ይጫኑ!');
      return;
    }
    setDispatchNonPoliceErr(null);
    setIssuedToIdNumber(dispatchFaydaId.trim());
    if (dispatchCustomRole.trim()) setIssuedToRank(dispatchCustomRole.trim());
    setDispatchGateConfirmed(true);
  };

  const handleSubmitDispatch = (e: React.FormEvent) => {
    e.preventDefault();
    const finalZone = resolveOption(issuedToZoneSelect, issuedToZoneCustom) || 'አሶሳ ዞን';
    const finalReason = resolveOption(issueReasonSelect, issueReasonCustom) || 'ለስራ ግዳጅ';
    const finalAmmo = resolveOption(issuedAmmoTypeSelect, issuedAmmoTypeCustom) || AMMO_TYPE_OPTIONS[0];

    if (!dispatchTarget || !dispatchRecipientCategory || !dispatchGateConfirmed) {
      notify('error', 'መጀመሪያ የተረካቢውን ምድብ (ፖሊስ ወይም ከፖሊስ ውጪ) እና መታወቂያ ያረጋግጡ!');
      return;
    }
    if (!issuedToName.trim()) {
      notify('error', 'እባክዎ መሳሪያውን የሚረከበውን ሰው ሙሉ ስም ያስገቡ!');
      return;
    }
    if (!dispatchRequesterName.trim()) {
      notify('error', 'እባክዎ ወጪውን ያዘጋጀውን አድሚን ሙሉ ስም ያስገቡ!');
      return;
    }
    if (!dispatchRequesterSig) {
      notify('error', 'ወደ ሃላፊ ከመላኩ በፊት የአድሚን ዲጂታል ፊርማ መፈረም ግዴታ ነው!');
      return;
    }
    const ok = requestWeaponDispatch(dispatchTarget.id, {
      issuedToName: issuedToName.trim(),
      issuedToPhone: issuedToPhone.trim() || undefined,
      issuedToRankOrRole: issuedToRank.trim() || undefined,
      issuedToZone: finalZone,
      issuedToWoreda,
      issuedToIdNumber: issuedToIdNumber.trim() || undefined,
      issueReason: finalReason,
      issueRefLetter: issueRefLetter.trim() || undefined,
      issuedBullets: Number(issuedBullets) || 0,
      issuedMagazines: Number(issuedMagazines) || 0,
      issuedAmmoType: finalAmmo,
      grantLicensePermit,
      requestedBy: dispatchRequesterName.trim(),
      requesterSignature: dispatchRequesterSig,
      recipientCategory: dispatchRecipientCategory,
      recipientCustomRole: dispatchRecipientCategory === 'NON_POLICE' ? dispatchCustomRole.trim() || undefined : undefined,
      policeDigitalIdNumber: dispatchVerifiedPoliceId?.digitalIdNumber,
      policeIdIssueDate: dispatchVerifiedPoliceId?.issueDate,
      policeIdExpiryDate: dispatchVerifiedPoliceId?.expiryDate,
      policeIdStatus: dispatchVerifiedPoliceId?.status,
      policeIdPhotoUrl: dispatchVerifiedPoliceId?.photoUrl,
      policeIdFrontPhotoUrl: dispatchVerifiedPoliceId?.frontCardImageUrl,
      policeIdBackPhotoUrl: dispatchVerifiedPoliceId?.backCardImageUrl,
      faydaIdNumber: dispatchRecipientCategory === 'NON_POLICE' ? dispatchFaydaId.trim() : undefined,
      faydaFrontPhotoUrl: dispatchRecipientCategory === 'NON_POLICE' ? dispatchFaydaFront : undefined,
      faydaBackPhotoUrl: dispatchRecipientCategory === 'NON_POLICE' ? dispatchFaydaBack : undefined,
      expiryLinkedToPoliceId: dispatchRecipientCategory === 'POLICE_MEMBER',
    });
    if (ok) {
      notify(
        'success',
        `የ${dispatchTarget.registryNumber} የወጪ ፎርም በስምዎና በፊርማዎ ተሞልቶ ለግዥ እና ንብረት አስተዳደር ሃላፊ ማጽደቂያ ተልኳል!`
      );
      setDispatchTarget(null);
    }
  };

  const openReturnModal = (w: ArmoryWeapon) => {
    setReturnTarget(w);
    setReturnOfficer(user?.fullName || '');
    setReturnReasonSelect(RETURN_REASON_OPTIONS[0]);
    setReturnReasonCustom('');
    const matchedDepot = DEPOT_OPTIONS.includes(w.depotLocation) ? w.depotLocation : CUSTOM_OPTION;
    setReturnDepotSelect(matchedDepot);
    setReturnDepotCustom(matchedDepot === CUSTOM_OPTION ? w.depotLocation : '');
    setReturnBullets(w.issuedBullets ?? w.bulletCount ?? 0);
    setReturnMagazines(w.issuedMagazines ?? w.magazineCount ?? 0);
  };

  const handleSubmitReturn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!returnTarget) return;
    const finalDepot = resolveOption(returnDepotSelect, returnDepotCustom) || DEPOT_OPTIONS[0];
    const finalReason = resolveOption(returnReasonSelect, returnReasonCustom) || 'ወደ ስቶር ተመለሰ';
    const ok = returnWeaponToStore(
      returnTarget.id,
      returnOfficer || user?.fullName || 'ባለሙያ',
      finalReason,
      finalDepot,
      Number(returnBullets) || 0,
      Number(returnMagazines) || 0
    );
    if (ok) {
      notify('success', `${returnTarget.registryNumber} በሰላም ወደ ${finalDepot} ስቶር ተመልሷል!`);
      setReturnTarget(null);
    }
  };

  const handleSubmitLost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!lostTarget || !lostReason.trim()) {
      notify('error', 'እባክዎ መሳሪያው የጠፋበትን ሁኔታ/ምክንያት ይግለጹ!');
      return;
    }
    const ok = markArmoryWeaponLost(
      lostTarget.id,
      lostOfficer || user?.fullName || 'ባለሙያ',
      lostReason.trim(),
      lostLocationInput.trim() || undefined
    );
    if (ok) {
      notify(
        'error',
        `${lostTarget.registryNumber} (ንምራ፡ ${lostTarget.serialNumber}) "የጠፋ" ተብሎ ተመዝግቧል! ፈቃድ እንዳይወጣበት በሁለቱም ሲስተሞች ታግዷል፡፡`
      );
      setLostTarget(null);
      setLostReason('');
      setLostLocationInput('');
    }
  };

  const handleSubmitDamaged = (e: React.FormEvent) => {
    e.preventDefault();
    if (!damageTarget || !damageReasonInput.trim()) {
      notify('error', 'እባክዎ የብልሽቱን አይነትና ምክንያት ይግለጹ!');
      return;
    }
    const ok = markArmoryWeaponDamaged(
      damageTarget.id,
      damageOfficer || user?.fullName || 'ባለሙያ',
      damageReasonInput.trim()
    );
    if (ok) {
      notify('success', `${damageTarget.registryNumber} በተበላሹ መሳሪያዎች ዝርዝር ውስጥ ተመዝግቧል፡፡`);
      setDamageTarget(null);
      setDamageReasonInput('');
    }
  };

  const openRepairModal = (w: ArmoryWeapon) => {
    setRepairTarget(w);
    setRepairOfficer(user?.fullName || '');
    const matchedDepot = DEPOT_OPTIONS.includes(w.depotLocation) ? w.depotLocation : CUSTOM_OPTION;
    setRepairDepotSelect(matchedDepot);
    setRepairDepotCustom(matchedDepot === CUSTOM_OPTION ? w.depotLocation : '');
    setRepairNotes('ጥገና ተጠናቆ ወደ የሚሰሩ መሳሪያዎች ስቶር ገብቷል');
  };

  const handleSubmitRepair = (e: React.FormEvent) => {
    e.preventDefault();
    if (!repairTarget) return;
    const finalDepot = resolveOption(repairDepotSelect, repairDepotCustom) || DEPOT_OPTIONS[0];
    const ok = repairArmoryWeapon(
      repairTarget.id,
      repairOfficer || user?.fullName || 'ባለሙያ',
      finalDepot,
      repairNotes.trim() || undefined
    );
    if (ok) {
      notify('success', `${repairTarget.registryNumber} ተጠግኖ ወደ የሚሰሩ መሳሪያዎች (${finalDepot}) ተመልሷል!`);
      setRepairTarget(null);
    }
  };

  const handleSubmitShotsFired = (e: React.FormEvent) => {
    e.preventDefault();
    if (!shotsTarget) return;
    if (shotsCount <= 0) {
      notify('error', 'እባክዎ የተተኮሰውን የጥይት ብዛት ያስገቡ!');
      return;
    }
    if (!shotsReason.trim()) {
      notify('error', 'እባክዎ በስራ ላይ የተተኮሰበትን ምክንያት / ሁኔታ ይግለጹ!');
      return;
    }
    const ok = recordDutyShotsFired(
      shotsTarget.id,
      shotsCount,
      shotsOfficer || user?.fullName || 'ባለሙያ',
      shotsReason.trim(),
      shotsDate,
      shotsRefLetter.trim() || undefined
    );
    if (ok) {
      notify(
        'success',
        `በ${shotsTarget.registryNumber} ላይ ${shotsCount} ጥይት በስራ ላይ መተኮሱ ተመዝግቦ ከተረካቢው እጅ ቀንሷል!`
      );
      setShotsTarget(null);
      setShotsReason('');
      setShotsRefLetter('');
    }
  };

  const handleSubmitDeductStrength = (e: React.FormEvent) => {
    e.preventDefault();
    if (!deductTarget) return;
    const finalCat =
      deductCategory === CUSTOM_OPTION ? deductCategoryCustom.trim() : deductCategory;
    if (!finalCat) {
      notify('error', 'እባክዎ ከሃይል የሚቀነስበትን ምድብ ይምረጡ ወይም ይጻፉ!');
      return;
    }
    if (!deductReason.trim()) {
      notify('error', 'እባክዎ ከሃይል የተቀነሰበትን ዝርዝር ምክንያት ይግለጹ!');
      return;
    }
    const heldBullets =
      deductTarget.status === 'በሰው እጅ' || deductTarget.status === 'የወጪ ጥያቄ'
        ? deductTarget.issuedBullets ?? deductTarget.bulletCount ?? 0
        : deductTarget.bulletCount || 0;
    const remaining = Math.max(0, heldBullets - Math.max(0, Number(deductBulletsCount) || 0));

    const ok = deductWeaponFromStrength(
      deductTarget.id,
      finalCat,
      deductOfficer || user?.fullName || 'ባለሙያ',
      deductReason.trim(),
      deductOrderRef.trim() || undefined,
      {
        scope: deductScope,
        deductedBullets: Math.max(0, Number(deductBulletsCount) || 0),
        deductedMagazines: Math.max(0, Number(deductMagsCount) || 0),
        updatePermitInPrevention: deductUpdatePermit,
      }
    );
    if (ok) {
      notify(
        'success',
        deductScope === 'AMMO_ONLY'
          ? `${deductTarget.registryNumber} ላይ ${deductBulletsCount} ጥይት ከሃይል ተቀንሶ ${remaining} ቀሪ ተመዝግቧል!${deductUpdatePermit ? ' (ወደ ወንጀል መከላከል መታወቂያ ማስተካከያ ተልኳል)' : ''}`
          : `${deductTarget.registryNumber} (ንምራ፡ ${deductTarget.serialNumber}) "${finalCat}" ተብሎ ከኮሚሽኑ ሃይል ተቀንሷል!`
      );
      setDeductTarget(null);
      setDeductReason('');
      setDeductOrderRef('');
    }
  };

  const handleSubmitAmmoSupplement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ammoSuppTarget) return;
    if (ammoSuppAddBullets <= 0 && ammoSuppAddMags <= 0) {
      notify('error', 'እባክዎ ከስቶር የሚጨመረውን የጥይት ወይም ካርታ ብዛት ያስገቡ!');
      return;
    }
    if (!ammoSuppSignature) {
      notify('error', 'ወደ ሃላፊ ከመላኩ በፊት የአድሚን ዲጂታል ፊርማ መፈረም ግዴታ ነው!');
      return;
    }
    const ok = requestAmmoSupplement(ammoSuppTarget.id, {
      addBullets: Number(ammoSuppAddBullets) || 0,
      addMagazines: Number(ammoSuppAddMags) || 0,
      ammoType: ammoSuppTarget.issuedAmmoType || ammoSuppTarget.ammoType,
      reason: ammoSuppReason.trim() || 'ከሃይል ቅነሳ / ከስራ በኋላ ተጨማሪ ጥይት ወጪ',
      refLetter: ammoSuppRefLetter.trim() || undefined,
      requestedBy: ammoSuppRequester.trim() || user?.fullName || 'ግምጃ ቤት አድሚን',
      requesterSignature: ammoSuppSignature,
      updatePermitInPrevention: ammoSuppUpdatePermit,
    });
    if (ok) {
      notify(
        'success',
        `✅ ለ${ammoSuppTarget.registryNumber} (+${ammoSuppAddBullets} ጥይት) የወጪ ጥያቄ በስምዎና በፊርማዎ ለሃላፊ ማጽደቂያ ተልኳል!`
      );
      setAmmoSuppTarget(null);
      setAmmoSuppReason('');
      setAmmoSuppRefLetter('');
      setAmmoSuppSignature('');
    }
  };

  const openAmmoModal = (existing?: AmmunitionStock) => {
    if (existing) {
      setEditingAmmoId(existing.id);
      const matchedAmmo = AMMO_TYPE_OPTIONS.includes(existing.ammoType) ? existing.ammoType : CUSTOM_OPTION;
      setAmmoTypeSelect(matchedAmmo);
      setAmmoTypeCustom(matchedAmmo === CUSTOM_OPTION ? existing.ammoType : '');
      setCaliberInput(existing.caliber);
      const matchedDepot = DEPOT_OPTIONS.includes(existing.depotLocation) ? existing.depotLocation : CUSTOM_OPTION;
      setAmmoDepotSelect(matchedDepot);
      setAmmoDepotCustom(matchedDepot === CUSTOM_OPTION ? existing.depotLocation : '');
      setInStoreBulletsInput(existing.inStoreBullets);
      setIssuedBulletsInput(existing.issuedBullets);
      setInStoreMagsInput(existing.inStoreMagazines);
      setIssuedMagsInput(existing.issuedMagazines);
      setAmmoAccessoriesInput(existing.otherAccessories || '');
    } else {
      setEditingAmmoId(undefined);
      setAmmoTypeSelect(CUSTOM_OPTION);
      setAmmoTypeCustom('');
      setCaliberInput('');
      setAmmoDepotSelect(DEPOT_OPTIONS[0]);
      setAmmoDepotCustom('');
      setInStoreBulletsInput(0);
      setIssuedBulletsInput(0);
      setInStoreMagsInput(0);
      setIssuedMagsInput(0);
      setAmmoAccessoriesInput('');
    }
    setIsAmmoModalOpen(true);
  };

  const handleSaveAmmo = (e: React.FormEvent) => {
    e.preventDefault();
    const finalAmmoType = resolveOption(ammoTypeSelect, ammoTypeCustom);
    const finalDepot = resolveOption(ammoDepotSelect, ammoDepotCustom) || DEPOT_OPTIONS[0];
    if (!finalAmmoType) {
      notify('error', 'እባክዎ የጥይቱን ወይም የመሳሪያውን አይነት ያስገቡ!');
      return;
    }
    addOrUpdateAmmunitionStock({
      id: editingAmmoId,
      ammoType: finalAmmoType,
      caliber: caliberInput.trim() || finalAmmoType,
      depotLocation: finalDepot,
      inStoreBullets: Number(inStoreBulletsInput) || 0,
      issuedBullets: Number(issuedBulletsInput) || 0,
      inStoreMagazines: Number(inStoreMagsInput) || 0,
      issuedMagazines: Number(issuedMagsInput) || 0,
      otherAccessories: ammoAccessoriesInput.trim() || undefined,
      registrarName: user?.fullName || 'መዝጋቢ ባለሙያ',
      lastUpdatedBy: user?.fullName || 'መዝጋቢ ባለሙያ',
    });
    notify('success', `የ${finalAmmoType} ጥይት እና ካርታ መረጃ በፋየርስቶር ተቀምጧል!`);
    setIsAmmoModalOpen(false);
  };

  const verifyResult = verifySerialInput.trim() ? verifyGovernmentSerial(verifySerialInput) : null;

  const inputCls =
    'w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-[#0B2240] focus:bg-white focus:outline-none';
  const labelCls = 'block text-xs font-bold text-slate-700 mb-1';

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between rounded-2xl border border-[#1E3A5F] bg-[#0B2240] p-6 text-white shadow-sm gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-white/10 px-2.5 py-1 text-[11px] font-bold text-amber-300 border border-white/15 flex items-center gap-1.5">
              <Warehouse className="h-3.5 w-3.5" />
              የኮሚሽኑ ንብረት ግምጃ ቤት እና ክትትል ሲስተም
            </span>
            <span className="text-[11px] font-medium text-emerald-300">
              ● ከፈቃድና መታወቂያ ሲስተም ጋር የተናበበ
            </span>
          </div>
          <h2 className="mt-2 text-xl font-bold text-white tracking-wide">
            የኮሚሽኑ ጦር መሳሪያዎች፣ ጥይቶች እና ግምጃ ቤት ቁጥጥር
          </h2>
          <p className="text-xs text-slate-300 mt-1">
            በስቶር ያሉ የሚሰሩ፣ የተበላሹ፣ የጠፉ፣ ወጪ ሆነው በሰው እጅ ያሉ መሳሪያዎች እና ተተኳሾች በቅጽበት ይመዘገባሉ፤ ሲወጡ የሃላፊ ፊርማ እና ቀን ይያዛል
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {pendingDispatchCount > 0 && (
            <button
              onClick={onNavigateToApprovals}
              className="flex items-center gap-1.5 rounded-xl border border-amber-400/60 bg-amber-500/20 px-3.5 py-2.5 text-xs font-bold text-amber-200 hover:bg-amber-500/30 transition cursor-pointer whitespace-nowrap"
            >
              <Clock className="h-4 w-4" />
              <span className="tabular-nums">{pendingDispatchCount} የወጪ ማጽደቂያ</span>
            </button>
          )}

          <button
            onClick={onNavigateToReports}
            className="flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2.5 text-xs font-bold text-white hover:bg-white/20 transition cursor-pointer whitespace-nowrap"
          >
            <FileBarChart2 className="h-4 w-4 text-amber-300" />
            <span>አጠቃላይ ሪፖርት</span>
          </button>

          {!isOfficial && (
            <>
              <button
                onClick={() => openAddWeaponModal('በስቶር')}
                className="flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2.5 text-xs font-bold text-slate-950 hover:bg-amber-400 transition cursor-pointer whitespace-nowrap"
              >
                <Plus className="h-4 w-4" />
                <span>+ አዲስ መሳሪያ ስቶር መዝግብ</span>
              </button>
              <button
                onClick={() => openAddWeaponModal('የተበላሸ')}
                className="flex items-center gap-1.5 rounded-xl border border-orange-400/50 bg-orange-500/20 px-3 py-2.5 text-xs font-bold text-orange-100 hover:bg-orange-500/30 transition cursor-pointer whitespace-nowrap"
              >
                <Wrench className="h-3.5 w-3.5" />
                <span>+ የተበላሸ መዝግብ</span>
              </button>
              <button
                onClick={() => openAddWeaponModal('የጠፋ')}
                className="flex items-center gap-1.5 rounded-xl border border-rose-400/50 bg-rose-500/20 px-3 py-2.5 text-xs font-bold text-rose-100 hover:bg-rose-500/30 transition cursor-pointer whitespace-nowrap"
              >
                <ShieldAlert className="h-3.5 w-3.5" />
                <span>+ የጠፋ መዝግብ</span>
              </button>
            </>
          )}
        </div>
      </div>

      {feedbackMsg && (
        <div
          className={`flex items-center justify-between rounded-2xl border p-4 text-xs font-bold shadow-xs ${
            feedbackMsg.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedbackMsg.type === 'success' ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
            ) : (
              <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0" />
            )}
            <span>{feedbackMsg.text}</span>
          </div>
          <button onClick={() => setFeedbackMsg(null)} className="text-slate-500 hover:text-slate-900 cursor-pointer">
            ✕
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
          <div className="text-[11px] font-bold text-slate-500">በሃይል ላይ ያለ</div>
          <div className="mt-1 text-2xl font-bold text-[#0B2240] tabular-nums">{activeStrengthCount}</div>
          <div className="mt-1 text-[10px] text-slate-500">ጠቅላላ መዝገብ፡ {armoryWeapons.length}</div>
        </div>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5 shadow-xs">
          <div className="text-[11px] font-bold text-emerald-800">የሚሰሩ (በስቶር)</div>
          <div className="mt-1 text-2xl font-bold text-emerald-700 tabular-nums">{inStoreCount}</div>
          <div className="mt-1 text-[10px] text-emerald-700/80">ለስራ ዝግጁ</div>
        </div>
        <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-3.5 shadow-xs">
          <div className="text-[11px] font-bold text-blue-800">ወጪ (በሰው እጅ)</div>
          <div className="mt-1 text-2xl font-bold text-blue-700 tabular-nums">{inCustodyCount}</div>
          <div className="mt-1 text-[10px] text-blue-700/80">በሃላፊ ጸድቆ የተሰጡ</div>
        </div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-3.5 shadow-xs">
          <div className="text-[11px] font-bold text-amber-800">የወጪ ጥያቄ</div>
          <div className="mt-1 text-2xl font-bold text-amber-700 tabular-nums">{pendingDispatchCount}</div>
          <div className="mt-1 text-[10px] text-amber-700/80">የሃላፊ ፊርማ የሚጠብቅ</div>
        </div>
        <div className="rounded-2xl border border-orange-200 bg-orange-50/70 p-3.5 shadow-xs">
          <div className="text-[11px] font-bold text-orange-800">የተበላሹ</div>
          <div className="mt-1 text-2xl font-bold text-orange-700 tabular-nums">{damagedCount}</div>
          <div className="mt-1 text-[10px] text-orange-700/80">ጥገና የሚፈልጉ</div>
        </div>
        <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-3.5 shadow-xs">
          <div className="text-[11px] font-bold text-rose-800">የተሰረቀ / የጠፋ</div>
          <div className="mt-1 text-2xl font-bold text-rose-700 tabular-nums">{lostCount}</div>
          <div className="mt-1 text-[10px] text-rose-700/80">ፈቃድ የታገደባቸው</div>
        </div>
        <div className="rounded-2xl border border-slate-300 bg-slate-100 p-3.5 shadow-xs">
          <div className="text-[11px] font-bold text-slate-700">ከሃይል የተቀነሰ</div>
          <div className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">{deductedCount}</div>
          <div className="mt-1 text-[10px] text-slate-600">የተወሰደ / የወደመ</div>
        </div>
      </div>

      {/* Sub-Tabs Navigation */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
        <button
          onClick={() => setActiveTab('weapons')}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer ${
            activeTab === 'weapons'
              ? 'bg-[#0B2240] text-white shadow-xs'
              : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200'
          }`}
        >
          <Crosshair className="h-4 w-4" />
          <span className="tabular-nums">የኮሚሽኑ መሳሪያዎች ({armoryWeapons.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('ammo')}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer ${
            activeTab === 'ammo'
              ? 'bg-[#0B2240] text-white shadow-xs'
              : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200'
          }`}
        >
          <Package className="h-4 w-4" />
          <span className="tabular-nums">ጥይት፣ ካርታ እና ተተኳሾች ({ammunitionStock.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('verify')}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer ${
            activeTab === 'verify'
              ? 'bg-[#0B2240] text-white shadow-xs'
              : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200'
          }`}
        >
          <ShieldCheck className="h-4 w-4" />
          <span>የመንግስት መሳሪያ ፈጣን ማረጋገጫ</span>
        </button>
      </div>

      {/* ================================================================= */}
      {/* TAB 1: COMMISSION WEAPONS ROSTER                                  */}
      {/* ================================================================= */}
      {activeTab === 'weapons' && (
        <div className="space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5 bg-white p-1.5 rounded-xl border border-slate-200 shadow-xs">
              {['all', 'በስቶር', 'የወጪ ጥያቄ', 'በሰው እጅ', 'የተበላሸ', 'የጠፋ', 'ከሃይል የተቀነሰ'].map((st) => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                    statusFilter === st
                      ? 'bg-[#0B2240] text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {st === 'all'
                    ? 'ሁሉም'
                    : st === 'በስቶር'
                    ? 'የሚሰሩ (በስቶር)'
                    : st === 'የጠፋ'
                    ? 'የተሰረቀ / የጠፋ'
                    : st}
                </button>
              ))}
            </div>

            <div className="relative w-full lg:w-80">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="በመዝገብ ቁ.፣ ንምራ፣ አይነት፣ ተረካቢ፣ ምክንያት..."
                className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 placeholder-slate-400 focus:border-[#0B2240] focus:outline-none shadow-xs"
              />
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs whitespace-nowrap">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-bold">
                    <th className="py-2.5 px-3">መዝገብ ቁ.</th>
                    <th className="py-2.5 px-3">መሳሪያ እና ንምራ</th>
                    <th className="py-2.5 px-3">ግምጃ ቤት</th>
                    <th className="py-2.5 px-3">ጥይት / ካርታ</th>
                    <th className="py-2.5 px-3">ተረካቢ / ሁኔታ</th>
                    <th className="py-2.5 px-3">መዝጋቢ</th>
                    <th className="py-2.5 px-3 text-right">ዝርዝር</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredWeapons.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-slate-500">
                        ምንም መሳሪያ አልተገኘም፡፡
                      </td>
                    </tr>
                  ) : (
                    filteredWeapons.map((w) => {
                      const activeBullets = w.status === 'በሰው እጅ' ? (w.issuedBullets ?? w.bulletCount) : w.bulletCount;
                      const activeMags = w.status === 'በሰው እጅ' ? (w.issuedMagazines ?? w.magazineCount) : w.magazineCount;

                      return (
                        <tr
                          key={w.id}
                          onClick={() => setDetailTarget(w)}
                          className="hover:bg-blue-50/50 transition cursor-pointer group"
                        >
                          <td className="py-2 px-3">
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono font-bold text-[#0B2240] tabular-nums">
                                {w.registryNumber}
                              </span>
                              <span
                                className={`inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-bold border ${
                                  w.status === 'በስቶር'
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : w.status === 'በሰው እጅ'
                                    ? 'bg-blue-50 text-blue-700 border-blue-200'
                                    : w.status === 'የወጪ ጥያቄ'
                                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                                    : w.status === 'የተበላሸ'
                                    ? 'bg-orange-50 text-orange-800 border-orange-200'
                                    : w.status === 'ከሃይል የተቀነሰ'
                                    ? 'bg-slate-200 text-slate-800 border-slate-300'
                                    : 'bg-rose-50 text-rose-700 border-rose-200'
                                }`}
                              >
                                {w.status === 'የጠፋ' ? 'የተሰረቀ / የጠፋ' : w.status}
                              </span>
                            </div>
                          </td>

                          <td className="py-2 px-3">
                            <span className="font-bold text-slate-900">{w.firearmType}</span>
                            <span className="mx-1.5 text-slate-300">•</span>
                            <span className="font-mono text-[11px] font-bold text-[#B45309] tabular-nums">
                              {w.serialNumber}
                            </span>
                          </td>

                          <td className="py-2 px-3 text-slate-700 font-medium">
                            {w.depotLocation}
                          </td>

                          <td className="py-2 px-3 tabular-nums">
                            <span className="font-bold text-emerald-700">
                              {activeBullets} ጥይት / {activeMags} ካርታ
                            </span>
                            {(w.totalBulletsFired || 0) > 0 && (
                              <span className="ml-1.5 rounded bg-amber-50 border border-amber-200 px-1 py-0.5 text-[9.5px] font-bold text-amber-800">
                                🔥 {w.totalBulletsFired}
                              </span>
                            )}
                          </td>

                          <td className="py-2 px-3">
                            {w.status === 'ከሃይል የተቀነሰ' ? (
                              <span className="font-semibold text-slate-700">
                                {w.deductionCategory || 'ከሃይል የተቀነሰ'}
                              </span>
                            ) : w.status === 'የተበላሸ' ? (
                              <span className="font-semibold text-orange-700">ጥገና የሚፈልግ</span>
                            ) : w.status === 'የጠፋ' ? (
                              <span className="font-semibold text-rose-700">የተሰረቀ / የጠፋ</span>
                            ) : w.issuedToName ? (
                              <span className="font-bold text-slate-900">
                                {w.issuedToName}
                                {w.issuedIdCardNumber ? ` (${w.issuedIdCardNumber})` : ''}
                              </span>
                            ) : (
                              <span className="text-slate-400 italic">በግምጃ ቤት ውስጥ</span>
                            )}
                          </td>

                          <td className="py-2 px-3 text-[11px] text-slate-600">
                            {w.registrarName}
                          </td>

                          <td className="py-2 px-3 text-right" onClick={(e) => e.stopPropagation()}>
                            <button
                              type="button"
                              onClick={() => setDetailTarget(w)}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#0B2240]/5 border border-[#0B2240]/15 px-2.5 py-1 text-[11px] font-bold text-[#0B2240] hover:bg-[#0B2240] hover:text-white transition cursor-pointer"
                            >
                              <Eye className="h-3 w-3" />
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
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 2: AMMUNITION, MAGAZINES & ACCESSORIES STOCK                  */}
      {/* ================================================================= */}
      {activeTab === 'ammo' && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 flex-1">
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5">
                <span className="text-[10px] font-bold text-emerald-800">በስቶር ያለ ጠቅላላ ጥይት</span>
                <div className="text-xl font-bold text-emerald-700 tabular-nums">
                  {totalStoreBullets.toLocaleString()}
                </div>
              </div>
              <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-3.5">
                <span className="text-[10px] font-bold text-blue-800">ወጪ የሆነ ጠቅላላ ጥይት</span>
                <div className="text-xl font-bold text-blue-700 tabular-nums">
                  {totalIssuedBullets.toLocaleString()}
                </div>
              </div>
              <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-3.5">
                <span className="text-[10px] font-bold text-amber-800">በስቶር ያለ ካርታ</span>
                <div className="text-xl font-bold text-amber-700 tabular-nums">
                  {totalStoreMags.toLocaleString()}
                </div>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-3.5">
                <span className="text-[10px] font-bold text-slate-600">ወጪ የሆነ ካርታ</span>
                <div className="text-xl font-bold text-slate-900 tabular-nums">
                  {totalIssuedMags.toLocaleString()}
                </div>
              </div>
            </div>

            {!isOfficial && (
              <button
                onClick={() => openAmmoModal()}
                className="flex items-center gap-1.5 rounded-xl bg-[#0B2240] px-4 py-3 text-xs font-bold text-white hover:bg-[#13345E] transition cursor-pointer shrink-0 shadow-xs"
              >
                <Plus className="h-4 w-4" />
                <span>+ አዲስ የጥይት / ካርታ አይነት መዝግብ</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {ammunitionStock.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between border-b border-slate-100 pb-3 mb-3">
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">{item.ammoType}</h4>
                      <span className="text-[11px] font-mono text-[#B45309] font-semibold">{item.caliber}</span>
                    </div>
                    <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-700 border border-slate-200">
                      {item.depotLocation}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs mb-3">
                    <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3">
                      <span className="text-[10px] font-semibold text-emerald-800 block">በስቶር ያለ ጥይት</span>
                      <span className="text-lg font-bold text-emerald-700 tabular-nums">
                        {item.inStoreBullets.toLocaleString()}
                      </span>
                    </div>
                    <div className="rounded-xl bg-blue-50 border border-blue-200 p-3">
                      <span className="text-[10px] font-semibold text-blue-800 block">ወጪ የሆነ ጥይት</span>
                      <span className="text-lg font-bold text-blue-700 tabular-nums">
                        {item.issuedBullets.toLocaleString()}
                      </span>
                    </div>
                    <div className="rounded-xl bg-amber-50 border border-amber-200 p-3">
                      <span className="text-[10px] font-semibold text-amber-800 block">በስቶር ያለ ካርታ</span>
                      <span className="text-base font-bold text-amber-700 tabular-nums">
                        {item.inStoreMagazines.toLocaleString()}
                      </span>
                    </div>
                    <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                      <span className="text-[10px] font-semibold text-slate-600 block">ወጪ የሆነ ካርታ</span>
                      <span className="text-base font-bold text-slate-900 tabular-nums">
                        {item.issuedMagazines.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  {item.otherAccessories && (
                    <div className="rounded-xl bg-slate-50 p-2.5 text-[11px] text-slate-700 border border-slate-200 mb-3">
                      <span className="text-slate-500 font-bold">ተጨማሪ ዕቃዎች፡ </span>
                      {item.otherAccessories}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-[10px] text-slate-500">
                  <span>መዝጋቢ፡ {item.lastUpdatedBy || item.registrarName}</span>
                  {!isOfficial && (
                    <button
                      onClick={() => openAmmoModal(item)}
                      className="flex items-center gap-1 rounded-lg bg-slate-100 border border-slate-200 px-3 py-1.5 text-xs font-bold text-[#0B2240] hover:bg-slate-200 cursor-pointer"
                    >
                      <Edit3 className="h-3 w-3" />
                      <span>ብዛት አስተካክል</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 3: GOVERNMENT FIREARM AUTO-VERIFICATION                       */}
      {/* ================================================================= */}
      {activeTab === 'verify' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
          <div>
            <h3 className="text-base font-bold text-[#0B2240]">
              የመንግስት ጦር መሳሪያ ከኮሚሽኑ ግምጃ ቤት ጋር ማረጋገጫ (Commission Ownership Check)
            </h3>
            <p className="text-xs text-slate-600 mt-1">
              መሳሪያው የኮሚሽኑ ንብረት መሆኑን፣ በስቶር ያለ፣ በሰው እጅ ያለ፣ የተበላሸ ወይም የጠፋ መሆኑን በንምራ ቁጥር ያረጋግጡ
            </p>
          </div>

          <div className="relative max-w-xl">
            <Search className="absolute left-4 top-3.5 h-5 w-5 text-[#B45309]" />
            <input
              type="text"
              value={verifySerialInput}
              onChange={(e) => setVerifySerialInput(e.target.value)}
              placeholder="የመሳሪያውን ንምራ ቁጥር ያስገቡ (ለምሳሌ፡ AK47-7892110-ET)"
              className="w-full rounded-xl border border-slate-300 bg-slate-50 py-3 pl-12 pr-4 text-sm font-mono text-slate-900 placeholder-slate-400 focus:border-[#0B2240] focus:bg-white focus:outline-none"
            />
          </div>

          {verifyResult && (
            <div
              className={`rounded-2xl border-2 p-5 ${
                verifyResult.status === 'VERIFIED_COMMISSION'
                  ? 'border-emerald-400 bg-emerald-50'
                  : verifyResult.status === 'LOST' || verifyResult.status === 'IN_STORE_ALERT' || verifyResult.status === 'DEDUCTED_FROM_STRENGTH'
                  ? 'border-rose-500 bg-rose-50'
                  : 'border-amber-400 bg-amber-50'
              }`}
            >
              <div className="flex items-start gap-3">
                {verifyResult.status === 'VERIFIED_COMMISSION' ? (
                  <ShieldCheck className="h-7 w-7 text-emerald-600 shrink-0" />
                ) : verifyResult.status === 'LOST' || verifyResult.status === 'IN_STORE_ALERT' || verifyResult.status === 'DEDUCTED_FROM_STRENGTH' ? (
                  <ShieldAlert className="h-7 w-7 text-rose-600 shrink-0" />
                ) : (
                  <AlertTriangle className="h-7 w-7 text-amber-600 shrink-0" />
                )}
                <div className="flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-bold text-slate-900">{verifyResult.message}</p>
                    {verifyResult.seizeRecommended && (
                      <span className="rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-black text-white">
                        🚨 መሳሪያው ተይዞ ለኮሚሽኑ ይመለስ (SEIZE & HOLD)
                      </span>
                    )}
                  </div>
                  {verifyResult.weapon && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-xl bg-white p-3.5 text-xs border border-slate-200">
                      <div>
                        <span className="text-slate-500 text-[10px] block">መዝገብ ቁጥር</span>
                        <span className="font-mono font-bold text-[#0B2240]">
                          {verifyResult.weapon.registryNumber}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 text-[10px] block">የመሳሪያ አይነት</span>
                        <span className="font-bold text-slate-900">{verifyResult.weapon.firearmType}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 text-[10px] block">ግምጃ ቤት / ሁኔታ</span>
                        <span className="font-bold text-emerald-700">
                          {verifyResult.weapon.depotLocation} ({verifyResult.weapon.status === 'የጠፋ' ? 'የተሰረቀ / የጠፋ' : verifyResult.weapon.status})
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 text-[10px] block">ተረካቢ / ሃላፊ</span>
                        <span className="font-bold text-blue-700">
                          {verifyResult.weapon.issuedToName || 'በስቶር ውስጥ'}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL 1: ADD NEW COMMISSION WEAPON (IN STORE / DAMAGED / LOST)    */}
      {/* ================================================================= */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
              <div>
                <h3 className="text-base font-bold text-[#0B2240]">
                  {newInitialStatus === 'የተበላሸ'
                    ? '+ የተበላሸ መሳሪያ መመዝገቢያ'
                    : newInitialStatus === 'የጠፋ'
                    ? '+ የጠፋ መሳሪያ በቀጥታ መመዝገቢያ'
                    : '+ አዲስ የኮሚሽኑ ጦር መሳሪያ ወደ ግምጃ ቤት መመዝገቢያ'}
                </h3>
                <p className="text-[11px] text-slate-500">
                  ራስ-ሰር የመዝገብ ቁጥር፡{' '}
                  <span className="font-mono font-bold text-[#B45309]">{getNextArmoryRegistryNumber()}</span>
                </p>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAddWeapon} className="space-y-4 text-xs">
              {/* Category Selector */}
              <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-100 p-1.5 border border-slate-200">
                {(['በስቶር', 'የተበላሸ', 'የጠፋ'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setNewInitialStatus(cat);
                      if (cat === 'የተበላሸ') setNewCondition('የተበላሸ');
                      else if (cat === 'በስቶር' && newCondition === 'የተበላሸ') setNewCondition('ጥሩ');
                    }}
                    className={`rounded-lg py-2 px-3 text-xs font-bold transition cursor-pointer ${
                      newInitialStatus === cat
                        ? cat === 'የጠፋ'
                          ? 'bg-rose-600 text-white'
                          : cat === 'የተበላሸ'
                          ? 'bg-orange-600 text-white'
                          : 'bg-[#0B2240] text-white'
                        : 'text-slate-600 hover:bg-white'
                    }`}
                  >
                    {cat === 'በስቶር' ? 'የሚሰራ (በስቶር)' : cat === 'የተበላሸ' ? 'የተበላሸ' : 'የጠፋ'}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Intake Reason (with admin free-text option) */}
                <div className="sm:col-span-2 rounded-xl border border-amber-200 bg-amber-50/50 p-3 space-y-2">
                  <label className="block text-xs font-bold text-[#0B2240]">
                    ወደ ግምጃ ቤት የገባበት ምክንያት (Intake Reason) *
                  </label>
                  <select
                    value={newIntakeReasonSelect}
                    onChange={(e) => setNewIntakeReasonSelect(e.target.value)}
                    className={inputCls}
                  >
                    {INTAKE_REASON_OPTIONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                    <option value={CUSTOM_OPTION}>ሌላ / በራስዎ ይጻፉ...</option>
                  </select>
                  {newIntakeReasonSelect === CUSTOM_OPTION && (
                    <input
                      type="text"
                      required
                      value={newIntakeReasonCustom}
                      onChange={(e) => setNewIntakeReasonCustom(e.target.value)}
                      placeholder="የገቢ ምክንያቱን በራስዎ ይጻፉ..."
                      className={inputCls}
                    />
                  )}
                  <input
                    type="text"
                    value={newIntakeNotes}
                    onChange={(e) => setNewIntakeNotes(e.target.value)}
                    placeholder="ተጨማሪ ማብራሪያ (ለምሳሌ፡ የገዢ ሰነድ / ከማን የተወረሰ / የት የተገኘ)..."
                    className={inputCls}
                  />
                </div>

                {/* Firearm Type + Custom */}
                <div>
                  <label className={labelCls}>የመሳሪያው አይነት *</label>
                  <select
                    value={newWeaponTypeSelect}
                    onChange={(e) => setNewWeaponTypeSelect(e.target.value)}
                    className={inputCls}
                  >
                    {WEAPON_TYPE_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                    <option value={CUSTOM_OPTION}>ሌላ / በራስዎ ይጻፉ...</option>
                  </select>
                  {newWeaponTypeSelect === CUSTOM_OPTION && (
                    <input
                      type="text"
                      required
                      value={newWeaponTypeCustom}
                      onChange={(e) => setNewWeaponTypeCustom(e.target.value)}
                      placeholder="የመሳሪያውን አይነት በራስዎ ይጻፉ..."
                      className={`${inputCls} mt-1.5`}
                    />
                  )}
                </div>

                <div>
                  <label className={labelCls}>ንምራ ቁጥር (Serial No.) *</label>
                  <input
                    type="text"
                    required
                    value={newSerial}
                    onChange={(e) => setNewSerial(e.target.value)}
                    placeholder="ለምሳሌ፡ AK47-990123-BG"
                    className={`${inputCls} font-mono`}
                  />
                </div>

                <div>
                  <label className={labelCls}>የመሳሪያ ቁጥር (መ/ቁ)</label>
                  <input
                    type="text"
                    value={newWeaponCode}
                    onChange={(e) => setNewWeaponCode(e.target.value)}
                    placeholder="ለምሳሌ፡ መ/ቁ 0712"
                    className={inputCls}
                  />
                </div>

                {/* Depot Location + Custom */}
                <div>
                  <label className={labelCls}>ግምጃ ቤት / ስቶር *</label>
                  <select
                    value={newDepotSelect}
                    onChange={(e) => setNewDepotSelect(e.target.value)}
                    className={inputCls}
                  >
                    {DEPOT_OPTIONS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                    <option value={CUSTOM_OPTION}>ሌላ / በራስዎ ይጻፉ...</option>
                  </select>
                  {newDepotSelect === CUSTOM_OPTION && (
                    <input
                      type="text"
                      required
                      value={newDepotCustom}
                      onChange={(e) => setNewDepotCustom(e.target.value)}
                      placeholder="የግምጃ ቤቱን ስም በራስዎ ይጻፉ..."
                      className={`${inputCls} mt-1.5`}
                    />
                  )}
                </div>

                <div>
                  <label className={labelCls}>አሰራር (Mechanism)</label>
                  <select
                    value={newMechanism}
                    onChange={(e) => setNewMechanism(e.target.value as FirearmMechanism)}
                    className={inputCls}
                  >
                    <option value="አውቶማቲክ">አውቶማቲክ</option>
                    <option value="ግማሽ አውቶማቲክ">ግማሽ አውቶማቲክ</option>
                    <option value="አንድ በአንድ የሚተኩስ">አንድ በአንድ የሚተኩስ</option>
                    <option value="ሌላ">ሌላ</option>
                  </select>
                </div>

                <div>
                  <label className={labelCls}>የመሳሪያው ሁኔታ</label>
                  <select
                    value={newCondition}
                    onChange={(e) =>
                      setNewCondition(e.target.value as 'አዲስ' | 'ጥሩ' | 'መካከለኛ' | 'ጥገና የሚፈልግ' | 'የተበላሸ')
                    }
                    className={inputCls}
                  >
                    <option value="አዲስ">አዲስ</option>
                    <option value="ጥሩ">ጥሩ</option>
                    <option value="መካከለኛ">መካከለኛ</option>
                    <option value="ጥገና የሚፈልግ">ጥገና የሚፈልግ</option>
                    <option value="የተበላሸ">የተበላሸ</option>
                  </select>
                </div>

                {newInitialStatus === 'የተበላሸ' && (
                  <div className="sm:col-span-2 rounded-xl border border-orange-200 bg-orange-50 p-3">
                    <label className="block text-xs font-bold text-orange-900 mb-1">
                      የብልሽቱ አይነት / ምክንያት *
                    </label>
                    <input
                      type="text"
                      required
                      value={newDamageReason}
                      onChange={(e) => setNewDamageReason(e.target.value)}
                      placeholder="ምሳሌ፡ ማስፈንጠሪያ የተሰበረ / አፈሙዝ የታጠፈ..."
                      className={inputCls}
                    />
                  </div>
                )}

                {newInitialStatus === 'የጠፋ' && (
                  <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-rose-200 bg-rose-50 p-3">
                    <div>
                      <label className="block text-xs font-bold text-rose-900 mb-1">
                        የጠፋበት ምክንያት / ሁኔታ *
                      </label>
                      <input
                        type="text"
                        required
                        value={newLostReason}
                        onChange={(e) => setNewLostReason(e.target.value)}
                        placeholder="መቼ እና እንዴት እንደጠፋ..."
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-rose-900 mb-1">
                        የጠፋበት ቦታ / ዞን
                      </label>
                      <input
                        type="text"
                        value={newLostLocation}
                        onChange={(e) => setNewLostLocation(e.target.value)}
                        placeholder="ቦታውን ይጻፉ..."
                        className={inputCls}
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className={labelCls}>የተሰራበት ሀገር</label>
                  <input
                    type="text"
                    value={newOrigin}
                    onChange={(e) => setNewOrigin(e.target.value)}
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className={labelCls}>የተሰራበት ዓ/ም</label>
                  <input
                    type="text"
                    value={newYear}
                    onChange={(e) => setNewYear(e.target.value)}
                    className={inputCls}
                  />
                </div>

                {/* Ammo Type + Custom */}
                <div>
                  <label className={labelCls}>የጥይት አይነት</label>
                  <select
                    value={newAmmoTypeSelect}
                    onChange={(e) => setNewAmmoTypeSelect(e.target.value)}
                    className={inputCls}
                  >
                    {AMMO_TYPE_OPTIONS.map((a) => (
                      <option key={a} value={a}>
                        {a}
                      </option>
                    ))}
                    <option value={CUSTOM_OPTION}>ሌላ / በራስዎ ይጻፉ...</option>
                  </select>
                  {newAmmoTypeSelect === CUSTOM_OPTION && (
                    <input
                      type="text"
                      required
                      value={newAmmoTypeCustom}
                      onChange={(e) => setNewAmmoTypeCustom(e.target.value)}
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
                      value={newBullets}
                      onChange={(e) => setNewBullets(Number(e.target.value) || 0)}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>የካርታ ብዛት</label>
                    <input
                      type="number"
                      min={0}
                      value={newMagazines}
                      onChange={(e) => setNewMagazines(Number(e.target.value) || 0)}
                      className={inputCls}
                    />
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className={labelCls}>ተጨማሪ ዕቃዎች (Accessories)</label>
                  <input
                    type="text"
                    value={newAccessories}
                    onChange={(e) => setNewAccessories(e.target.value)}
                    placeholder="ቀበቶ፣ ባዮኔት፣ ማጽጃ..."
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className={labelCls}>የመዘገበው ባለሙያ ስም *</label>
                  <input
                    type="text"
                    required
                    value={newRegistrarName}
                    onChange={(e) => setNewRegistrarName(e.target.value)}
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className={labelCls}>የመዝጋቢው ፊርማ</label>
                  <div className="flex items-center gap-2">
                    <div className="h-9 w-24 rounded-lg bg-white p-1 flex items-center justify-center border border-slate-300">
                      <img src={newRegistrarSig} alt="Sig" className="max-h-full object-contain" />
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsRegistrarSigModalOpen(true)}
                      className="rounded-lg bg-slate-100 px-3 py-1.5 font-bold text-[#0B2240] border border-slate-300 hover:bg-slate-200 cursor-pointer"
                    >
                      ፊርማ ቀይር
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="rounded-xl px-4 py-2 font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  ተመለስ
                </button>
                <button
                  type="submit"
                  className="flex items-center gap-1.5 rounded-xl bg-[#0B2240] px-5 py-2 font-bold text-white hover:bg-[#13345E] cursor-pointer shadow-xs"
                >
                  <Check className="h-4 w-4" />
                  <span>በመዝገብ አስቀምጥ</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL 2: REQUEST WEAPON DISPATCH (WITH RECIPIENT ID GATE)          */}
      {/* ================================================================= */}
      {dispatchTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
              <div>
                <h3 className="text-base font-bold text-[#0B2240]">
                  ከስቶር ወጪ መጠየቂያ (Dispatch to Official Approval)
                </h3>
                <p className="text-[11px] text-slate-500">
                  {dispatchTarget.registryNumber} • {dispatchTarget.firearmType} (ንምራ፡ {dispatchTarget.serialNumber})
                </p>
              </div>
              <div className="flex items-center gap-2">
                {dispatchGateConfirmed && (
                  <button
                    type="button"
                    onClick={() => setDispatchGateConfirmed(false)}
                    className="flex items-center gap-1 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    <ArrowLeft className="h-3 w-3" /> ቀይር
                  </button>
                )}
                <button
                  onClick={() => setDispatchTarget(null)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {!dispatchGateConfirmed ? (
              <div className="space-y-4 text-xs">
                <div>
                  <label className="block font-black text-[#0B2240] mb-2">
                    1. ተረካቢውን ምድብ ይምረጡ (የፖሊስ አባል ወይም ከፖሊስ ውጪ) *
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setDispatchRecipientCategory('POLICE_MEMBER');
                        setDispatchPoliceLookupErr(null);
                      }}
                      className={`text-left rounded-xl border-2 p-3 transition cursor-pointer ${
                        dispatchRecipientCategory === 'POLICE_MEMBER'
                          ? 'border-[#0B2240] bg-blue-50/70'
                          : 'border-slate-200 bg-slate-50 hover:bg-white'
                      }`}
                    >
                      <div className="flex items-center gap-2 font-black text-[#0B2240]">
                        <BadgeCheck className="h-4 w-4 text-blue-700" />
                        <span>የፖሊስ አባል</span>
                      </div>
                      <p className="text-[10.5px] text-slate-600 mt-1">
                        በፖሊስ ዲጂታል መታወቂያ ቁጥር ፊትና ኋላ አረጋግጥ
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setDispatchRecipientCategory('NON_POLICE');
                        setDispatchNonPoliceErr(null);
                      }}
                      className={`text-left rounded-xl border-2 p-3 transition cursor-pointer ${
                        dispatchRecipientCategory === 'NON_POLICE'
                          ? 'border-[#B45309] bg-amber-50/70'
                          : 'border-slate-200 bg-slate-50 hover:bg-white'
                      }`}
                    >
                      <div className="flex items-center gap-2 font-black text-slate-900">
                        <Users className="h-4 w-4 text-[#B45309]" />
                        <span>ከፖሊስ ውጪ / ሌሎች</span>
                      </div>
                      <p className="text-[10.5px] text-slate-600 mt-1">
                        የፋይዳ መታወቂያ ቁጥር + የፊትና የኋላ ፎቶ ከጋለሪ ጫን
                      </p>
                    </button>
                  </div>
                </div>

                {dispatchRecipientCategory === 'POLICE_MEMBER' && (
                  <div className="rounded-xl border border-blue-200 bg-blue-50/40 p-4 space-y-3">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={dispatchPoliceIdQuery}
                        onChange={(e) => setDispatchPoliceIdQuery(e.target.value)}
                        placeholder="የፖሊስ ዲጂታል መታወቂያ ቁጥር (BGRS-POL-0001)..."
                        className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-xs focus:border-[#0B2240] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleDispatchPoliceLookup}
                        disabled={dispatchLookingUpPolice}
                        className="flex items-center gap-1 rounded-xl bg-[#0B2240] px-4 py-2 font-bold text-white hover:bg-[#13345E] cursor-pointer"
                      >
                        <span>{dispatchLookingUpPolice ? 'በመፈለግ...' : 'ቀጥል'}</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    {policeDigitalIds.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 text-[10px]">
                        {policeDigitalIds.slice(0, 5).map((pid) => (
                          <button
                            key={pid.id}
                            type="button"
                            onClick={async () => {
                              setDispatchPoliceIdQuery(pid.digitalIdNumber);
                              setDispatchPoliceLookupErr(null);
                              const f = await lookupPoliceDigitalId(pid.digitalIdNumber);
                              setDispatchVerifiedPoliceId(f);
                            }}
                            className="rounded border border-slate-300 bg-white px-2 py-0.5 font-mono font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                          >
                            {pid.digitalIdNumber}
                          </button>
                        ))}
                      </div>
                    )}

                    {(dispatchPoliceLookupErr || policeIdError) && (
                      <div className="space-y-2.5">
                        <div className="rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-[11px] font-bold text-rose-800">
                          {policeIdError || dispatchPoliceLookupErr}
                        </div>

                        {(policeIdError || '').includes('permission-denied') && !policeIdAuthEmail && (
                          <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 space-y-2">
                            <div className="flex items-center gap-1.5 text-[11px] font-black text-[#0B2240]">
                              <KeyRound className="h-3.5 w-3.5 text-amber-700" />
                              <span>በbg-police-id-system አካውንት ይግቡና መታወቂያውን ያንብቡ</span>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                              <input
                                type="email"
                                value={extAuthEmail}
                                onChange={(e) => setExtAuthEmail(e.target.value)}
                                placeholder="ኢሜይል..."
                                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[11px]"
                              />
                              <input
                                type="password"
                                value={extAuthPassword}
                                onChange={(e) => setExtAuthPassword(e.target.value)}
                                placeholder="የይለፍ ቃል..."
                                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[11px]"
                              />
                              <button
                                type="button"
                                disabled={extAuthLoading || !extAuthEmail.trim() || !extAuthPassword}
                                onClick={async () => {
                                  setExtAuthLoading(true);
                                  setExtAuthFeedback(null);
                                  const res = await signInPoliceIdSystem(extAuthEmail, extAuthPassword);
                                  setExtAuthLoading(false);
                                  setExtAuthFeedback({ ok: res.success, text: res.message });
                                  if (res.success) {
                                    setExtAuthPassword('');
                                    if (dispatchPoliceIdQuery.trim()) {
                                      await handleDispatchPoliceLookup();
                                    }
                                  }
                                }}
                                className="flex items-center justify-center gap-1 rounded-lg bg-[#0B2240] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#13345E] disabled:opacity-50 cursor-pointer"
                              >
                                {extAuthLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <LogIn className="h-3.5 w-3.5 text-amber-400" />}
                                <span>ግባና ፈልግ</span>
                              </button>
                            </div>
                            {extAuthFeedback && (
                              <div
                                className={`rounded border p-1.5 text-[10.5px] font-bold ${
                                  extAuthFeedback.ok
                                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                                    : 'border-rose-200 bg-rose-50 text-rose-900'
                                }`}
                              >
                                {extAuthFeedback.text}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {dispatchVerifiedPoliceId && (
                      <div className="space-y-3 pt-2 border-t border-blue-200">
                        <PoliceDigitalIdPreview record={dispatchVerifiedPoliceId} branding={branding} />
                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={handleDispatchConfirmPolice}
                            className="flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 font-bold text-white hover:bg-emerald-800 cursor-pointer"
                          >
                            <CheckCircle2 className="h-4 w-4" />
                            <span>አረጋግጬ ወደ ወጪ ፎርም ግባ</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {dispatchRecipientCategory === 'NON_POLICE' && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-4 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className={labelCls}>የተረካቢው ድርሻ / ምድብ (በራስዎ ይጻፉ)</label>
                        <input
                          type="text"
                          value={dispatchCustomRole}
                          onChange={(e) => setDispatchCustomRole(e.target.value)}
                          placeholder="ለምሳሌ፡ የጥበቃ ባለሙያ፣ ሌላ..."
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                        />
                      </div>
                      <div>
                        <label className={labelCls}>የፋይዳ መታወቂያ ቁጥር *</label>
                        <input
                          type="text"
                          value={dispatchFaydaId}
                          onChange={(e) => setDispatchFaydaId(e.target.value)}
                          placeholder="FIN-..."
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-xs"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="rounded-xl border border-slate-300 bg-white p-2.5">
                        <div className="text-[10.5px] font-bold text-slate-700 mb-1">የፋይዳ የፊት ገጽ ፎቶ *</div>
                        {dispatchFaydaFront ? (
                          <img src={dispatchFaydaFront} alt="Front" className="h-28 w-full rounded object-cover" />
                        ) : (
                          <label className="flex h-28 cursor-pointer flex-col items-center justify-center rounded border-2 border-dashed border-slate-300 bg-slate-50 text-slate-500">
                            <ImageIcon className="h-5 w-5 mb-1" />
                            <span className="text-[10px] font-bold">ከጋለሪ ምረጥ</span>
                            <input type="file" accept="image/*" className="hidden" onChange={(e) => handleDispatchFaydaPhoto(e, 'front')} />
                          </label>
                        )}
                      </div>
                      <div className="rounded-xl border border-slate-300 bg-white p-2.5">
                        <div className="text-[10.5px] font-bold text-slate-700 mb-1">የፋይዳ የኋላ ገጽ ፎቶ *</div>
                        {dispatchFaydaBack ? (
                          <img src={dispatchFaydaBack} alt="Back" className="h-28 w-full rounded object-cover" />
                        ) : (
                          <label className="flex h-28 cursor-pointer flex-col items-center justify-center rounded border-2 border-dashed border-slate-300 bg-slate-50 text-slate-500">
                            <Upload className="h-5 w-5 mb-1" />
                            <span className="text-[10px] font-bold">ከጋለሪ ምረጥ</span>
                            <input type="file" accept="image/*" className="hidden" onChange={(e) => handleDispatchFaydaPhoto(e, 'back')} />
                          </label>
                        )}
                      </div>
                    </div>

                    {dispatchNonPoliceErr && (
                      <div className="rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-[11px] font-bold text-rose-800">
                        {dispatchNonPoliceErr}
                      </div>
                    )}

                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={handleDispatchConfirmNonPolice}
                        className="flex items-center gap-1.5 rounded-xl bg-[#0B2240] px-4 py-2 font-bold text-white hover:bg-[#13345E] cursor-pointer"
                      >
                        <span>ቀጥል — ወደ ወጪ ፎርም ግባ</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <form onSubmit={handleSubmitDispatch} className="space-y-3.5 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2">
                    <label className={labelCls}>የተረካቢው ሙሉ ስም *</label>
                    <input
                      type="text"
                      required
                      value={issuedToName}
                      onChange={(e) => setIssuedToName(e.target.value)}
                      placeholder="መሳሪያውን የሚረከበው ሰው/አባል ሙሉ ስም"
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
                      placeholder="ለምሳሌ፡ ዋና ሳጅን / የጥበቃ ባለሙያ"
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
                      className={inputCls}
                    />
                  </div>

                  <div>
                    <label className={labelCls}>የተረካቢው መታወቂያ ቁጥር</label>
                    <input
                      type="text"
                      value={issuedToIdNumber}
                      onChange={(e) => setIssuedToIdNumber(e.target.value)}
                      className={inputCls}
                    />
                  </div>

                  <div>
                    <label className={labelCls}>የወጪ ደብዳቤ / ቁጥር</label>
                    <input
                      type="text"
                      value={issueRefLetter}
                      onChange={(e) => setIssueRefLetter(e.target.value)}
                      placeholder="ለምሳሌ፡ ቤጉ/045/2026"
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

                <label className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={grantLicensePermit}
                    onChange={(e) => setGrantLicensePermit(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-emerald-600"
                  />
                  <div>
                    <span className="font-bold text-emerald-900 block">
                      የግዥ እና ንብረት ሃላፊው ሲያጸድቁ ቀጥታ ወደ ወንጀል መከላከል ክፍል ተልኮ መታወቂያ እንዲሰጠው
                    </span>
                    <span className="text-[10px] text-emerald-800/80">
                      {dispatchRecipientCategory === 'POLICE_MEMBER'
                        ? 'የፖሊስ አባል ስለሆነ መታወቂያው ከፖሊስ ዲጂታል መታወቂያው ጋር በራስ-ሰር ይታደሳል'
                        : 'በግዥ እና ንብረት አስተዳደር ሃላፊ አንድ ጊዜ ከጸደቀ ወንጀል መከላከል ላይ ድጋሚ ማጽደቅ አያስፈልግም'}
                    </span>
                  </div>
                </label>

                {/* Required Admin Name + Signature */}
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2.5">
                  <div className="text-[11px] font-bold text-[#0B2240]">
                    ወጪውን ያዘጋጀው የግምጃ ቤት አድሚን ስም እና ዲጂታል ፊርማ *
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-end">
                    <div>
                      <label className={labelCls}>የአድሚን ሙሉ ስም *</label>
                      <input
                        type="text"
                        required
                        value={dispatchRequesterName}
                        onChange={(e) => setDispatchRequesterName(e.target.value)}
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>ዲጂታል ፊርማ *</label>
                      <div className="flex items-center gap-2">
                        <div className="h-9 flex-1 rounded-lg bg-white border border-slate-300 px-2 flex items-center justify-center">
                          {dispatchRequesterSig ? (
                            <img src={dispatchRequesterSig} alt="Admin Sig" className="max-h-7 object-contain" />
                          ) : (
                            <span className="text-[10px] font-bold text-rose-600">አልተፈረመም</span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => setIsDispatchSigModalOpen(true)}
                          className="flex items-center gap-1 rounded-lg bg-[#B45309] px-3 py-2 text-[11px] font-bold text-white hover:bg-[#92400E] cursor-pointer shrink-0"
                        >
                          <PenTool className="h-3 w-3" />
                          <span>{dispatchRequesterSig ? 'ቀይር' : 'ፈርም'}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      const id = dispatchTarget.id;
                      setDispatchTarget(null);
                      onNavigateToDispatchForm(id);
                    }}
                    className="text-[11px] font-bold text-[#0B2240] underline hover:text-[#B45309] cursor-pointer"
                  >
                    በሙሉ የወጪ ፎርም ገጽ ክፈት →
                  </button>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setDispatchTarget(null)}
                      className="rounded-xl px-4 py-2 font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                    >
                      ተመለስ
                    </button>
                    <button
                      type="submit"
                      className="flex items-center gap-1.5 rounded-xl bg-[#0B2240] px-5 py-2 font-bold text-white hover:bg-[#13345E] cursor-pointer shadow-xs"
                    >
                      <Send className="h-4 w-4" />
                      <span>ወጪ እንዲጸድቅ ለሃላፊ ላክ</span>
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL 3: RETURN WEAPON TO STORE                                   */}
      {/* ================================================================= */}
      {returnTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
              <h3 className="text-base font-bold text-emerald-800">
                መሳሪያ ወደ ስቶር (ግምጃ ቤት) መመለሻ
              </h3>
              <button
                onClick={() => setReturnTarget(null)}
                className="rounded-lg p-1 text-slate-400 hover:text-slate-900 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSubmitReturn} className="space-y-3 text-xs">
              <p className="text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-200">
                <b>{returnTarget.registryNumber}</b> ({returnTarget.firearmType}) ከ<b>{returnTarget.issuedToName}</b> እጅ ወደ ስቶር ገቢ ማድረግ
              </p>
              <div>
                <label className={labelCls}>የተረከበው ስቶር / ግምጃ ቤት</label>
                <select
                  value={returnDepotSelect}
                  onChange={(e) => setReturnDepotSelect(e.target.value)}
                  className={inputCls}
                >
                  {DEPOT_OPTIONS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                  <option value={CUSTOM_OPTION}>ሌላ / በራስዎ ይጻፉ...</option>
                </select>
                {returnDepotSelect === CUSTOM_OPTION && (
                  <input
                    type="text"
                    required
                    value={returnDepotCustom}
                    onChange={(e) => setReturnDepotCustom(e.target.value)}
                    placeholder="የስቶሩን ስም ይጻፉ..."
                    className={`${inputCls} mt-1.5`}
                  />
                )}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={labelCls}>የተመለሰ ጥይት</label>
                  <input
                    type="number"
                    min={0}
                    value={returnBullets}
                    onChange={(e) => setReturnBullets(Number(e.target.value) || 0)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>የተመለሰ ካርታ</label>
                  <input
                    type="number"
                    min={0}
                    value={returnMagazines}
                    onChange={(e) => setReturnMagazines(Number(e.target.value) || 0)}
                    className={inputCls}
                  />
                </div>
              </div>
              <div>
                <label className={labelCls}>የተረከበው ባለሙያ ስም</label>
                <input
                  type="text"
                  required
                  value={returnOfficer}
                  onChange={(e) => setReturnOfficer(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>የመመለሻ ምክንያት</label>
                <select
                  value={returnReasonSelect}
                  onChange={(e) => setReturnReasonSelect(e.target.value)}
                  className={inputCls}
                >
                  {RETURN_REASON_OPTIONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                  <option value={CUSTOM_OPTION}>ሌላ / በራስዎ ይጻፉ...</option>
                </select>
                {returnReasonSelect === CUSTOM_OPTION && (
                  <input
                    type="text"
                    required
                    value={returnReasonCustom}
                    onChange={(e) => setReturnReasonCustom(e.target.value)}
                    placeholder="ምክንያቱን በራስዎ ይጻፉ..."
                    className={`${inputCls} mt-1.5`}
                  />
                )}
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setReturnTarget(null)}
                  className="rounded-xl px-4 py-2 font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  ተመለስ
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-emerald-600 px-5 py-2 font-bold text-white hover:bg-emerald-500 cursor-pointer"
                >
                  ወደ ስቶር መልስ
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL 4: MARK WEAPON LOST                                         */}
      {/* ================================================================= */}
      {lostTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-rose-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
              <h3 className="text-base font-bold text-rose-700">
                የተሰረቀ / የጠፋ የኮሚሽን መሳሪያ ሪፖርት (Stolen / Lost Alert)
              </h3>
              <button
                onClick={() => setLostTarget(null)}
                className="rounded-lg p-1 text-slate-400 hover:text-slate-900 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSubmitLost} className="space-y-3 text-xs">
              <p className="text-rose-800 bg-rose-50 p-3 rounded-xl border border-rose-200 font-medium">
                መሳሪያው ({lostTarget.registryNumber} • ንምራ {lostTarget.serialNumber}) "የተሰረቀ / የጠፋ" ተብሎ ከተመዘገበ በወንጀል መከላከል ሲስተምም በራስ-ሰር ይታገዳል፤ ማንም ሰው ፈቃድ ሊያወጣበት ቢመጣ ወዲያውኑ ይያዛል!
              </p>
              <div>
                <label className={labelCls}>ሪፖርት ያቀረበው ባለሙያ</label>
                <input
                  type="text"
                  required
                  value={lostOfficer}
                  onChange={(e) => setLostOfficer(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>የጠፋበት ቦታ / ዞን</label>
                <input
                  type="text"
                  value={lostLocationInput}
                  onChange={(e) => setLostLocationInput(e.target.value)}
                  placeholder="ቦታውን ይጻፉ..."
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>የጠፋበት ምክንያት / ሁኔታ *</label>
                <textarea
                  required
                  rows={3}
                  value={lostReason}
                  onChange={(e) => setLostReason(e.target.value)}
                  placeholder="መቼ እና እንዴት እንደጠፋ በዝርዝር ይጻፉ..."
                  className={inputCls}
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setLostTarget(null)}
                  className="rounded-xl px-4 py-2 font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  ተመለስ
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-rose-600 px-5 py-2 font-bold text-white hover:bg-rose-500 cursor-pointer"
                >
                  የጠፋ ብለህ መዝግብ
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL 4B: MARK WEAPON DAMAGED                                     */}
      {/* ================================================================= */}
      {damageTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-orange-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
              <h3 className="text-base font-bold text-orange-800">
                የተበላሸ መሳሪያ መመዝገቢያ
              </h3>
              <button
                onClick={() => setDamageTarget(null)}
                className="rounded-lg p-1 text-slate-400 hover:text-slate-900 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSubmitDamaged} className="space-y-3 text-xs">
              <p className="text-slate-700 bg-orange-50 p-3 rounded-xl border border-orange-200">
                <b>{damageTarget.registryNumber}</b> ({damageTarget.firearmType}) ወደ የተበላሹ መሳሪያዎች ዝርዝር ይዛወራል፡፡
              </p>
              <div>
                <label className={labelCls}>የመዘገበው ባለሙያ</label>
                <input
                  type="text"
                  required
                  value={damageOfficer}
                  onChange={(e) => setDamageOfficer(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>የብልሽቱ አይነት / ምክንያት *</label>
                <textarea
                  required
                  rows={3}
                  value={damageReasonInput}
                  onChange={(e) => setDamageReasonInput(e.target.value)}
                  placeholder="የተበላሸበትን ክፍልና ሁኔታ ይጻፉ..."
                  className={inputCls}
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setDamageTarget(null)}
                  className="rounded-xl px-4 py-2 font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  ተመለስ
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-orange-600 px-5 py-2 font-bold text-white hover:bg-orange-500 cursor-pointer"
                >
                  የተበላሸ ብለህ መዝግብ
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL 4C: REPAIR WEAPON BACK TO WORKING STORE                     */}
      {/* ================================================================= */}
      {repairTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-emerald-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
              <h3 className="text-base font-bold text-emerald-800">
                የተበላሸ መሳሪያ ተጠግኖ ወደ ስቶር መመለሻ
              </h3>
              <button
                onClick={() => setRepairTarget(null)}
                className="rounded-lg p-1 text-slate-400 hover:text-slate-900 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSubmitRepair} className="space-y-3 text-xs">
              <p className="text-slate-700 bg-emerald-50 p-3 rounded-xl border border-emerald-200">
                <b>{repairTarget.registryNumber}</b> ({repairTarget.firearmType}) ጥገናው ተጠናቆ ወደ የሚሰሩ መሳሪያዎች (በስቶር) ይመለሳል፡፡
              </p>
              <div>
                <label className={labelCls}>የተረከበው ስቶር</label>
                <select
                  value={repairDepotSelect}
                  onChange={(e) => setRepairDepotSelect(e.target.value)}
                  className={inputCls}
                >
                  {DEPOT_OPTIONS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                  <option value={CUSTOM_OPTION}>ሌላ / በራስዎ ይጻፉ...</option>
                </select>
                {repairDepotSelect === CUSTOM_OPTION && (
                  <input
                    type="text"
                    required
                    value={repairDepotCustom}
                    onChange={(e) => setRepairDepotCustom(e.target.value)}
                    placeholder="የስቶሩን ስም ይጻፉ..."
                    className={`${inputCls} mt-1.5`}
                  />
                )}
              </div>
              <div>
                <label className={labelCls}>የመዘገበው ባለሙያ</label>
                <input
                  type="text"
                  required
                  value={repairOfficer}
                  onChange={(e) => setRepairOfficer(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>የጥገና ማብራሪያ</label>
                <input
                  type="text"
                  value={repairNotes}
                  onChange={(e) => setRepairNotes(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setRepairTarget(null)}
                  className="rounded-xl px-4 py-2 font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  ተመለስ
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-emerald-600 px-5 py-2 font-bold text-white hover:bg-emerald-500 cursor-pointer"
                >
                  ወደ የሚሰሩ ስቶር መልስ
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL 4D: DUTY SHOTS FIRED REPORT                                */}
      {/* ================================================================= */}
      {shotsTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-amber-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
              <h3 className="text-base font-bold text-[#0B2240] flex items-center gap-2">
                <Flame className="h-5 w-5 text-amber-600" />
                <span>በስራ ላይ የተተኮሰ ጥይት መመዝገቢያ</span>
              </h3>
              <button
                onClick={() => setShotsTarget(null)}
                className="rounded-lg p-1 text-slate-400 hover:text-slate-900 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSubmitShotsFired} className="space-y-3 text-xs">
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-amber-950">
                <b>{shotsTarget.registryNumber}</b> ({shotsTarget.firearmType}) — ተረካቢ፡{' '}
                <b>{shotsTarget.issuedToName || '-'}</b>
                <div className="mt-1 text-[11px] font-bold">
                  አሁን በእጅ ያለ ጥይት፡ {shotsTarget.issuedBullets ?? shotsTarget.bulletCount ?? 0} ፍሬ
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className={labelCls}>የተተኮሰ ጥይት ብዛት *</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={shotsCount}
                    onChange={(e) => setShotsCount(Number(e.target.value) || 0)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>የተተኮሰበት ቀን *</label>
                  <input
                    type="date"
                    required
                    value={shotsDate}
                    onChange={(e) => setShotsDate(e.target.value)}
                    className={inputCls}
                  />
                </div>
              </div>
              <div>
                <label className={labelCls}>የሪፖርት / ደብዳቤ ቁጥር</label>
                <input
                  type="text"
                  value={shotsRefLetter}
                  onChange={(e) => setShotsRefLetter(e.target.value)}
                  placeholder="ለምሳሌ፡ ግም/ተኩስ/012/2018"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>የመዘገበው ባለሙያ *</label>
                <input
                  type="text"
                  required
                  value={shotsOfficer}
                  onChange={(e) => setShotsOfficer(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>በስራ ላይ የተተኮሰበት ምክንያት / ሁኔታ *</label>
                <textarea
                  required
                  rows={3}
                  value={shotsReason}
                  onChange={(e) => setShotsReason(e.target.value)}
                  placeholder="በየትኛው ግዳጅ ወይም ክስተት ላይ እንደተተኮሰ በዝርዝር ይጻፉ..."
                  className={inputCls}
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShotsTarget(null)}
                  className="rounded-xl px-4 py-2 font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  ተመለስ
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-amber-600 px-5 py-2 font-bold text-white hover:bg-amber-500 cursor-pointer"
                >
                  ተኩስ መዝግብ እና ጥይት ቀንስ
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL 4E: DEDUCT WEAPON / BULLETS FROM FORCE STRENGTH             */}
      {/* ================================================================= */}
      {deductTarget && (() => {
        const heldBullets =
          deductTarget.status === 'በሰው እጅ' || deductTarget.status === 'የወጪ ጥያቄ'
            ? deductTarget.issuedBullets ?? deductTarget.bulletCount ?? 0
            : deductTarget.bulletCount || 0;
        const heldMags =
          deductTarget.status === 'በሰው እጅ' || deductTarget.status === 'የወጪ ጥያቄ'
            ? deductTarget.issuedMagazines ?? deductTarget.magazineCount ?? 0
            : deductTarget.magazineCount || 0;
        const clampedDeduct = Math.min(heldBullets, Math.max(0, Number(deductBulletsCount) || 0));
        const remainingBullets = Math.max(0, heldBullets - clampedDeduct);

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
            <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-300 bg-white p-6 shadow-xl">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <ArchiveX className="h-5 w-5 text-rose-600" />
                  <span>ከኮሚሽኑ ሃይል መቀነሻ (Strength Deduction)</span>
                </h3>
                <button
                  onClick={() => setDeductTarget(null)}
                  className="rounded-lg p-1 text-slate-400 hover:text-slate-900 cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <form onSubmit={handleSubmitDeductStrength} className="space-y-3 text-xs">
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-rose-900 font-medium">
                  <b>{deductTarget.registryNumber}</b> ({deductTarget.firearmType} • ንምራ {deductTarget.serialNumber})
                  {deductTarget.issuedToName ? ` — ተረካቢ፡ ${deductTarget.issuedToName}` : ''}
                </div>

                {/* Scope selector */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setDeductScope('FULL_WEAPON');
                      setDeductBulletsCount(heldBullets);
                      setDeductMagsCount(heldMags);
                    }}
                    className={`rounded-xl border p-2.5 text-left cursor-pointer transition ${
                      deductScope === 'FULL_WEAPON'
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-300 bg-slate-50 text-slate-800 hover:bg-slate-100'
                    }`}
                  >
                    <div className="font-bold">ሙሉ መሳሪያ + ጥይት ከሃይል ቀንስ</div>
                    <div className={`text-[10px] mt-0.5 ${deductScope === 'FULL_WEAPON' ? 'text-slate-300' : 'text-slate-500'}`}>
                      መሳሪያው ተወስዷል/ወድሟል — ሙሉውን ይቀንሳል
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDeductScope('AMMO_ONLY');
                      setDeductMagsCount(0);
                      setDeductUpdatePermit(true);
                    }}
                    className={`rounded-xl border p-2.5 text-left cursor-pointer transition ${
                      deductScope === 'AMMO_ONLY'
                        ? 'border-[#0B2240] bg-[#0B2240] text-white'
                        : 'border-slate-300 bg-slate-50 text-slate-800 hover:bg-slate-100'
                    }`}
                  >
                    <div className="font-bold">ጥይት ብቻ ከሃይል ቀንስ</div>
                    <div className={`text-[10px] mt-0.5 ${deductScope === 'AMMO_ONLY' ? 'text-sky-200' : 'text-slate-500'}`}>
                      መሳሪያው በእጅ ይቀጥላል፤ ከተሰጠው ጥይት ላይ ይቀንሳል
                    </div>
                  </button>
                </div>

                {/* Bullet Subtraction Calculator */}
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2.5">
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-lg bg-white border border-slate-200 p-2">
                      <span className="block text-[10px] text-slate-500">በእጅ የነበረ ጥይት</span>
                      <span className="text-sm font-black text-slate-900 tabular-nums">{heldBullets}</span>
                    </div>
                    <div className="rounded-lg bg-rose-50 border border-rose-200 p-2">
                      <span className="block text-[10px] text-rose-700">ከሃይል የሚቀነስ</span>
                      <span className="text-sm font-black text-rose-700 tabular-nums">-{clampedDeduct}</span>
                    </div>
                    <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-2">
                      <span className="block text-[10px] text-emerald-700">ቀሪ ጥይት</span>
                      <span className="text-sm font-black text-emerald-800 tabular-nums">{remainingBullets}</span>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className={labelCls}>ከሃይል የሚቀነስ ጥይት ብዛት</label>
                      <input
                        type="number"
                        min={0}
                        max={heldBullets}
                        value={deductBulletsCount}
                        onChange={(e) => setDeductBulletsCount(Math.min(heldBullets, Math.max(0, Number(e.target.value) || 0)))}
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>የሚቀነስ ካርታ ብዛት</label>
                      <input
                        type="number"
                        min={0}
                        max={heldMags}
                        value={deductMagsCount}
                        onChange={(e) => setDeductMagsCount(Math.min(heldMags, Math.max(0, Number(e.target.value) || 0)))}
                        className={inputCls}
                      />
                    </div>
                  </div>
                </div>

                {deductTarget.linkedPermitRecordId && (
                  <label className="flex items-start gap-2 rounded-xl border border-blue-200 bg-blue-50/70 p-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={deductUpdatePermit}
                      onChange={(e) => setDeductUpdatePermit(e.target.checked)}
                      className="mt-0.5 h-4 w-4 accent-[#0B2240]"
                    />
                    <span className="text-[11px] font-bold text-[#0B2240]">
                      በተቀነሰው (ቀሪ {remainingBullets} ጥይት) መሰረት መታወቂያ እና ሰርቲፊኬት በወንጀል መከላከል እንዲስተካከል / እንዲታደስ ላክ
                    </span>
                  </label>
                )}

                <div>
                  <label className={labelCls}>ከሃይል የሚቀነስበት ምድብ *</label>
                  <select
                    value={deductCategory}
                    onChange={(e) => setDeductCategory(e.target.value)}
                    className={inputCls}
                  >
                    <option value="በስራ ላይ ተወስዷል">በስራ ላይ ተወስዷል</option>
                    <option value="ወድሟል / ከጥቅም ውጭ ሆኗል">ወድሟል / ከጥቅም ውጭ ሆኗል</option>
                    <option value="በውሳኔ ከሃይል ተቀንሷል">በውሳኔ ከሃይል ተቀንሷል</option>
                    <option value={CUSTOM_OPTION}>ሌላ / በራስዎ ይጻፉ...</option>
                  </select>
                  {deductCategory === CUSTOM_OPTION && (
                    <input
                      type="text"
                      required
                      value={deductCategoryCustom}
                      onChange={(e) => setDeductCategoryCustom(e.target.value)}
                      placeholder="ምድቡን በራስዎ ይጻፉ..."
                      className={`${inputCls} mt-1.5`}
                    />
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className={labelCls}>የውሳኔ / የደብዳቤ ቁጥር</label>
                    <input
                      type="text"
                      value={deductOrderRef}
                      onChange={(e) => setDeductOrderRef(e.target.value)}
                      placeholder="ለምሳሌ፡ ኮሚ/ውሳኔ/214/2018"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>የመዘገበው ባለሙያ *</label>
                    <input
                      type="text"
                      required
                      value={deductOfficer}
                      onChange={(e) => setDeductOfficer(e.target.value)}
                      className={inputCls}
                    />
                  </div>
                </div>
                <div>
                  <label className={labelCls}>ዝርዝር ምክንያት / ማብራሪያ *</label>
                  <textarea
                    required
                    rows={2}
                    value={deductReason}
                    onChange={(e) => setDeductReason(e.target.value)}
                    placeholder="ከሃይል እንዲቀነስ የተወሰነበትን ምክንያት ይግለጹ..."
                    className={inputCls}
                  />
                </div>
                <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => setDeductTarget(null)}
                    className="rounded-xl px-4 py-2 font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                  >
                    ተመለስ
                  </button>
                  <button
                    type="submit"
                    className="rounded-xl bg-slate-900 px-5 py-2 font-bold text-white hover:bg-slate-800 cursor-pointer"
                  >
                    {deductScope === 'AMMO_ONLY' ? 'ጥይቱን ከሃይል ቀንስ' : 'ከሃይል ቀንስ (Deduct)'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        );
      })()}

      {/* ================================================================= */}
      {/* MODAL 4F: REQUEST SUPPLEMENTARY AMMUNITION FROM STORE             */}
      {/* ================================================================= */}
      {ammoSuppTarget && (() => {
        const currentB = ammoSuppTarget.issuedBullets ?? ammoSuppTarget.bulletCount ?? 0;
        const currentM = ammoSuppTarget.issuedMagazines ?? ammoSuppTarget.magazineCount ?? 0;
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
            <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-amber-200 bg-white p-6 shadow-xl">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
                <h3 className="text-base font-bold text-[#0B2240] flex items-center gap-2">
                  <PlusCircle className="h-5 w-5 text-emerald-700" />
                  <span>ከሃይል ቅነሳ / ከስቶር ተጨማሪ ጥይት ወጪ መጠየቂያ</span>
                </h3>
                <button
                  onClick={() => setAmmoSuppTarget(null)}
                  className="rounded-lg p-1 text-slate-400 hover:text-slate-900 cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <form onSubmit={handleSubmitAmmoSupplement} className="space-y-3 text-xs">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <b>{ammoSuppTarget.registryNumber}</b> ({ammoSuppTarget.firearmType}) — ተረካቢ፡{' '}
                  <b>{ammoSuppTarget.issuedToName || '-'}</b>
                  <div className="mt-1 text-[11px] font-bold text-emerald-800">
                    አሁን በእጅ ያለ፡ {currentB} ጥይት | {currentM} ካርታ → ሲጨመር፡{' '}
                    {currentB + (Number(ammoSuppAddBullets) || 0)} ጥይት
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={labelCls}>ከስቶር የሚጨመር ጥይት *</label>
                    <input
                      type="number"
                      min={0}
                      value={ammoSuppAddBullets}
                      onChange={(e) => setAmmoSuppAddBullets(Number(e.target.value) || 0)}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>የሚጨመር ካርታ</label>
                    <input
                      type="number"
                      min={0}
                      value={ammoSuppAddMags}
                      onChange={(e) => setAmmoSuppAddMags(Number(e.target.value) || 0)}
                      className={inputCls}
                    />
                  </div>
                </div>
                <div>
                  <label className={labelCls}>የወጪ ደብዳቤ ቁጥር</label>
                  <input
                    type="text"
                    value={ammoSuppRefLetter}
                    onChange={(e) => setAmmoSuppRefLetter(e.target.value)}
                    placeholder="ለምሳሌ፡ ቤጉ/ግን/109/2026"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>ምክንያት *</label>
                  <textarea
                    required
                    rows={2}
                    value={ammoSuppReason}
                    onChange={(e) => setAmmoSuppReason(e.target.value)}
                    placeholder="ከሃይል ከተቀነሰ በኋላ ድጋሚ ጥይት የሚጨመርበት ምክንያት..."
                    className={inputCls}
                  />
                </div>
                <label className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={ammoSuppUpdatePermit}
                    onChange={(e) => setAmmoSuppUpdatePermit(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-emerald-600"
                  />
                  <span className="text-[11px] font-bold text-emerald-900">
                    ሃላፊው ሲያጸድቁ አዲሱ የጥይት ብዛት ወደ ወንጀል መከላከል ተልኮ መታወቂያና ሰርቲፊኬቱ እንዲስተካከል
                  </span>
                </label>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-end">
                  <div>
                    <label className={labelCls}>የግምጃ ቤት አድሚን ስም *</label>
                    <input
                      type="text"
                      required
                      value={ammoSuppRequester}
                      onChange={(e) => setAmmoSuppRequester(e.target.value)}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>የአድሚን ዲጂታል ፊርማ *</label>
                    <div className="flex items-center gap-2">
                      <div className="h-9 flex-1 rounded-lg bg-white border border-slate-300 px-2 flex items-center justify-center">
                        {ammoSuppSignature ? (
                          <img src={ammoSuppSignature} alt="Sig" className="max-h-7 object-contain" />
                        ) : (
                          <span className="text-[10px] font-bold text-rose-600">አልተፈረመም</span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsAmmoSuppSigModalOpen(true)}
                        className="flex items-center gap-1 rounded-lg bg-[#B45309] px-3 py-2 text-[11px] font-bold text-white cursor-pointer"
                      >
                        <PenTool className="h-3 w-3" /> ፈርም
                      </button>
                    </div>
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => setAmmoSuppTarget(null)}
                    className="rounded-xl px-4 py-2 font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                  >
                    ተመለስ
                  </button>
                  <button
                    type="submit"
                    className="flex items-center gap-1.5 rounded-xl bg-[#0B2240] px-5 py-2 font-bold text-white hover:bg-[#13345E] cursor-pointer"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>ለሃላፊ ማጽደቂያ ላክ</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        );
      })()}

      {/* ================================================================= */}
      {/* MODAL 4.5: FULL WEAPON DETAIL & OPERATIONS MODAL                  */}
      {/* ================================================================= */}
      {detailTarget && (() => {
        const w = armoryWeapons.find((item) => item.id === detailTarget.id) || detailTarget;
        const linkedPermit = w.linkedPermitRecordId
          ? records.find((r) => r.id === w.linkedPermitRecordId)
          : undefined;
        const activeBullets = w.status === 'በሰው እጅ' ? (w.issuedBullets ?? w.bulletCount) : w.bulletCount;
        const activeMags = w.status === 'በሰው እጅ' ? (w.issuedMagazines ?? w.magazineCount) : w.magazineCount;

        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
            onClick={() => setDetailTarget(null)}
          >
            <div
              className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-5"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-base font-black text-[#0B2240]">{w.registryNumber}</span>
                    <span
                      className={`inline-flex items-center rounded-md px-2.5 py-0.5 text-xs font-bold border ${
                        w.status === 'በስቶር'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : w.status === 'በሰው እጅ'
                          ? 'bg-blue-50 text-blue-700 border-blue-200'
                          : w.status === 'የወጪ ጥያቄ'
                          ? 'bg-amber-50 text-amber-800 border-amber-200'
                          : w.status === 'የተበላሸ'
                          ? 'bg-orange-50 text-orange-800 border-orange-200'
                          : w.status === 'ከሃይል የተቀነሰ'
                          ? 'bg-slate-200 text-slate-800 border-slate-300'
                          : 'bg-rose-50 text-rose-700 border-rose-200'
                      }`}
                    >
                      {w.status === 'የጠፋ' ? 'የተሰረቀ / የጠፋ' : w.status}
                    </span>
                    {w.printedInLicensing ? (
                      <span className="inline-flex items-center gap-1 rounded bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                        <Printer className="h-3 w-3" />
                        መታወቂያ ተሰጥቷል {w.issuedIdCardNumber ? `(${w.issuedIdCardNumber})` : ''}
                      </span>
                    ) : w.status === 'በሰው እጅ' && w.grantLicensePermit ? (
                      <span className="inline-flex items-center gap-1 rounded bg-indigo-50 border border-indigo-200 px-2 py-0.5 text-[11px] font-bold text-indigo-700">
                        <Send className="h-3 w-3" />
                        ወደ ወንጀል መከላከል ተልኳል
                      </span>
                    ) : null}
                  </div>
                  <h3 className="mt-1 text-base font-bold text-slate-900">
                    {w.firearmType} — <span className="font-mono text-[#B45309]">ንምራ፡ {w.serialNumber}</span>
                  </h3>
                  {w.weaponCode && (
                    <p className="text-xs text-slate-500">የመሳሪያ ኮድ፡ {w.weaponCode}</p>
                  )}
                </div>
                <button
                  onClick={() => setDetailTarget(null)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Detail Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <span className="text-[10px] font-bold text-slate-500 block">ግምጃ ቤት / የገቢ ምክንያት</span>
                  <div className="font-bold text-slate-900 mt-0.5">{w.depotLocation}</div>
                  <div className="text-[11px] text-slate-600 mt-0.5">
                    ሁኔታ፡ {w.condition} • {w.countryOfOrigin} ({w.manufactureYear})
                  </div>
                  {w.intakeReason && (
                    <span className="mt-1 inline-block rounded bg-white border border-slate-200 px-1.5 py-0.5 text-[10px] font-bold text-slate-700">
                      ገቢ፡ {w.intakeReason}
                    </span>
                  )}
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <span className="text-[10px] font-bold text-slate-500 block">ጥይት / ካርታ እና በስራ የተተኮሰ</span>
                  <div className="font-bold text-emerald-700 mt-0.5 tabular-nums">
                    {activeBullets} ጥይት | {activeMags} ካርታ
                  </div>
                  <div className="text-[11px] text-slate-600 mt-0.5">{w.issuedAmmoType || w.ammoType}</div>
                  {(w.totalBulletsFired || 0) > 0 && (
                    <div className="mt-1 inline-flex items-center gap-1 rounded bg-amber-50 border border-amber-200 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                      <Flame className="h-3 w-3 text-amber-600" />
                      በስራ የተተኮሰ፡ {w.totalBulletsFired} ጥይት
                    </div>
                  )}
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <span className="text-[10px] font-bold text-slate-500 block">ተረካቢ / ወቅታዊ ሁኔታ</span>
                  {w.status === 'ከሃይል የተቀነሰ' ? (
                    <div className="mt-0.5">
                      <div className="font-bold text-slate-900">{w.deductionCategory || 'ከሃይል የተቀነሰ'}</div>
                      {w.deductionReason && <div className="text-[11px] text-slate-600">{w.deductionReason}</div>}
                      {w.deductionOrderRef && (
                        <div className="text-[10px] font-mono text-slate-500">
                          ውሳኔ፡ {w.deductionOrderRef} ({w.deductedFromStrengthAt})
                        </div>
                      )}
                    </div>
                  ) : w.status === 'የተበላሸ' ? (
                    <div className="mt-0.5">
                      <div className="font-bold text-orange-700">የተበላሸ / ጥገና የሚፈልግ</div>
                      {w.damageReason && <div className="text-[11px] text-slate-600">{w.damageReason}</div>}
                    </div>
                  ) : w.status === 'የጠፋ' ? (
                    <div className="mt-0.5">
                      <div className="font-bold text-rose-700">የተሰረቀ / የጠፋ መሳሪያ</div>
                      {w.lostReason && <div className="text-[11px] text-slate-600">{w.lostReason}</div>}
                      {w.lostLocation && <div className="text-[11px] text-slate-500">ቦታ፡ {w.lostLocation}</div>}
                    </div>
                  ) : w.issuedToName ? (
                    <div className="mt-0.5">
                      <div className="font-bold text-slate-900">{w.issuedToName}</div>
                      <div className="text-[11px] text-slate-600">
                        {w.issuedToRankOrRole || ''} {w.issuedToPhone ? `• ${w.issuedToPhone}` : ''}
                      </div>
                      {w.issuedToZone && (
                        <div className="text-[10px] text-slate-500">
                          {w.issuedToZone} / {w.issuedToWoreda}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-slate-500 italic mt-0.5">በግምጃ ቤት ውስጥ</div>
                  )}
                </div>
              </div>

              {/* Registrar & Approver Info */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-2.5 text-xs">
                <div>
                  <span className="text-slate-500">መዝጋቢ፡ </span>
                  <b className="text-slate-900">{w.registrarName}</b>{' '}
                  <span className="text-slate-500">({w.registeredDate})</span>
                </div>
                {w.approvedBy && (
                  <div>
                    <span className="text-slate-500">ያጸደቀው፡ </span>
                    <b className="text-emerald-700">{w.approvedBy}</b>{' '}
                    <span className="text-slate-500">({w.approvedAt})</span>
                  </div>
                )}
              </div>

              {/* All Weapon Actions */}
              <div className="border-t border-slate-200 pt-4">
                <div className="text-[11px] font-bold text-slate-500 mb-2.5">ተግባራት እና እርምጃዎች</div>
                <div className="flex flex-wrap items-center gap-2">
                  {w.status === 'በስቶር' && !isOfficial && (
                    <button
                      onClick={() => {
                        setDetailTarget(null);
                        openDispatchModal(w);
                      }}
                      className="flex items-center gap-1.5 rounded-xl bg-[#0B2240] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#13345E] transition cursor-pointer"
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>ወጪ አድርግ</span>
                    </button>
                  )}

                  {w.status === 'የወጪ ጥያቄ' && (
                    <button
                      onClick={() => {
                        setDetailTarget(null);
                        onNavigateToApprovals();
                      }}
                      className="flex items-center gap-1.5 rounded-xl bg-amber-50 border border-amber-300 px-3.5 py-2 text-xs font-bold text-amber-800 hover:bg-amber-100 cursor-pointer"
                    >
                      <Clock className="h-3.5 w-3.5" />
                      <span>{isOfficial ? 'አጽድቅ' : 'ማጽደቂያ እይ'}</span>
                    </button>
                  )}

                  {w.status === 'በሰው እጅ' && !isOfficial && (
                    <>
                      <button
                        onClick={() => {
                          setDetailTarget(null);
                          setShotsTarget(w);
                          setShotsCount(1);
                          setShotsOfficer(user?.fullName || '');
                          setShotsDate(new Date().toISOString().split('T')[0]);
                          setShotsReason('');
                          setShotsRefLetter('');
                        }}
                        className="flex items-center gap-1.5 rounded-xl bg-amber-50 border border-amber-300 px-3.5 py-2 text-xs font-bold text-amber-900 hover:bg-amber-100 cursor-pointer"
                      >
                        <Flame className="h-3.5 w-3.5 text-amber-600" />
                        <span>ተኩስ መዝግብ</span>
                      </button>

                      <button
                        onClick={() => {
                          setDetailTarget(null);
                          setAmmoSuppTarget(w);
                          setAmmoSuppAddBullets(15);
                          setAmmoSuppAddMags(0);
                          setAmmoSuppReason('');
                          setAmmoSuppRefLetter('');
                          setAmmoSuppRequester(user?.fullName || '');
                          setAmmoSuppSignature('');
                          setAmmoSuppUpdatePermit(true);
                        }}
                        className="flex items-center gap-1.5 rounded-xl bg-indigo-50 border border-indigo-300 px-3.5 py-2 text-xs font-bold text-indigo-800 hover:bg-indigo-100 cursor-pointer"
                      >
                        <PlusCircle className="h-3.5 w-3.5 text-indigo-700" />
                        <span>+ ተጨማሪ ጥይት ጠይቅ</span>
                      </button>

                      <button
                        onClick={() => {
                          setDetailTarget(null);
                          openReturnModal(w);
                        }}
                        className="flex items-center gap-1.5 rounded-xl bg-emerald-50 border border-emerald-300 px-3.5 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>ወደ ስቶር መልስ</span>
                      </button>
                    </>
                  )}

                  {w.status === 'ከሃይል የተቀነሰ' && !isOfficial && (
                    <button
                      onClick={() => {
                        setDetailTarget(null);
                        onNavigateToDispatchForm();
                      }}
                      className="flex items-center gap-1.5 rounded-xl bg-[#0B2240] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#13345E] cursor-pointer"
                    >
                      <Send className="h-3.5 w-3.5 text-amber-300" />
                      <span>ከስቶር ድጋሚ መሳሪያ ወጪ አድርግ</span>
                    </button>
                  )}

                  {w.status === 'የተበላሸ' && !isOfficial && (
                    <button
                      onClick={() => {
                        setDetailTarget(null);
                        openRepairModal(w);
                      }}
                      className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-500 cursor-pointer"
                    >
                      <Wrench className="h-3.5 w-3.5" />
                      <span>ተጠግኗል / ወደ ስቶር</span>
                    </button>
                  )}

                  {linkedPermit && (
                    <>
                      <button
                        onClick={() => {
                          setDetailTarget(null);
                          onViewRecord(linkedPermit, 'idCard');
                        }}
                        className="flex items-center gap-1.5 rounded-xl bg-slate-100 text-[#0B2240] border border-slate-300 hover:bg-slate-200 px-3.5 py-2 text-xs font-bold cursor-pointer"
                      >
                        <IdCard className="h-3.5 w-3.5 text-[#B45309]" />
                        <span>መታወቂያ እይ</span>
                      </button>
                      <button
                        onClick={() => {
                          setDetailTarget(null);
                          onViewRecord(linkedPermit, 'certificate');
                        }}
                        className="flex items-center gap-1.5 rounded-xl bg-slate-100 text-emerald-800 border border-slate-300 hover:bg-slate-200 px-3.5 py-2 text-xs font-bold cursor-pointer"
                      >
                        <FileBadge className="h-3.5 w-3.5" />
                        <span>ሰርቲፊኬት እይ</span>
                      </button>
                    </>
                  )}

                  {(w.status === 'በስቶር' || w.status === 'በሰው እጅ') && !isOfficial && (
                    <button
                      onClick={() => {
                        setDetailTarget(null);
                        setDamageTarget(w);
                        setDamageOfficer(user?.fullName || '');
                        setDamageReasonInput('');
                      }}
                      className="flex items-center gap-1.5 rounded-xl bg-orange-50 border border-orange-200 px-3.5 py-2 text-xs font-bold text-orange-700 hover:bg-orange-100 cursor-pointer"
                    >
                      <Wrench className="h-3.5 w-3.5" />
                      <span>የተበላሸ መዝግብ</span>
                    </button>
                  )}

                  {w.status !== 'የጠፋ' && w.status !== 'ከሃይል የተቀነሰ' && !isOfficial && (
                    <button
                      onClick={() => {
                        setDetailTarget(null);
                        setLostTarget(w);
                        setLostOfficer(user?.fullName || '');
                        setLostReason('');
                        setLostLocationInput('');
                      }}
                      className="flex items-center gap-1.5 rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
                    >
                      <AlertTriangle className="h-3.5 w-3.5" />
                      <span>የተሰረቀ / የጠፋ</span>
                    </button>
                  )}

                  {w.status !== 'ከሃይል የተቀነሰ' && !isOfficial && (
                    <button
                      onClick={() => {
                        const hb = w.status === 'በሰው እጅ' ? (w.issuedBullets ?? w.bulletCount ?? 0) : (w.bulletCount || 0);
                        const hm = w.status === 'በሰው እጅ' ? (w.issuedMagazines ?? w.magazineCount ?? 0) : (w.magazineCount || 0);
                        setDetailTarget(null);
                        setDeductTarget(w);
                        setDeductScope('FULL_WEAPON');
                        setDeductBulletsCount(hb);
                        setDeductMagsCount(hm);
                        setDeductUpdatePermit(true);
                        setDeductCategory('በስራ ላይ ተወስዷል');
                        setDeductCategoryCustom('');
                        setDeductOfficer(user?.fullName || '');
                        setDeductOrderRef('');
                        setDeductReason('');
                      }}
                      className="flex items-center gap-1.5 rounded-xl bg-slate-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-700 cursor-pointer"
                    >
                      <ArchiveX className="h-3.5 w-3.5 text-rose-300" />
                      <span>ከሃይል ቀንስ</span>
                    </button>
                  )}

                  <button
                    onClick={() => {
                      setDetailTarget(null);
                      setHistoryTarget(w);
                    }}
                    className="flex items-center gap-1.5 rounded-xl bg-slate-100 border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200 cursor-pointer"
                  >
                    <History className="h-3.5 w-3.5 text-[#B45309]" />
                    <span>ታሪክ እና ፊርማ</span>
                  </button>

                  {!isOfficial && (
                    <button
                      onClick={() => {
                        if (confirm(`${w.registryNumber} (${w.serialNumber}) ከግምጃ ቤት መዝገብ ይሰረዝ?`)) {
                          deleteArmoryWeapon(w.id);
                          setDetailTarget(null);
                        }
                      }}
                      className="ml-auto flex items-center gap-1.5 rounded-xl border border-rose-200 px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>ሰርዝ</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ================================================================= */}
      {/* MODAL 5: WEAPON HISTORY & SIGNATURES                              */}
      {/* ================================================================= */}
      {historyTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-base font-bold text-[#0B2240]">
                  የመሳሪያ እንቅስቃሴ ታሪክ እና ፊርማዎች
                </h3>
                <p className="text-xs text-slate-500">
                  {historyTarget.registryNumber} • {historyTarget.firearmType} (ንምራ፡ {historyTarget.serialNumber})
                </p>
              </div>
              <button
                onClick={() => setHistoryTarget(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <span className="text-slate-500 block mb-1">በስቶር የመዘገበው ባለሙያ</span>
                <div className="font-bold text-slate-900">{historyTarget.registrarName}</div>
                <div className="text-[10px] text-slate-500 mb-2">ቀን፡ {historyTarget.registeredDate}</div>
                {historyTarget.registrarSignature && (
                  <div className="h-12 w-32 rounded bg-white p-1 flex items-center justify-center border border-slate-200">
                    <img
                      src={historyTarget.registrarSignature}
                      alt="Registrar Sig"
                      className="max-h-full object-contain"
                    />
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <span className="text-slate-500 block mb-1">ወጪ ያዘጋጀው አድሚን</span>
                {historyTarget.requestedBy ? (
                  <>
                    <div className="font-bold text-[#0B2240]">{historyTarget.requestedBy}</div>
                    <div className="text-[10px] text-slate-500 mb-2">
                      ቀን፡ {historyTarget.requestedAt?.split('T')[0] || '-'}
                    </div>
                    {historyTarget.requesterSignature && (
                      <div className="h-12 w-32 rounded bg-white p-1 flex items-center justify-center border border-slate-200">
                        <img
                          src={historyTarget.requesterSignature}
                          alt="Requester Sig"
                          className="max-h-full object-contain"
                        />
                      </div>
                    )}
                  </>
                ) : (
                  <span className="text-slate-400 italic">ወጪ አልተጠየቀም</span>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <span className="text-slate-500 block mb-1">ወጪ ያጸደቀው ሃላፊ</span>
                {historyTarget.approvedBy ? (
                  <>
                    <div className="font-bold text-emerald-700">{historyTarget.approvedBy}</div>
                    <div className="text-[10px] text-slate-500 mb-2">ቀን፡ {historyTarget.approvedAt}</div>
                    {historyTarget.approverSignature && (
                      <div className="h-12 w-32 rounded bg-white p-1 flex items-center justify-center border border-slate-200">
                        <img
                          src={historyTarget.approverSignature}
                          alt="Approver Sig"
                          className="max-h-full object-contain"
                        />
                      </div>
                    )}
                  </>
                ) : (
                  <span className="text-slate-400 italic">ገና ወጪ አልተፈቀደም</span>
                )}
              </div>
            </div>

            <div className="space-y-2.5">
              <h4 className="text-xs font-bold text-slate-800">የእንቅስቃሴ መዝገብ (Movement Audit Trail)</h4>
              {(historyTarget.history || []).map((evt) => (
                <div
                  key={evt.id}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#0B2240]">{evt.title}</span>
                    <span className="font-mono text-[10px] text-slate-500">{evt.date}</span>
                  </div>
                  <div className="mt-1 text-[11px] text-slate-700">
                    ፈጻሚ፡ <b>{evt.actorName}</b>
                    {evt.recipientName ? ` • ተረካቢ፡ ${evt.recipientName}` : ''}
                    {evt.bulletCount !== undefined ? ` • ${evt.bulletCount} ጥይት / ${evt.magazineCount || 0} ካርታ` : ''}
                  </div>
                  {evt.notes && <p className="mt-1 text-[11px] text-slate-600">{evt.notes}</p>}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL 6: ADD / EDIT AMMUNITION STOCK                              */}
      {/* ================================================================= */}
      {isAmmoModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
              <h3 className="text-base font-bold text-[#0B2240]">
                {editingAmmoId ? 'የጥይት እና ካርታ ብዛት ማስተካከያ' : '+ አዲስ የጥይት እና ካርታ አይነት መዝግብ'}
              </h3>
              <button
                onClick={() => setIsAmmoModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:text-slate-900 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveAmmo} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>የጥይት / መሳሪያ አይነት *</label>
                  <select
                    value={ammoTypeSelect}
                    onChange={(e) => setAmmoTypeSelect(e.target.value)}
                    className={inputCls}
                  >
                    {AMMO_TYPE_OPTIONS.map((a) => (
                      <option key={a} value={a}>
                        {a}
                      </option>
                    ))}
                    <option value={CUSTOM_OPTION}>ሌላ / በራስዎ ይጻፉ...</option>
                  </select>
                  {ammoTypeSelect === CUSTOM_OPTION && (
                    <input
                      type="text"
                      required
                      value={ammoTypeCustom}
                      onChange={(e) => setAmmoTypeCustom(e.target.value)}
                      placeholder="የጥይቱን አይነት በራስዎ ይጻፉ..."
                      className={`${inputCls} mt-1.5`}
                    />
                  )}
                </div>
                <div>
                  <label className={labelCls}>ካሊበር (Caliber)</label>
                  <input
                    type="text"
                    value={caliberInput}
                    onChange={(e) => setCaliberInput(e.target.value)}
                    placeholder="ምሳሌ፡ 7.62×39mm"
                    className={inputCls}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelCls}>ግምጃ ቤት / ስቶር</label>
                  <select
                    value={ammoDepotSelect}
                    onChange={(e) => setAmmoDepotSelect(e.target.value)}
                    className={inputCls}
                  >
                    {DEPOT_OPTIONS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                    <option value={CUSTOM_OPTION}>ሌላ / በራስዎ ይጻፉ...</option>
                  </select>
                  {ammoDepotSelect === CUSTOM_OPTION && (
                    <input
                      type="text"
                      required
                      value={ammoDepotCustom}
                      onChange={(e) => setAmmoDepotCustom(e.target.value)}
                      placeholder="የግምጃ ቤቱን ስም ይጻፉ..."
                      className={`${inputCls} mt-1.5`}
                    />
                  )}
                </div>
                <div>
                  <label className="block text-xs font-bold text-emerald-800 mb-1">በስቶር ያለ ጥይት (ፍሬ)</label>
                  <input
                    type="number"
                    min={0}
                    value={inStoreBulletsInput}
                    onChange={(e) => setInStoreBulletsInput(Number(e.target.value) || 0)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-blue-800 mb-1">ወጪ የሆነ ጥይት (ፍሬ)</label>
                  <input
                    type="number"
                    min={0}
                    value={issuedBulletsInput}
                    onChange={(e) => setIssuedBulletsInput(Number(e.target.value) || 0)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-amber-800 mb-1">በስቶር ያለ ካርታ</label>
                  <input
                    type="number"
                    min={0}
                    value={inStoreMagsInput}
                    onChange={(e) => setInStoreMagsInput(Number(e.target.value) || 0)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>ወጪ የሆነ ካርታ</label>
                  <input
                    type="number"
                    min={0}
                    value={issuedMagsInput}
                    onChange={(e) => setIssuedMagsInput(Number(e.target.value) || 0)}
                    className={inputCls}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelCls}>ሌሎች ዕቃዎች (ቀበቶ፣ ሰንሰለት፣ ማቀፊያ...)</label>
                  <input
                    type="text"
                    value={ammoAccessoriesInput}
                    onChange={(e) => setAmmoAccessoriesInput(e.target.value)}
                    className={inputCls}
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsAmmoModalOpen(false)}
                  className="rounded-xl px-4 py-2 font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  ተመለስ
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#0B2240] px-5 py-2 font-bold text-white hover:bg-[#13345E] cursor-pointer"
                >
                  አስቀምጥ
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <SignatureModal
        isOpen={isRegistrarSigModalOpen}
        onClose={() => setIsRegistrarSigModalOpen(false)}
        title="የመዝጋቢው ባለሙያ ዲጂታል ፊርማ"
        onSignatureSaved={(sig) => {
          setNewRegistrarSig(sig);
          setIsRegistrarSigModalOpen(false);
        }}
      />

      <SignatureModal
        isOpen={isDispatchSigModalOpen}
        onClose={() => setIsDispatchSigModalOpen(false)}
        title="ወጪ ያዘጋጀው የግምጃ ቤት አድሚን ዲጂታል ፊርማ"
        onSignatureSaved={(sig) => {
          setDispatchRequesterSig(sig);
          setIsDispatchSigModalOpen(false);
        }}
      />

      <SignatureModal
        isOpen={isAmmoSuppSigModalOpen}
        onClose={() => setIsAmmoSuppSigModalOpen(false)}
        title="ተጨማሪ ጥይት የጠየቀው የግምጃ ቤት አድሚን ዲጂታል ፊርማ"
        onSignatureSaved={(sig) => {
          setAmmoSuppSignature(sig);
          setIsAmmoSuppSigModalOpen(false);
        }}
      />
    </div>
  );
};
