import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDocFromServer,
  getFirestore,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import {
  BEST_TIMES,
  COUNTRIES,
  FIELD_LIMITS,
  PLACE_TYPES,
  type BestTime,
  type Country,
  type PlaceType,
  type TouristPlaceInput,
} from './types';

export const SCOPES = [
  'https://www.googleapis.com/auth/drive',
  'https://www.googleapis.com/auth/drive.activity',
  'https://www.googleapis.com/auth/drive.activity.readonly',
  'https://www.googleapis.com/auth/drive.appdata',
  'https://www.googleapis.com/auth/drive.apps.readonly',
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/drive.install',
  'https://www.googleapis.com/auth/drive.meet.readonly',
  'https://www.googleapis.com/auth/drive.metadata',
  'https://www.googleapis.com/auth/drive.metadata.readonly',
  'https://www.googleapis.com/auth/drive.photos.readonly',
  'https://www.googleapis.com/auth/drive.readonly',
  'https://www.googleapis.com/auth/drive.scripts',
] as const;

const app = initializeApp(firebaseConfig);
const firestoreDatabaseId =
  (firebaseConfig as { firestoreDatabaseId?: string }).firestoreDatabaseId ||
  'ai-studio-ef970489-7e88-45e4-bf6d-f9aad1377d44';
export const db = getFirestore(app, firestoreDatabaseId);
export const auth = getAuth(app);

const googleProvider = new GoogleAuthProvider();
SCOPES.forEach((scope) => googleProvider.addScope(scope));
googleProvider.setCustomParameters({ prompt: 'select_account' });

// In-memory cache only for Workspace OAuth access token (never localStorage/sessionStorage)
let cachedAccessToken: string | null = null;
let isSigningIn = false;

export function getCachedDriveToken(): string | null {
  return cachedAccessToken;
}

export function clearCachedDriveToken(): void {
  cachedAccessToken = null;
}

export function getIsSigningIn(): boolean {
  return isSigningIn;
}

export async function signInWithGoogle(): Promise<{
  user: User;
  accessToken: string | null;
}> {
  isSigningIn = true;
  try {
    const result = await signInWithPopup(auth, googleProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    const token = credential?.accessToken ?? null;
    if (token) {
      cachedAccessToken = token;
    }
    return { user: result.user, accessToken: token };
  } finally {
    isSigningIn = false;
  }
}

export async function signOutUser() {
  cachedAccessToken = null;
  return signOut(auth);
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
testConnection();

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

export function sanitizePlaceInput(input: TouristPlaceInput): TouristPlaceInput {
  const country: Country = COUNTRIES.includes(input.country) ? input.country : COUNTRIES[0];
  const placeName = input.placeName.trim().slice(0, FIELD_LIMITS.placeNameMax);
  const location = input.location.trim().slice(0, FIELD_LIMITS.locationMax);
  const notes = input.notes.trim().slice(0, FIELD_LIMITS.notesMax);
  const placeType: PlaceType = PLACE_TYPES.includes(input.placeType)
    ? input.placeType
    : PLACE_TYPES[0];
  const bestTime: BestTime = BEST_TIMES.includes(input.bestTime)
    ? input.bestTime
    : BEST_TIMES[0];

  return {
    country,
    placeName,
    location,
    placeType,
    bestTime,
    visited: Boolean(input.visited),
    notes,
  };
}

export const TOURIST_PLACES_COLLECTION = 'tourist_places';

export async function createTouristPlaceDoc(uid: string, rawInput: TouristPlaceInput): Promise<string> {
  const clean = sanitizePlaceInput(rawInput);
  const newDocRef = doc(collection(db, TOURIST_PLACES_COLLECTION));
  const path = `${TOURIST_PLACES_COLLECTION}/${newDocRef.id}`;

  try {
    await setDoc(newDocRef, {
      ownerId: uid,
      country: clean.country,
      placeName: clean.placeName,
      location: clean.location,
      placeType: clean.placeType,
      bestTime: clean.bestTime,
      visited: clean.visited,
      notes: clean.notes,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return newDocRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateTouristPlaceDoc(
  placeId: string,
  rawInput: TouristPlaceInput,
): Promise<void> {
  const clean = sanitizePlaceInput(rawInput);
  const path = `${TOURIST_PLACES_COLLECTION}/${placeId}`;

  try {
    await updateDoc(doc(db, TOURIST_PLACES_COLLECTION, placeId), {
      country: clean.country,
      placeName: clean.placeName,
      location: clean.location,
      placeType: clean.placeType,
      bestTime: clean.bestTime,
      visited: clean.visited,
      notes: clean.notes,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleTouristPlaceVisitedDoc(
  placeId: string,
  visited: boolean,
): Promise<void> {
  const path = `${TOURIST_PLACES_COLLECTION}/${placeId}`;

  try {
    await updateDoc(doc(db, TOURIST_PLACES_COLLECTION, placeId), {
      visited: Boolean(visited),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTouristPlaceDoc(placeId: string): Promise<void> {
  const path = `${TOURIST_PLACES_COLLECTION}/${placeId}`;

  try {
    await deleteDoc(doc(db, TOURIST_PLACES_COLLECTION, placeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
