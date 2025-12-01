import { initializeApp, getApps, getApp } from 'firebase/app';
import { 
  getFirestore, 
  collection, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  onSnapshot,
  query,
  orderBy,
  setDoc,
  getDoc
} from 'firebase/firestore';
import { getFunctions } from 'firebase/functions';
import { getFirebaseConfig, isFirebaseConfigured } from '../firebaseConfig';
import { Post, UserProfile, AnalyticMetric, Platform } from '../types';
import { MOCK_ANALYTICS } from '../constants';

let db: any = null;
let functions: any = null;

const initFirebase = () => {
  if (isFirebaseConfigured()) {
    try {
      const config = getFirebaseConfig();
      // Prevent double initialization
      const app = getApps().length === 0 ? initializeApp(config) : getApp();
      db = getFirestore(app);
      functions = getFunctions(app);
      console.log("Firebase initialized successfully");
    } catch (e) {
      console.error("Firebase initialization failed:", e);
    }
  }
};

initFirebase();

export { db, functions };

// Data Converters
const convertPostFromFire = (doc: any): Post => {
  const data = doc.data();
  return {
    ...data,
    id: doc.id,
    scheduledDate: data.scheduledDate?.toDate() || new Date(), // Convert Timestamp to Date
  } as Post;
};

// --- Initialization ---
// Checks if critical documents exist, creates them if not
export const initializeDefaults = async () => {
  if (!db) return;

  try {
    // 1. Check Settings
    const settingsRef = doc(db, 'settings', 'global');
    const settingsSnap = await getDoc(settingsRef);
    if (!settingsSnap.exists()) {
      console.log("Initializing default settings...");
      await setDoc(settingsRef, {
        [Platform.Twitter]: null,
        [Platform.Instagram]: null,
        [Platform.LinkedIn]: null,
        [Platform.Facebook]: null,
      });
    }

    // 2. Check Analytics
    const analyticsRef = doc(db, 'analytics', 'overview');
    const analyticsSnap = await getDoc(analyticsRef);
    if (!analyticsSnap.exists()) {
      console.log("Initializing default analytics...");
      await setDoc(analyticsRef, {
        data: MOCK_ANALYTICS
      });
    }
  } catch (e) {
    console.error("Error initializing defaults:", e);
  }
};

// --- Posts ---
export const subscribeToPosts = (callback: (posts: Post[]) => void, onError?: (error: any) => void) => {
  if (!db) return () => {};
  
  const q = query(collection(db, 'posts'), orderBy('scheduledDate', 'desc'));
  
  return onSnapshot(q, (snapshot) => {
    const posts = snapshot.docs.map(convertPostFromFire);
    callback(posts);
  }, (error) => {
      console.error("Error subscribing to posts:", error);
      if (onError) onError(error);
  });
};

export const addPostToFire = async (post: Post) => {
  if (!db) return;
  // Remove ID as Firestore generates it, or use setDoc if we want custom ID
  const { id, ...postData } = post; 
  await addDoc(collection(db, 'posts'), postData);
};

export const updatePostInFire = async (post: Post) => {
  if (!db) return;
  const { id, ...postData } = post;
  const docRef = doc(db, 'posts', id);
  await updateDoc(docRef, postData);
};

export const deletePostFromFire = async (id: string) => {
  if (!db) return;
  await deleteDoc(doc(db, 'posts', id));
};

// --- Settings / User Profiles ---
export const subscribeToProfile = (callback: (accounts: Record<Platform, UserProfile | null>) => void, onError?: (error: any) => void) => {
  if (!db) return () => {};
  
  const docRef = doc(db, 'settings', 'global');
  
  return onSnapshot(docRef, (doc) => {
    if (doc.exists()) {
       callback(doc.data() as Record<Platform, UserProfile | null>);
    }
  }, (error) => {
      console.error("Error subscribing to profile:", error);
      if (onError) onError(error);
  });
};

export const saveProfileToFire = async (accounts: Record<Platform, UserProfile | null>) => {
  if (!db) return;
  await setDoc(doc(db, 'settings', 'global'), accounts);
};

// --- Analytics ---
export const subscribeToAnalytics = (callback: (metrics: AnalyticMetric[]) => void, onError?: (error: any) => void) => {
  if (!db) return () => {};
  
  return onSnapshot(doc(db, 'analytics', 'overview'), (doc) => {
      if (doc.exists()) {
          callback(doc.data().data as AnalyticMetric[]);
      }
  }, (error) => {
      console.error("Error subscribing to analytics:", error);
      if (onError) onError(error);
  });
};

export const saveAnalyticsToFire = async (metrics: AnalyticMetric[]) => {
  if (!db) return;
  await setDoc(doc(db, 'analytics', 'overview'), { data: metrics });
};