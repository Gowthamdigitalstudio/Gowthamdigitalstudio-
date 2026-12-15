import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import firebaseConfig from '../../firebase-applet-config.json';

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

const databaseId =
  (firebaseConfig as { firestoreDatabaseId?: string }).firestoreDatabaseId ||
  'ai-studio-21720269-1430-4226-8f51-d82afa9022f3';

export const db = getFirestore(app, databaseId);
export const auth = getAuth(app);
export const storage = getStorage(app);

export const WORKSPACE_SCOPES = [
  'https://www.googleapis.com/auth/gmail.send',
] as const;

export const googleAuthProvider = new GoogleAuthProvider();
for (const scope of WORKSPACE_SCOPES) {
  googleAuthProvider.addScope(scope);
}
googleAuthProvider.setCustomParameters({
  prompt: 'select_account',
  login_hint: 'gauthamkumar2424@gmail.com',
});

export const BOOTSTRAPPED_ADMIN_EMAIL = 'gauthamkumar2424@gmail.com';
export const BOOTSTRAPPED_ADMIN_EMAILS = [
  'gauthamkumar2424@gmail.com',
  'gowtham.kumar@cmr.edu.in',
];

// Keep OAuth access token strictly in memory (never in localStorage or sessionStorage)
let cachedGmailAccessToken: string | null = null;
let cachedGmailEmail: string | null = null;
const tokenListeners = new Set<(hasToken: boolean) => void>();

function notifyTokenListeners(): void {
  const hasToken = Boolean(cachedGmailAccessToken);
  tokenListeners.forEach((listener) => listener(hasToken));
}

onAuthStateChanged(auth, (user) => {
  if (!user) {
    cachedGmailAccessToken = null;
    cachedGmailEmail = null;
    notifyTokenListeners();
  }
});

export function subscribeGmailTokenState(listener: (hasToken: boolean) => void): () => void {
  tokenListeners.add(listener);
  listener(Boolean(cachedGmailAccessToken));
  return () => {
    tokenListeners.delete(listener);
  };
}

export function getCachedGmailAccessToken(): string | null {
  return cachedGmailAccessToken;
}

export function getCachedGmailEmail(): string | null {
  return cachedGmailEmail;
}

export function clearCachedGmailAccessToken(): void {
  cachedGmailAccessToken = null;
  cachedGmailEmail = null;
  notifyTokenListeners();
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
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

let connectionTested = false;

export async function testConnection(): Promise<void> {
  if (connectionTested) return;
  connectionTested = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

export const signInWithGoogle = async () => {
  const result = await signInWithPopup(auth, googleAuthProvider);
  const credential = GoogleAuthProvider.credentialFromResult(result);
  if (credential?.accessToken) {
    cachedGmailAccessToken = credential.accessToken;
    cachedGmailEmail = result.user?.email || null;
    notifyTokenListeners();
  }
  return result;
};

export const connectGmailAccess = async (
  preferredEmail: string = BOOTSTRAPPED_ADMIN_EMAIL,
): Promise<string> => {
  const gmailProvider = new GoogleAuthProvider();
  for (const scope of WORKSPACE_SCOPES) {
    gmailProvider.addScope(scope);
  }
  gmailProvider.setCustomParameters({
    prompt: 'consent select_account',
    ...(preferredEmail ? { login_hint: preferredEmail } : {}),
  });

  const result = await signInWithPopup(auth, gmailProvider);
  const credential = GoogleAuthProvider.credentialFromResult(result);
  if (!credential?.accessToken) {
    throw new Error('Google did not return an email sending access token.');
  }
  cachedGmailAccessToken = credential.accessToken;
  cachedGmailEmail = result.user?.email || preferredEmail || null;
  notifyTokenListeners();
  return credential.accessToken;
};

export const logOut = async () => {
  cachedGmailAccessToken = null;
  cachedGmailEmail = null;
  notifyTokenListeners();
  await signOut(auth);
};
