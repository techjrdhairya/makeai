import { initializeApp } from "firebase/app";
import { Auth, getAuth } from "firebase/auth";
import { Firestore, getFirestore } from "firebase/firestore";

export let auth: Auth;
export let db: Firestore;

// Firebase Hosting serves the project config at this path, so no keys are stored in the code.
export async function initFirebase() {
  const res = await fetch("/__/firebase/init.json");
  if (!res.ok) throw new Error("Firebase config not found. Register a web app in the Firebase console, then deploy again.");
  const app = initializeApp(await res.json());
  auth = getAuth(app);
  db = getFirestore(app);
}
