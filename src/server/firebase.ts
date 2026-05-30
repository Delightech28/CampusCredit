import admin from 'firebase-admin';
import { getFirestore } from 'firebase-admin/firestore';
import fs from 'fs';
import path from 'path';

// Load config helper from local workspace
const loadLocalConfig = () => {
  try {
    const configPath = path.join(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(configPath)) {
      return JSON.parse(fs.readFileSync(configPath, 'utf8'));
    }
  } catch (error) {
    console.error("Failed to read firebase-applet-config.json:", error);
  }
  return null;
};

const localConfig = loadLocalConfig();
const projectId = process.env.FIREBASE_PROJECT_ID || localConfig?.projectId || "gen-lang-client-0166763397";
const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
const privateKey = process.env.FIREBASE_PRIVATE_KEY;
const databaseId = localConfig?.firestoreDatabaseId || "ai-studio-624d985c-0133-43bd-b43a-e553b71f3ef6";

let db: FirebaseFirestore.Firestore;
let auth: admin.auth.Auth;
let storage: admin.storage.Storage;

const initializeFirebaseAdmin = () => {
  if (admin.apps.length > 0) {
    const app = admin.app();
    db = getFirestore(app, databaseId);
    auth = admin.auth();
    storage = admin.storage();
    return { app, db, auth, storage };
  }

  try {
    if (clientEmail && privateKey) {
      const formattedPrivateKey = privateKey.replace(/\\n/g, '\n');
      admin.initializeApp({
        credential: admin.credential.cert({
          projectId,
          clientEmail,
          privateKey: formattedPrivateKey,
        }),
        storageBucket: `${projectId}.firebasestorage.app`
      });
      console.log("🔥 Firebase Admin initialized successfully via Service Account certificate.");
    } else {
      // Graceful fallback for development / local testing
      admin.initializeApp({
        projectId,
        storageBucket: `${projectId}.firebasestorage.app`
      });
      console.log("🔥 Firebase Admin initialized via Project ID fallback.");
    }
  } catch (e) {
    console.error("❌ Failed to initialize Firebase Admin SDK:", e);
    // Absolute fallback to permit server boot
    try {
      admin.initializeApp({
        projectId: projectId
      });
    } catch (_) {}
  }

  // Ensure DB gets reference to Firestore with the specific databaseId
  db = getFirestore(admin.app(), databaseId);
  
  // Configure Firestore settings
  try {
    db.settings({ ignoreUndefinedProperties: true });
  } catch (_) {}

  auth = admin.auth();
  storage = admin.storage();

  return { app: admin.app(), db, auth, storage };
};

const services = initializeFirebaseAdmin();

export { admin };
export const adminDb = services.db;
export const adminAuth = services.auth;
export const adminStorage = services.storage;
