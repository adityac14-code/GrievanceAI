import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import { getAuth } from "firebase/auth";

// Direct Firebase Configuration
const firebaseConfig = {
  apiKey: "AIzaSyCdYAZU6v040ComXnDnGZMB9YAH9aY4KZE",
  authDomain: "grievanceai-3c26a.firebaseapp.com",
  projectId: "grievanceai-3c26a",
  storageBucket: "grievanceai-3c26a.appspot.com",
  messagingSenderId: "275567476339",
  appId: "1:275567476339:web:2feec0530d1de28eb23406"
};

export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const storage = getStorage(app);
export const auth = getAuth(app);

