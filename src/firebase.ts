import { initializeApp, getApps, deleteApp, FirebaseApp } from "firebase/app";
import {
  initializeFirestore,
  getFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  Firestore
} from "firebase/firestore";
import {
  getAuth,
  Auth,
  signInWithEmailAndPassword,
  signInAnonymously,
  signOut
} from "firebase/auth";
import { getAnalytics, isSupported, Analytics } from "firebase/analytics";
import { PoliceIdFirebaseConfig } from "./types/index.ts";

export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyB03E0SdaOpUIc50w_7Ln7PLnm8jaU9qxg",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "bgr-police-firearms-reg-system.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "bgr-police-firearms-reg-system",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "bgr-police-firearms-reg-system.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "611816430373",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:611816430373:web:a853abdce20b0ad89e98cc",
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || "G-2G8RBT3XT2"
};

export const partnerFirebaseConfig = {
  apiKey: import.meta.env.VITE_PARTNER_FIREBASE_API_KEY || "AIzaSyCpd5LW_sIXI1zSqMdhYRT3ZE2bGaxSXI4",
  authDomain: import.meta.env.VITE_PARTNER_FIREBASE_AUTH_DOMAIN || "fregistry-id-system.firebaseapp.com",
  projectId: import.meta.env.VITE_PARTNER_FIREBASE_PROJECT_ID || "fregistry-id-system",
  storageBucket: import.meta.env.VITE_PARTNER_FIREBASE_STORAGE_BUCKET || "fregistry-id-system.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_PARTNER_FIREBASE_MESSAGING_SENDER_ID || "508405206781",
  appId: import.meta.env.VITE_PARTNER_FIREBASE_APP_ID || "1:508405206781:web:eddcd80043477257013894",
  measurementId: import.meta.env.VITE_PARTNER_FIREBASE_MEASUREMENT_ID || "G-RH806FH2HF"
};

const policeIdApiKey = import.meta.env.VITE_POLICE_ID_FIREBASE_API_KEY || "AIzaSyCM1WAt9B_9oq69F0N2Uhzz5gcV2w3PG40";
const policeIdProjectId = import.meta.env.VITE_POLICE_ID_FIREBASE_PROJECT_ID || "bg-police-id-system";

export const envPoliceIdFirebaseConfig: PoliceIdFirebaseConfig = {
  enabled: Boolean(policeIdApiKey && policeIdProjectId),
  apiKey: policeIdApiKey,
  authDomain: import.meta.env.VITE_POLICE_ID_FIREBASE_AUTH_DOMAIN || "bg-police-id-system.firebaseapp.com",
  projectId: policeIdProjectId,
  storageBucket: import.meta.env.VITE_POLICE_ID_FIREBASE_STORAGE_BUCKET || "bg-police-id-system.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_POLICE_ID_FIREBASE_MESSAGING_SENDER_ID || "754188638677",
  appId: import.meta.env.VITE_POLICE_ID_FIREBASE_APP_ID || "1:754188638677:web:d50e94dbc8a4aacdb9c55c",
  collectionName: import.meta.env.VITE_POLICE_ID_COLLECTION || "ids"
};

const isFirebaseConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);
const isPartnerConfigured = Boolean(
  partnerFirebaseConfig.apiKey &&
  partnerFirebaseConfig.projectId &&
  partnerFirebaseConfig.projectId !== firebaseConfig.projectId
);

let appInstance: FirebaseApp | null = null;
let firestoreInstance: Firestore | null = null;
let authInstance: Auth | null = null;
let analyticsInstance: Analytics | null = null;

let partnerAppInstance: FirebaseApp | null = null;
let partnerFirestoreInstance: Firestore | null = null;

let policeIdAppInstance: FirebaseApp | null = null;
let policeIdFirestoreInstance: Firestore | null = null;
let policeIdAuthInstance: Auth | null = null;

