import React, { createContext, useContext, useEffect, useState } from 'react';
import { auth, db } from '../firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, setDoc, onSnapshot } from 'firebase/firestore';

interface AuthContextType {
  user: User | any | null;
  role: 'citizen' | 'municipal' | null;
  loading: boolean;
  mockLogin: (role: 'citizen' | 'municipal') => void;
}

const AuthContext = createContext<AuthContextType>({ user: null, role: null, loading: true, mockLogin: () => { } });

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<'citizen' | 'municipal' | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!auth) {
      setLoading(false);
      return;
    }

    // Failsafe: never hang more than 4 seconds
    const failsafe = setTimeout(() => setLoading(false), 4000);

    let unsubDoc: (() => void) | undefined;

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);

      if (currentUser) {
        const docRef = doc(db, 'users', currentUser.uid);

        // Listen to user doc in real-time — only mark loading=false AFTER role is known
        unsubDoc = onSnapshot(
          docRef,
          (docSnap) => {
            if (docSnap.exists()) {
              setRole(docSnap.data().role as 'citizen' | 'municipal');
            } else {
              setDoc(docRef, { role: 'citizen', email: currentUser.email, createdAt: new Date() }, { merge: true });
            }
            clearTimeout(failsafe);
            setLoading(false);
          },
          () => {
            // Firestore blocked/offline — unblock UI anyway
            clearTimeout(failsafe);
            setLoading(false);
          }
        );

      } else {
        setRole(null);
        if (unsubDoc) unsubDoc();
        clearTimeout(failsafe);
        setLoading(false);
      }
    });

    return () => {
      unsubscribe();
      if (unsubDoc) unsubDoc();
      clearTimeout(failsafe);
    };
  }, []);

  const mockLogin = (assignedRole: 'citizen' | 'municipal') => {
    setUser({ uid: 'mock_user_123', email: 'demo@grievanceai.tmp', displayName: 'Demo Account', photoURL: '' } as any);
    setRole(assignedRole);
  };

  return (
    <AuthContext.Provider value={{ user, role, loading, mockLogin }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
