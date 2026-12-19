import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
  }
}

import { auth } from './firebase';

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errName = (error as { name?: string })?.name || '';
  const errorMessage = error instanceof Error ? error.message : String(error);
  if (
    errName === 'AbortError' ||
    errorMessage.includes('AbortError') ||
    errorMessage.includes('The user aborted a request') ||
    errorMessage.includes('operation was aborted')
  ) {
    return;
  }
  const isOfflineOrUnavailable = 
    errorMessage.includes('unavailable') || 
    errorMessage.includes('client is offline') || 
    errorMessage.includes('Could not reach Cloud Firestore') ||
    errorMessage.includes('Failed to get document because the client is offline');

  const errInfo: FirestoreErrorInfo = {
    error: errorMessage,
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
    },
    operationType,
    path
  };

  const isProd = Boolean((import.meta as unknown as { env?: { PROD?: boolean } }).env?.PROD);
  if (isProd) return;

  if (isOfflineOrUnavailable) {
    console.warn('Firestore offline/reconnecting notice: ', JSON.stringify(errInfo));
    return;
  }

  console.error('Firestore Error: ', JSON.stringify(errInfo));
}

/**
 * Validates image URLs/Data URLs to permit only HTTPS URLs or safe raster base64 images.
 */
export function isSafeImageSrc(src?: string | null): boolean {
  if (!src || typeof src !== 'string') return false;
  const trimmed = src.trim();
  if (trimmed.startsWith('https://')) return true;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[a-zA-Z0-9+/=]+$/i.test(trimmed)) {
    return true;
  }
  return false;
}

/**
 * Sanitizes phone numbers for tel: links.
 */
export function sanitizePhoneHref(phone?: string | null): string {
  if (!phone) return '';
  return String(phone).replace(/[^0-9+]/g, '');
}

let sharedAudioCtx: AudioContext | null = null;
let userHasInteracted = false;

if (typeof window !== 'undefined') {
  const unlockAudio = () => {
    userHasInteracted = true;
    if (sharedAudioCtx && sharedAudioCtx.state === 'suspended') {
      sharedAudioCtx.resume().catch(() => {});
    }
  };
  window.addEventListener('pointerdown', unlockAudio, { once: true, passive: true });
  window.addEventListener('keydown', unlockAudio, { once: true, passive: true });
}

/**
 * Plays a lightweight notification chime using Web Audio API (no external network requests).
 */
export function playAlertChime() {
  try {
    const hasActivation =
      userHasInteracted ||
      Boolean((navigator as any)?.userActivation?.hasBeenActive);
    if (!hasActivation) return;

    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;

    if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
      sharedAudioCtx = new AudioCtx();
    }
    const ctx = sharedAudioCtx;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    if (ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(660, now);
    osc1.frequency.exponentialRampToValueAtTime(880, now + 0.14);
    gain1.gain.setValueAtTime(0.08, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.3);
  } catch {
    // Ignore audio context restrictions before user interaction
  }
}
