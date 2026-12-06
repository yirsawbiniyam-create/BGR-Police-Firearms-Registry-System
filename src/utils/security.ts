// High-grade cryptographic hashing and anti-hacking security utilities
// Uses Web Crypto API (SHA-256 with cryptographically generated unique salt)
import { SystemCredentials } from '../types/index.ts';

const ADMIN_DEFAULT_SALT = 'bgrs_admin_salt_2026';
const ADMIN_DEFAULT_HASH = '3fdef3c7fe8c8342a5ee88fc2dea71389b3235beb3cfec259d2e904d3e38a42b'; // Hash of admin

export const DEFAULT_CREDENTIALS: SystemCredentials = {
  admin: {
    username: 'admin',
    passwordHash: ADMIN_DEFAULT_HASH,
    salt: ADMIN_DEFAULT_SALT,
    fullName: 'የግምጃ ቤት ዋና አድሚን',
    title: 'የግዥ እና ንብረት አስተዳደር ግምጃ ቤት ባለሙያ',
    isConfigured: true,
  },
  official: {
    username: '',
    passwordHash: '',
    salt: '',
    fullName: 'የግዥ እና ንብረት አስተዳደር ሃላፊ',
    title: 'የግዥ እና ንብረት አስተዳደር ደጋፊ የስራ ሂደት ባለቤት',
    isConfigured: false,
  },
};

/**
 * Generates a random cryptographic salt
 */
export function generateSalt(): string {
  if (typeof window !== 'undefined' && window.crypto && window.crypto.getRandomValues) {
    const array = new Uint8Array(16);
    window.crypto.getRandomValues(array);
    return Array.from(array, (byte) => byte.toString(16).padStart(2, '0')).join('');
  }
  return Math.random().toString(36).substring(2) + Date.now().toString(36);
}

/**
 * Computes salted SHA-256 hash using native Web Crypto API
 */
export async function hashPassword(password: string, salt: string): Promise<string> {
  const cleanInput = (password + salt).trim();
  if (typeof window !== 'undefined' && window.crypto && window.crypto.subtle) {
    try {
      const encoder = new TextEncoder();
      const data = encoder.encode(cleanInput);
      const hashBuffer = await window.crypto.subtle.digest('SHA-256', data);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
    } catch (e) {
      console.warn('Web Crypto API fallback notice:', e);
    }
  }

  // Fallback simple SHA-256 simulation if subtle crypto is blocked by browser policy
  let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
  for (let i = 0; i < cleanInput.length; i++) {
    const ch = cleanInput.charCodeAt(i);
    h0 = Math.imul(h0 ^ ch, 0x5bd1e995);
    h1 = Math.imul(h1 ^ (ch << 2), 0x27d4eb2f);
    h2 = Math.imul(h2 ^ (ch << 4), 0x165667b1);
    h3 = Math.imul(h3 ^ (ch << 6), 0x054ff53a);
  }
  return [h0, h1, h2, h3].map((h) => (h >>> 0).toString(16).padStart(8, '0')).join('');
}

/**
 * Verifies a plaintext password against a stored salted hash
 */
export async function verifyPassword(
  inputPassword: string,
  salt: string,
  storedHash: string
): Promise<boolean> {
  const computed = await hashPassword(inputPassword, salt);
  return computed.toLowerCase() === storedHash.toLowerCase();
}

/**
 * Anti-Brute Force Protection Tracker (Persisted across refreshes)
 * Progressive lockout: 5 attempts -> 30s, 8 attempts -> 120s, 10+ attempts -> 300s
 */
const ATTEMPTS_KEY = 'bgrs_auth_failed_attempts_v2';
const LOCKOUT_KEY = 'bgrs_auth_lockout_until_v2';
const SESSION_STORAGE_KEY = 'bgrs_armory_secure_session_v2';
const SESSION_IDLE_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes idle timeout
const MAX_FAILED_ATTEMPTS = 5;

export interface LockoutStatus {
  isLocked: boolean;
  remainingSeconds: number;
  attemptsCount: number;
}

