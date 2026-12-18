
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyCCNH1btiTfkQ-vkGiS1NbPh8qXs30Gvok",
  authDomain: "hoang-running.firebaseapp.com",
  projectId: "hoang-running",
  storageBucket: "hoang-running.firebasestorage.app",
  messagingSenderId: "163055194855",
  appId: "1:163055194855:web:6de36e8a99a828d79a4842",
  measurementId: "G-JC0RG2S7PH"
};

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);
export const auth = getAuth(app);
