import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getAnalytics } from "firebase/analytics";

// Real Firebase project credentials
const firebaseConfig = {
    apiKey: "AIzaSyCKieco177PM0dp_D9mbrzWoyAzN0GumYc",
    authDomain: "western-dock-492104-c5.firebaseapp.com",
    projectId: "western-dock-492104-c5",
    storageBucket: "western-dock-492104-c5.firebasestorage.app",
    messagingSenderId: "1097806219432",
    appId: "1:1097806219432:web:1308cb7ec21e72549a5a9d",
    measurementId: "G-1ZZX70363N"
};

// Initialize Firebase App
const app = initializeApp(firebaseConfig);

// Initialize services
export const db = getFirestore(app, "data1");
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });
export const analytics = getAnalytics(app);

export default app;