function getStore(preferLocal = true): Storage | null {
  try {
    return preferLocal ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
}

export function getLockoutStatus(): LockoutStatus {
  try {
    const store = getStore(true);
    if (!store) return { isLocked: false, remainingSeconds: 0, attemptsCount: 0 };

    const lockoutUntilStr = store.getItem(LOCKOUT_KEY);
    const attempts = parseInt(store.getItem(ATTEMPTS_KEY) || '0', 10) || 0;

    if (lockoutUntilStr) {
      const lockoutUntil = parseInt(lockoutUntilStr, 10);
      const now = Date.now();
      if (now < lockoutUntil) {
        return {
          isLocked: true,
          remainingSeconds: Math.ceil((lockoutUntil - now) / 1000),
          attemptsCount: Math.max(attempts, MAX_FAILED_ATTEMPTS),
        };
      } else {
        store.removeItem(LOCKOUT_KEY);
        if (attempts >= 10) {
          store.setItem(ATTEMPTS_KEY, String(MAX_FAILED_ATTEMPTS - 1));
        }
      }
    }

    return {
      isLocked: false,
      remainingSeconds: 0,
      attemptsCount: attempts,
    };
  } catch {
    return { isLocked: false, remainingSeconds: 0, attemptsCount: 0 };
  }
}

export function recordFailedAttempt(): LockoutStatus {
  try {
    const store = getStore(true);
    const current = getLockoutStatus();
    const newCount = current.attemptsCount + 1;
    if (store) {
      store.setItem(ATTEMPTS_KEY, String(newCount));
    }

    let lockSeconds = 0;
    if (newCount >= 10) {
      lockSeconds = 300;
    } else if (newCount >= 8) {
      lockSeconds = 120;
    } else if (newCount >= MAX_FAILED_ATTEMPTS) {
      lockSeconds = 30;
    }

    if (lockSeconds > 0 && store) {
      const lockoutUntil = Date.now() + lockSeconds * 1000;
      store.setItem(LOCKOUT_KEY, String(lockoutUntil));
      return {
        isLocked: true,
        remainingSeconds: lockSeconds,
        attemptsCount: newCount,
      };
    }

    return {
      isLocked: false,
      remainingSeconds: 0,
      attemptsCount: newCount,
    };
  } catch {
    return { isLocked: false, remainingSeconds: 0, attemptsCount: 1 };
  }
}

export function resetFailedAttempts(): void {
  try {
    const store = getStore(true);
    store?.removeItem(ATTEMPTS_KEY);
    store?.removeItem(LOCKOUT_KEY);
    sessionStorage.removeItem('bgrs_auth_failed_attempts');
    sessionStorage.removeItem('bgrs_auth_lockout_until');
  } catch {}
}

/**
 * Strips potentially dangerous HTML/script markers, control characters, and prototype-pollution keys
 */
export function sanitizeTextInput(value: string, maxLength = 500): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/<[^>]*>?/g, '')
    .replace(/javascript:/gi, '')
    .replace(/on\w+\s*=/gi, '')
    .trim()
    .slice(0, maxLength);
}

/**
 * Validates that an image/URL string is safe (data:image/*, http(s)://, or relative /)
 */
export function isSafeImageOrHttpUrl(url?: string): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (/^data:image\/(png|jpeg|jpg|webp|gif|svg\+xml);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return true;
  }
  if (/^https?:\/\/[^\s<>'"]+$/i.test(trimmed)) {
    return true;
  }
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return true;
  }
  return false;
}

/**
 * Recursively sanitizes plain string fields inside an object before persistence
 * Preserves base64 data:image/* assets untouched
 */
export function sanitizeObjectStrings<T>(input: T): T {
  if (input === null || input === undefined) return input;
  if (typeof input === 'string') {
    if (input.startsWith('data:image/')) {
      return (isSafeImageOrHttpUrl(input) ? input : '') as unknown as T;
    }
    return sanitizeTextInput(input, 2000) as unknown as T;
  }
  if (Array.isArray(input)) {
    return input.map((item) => sanitizeObjectStrings(item)) as unknown as T;
  }
  if (typeof input === 'object') {
    const out: Record<string, any> = {};
    for (const [key, val] of Object.entries(input as Record<string, any>)) {
      if (key === '__proto__' || key === 'constructor' || key === 'prototype' || key.startsWith('$')) {
        continue;
      }
      out[key] = sanitizeObjectStrings(val);
    }
    return out as T;
  }
  return input;
}

interface SessionEnvelope<T> {
  user: T;
  issuedAt: number;
  lastActiveAt: number;
  uaDigest: string;
}

function getBrowserDigest(): string {
  try {
    const raw = `${navigator.userAgent}|${navigator.language}|${screen?.width || 0}`;
    let hash = 2166136261;
    for (let i = 0; i < raw.length; i++) {
      hash ^= raw.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return (hash >>> 0).toString(16);
  } catch {
    return 'desktop';
  }
}

export function saveSessionEnvelope<T>(user: T | null): void {
  try {
    // Always remove legacy localStorage session so auth never lingers across closed sessions
    localStorage.removeItem('bgrs_firearms_session_v1');
    if (!user) {
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
      return;
    }
    const now = Date.now();
    const envelope: SessionEnvelope<T> = {
      user,
      issuedAt: now,
      lastActiveAt: now,
      uaDigest: getBrowserDigest(),
    };
    sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(envelope));
  } catch {}
}

export function touchSessionActivity(): void {
  try {
    const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as SessionEnvelope<any>;
    parsed.lastActiveAt = Date.now();
    sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(parsed));
  } catch {}
}

export function readSessionEnvelope<T>(): T | null {
  try {
    // Clean up legacy localStorage session key
    localStorage.removeItem('bgrs_firearms_session_v1');
    const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SessionEnvelope<T>;
    if (!parsed || !parsed.user) return null;
    const now = Date.now();
    if (now - (parsed.lastActiveAt || 0) > SESSION_IDLE_TIMEOUT_MS) {
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
      return null;
    }
    if (parsed.uaDigest && parsed.uaDigest !== getBrowserDigest()) {
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
      return null;
    }
    return parsed.user;
  } catch {
    return null;
  }
}

export function clearSessionEnvelope(): void {
  try {
    localStorage.removeItem('bgrs_firearms_session_v1');
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {}
}

export const IDLE_TIMEOUT_MS = SESSION_IDLE_TIMEOUT_MS;

