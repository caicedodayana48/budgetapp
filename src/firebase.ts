import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

// Configuration from firebase-applet-config.json
const firebaseConfig = {
  apiKey: "AIzaSyD0ZwCSnSzkp-tvnUF11CKStEHDWjmZK7E",
  authDomain: "august-sentinel-bnn32.firebaseapp.com",
  projectId: "august-sentinel-bnn32",
  storageBucket: "august-sentinel-bnn32.firebasestorage.app",
  messagingSenderId: "480884164774",
  appId: "1:480884164774:web:c2b1afb85e2ea1f18a8c67"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app, "ai-studio-mipresupuestomen-383acbc6-ce40-47f7-b0ab-83e6659a242c");
const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

export { app, db, auth, googleProvider };
