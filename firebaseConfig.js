import { initializeApp } from "firebase/app";
import { getReactNativePersistence, initializeAuth } from "firebase/auth";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyAuJv1Nizw-TQrnHiBI4-Fmml7MJ9CUxIk",
  authDomain: "app-adultos.firebaseapp.com",
  projectId: "app-adultos",
  storageBucket: "app-adultos.firebasestorage.app",
  messagingSenderId: "342736682209",
  appId: "1:342736682209:web:de7ec25013631985100ba0",
};

const app = initializeApp(firebaseConfig);

// ← Cambio: usar initializeAuth con AsyncStorage
export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage),
});

export const db = getFirestore(app);
