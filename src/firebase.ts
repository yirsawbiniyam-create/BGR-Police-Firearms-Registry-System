import { initializeApp, getApps, deleteApp, FirebaseApp } from "firebase/app";
import {
  initializeFirestore,
  getFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  Firestore
} from "firebase/firestore";
import { getAuth, Auth } from "firebase/auth";
import { getAnalytics, isSupported, Analytics } from "firebase/analytics";
import { PoliceIdFirebaseConfig } from "./types/index.ts";

export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "",
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || ""
};

export const partnerFirebaseConfig = {
  apiKey: import.meta.env.VITE_PARTNER_FIREBASE_API_KEY || "",
  authDomain: import.meta.env.VITE_PARTNER_FIREBASE_AUTH_DOMAIN || "",
  projectId: import.meta.env.VITE_PARTNER_FIREBASE_PROJECT_ID || "",
  storageBucket: import.meta.env.VITE_PARTNER_FIREBASE_STORAGE_BUCKET || "",
  messagingSenderId: import.meta.env.VITE_PARTNER_FIREBASE_MESSAGING_SENDER_ID || "",
  appId: import.meta.env.VITE_PARTNER_FIREBASE_APP_ID || "",
  measurementId: import.meta.env.VITE_PARTNER_FIREBASE_MEASUREMENT_ID || ""
};

export const envPoliceIdFirebaseConfig: PoliceIdFirebaseConfig = {
  enabled: Boolean(import.meta.env.VITE_POLICE_ID_FIREBASE_API_KEY && import.meta.env.VITE_POLICE_ID_FIREBASE_PROJECT_ID),
  apiKey: import.meta.env.VITE_POLICE_ID_FIREBASE_API_KEY || "",
  authDomain: import.meta.env.VITE_POLICE_ID_FIREBASE_AUTH_DOMAIN || "",
  projectId: import.meta.env.VITE_POLICE_ID_FIREBASE_PROJECT_ID || "",
  storageBucket: import.meta.env.VITE_POLICE_ID_FIREBASE_STORAGE_BUCKET || "",
  messagingSenderId: import.meta.env.VITE_POLICE_ID_FIREBASE_MESSAGING_SENDER_ID || "",
  appId: import.meta.env.VITE_POLICE_ID_FIREBASE_APP_ID || "",
  collectionName: import.meta.env.VITE_POLICE_ID_COLLECTION || "police_digital_ids"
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
    return policeIdFirestoreInstance;
  } catch (err) {
    console.warn("Police Digital ID external Firebase init notice:", err);
    return null;
  }
};

export const getPoliceIdDb = (): Firestore | null => policeIdFirestoreInstance;

export const app = appInstance;
export const db: Firestore = firestoreInstance as Firestore;
export const auth: Auth | null = authInstance;
export const getFirebaseAnalytics = (): Analytics | null => analyticsInstance;

export const partnerApp = partnerAppInstance;
export const partnerDb: Firestore | null = partnerFirestoreInstance;
export const isPartnerSyncEnabled = Boolean(partnerFirestoreInstance);
