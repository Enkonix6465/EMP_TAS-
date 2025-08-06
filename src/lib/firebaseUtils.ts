import React from 'react';
import { collection, getDocs, query, where, addDoc, updateDoc, doc, deleteDoc, onSnapshot } from 'firebase/firestore';
import { db, checkFirebaseConnection } from './firebase';
import toast from 'react-hot-toast';

// Types for better error handling
export interface FirebaseOperation<T> {
  success: boolean;
  data?: T;
  error?: string;
  isOffline?: boolean;
}

// Safe wrapper for Firebase operations with automatic fallbacks
export const safeFirebaseOperation = async <T>(
  operation: () => Promise<T>,
  fallbackData?: T,
  errorMessage?: string
): Promise<FirebaseOperation<T>> => {
  try {
    // Check connection first
    const isConnected = await checkFirebaseConnection();
    
    if (!isConnected) {
      console.warn('🔒 Firebase offline - using fallback data');
      return {
        success: false,
        data: fallbackData,
        isOffline: true,
        error: 'Working in offline mode'
      };
    }

    // Add timeout to Firebase operations
    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('Operation timeout')), 10000)
    );

    const result = await Promise.race([operation(), timeoutPromise]);
    
    return {
      success: true,
      data: result
    };
  } catch (error: any) {
    console.error('❌ Firebase operation failed:', error);
    
    const isNetworkError = error.message?.includes('Failed to fetch') || 
                          error.message?.includes('timeout') ||
                          error.message?.includes('network');
    
    if (isNetworkError && fallbackData) {
      return {
        success: false,
        data: fallbackData,
        isOffline: true,
        error: 'Connection failed - using offline data'
      };
    }

    return {
      success: false,
      error: errorMessage || error.message || 'Operation failed'
    };
  }
};

// Safe collection getter with fallback
export const safeGetCollection = async <T>(
  collectionName: string,
  fallbackData: T[] = [],
  queryOptions?: any
): Promise<FirebaseOperation<T[]>> => {
  return safeFirebaseOperation(
    async () => {
      const ref = collection(db, collectionName);
      const q = queryOptions ? query(ref, ...queryOptions) : ref;
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as T));
    },
    fallbackData,
    `Failed to fetch ${collectionName}`
  );
};

// Safe document operations
export const safeAddDocument = async <T>(
  collectionName: string,
  data: T
): Promise<FirebaseOperation<string>> => {
  return safeFirebaseOperation(
    async () => {
      const docRef = await addDoc(collection(db, collectionName), data);
      return docRef.id;
    },
    undefined,
    `Failed to add document to ${collectionName}`
  );
};

export const safeUpdateDocument = async (
  collectionName: string,
  docId: string,
  data: any
): Promise<FirebaseOperation<void>> => {
  return safeFirebaseOperation(
    async () => {
      await updateDoc(doc(db, collectionName, docId), data);
    },
    undefined,
    `Failed to update document in ${collectionName}`
  );
};

export const safeDeleteDocument = async (
  collectionName: string,
  docId: string
): Promise<FirebaseOperation<void>> => {
  return safeFirebaseOperation(
    async () => {
      await deleteDoc(doc(db, collectionName, docId));
    },
    undefined,
    `Failed to delete document from ${collectionName}`
  );
};

// Safe realtime listener with automatic fallback
export const safeRealtimeListener = <T>(
  collectionName: string,
  callback: (data: T[]) => void,
  fallbackData: T[] = [],
  queryOptions?: any
) => {
  try {
    const ref = collection(db, collectionName);
    const q = queryOptions ? query(ref, ...queryOptions) : ref;
    
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as T));
        callback(data);
      },
      (error) => {
        console.error(`❌ Realtime listener error for ${collectionName}:`, error);
        // Use fallback data on error
        callback(fallbackData);
        
        // Show user-friendly message
        toast.error(`Connection lost - using cached ${collectionName} data`);
      }
    );
    
    return unsubscribe;
  } catch (error) {
    console.error(`❌ Failed to setup listener for ${collectionName}:`, error);
    // Immediately provide fallback data
    callback(fallbackData);
    
    // Return a no-op unsubscribe function
    return () => {};
  }
};

// Connection status hook
export const useFirebaseConnection = () => {
  const [isConnected, setIsConnected] = React.useState<boolean | null>(null);
  
  React.useEffect(() => {
    let mounted = true;
    
    const checkConnection = async () => {
      const connected = await checkFirebaseConnection();
      if (mounted) {
        setIsConnected(connected);
      }
    };
    
    checkConnection();
    const interval = setInterval(checkConnection, 30000);
    
    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);
  
  return isConnected;
};