if (isFirebaseConfigured) {
  try {
    const existingDefault = getApps().find((a) => a.name === "[DEFAULT]");
    appInstance = existingDefault || initializeApp(firebaseConfig);

    try {
      firestoreInstance = initializeFirestore(appInstance, {
        localCache: persistentLocalCache({
          tabManager: persistentMultipleTabManager()
        })
      });
    } catch {
      firestoreInstance = getFirestore(appInstance);
    }

    authInstance = getAuth(appInstance);

    if (typeof window !== "undefined" && firebaseConfig.measurementId) {
      isSupported()
        .then((supported) => {
          if (supported && appInstance) {
            analyticsInstance = getAnalytics(appInstance);
          }
        })
        .catch(() => {});
    }
  } catch (err) {
    console.warn("Primary Firebase initialization skipped (local offline fallback active):", err);
  }
}

if (isPartnerConfigured) {
  try {
    const partnerAppName = "partner-sync-system";
    const existingPartner = getApps().find((a) => a.name === partnerAppName);
    partnerAppInstance = existingPartner || initializeApp(partnerFirebaseConfig, partnerAppName);
    partnerFirestoreInstance = getFirestore(partnerAppInstance);
  } catch (err) {
    console.warn("Partner Firebase sync initialization skipped:", err);
  }
}

export const initPoliceIdFirebaseClient = async (
  cfg: PoliceIdFirebaseConfig
): Promise<Firestore | null> => {
  if (!cfg.enabled || !cfg.apiKey || !cfg.projectId) {
    if (policeIdAppInstance) {
      try {
        await deleteApp(policeIdAppInstance);
      } catch {}
      policeIdAppInstance = null;
      policeIdFirestoreInstance = null;
      policeIdAuthInstance = null;
    }
    return null;
  }

  try {
    const appName = "police-digital-id-system";
    const existing = getApps().find((a) => a.name === appName);
    if (existing) {
      const opts = existing.options as Record<string, string>;
      if (opts.projectId === cfg.projectId && opts.apiKey === cfg.apiKey) {
        policeIdAppInstance = existing;
        policeIdFirestoreInstance = getFirestore(existing);
        policeIdAuthInstance = getAuth(existing);
        return policeIdFirestoreInstance;
      }
      await deleteApp(existing);
    }

    policeIdAppInstance = initializeApp(
      {
        apiKey: cfg.apiKey,
        authDomain: cfg.authDomain,
        projectId: cfg.projectId,
        storageBucket: cfg.storageBucket,
        messagingSenderId: cfg.messagingSenderId,
        appId: cfg.appId,
      },
      appName
    );
    policeIdFirestoreInstance = getFirestore(policeIdAppInstance);
    policeIdAuthInstance = getAuth(policeIdAppInstance);
    return policeIdFirestoreInstance;
  } catch (err) {
    console.warn("Police Digital ID external Firebase init notice:", err);
    return null;
  }
};

export const getPoliceIdDb = (): Firestore | null => policeIdFirestoreInstance;
export const getPoliceIdAuth = (): Auth | null => policeIdAuthInstance;

export const ensurePoliceIdSignedIn = async (): Promise<boolean> => {
  if (!policeIdAuthInstance) return false;
  if (policeIdAuthInstance.currentUser) return true;
  try {
    await signInAnonymously(policeIdAuthInstance);
    return Boolean(policeIdAuthInstance.currentUser);
  } catch {
    return false;
  }
};

export const signInPoliceIdAuth = async (
  email: string,
  password: string
): Promise<{ ok: boolean; email?: string; error?: string }> => {
  if (!policeIdAuthInstance) {
    return { ok: false, error: "የፖሊስ ዲጂታል መታወቂያ ሲስተም ገና አልተገናኘም፡፡" };
  }
  try {
    const cred = await signInWithEmailAndPassword(policeIdAuthInstance, email.trim(), password);
    return { ok: true, email: cred.user.email || email.trim() };
  } catch (err: any) {
    return { ok: false, error: err?.code || err?.message || "auth-error" };
  }
};

export const signOutPoliceIdAuth = async (): Promise<void> => {
  if (!policeIdAuthInstance) return;
  try {
    await signOut(policeIdAuthInstance);
  } catch {}
};

export const app = appInstance;
export const db: Firestore = firestoreInstance as Firestore;
export const auth: Auth | null = authInstance;
export const getFirebaseAnalytics = (): Analytics | null => analyticsInstance;

export const partnerApp = partnerAppInstance;
export const partnerDb: Firestore | null = partnerFirestoreInstance;
export const isPartnerSyncEnabled = Boolean(partnerFirestoreInstance);
