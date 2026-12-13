import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getAnalytics } from "firebase/analytics";

const firebaseConfig = {
  apiKey: "AIzaSyCKieco177PM0dp_D9mbrzWoyAzN0GumYc",
  authDomain: "western-dock-492104-c5.firebaseapp.com",
  projectId: "western-dock-492104-c5",
  storageBucket: "western-dock-492104-c5.firebasestorage.app",
  messagingSenderId: "1097806219432",
  appId: "1:1097806219432:web:1308cb7ec21e72549a5a9d",
  measurementId: "G-1ZZX70363N"
};

const app =
  getApps().length === 0
    ? initializeApp(firebaseConfig)
    : getApp();

export const auth = getAuth(app);
export const provider = new GoogleAuthProvider();
provider.setCustomParameters({ prompt: 'select_account' });
export const db = getFirestore(app);

const analytics =
  typeof window !== "undefined"
    ? getAnalytics(app)
    : null;

export { analytics };

export default app;