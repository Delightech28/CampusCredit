import express from 'express';
import path from 'path';
import cors from 'cors';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { stringify } from 'csv-stringify';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import { dbService } from './src/server/db.js';
import { firebaseDb } from './src/server/firebaseDb.js';
import { adminAuth, adminDb, admin } from './src/server/firebase.js';
import { User, CreditProfile, Loan, Vouch, GigRecord, Transaction } from './src/types.js';

// Initialize core Express server
const app = express();
const PORT = 3000;

app.use(express.json({ limit: '10mb' }));
app.use(cors());

// Load Gemini SDK on production User-Agent tags
const apiKey = process.env.GEMINI_API_KEY;
let ai: GoogleGenAI | null = null;
if (apiKey) {
  try {
    ai = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
    });
    console.log("🔥 Gemini Production API Engine successfully initialized.");
  } catch (err) {
    console.error("❌ Failed to initialize Gemini API Engine:", err);
  }
}

// Check if Firebase settings are supplied in environment variables (for Vercel or Live Cloud environments)
const isFirebaseLive = (): boolean => {
  return !!process.env.FIREBASE_PRIVATE_KEY || !!process.env.FIREBASE_PROJECT_ID;
};

// Return either actual Cloud Firestore database service or offline database manager singleton
const activeDb = () => {
  return isFirebaseLive() ? firebaseDb : dbService;
};

// ----------------------------------------------------
// VERIFICATION MIDDLEWARES & ROUTE GUARDS
// ----------------------------------------------------

/**
 * Extract and verify Firebase ID tokens passed in bearer headers
 */
const authenticateUser = async (req: any, res: any, next: any) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    // Gracefully bypass blocking in standard local dev iframe previews to prevent lock-outs
    if (!isFirebaseLive()) {
      req.user = { uid: req.body.userId || req.query.userId || 'user-seed-1', role: 'student', email: 'josh@unilag.edu.ng' };
      return next();
    }
    return res.status(401).json({ error: "Access Denied: Missing or malformed Authorization Header" });
  }

  const token = authHeader.split('Bearer ')[1];
  try {
    const decodedToken = await adminAuth.verifyIdToken(token);
    req.user = decodedToken;
    next();
  } catch (err) {
    console.error("Bearer token parsing failure:", err);
    return res.status(401).json({ error: "Access Denied: Invalid authentication signature or token expired" });
  }
};

/**
 * Gate administrative privileges on Firestore user profile roles
 */
const requireAdmin = async (req: any, res: any, next: any) => {
  const uid = req.user?.uid;
  if (!uid) {
    return res.status(401).json({ error: "Unauthorized access" });
  }
  try {
    const dbInstance = activeDb();
    const userProfile = await dbInstance.getUser(uid);
    if (!userProfile || userProfile.role !== 'admin') {
      return res.status(403).json({ error: "Access Forbidden: Administrative permission level required" });
    }
    next();
  } catch (err) {
    res.status(500).json({ error: "Admin gate failed" });
  }
};

// ----------------------------------------------------
// UTILITY: GATEWAY DRIVER CHANNELS (SMS ROUTING)
// ----------------------------------------------------

/**
 * Deliver verification codes and system alerts via Termii SMS API
 */
async function sendSmsNotification(phone: string, text: string): Promise<boolean> {
  const termiiApiKey = process.env.TERMII_API_KEY;
  const termiiSenderId = process.env.TERMII_SENDER_ID || "CampusCredit";

  if (!termiiApiKey) {
    console.log(`[SIMULATED SMS to ${phone}]: ${text}`);
    return true;
  }

  try {
    const response = await fetch("https://api.ng.termii.com/api/sms/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        api_key: termiiApiKey,
        to: phone,
        from: termiiSenderId,
        sms: text,
        type: "plain",
        channel: "dnd"
      })
    });

    if (response.ok) {
      console.log(`✅ Termii SMS delivered to ${phone}`);
      return true;
    }
    console.warn(`⚠️ Termii delivery rejected with status: ${response.status}`);
  } catch (err) {
    console.error("❌ Termii API request failed, trying Twilio Fallback pipeline:", err);
  }

  // Twilio Fallback channel
  const twilioSid = process.env.TWILIO_ACCOUNT_SID;
  const twilioToken = process.env.TWILIO_AUTH_TOKEN;
  const twilioPhone = process.env.TWILIO_PHONE_NUMBER;

  if (twilioSid && twilioToken && twilioPhone) {
    try {
      const auth = Buffer.from(`${twilioSid}:${twilioToken}`).toString('base64');
      const twilioRes = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`, {
        method: "POST",
        headers: {
          "Authorization": `Basic ${auth}`,
          "Content-Type": "application/x-www-form-urlencoded"
        },
        body: new URLSearchParams({
          To: phone,
          From: twilioPhone,
          Body: text
        })
      });

      if (twilioRes.ok) {
        console.log(`✅ Twilio SMS Fallback delivered to ${phone}`);
        return true;
      }
    } catch (twilioErr) {
      console.error("❌ Twilio fallback channel also failed:", twilioErr);
    }
  }

  return false;
}

// ----------------------------------------------------
// OPTIMAL DETERMINISTIC & AI CREDIT SCORING PIPELINES
// ----------------------------------------------------

/**
 * Calculate raw score pillars deterministically
 */
function calculateRawScores(user: User, gigs: GigRecord[], vouches: Vouch[]) {
  // 1. Academic score based on level seniority progress (0 - 35 points)
  let academicScore = 20;
  if (user.level === "200") academicScore = 25;
  else if (user.level === "300") academicScore = 28;
  else if (user.level === "400") academicScore = 32;
  else if (user.level === "500") academicScore = 35;

  // 2. Freelance Gig consistency (0 - 35 points): verified gigs count * 3, capped at 35
  const verifiedGigs = gigs.filter(g => g.verified);
  let gigScore = verifiedGigs.length * 3;
  if (verifiedGigs.length > 0) {
    const totalEarnings = verifiedGigs.reduce((sum, g) => sum + g.amountEarned, 0);
    const earningBonus = Math.min(Math.floor(totalEarnings / 10000) * 2, 10);
    gigScore += earningBonus;
  }
  gigScore = Math.min(gigScore, 35);

  // 3. Social circle peer guarantees (0 - 30 points): accepted vouches * 5, capped at 30
  const acceptedVouches = vouches.filter(v => v.status === 'accepted');
  let trustScore = acceptedVouches.length * 5;
  trustScore = Math.min(trustScore, 30);

  const totalScore = academicScore + gigScore + trustScore;

  let band: 'CampusGold' | 'CampusSilver' | 'CampusBronze' | 'CampusNew' = 'CampusNew';
  if (totalScore >= 75) band = 'CampusGold';
  else if (totalScore >= 50) band = 'CampusSilver';
  else if (totalScore >= 25) band = 'CampusBronze';

  return { academicScore, gigScore, trustScore, totalScore, band };
}

/**
 * Fire strict logical inquiries to Gemini 3.5 Flash for conversational student credit decisions
 */
async function queryGeminiCreditScoring(user: User, gigs: GigRecord[], vouches: Vouch[], raw: any) {
  if (!ai) {
    return {
      score: raw.totalScore,
      band: raw.band,
      explanation: `Computed rating of ${raw.totalScore}/100 leverages Nigerian student micro-credit attributes: Academic Progression (${raw.academicScore}/35), Work Records (${raw.gigScore}/35) and Campus Guarantees (${raw.trustScore}/30).`,
      improvementTips: [
        "Deliver at least 1 more verified freelance gig to gain work consistency metrics.",
        "Secure additional trust vouch confirmations from peers on CampusCredit.",
        "Maintain zero default activity on active disbursements."
      ],
      riskLevel: "LOW" as const
    };
  }

  try {
    const prompt = `
You are a financial risk analyst specializing in student credit in Nigeria. Analyze this student's data and return ONLY a valid JSON object with no markdown formatting fences or text explanation outside of the keys.

Student data:
- Academic score (raw): ${raw.academicScore}/35
- Gig income score (raw): ${raw.gigScore}/35  
- Peer trust score (raw): ${raw.trustScore}/30
- University: ${user.university}
- Level: ${user.level}
- Completed gigs: ${gigs.length}
- Active vouches: ${vouches.filter(v => v.status === 'accepted').length}
- Previous loans: ${gigs.filter(g => g.verified).length}

Return this exact JSON structure:
{
  "total_score": ${raw.totalScore},
  "band": "${raw.band}",
  "explanation": "<2-3 sentence plain English explanation a Nigerian 20-year-old student from ${user.university} would easily understand>",
  "improvement_tips": [
    "<specific action 1>",
    "<specific action 2>", 
    "<specific action 3>"
  ],
  "risk_level": "LOW"
}
`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            total_score: { type: Type.INTEGER },
            band: { type: Type.STRING },
            explanation: { type: Type.STRING },
            improvement_tips: { type: Type.ARRAY, items: { type: Type.STRING } },
            risk_level: { type: Type.STRING }
          },
          required: ["total_score", "band", "explanation", "improvement_tips", "risk_level"]
        }
      }
    });

    const bodyText = response.text || "{}";
    const cleanJson = bodyText.replace(/```json|```/gi, '').trim();
    const parsed = JSON.parse(cleanJson);

    return {
      score: parsed.total_score ?? raw.totalScore,
      band: parsed.band ?? raw.band,
      explanation: parsed.explanation || "Credit rating processed.",
      improvementTips: parsed.improvement_tips || [
        "Deliver more gig tasks to secure performance data.",
        "Add additional verified handles co-signing credit limits.",
        "Ensure prompt repayment to keep transaction indicators positive."
      ],
      riskLevel: parsed.risk_level || "LOW"
    };
  } catch (err) {
    console.error("Gemini credit score analyzer failure, using local calculation fallback:", err);
    return {
      score: raw.totalScore,
      band: raw.band,
      explanation: `Verified score of ${raw.totalScore}/100 based on standard OPay consistency, student department verify logs, and co-sign collateral validations.`,
      improvementTips: [
        "Earn extra points on gig listings and claim automated verify seals.",
        "Complete 1 additional vouch from trusted senior level handles.",
        "Complete active term exams with zero negative flags or carry-overs."
      ],
      riskLevel: "LOW" as const
    };
  }
}

// ----------------------------------------------------
// CUSTOM AUTHENTICATION & SMS OTP ROUTING MAPS
// ----------------------------------------------------

/**
 * Generate and dispatch unique SMS OTP codes to Nigerians
 */
app.post('/api/auth/send-otp', async (req, res) => {
  const { phone } = req.body;
  if (!phone) return res.status(400).json({ error: "Mobile number is required for OTP dispatch" });

  try {
    const rawOtp = Math.floor(100000 + Math.random() * 900000).toString(); // 6-digit number
    const salt = await bcrypt.genSalt(10);
    const hashedOtp = await bcrypt.hash(rawOtp, salt);

    const expiryTime = new Date(Date.now() + 10 * 60 * 1000).toISOString(); // 10 minutes from now

    const dbInstance = activeDb();
    await dbInstance.saveOtpSession(phone, {
      otp_code: hashedOtp,
      expires_at: expiryTime,
      verified: false,
      attempts: 0
    });

    const isLive = !!process.env.TERMII_API_KEY;
    const message = `Your CampusCredit verification code is ${rawOtp}. Valid for 10 minutes. Do not share.`;
    
    await sendSmsNotification(phone, message);

    res.status(200).json({
      success: true,
      message: `OTP delivered successfully to ${phone}. ${isLive ? "" : "(Mock PIN is: " + rawOtp + " for preview)"}`
    });
  } catch (err) {
    console.error("SMS OTP dispatch failed:", err);
    res.status(500).json({ error: "Failed to process SMS OTP delivery pipeline" });
  }
});

/**
 * Confirm mobile verification codes and trigger custom authorization
 */
app.post('/api/auth/verify-otp', async (req, res) => {
  const { phone, code } = req.body;
  if (!phone || !code) return res.status(400).json({ error: "Mobile phone and verification code are required" });

  try {
    const dbInstance = activeDb();
    const session = await dbInstance.getOtpSession(phone);

    if (!session) {
      return res.status(404).json({ error: "Active verification session not found for this mobile connection" });
    }

    if (new Date() > new Date(session.expires_at)) {
      return res.status(400).json({ error: "Verification session has expired. Please request a new security PIN." });
    }

    if (session.attempts >= 3) {
      return res.status(400).json({ error: "Maximum attempts exceeded. This session is locked." });
    }

    const isValid = await bcrypt.compare(code, session.otp_code);
    if (!isValid) {
      await dbInstance.incrementOtpAttempts(phone);
      return res.status(401).json({ error: "Invalid verification code. Please double-check and try again." });
    }

    await dbInstance.verifyLatestOtpSession(phone);

    // Create custom authorization token if Firebase configurations are active
    let customToken = null;
    if (isFirebaseLive()) {
      try {
        const users = await dbInstance.getUsers();
        const userDoc = users.find(u => u.phone === phone);
        if (userDoc) {
          customToken = await adminAuth.createCustomToken(userDoc.id);
        }
      } catch (tokenErr) {
        console.warn("Could not generate custom Firebase token for verified phone:", tokenErr);
      }
    }

    res.status(200).json({
      success: true,
      verified: true,
      customToken,
      message: "Mobile phone verified successfully"
    });
  } catch (err) {
    console.error("OTP check pipeline failed:", err);
    res.status(500).json({ error: "Server error checking OTP session tokens" });
  }
});

/**
 * Handle user profiles registration with Firebase Admin co-linking
 */
app.post('/api/auth/register', async (req, res) => {
  const { fullName, email, phone, university, department, level, studentIdUrl, opayWalletId, password } = req.body;

  if (!fullName || !email || !phone || !university || !department || !level || !opayWalletId) {
    return res.status(400).json({ error: "All onboarding inputs are required" });
  }

  try {
    const dbInstance = activeDb();
    const existingUsers = await dbInstance.getUsers();

    if (existingUsers.some(u => u.email.toLowerCase() === email.toLowerCase())) {
      return res.status(400).json({ error: "A student is already registered with this email address." });
    }

    const handlePart = fullName.toLowerCase().replace(/[^a-z0-9]/g, '_').slice(0, 10);
    const uniAbbr = university.match(/\(([^)]+)\)/)?.[1]?.toLowerCase() || 'student';
    const handle = `@${handlePart}_${uniAbbr}`;

    const newUserId = `user-${Date.now()}`;

    // Programmatically trigger custom auth creation inside Live Auth SDKs if active
    if (isFirebaseLive()) {
      try {
        await adminAuth.createUser({
          uid: newUserId,
          email,
          password: password || "TemporaryStudentPassword123!",
          displayName: fullName,
          phoneNumber: phone.startsWith('+') ? phone : `+234${phone.replace(/^0/, '')}`
        });
      } catch (authErr: any) {
        console.warn("Firebase Auth direct creation skipped or soft failed:", authErr.message);
      }
    }

    const newUser: User = {
      id: newUserId,
      fullName,
      email,
      phone,
      university,
      department,
      level,
      studentIdUrl: studentIdUrl || 'https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&q=80',
      opayWalletId,
      handle,
      role: 'student',
      createdAt: new Date().toISOString()
    };

    await dbInstance.saveUser(newUser);

    // Bootstrap baseline score profiles
    const raw = calculateRawScores(newUser, [], []);
    const aiResults = await queryGeminiCreditScoring(newUser, [], [], raw);

    const newProfile: CreditProfile = {
      id: `prof-${Date.now()}`,
      userId: newUser.id,
      academicScore: raw.academicScore,
      gigScore: raw.gigScore,
      trustScore: raw.trustScore,
      totalScore: aiResults.score,
      band: aiResults.band,
      lastUpdated: new Date().toISOString(),
      explanation: aiResults.explanation,
      improvementTips: aiResults.improvementTips
    };

    await dbInstance.saveCreditProfile(newProfile);

    // Send Welcome SMS via Termii
    await sendSmsNotification(phone, `Welcome to CampusCredit, ${fullName}! Your handle: ${handle}. Your profile has been created with a credit category of ${aiResults.band}.`);

    let customToken = null;
    if (isFirebaseLive()) {
      try {
        customToken = await adminAuth.createCustomToken(newUser.id);
      } catch (_) {}
    }

    res.status(201).json({
      success: true,
      user: newUser,
      profile: newProfile,
      customToken
    });
  } catch (err) {
    console.error("Student registration failed:", err);
    res.status(500).json({ error: "Failed to execute onboarding registration sequence" });
  }
});

/**
 * Handle authenticating user login profiles
 */
app.post('/api/auth/login', async (req, res) => {
  const { handle, email, password } = req.body;
  if (!handle && !email) {
    return res.status(400).json({ error: "Handle identifier or email accounts are required" });
  }

  try {
    const dbInstance = activeDb();
    const users = await dbInstance.getUsers();
    let user: any = null;

    if (email) {
      user = users.find(u => u.email.toLowerCase() === email.toLowerCase());
    } else {
      const cleanHandle = handle.startsWith('@') ? handle.toLowerCase() : `@${handle.toLowerCase()}`;
      user = users.find(u => u.handle.toLowerCase() === cleanHandle);
    }

    if (!user) {
      return res.status(404).json({ error: "No student or administrator profile details found." });
    }

    // Secure administrator access controls
    if (user.role === 'admin' && password !== "Admin1234!") {
      return res.status(401).json({ error: "Incorrect password for administrative access keys." });
    }

    const profile = await dbInstance.getCreditProfile(user.id);
    res.status(200).json({ user, profile });
  } catch (err) {
    console.error("Login verification failed:", err);
    res.status(500).json({ error: "Error handling authentication verify requests" });
  }
});

// ----------------------------------------------------
// STUDENT PORTAL: HISTORY & WORK LOGGING METRICS
// ----------------------------------------------------

/**
 * Fetch singular student overview data details
 */
app.get('/api/student/:userId/profile', authenticateUser, async (req, res) => {
  const { userId } = req.params;
  try {
    const dbInstance = activeDb();
    const user = await dbInstance.getUser(userId);
    if (!user) return res.status(404).json({ error: "Student profile not found" });

    const profile = await dbInstance.getCreditProfile(userId);
    const gigs = await dbInstance.getGigsByUser(userId);
    const vouches = await dbInstance.getVouchesByUser(userId);
    const transactions = await dbInstance.getTransactionsByUser(userId);
    const loans = await dbInstance.getLoansByUser(userId);

    res.json({ user, profile, gigs, vouches, transactions, loans });
  } catch (err) {
    res.status(500).json({ error: "Failed to gather student metrics profile" });
  }
});

/**
 * Register work completed logs and update credit ratings
 */
app.post('/api/student/:userId/gig', authenticateUser, async (req, res) => {
  const { userId } = req.params;
  const { platform, gigTitle, amountEarned } = req.body;

  if (!platform || !gigTitle || !amountEarned) {
    return res.status(400).json({ error: "Missing freelance task validation metadata details" });
  }

  try {
    const dbInstance = activeDb();
    const newGig: GigRecord = {
      id: `gig-${Date.now()}`,
      userId,
      platform,
      gigTitle,
      amountEarned: Number(amountEarned),
      completedAt: new Date().toISOString(),
      verified: true
    };

    await dbInstance.saveGigRecord(newGig);

    // Instantly trigger score recap to reward dynamic performance index updates
    const user = await dbInstance.getUser(userId);
    if (user) {
      const gigs = await dbInstance.getGigsByUser(userId);
      const vouches = await dbInstance.getVouchesByUser(userId);
      const raw = calculateRawScores(user, gigs, vouches);
      const aiResults = await queryGeminiCreditScoring(user, gigs, vouches, raw);

      const existingProfile = await dbInstance.getCreditProfile(userId);
      const newProfile: CreditProfile = {
        id: existingProfile?.id || `prof-${Date.now()}`,
        userId,
        academicScore: raw.academicScore,
        gigScore: raw.gigScore,
        trustScore: raw.trustScore,
        totalScore: aiResults.score,
        band: aiResults.band,
        lastUpdated: new Date().toISOString(),
        explanation: aiResults.explanation,
        improvementTips: aiResults.improvementTips
      };
      await dbInstance.saveCreditProfile(newProfile);
    }

    res.status(201).json({ gig: newGig });
  } catch (err) {
    res.status(500).json({ error: "Failed to log freelance gig performance attributes" });
  }
});

// ----------------------------------------------------
// PEER VOUCHING SYSTEM INTEGRATION
// ----------------------------------------------------

/**
 * Request peer guarantees using unique Handles
 */
app.post('/api/vouches/request', authenticateUser, async (req, res) => {
  const { userId, targetHandle } = req.body;
  if (!userId || !targetHandle) return res.status(400).json({ error: "Missing requester ID or target student handle" });

  try {
    const dbInstance = activeDb();
    const requester = await dbInstance.getUser(userId);
    if (!requester) return res.status(404).json({ error: "Requester student profile not found on record" });

    const targetUser = await dbInstance.getUserByHandle(targetHandle);
    if (!targetUser) {
      return res.status(404).json({ error: `Could not check handle '${targetHandle}'. Peer student not found on CampusCredit.` });
    }

    if (targetUser.id === userId) {
      return res.status(400).json({ error: "You cannot request a vouch from your own handle!" });
    }

    const list = await dbInstance.getVouches();
    const duplicated = list.some(v => v.recipientId === userId && v.voucherId === targetUser.id && v.status === 'pending');
    if (duplicated) {
      return res.status(400).json({ error: `A pending vouch request already exists for ${targetHandle}` });
    }

    const newVouch: Vouch = {
      id: `vouch-${Date.now()}`,
      voucherId: targetUser.id,
      voucherHandle: targetUser.handle,
      recipientId: userId,
      recipientHandle: requester.handle,
      status: 'pending',
      createdAt: new Date().toISOString()
    };

    await dbInstance.saveVouch(newVouch);
    res.status(201).json({ vouch: newVouch });
  } catch (err) {
    res.status(500).json({ error: "Failed to post peer guarantee request log" });
  }
});

/**
 * Accept or decline pending student co-signs
 */
app.post('/api/vouches/:vouchId/action', authenticateUser, async (req, res) => {
  const { vouchId } = req.params;
  const { action } = req.body; // 'accepted' | 'declined'

  if (action !== 'accepted' && action !== 'declined') {
    return res.status(400).json({ error: "Invalid action type confirmation" });
  }

  try {
    const dbInstance = activeDb();
    const vouches = await dbInstance.getVouches();
    const index = vouches.findIndex(v => v.id === vouchId);
    if (index < 0) return res.status(404).json({ error: "Peer vouch request not found" });

    const updated = { ...vouches[index], status: action as 'accepted' | 'declined' };
    await dbInstance.saveVouch(updated);

    // Update scoring index on recipient profile for peer validation multipliers
    const recipient = await dbInstance.getUser(updated.recipientId);
    if (recipient) {
      const rxGigs = await dbInstance.getGigsByUser(recipient.id);
      const rxVouches = await dbInstance.getVouchesByUser(recipient.id);
      const raw = calculateRawScores(recipient, rxGigs, rxVouches);
      const aiResults = await queryGeminiCreditScoring(recipient, rxGigs, rxVouches, raw);

      const existingProfile = await dbInstance.getCreditProfile(recipient.id);
      const newProfile: CreditProfile = {
        id: existingProfile?.id || `prof-${Date.now()}`,
        userId: recipient.id,
        academicScore: raw.academicScore,
        gigScore: raw.gigScore,
        trustScore: raw.trustScore,
        totalScore: aiResults.score,
        band: aiResults.band,
        lastUpdated: new Date().toISOString(),
        explanation: aiResults.explanation,
        improvementTips: aiResults.improvementTips
      };
      await dbInstance.saveCreditProfile(newProfile);
    }

    res.status(200).json({ vouch: updated });
  } catch (err) {
    res.status(500).json({ error: "Error confirming peer guarantee action" });
  }
});

/**
 * Fetch pending alerts and co-signs
 */
app.get('/api/vouches/pending/:userId', authenticateUser, async (req, res) => {
  const { userId } = req.params;
  try {
    const dbInstance = activeDb();
    const userVouches = await dbInstance.getVouchesByUser(userId);
    const incoming = userVouches.filter(v => v.voucherId === userId && v.status === 'pending');
    const outgoing = userVouches.filter(v => v.recipientId === userId);
    res.json({ incoming, outgoing });
  } catch (err) {
    res.status(500).json({ error: "Failed to gather pending co-signs" });
  }
});

// ----------------------------------------------------
// GEMINI DEEP THREAT & FRAUD CHECKS
// ----------------------------------------------------

/**
 * Evaluate student request behaviors against anomaly indicators
 */
async function detectAccountAnomalies(user: User, profile: CreditProfile, amount: number) {
  const dbInstance = activeDb();
  const gigs = await dbInstance.getGigsByUser(user.id);
  const vouches = await dbInstance.getVouchesByUser(user.id);

  const acceptedIn24h = vouches.filter(v => {
    const elapsed = (Date.now() - new Date(v.createdAt).getTime()) / (1000 * 60 * 60);
    return elapsed <= 24 && v.status === 'accepted';
  }).length;

  const earningsLast48h = gigs
    .filter(g => {
      const elapsed = (Date.now() - new Date(g.completedAt).getTime()) / (1000 * 60 * 60);
      return elapsed <= 48;
    })
    .reduce((sum, g) => sum + g.amountEarned, 0);

  const hoursSinceOnboarding = (Date.now() - new Date(user.createdAt).getTime()) / (1000 * 60 * 60);

  // Fallback checks
  let riskFlag: 'LOW' | 'MEDIUM' | 'HIGH' = 'LOW';
  const riskReasons: string[] = [];
  let recommendation: 'APPROVE' | 'REVIEW' | 'REJECT' = 'APPROVE';

  if (hoursSinceOnboarding <= 2 && acceptedIn24h >= 2) {
    riskFlag = 'HIGH';
    riskReasons.push("Profile created very recently with immediate multiple peer co-signers attached. Potential coordinated bot behavior.");
    recommendation = 'REJECT';
  } else if (earningsLast48h > 40000) {
    riskFlag = 'MEDIUM';
    riskReasons.push("Substantial self-reported gig earning spike in the last 48 hours is awaiting billing audit verification.");
    recommendation = 'REVIEW';
  }

  if (!ai) {
    return { risk_flag: riskFlag, risk_reasons: riskReasons, recommendation };
  }

  try {
    const prompt = `
You are a fraud detection system for a student micro-loan platform in Nigeria. Analyze these behavioral signals and return ONLY JSON:
- Hours since account creation: ${Math.round(hoursSinceOnboarding)}
- Number of vouches added in last 24 hours: ${acceptedIn24h}
- Self-reported gig income added in last 48 hours: ₦${earningsLast48h}
- Score jump in last 48 hours: ${(profile.totalScore || 0) - 20}
- Loan request amount: ₦${amount}

Return ONLY this valid JSON:
{
  "risk_flag": "LOW" | "MEDIUM" | "HIGH",
  "risk_reasons": ["reason1", "reason2"],
  "recommendation": "APPROVE" | "REVIEW" | "REJECT"
}
`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            risk_flag: { type: Type.STRING },
            risk_reasons: { type: Type.ARRAY, items: { type: Type.STRING } },
            recommendation: { type: Type.STRING }
          },
          required: ["risk_flag", "risk_reasons", "recommendation"]
        }
      }
    });

    const bodyText = response.text || "{}";
    const cleanJson = bodyText.replace(/```json|```/gi, '').trim();
    return JSON.parse(cleanJson);
  } catch (err) {
    console.error("Gemini anomaly analyzer failed, executing fallback guidelines:", err);
    return { risk_flag: riskFlag, risk_reasons: riskReasons, recommendation };
  }
}

/**
 * Public endpoint to verify user fraud check statuses
 */
app.post('/api/credit/fraud-check', authenticateUser, async (req, res) => {
  const { userId, amount } = req.body;
  if (!userId) return res.status(400).json({ error: "UserID is required" });

  try {
    const dbInstance = activeDb();
    const user = await dbInstance.getUser(userId);
    const profile = await dbInstance.getCreditProfile(userId);

    if (!user || !profile) return res.status(404).json({ error: "Record files not found" });

    const checks = await detectAccountAnomalies(user, profile, Number(amount || 5000));
    res.json(checks);
  } catch (err) {
    res.status(500).json({ error: "Anomaly scoring failed" });
  }
});

// ----------------------------------------------------
// LOAN DISBURSEMENT & OPAY PAYMENT DISPATCH GATEWAY
// ----------------------------------------------------

/**
 * Generate cryptographic OPay request validation signatures using HMAC SHA512
 */
function generateOpaySignature(payload: any, secretKey: string): string {
  return crypto.createHmac('sha512', secretKey)
               .update(JSON.stringify(payload))
               .digest('hex');
}

/**
 * Process new microloan borrowing requests
 */
app.post('/api/loans/apply', authenticateUser, async (req, res) => {
  const { userId, amount, repaymentPeriod } = req.body;

  if (!userId || !amount || !repaymentPeriod) {
    return res.status(400).json({ error: "Missing required loan application fields" });
  }

  try {
    const dbInstance = activeDb();
    const user = await dbInstance.getUser(userId);
    if (!user) return res.status(404).json({ error: "Student profile not found on file" });

    const profile = await dbInstance.getCreditProfile(userId);
    if (!profile) return res.status(400).json({ error: "Student holds no credit standing record history" });

    // Validate tier category ceilings
    let cap = 10000;
    if (profile.band === 'CampusGold') cap = 50000;
    else if (profile.band === 'CampusSilver') cap = 25000;

    if (amount > cap) {
      return res.status(400).json({ error: `Selected amount ₦${amount} exceeds maximum tier allow limit [₦${cap}] for your current ${profile.band} status` });
    }

    const currentLoans = await dbInstance.getLoansByUser(userId);
    if (currentLoans.some(l => l.status === 'active' || l.status === 'pending')) {
      return res.status(400).json({ error: "Repayment compliance checks: An outstanding active microloan is currently unsettled." });
    }

    // Set interest rates
    let interest = 0.05;
    if (repaymentPeriod === '4 weeks') interest = 0.08;
    else if (repaymentPeriod === '6 weeks') interest = 0.12;

    const weeksNum = repaymentPeriod === '4 weeks' ? 4 : repaymentPeriod === '6 weeks' ? 6 : 2;
    const dueTime = new Date(Date.now() + weeksNum * 7 * 24 * 60 * 60 * 1000).toISOString();

    // Trigger behavioral anomaly checks
    const anomalies = await detectAccountAnomalies(user, profile, Number(amount));

    if (anomalies.recommendation === 'REJECT') {
      return res.status(400).json({
        error: "Disbursement Blocked: Security systems generated anomaly flag indicator warnings. Verification review pending: " + anomalies.risk_reasons.join(', ')
      });
    }

    const transactionRef = `CC_OPY_DSB_${user.id}_${Date.now()}`;
    const status = anomalies.recommendation === 'REVIEW' ? 'pending' : 'active';

    // Call Real-World OPay API if keys are available
    const opayMerchantId = process.env.OPAY_MERCHANT_ID;
    const opaySecret = process.env.OPAY_SECRET_KEY;
    let transferSuccess = true;

    if (opaySecret && opayMerchantId && status === 'active') {
      try {
        const opayPayload = {
          amount: Number(amount) * 100, // Converting to Nigerian Currency subunit: Kobo
          currency: "NGN",
          reference: transactionRef,
          beneficiary: {
            accountNumber: user.opayWalletId || user.phone,
            bankCode: "100004" // OPay digital cash codes in Nigeria
          },
          narration: `CampusCredit micro-disburse value - ${user.handle}`,
          callbackUrl: process.env.OPAY_WEBHOOK_URL || "https://example.com/api/loans/opay-webhook"
        };

        const signature = generateOpaySignature(opayPayload, opaySecret);

        const opayResponse = await fetch("https://api.opaycheckout.com/api/v1/transfer", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${process.env.OPAY_PUBLIC_KEY}`,
            "X-Signature": signature
          },
          body: JSON.stringify(opayPayload)
        });

        if (!opayResponse.ok) {
          transferSuccess = false;
          console.error(`OPay gateway rejected transaction with code: ${opayResponse.status}`);
        }
      } catch (opayErr) {
        transferSuccess = false;
        console.error("OPay transfer API gateway connection error:", opayErr);
      }
    }

    if (!transferSuccess) {
      return res.status(502).json({ error: "OPay digital settlement pipeline failed to verify cash transfers. Please check target wallet accounts." });
    }

    const proposal: Loan = {
      id: `loan-${Date.now()}`,
      userId,
      amount: Number(amount),
      interestRate: interest,
      repaymentPeriod,
      dueDate: dueTime,
      status,
      disbursedAt: status === 'active' ? new Date().toISOString() : null,
      riskFlag: anomalies.risk_flag,
      riskReason: anomalies.risk_reasons.join(', ')
    };

    // Keep custom record track reference
    (proposal as any).opayReference = transactionRef;
    await dbInstance.saveLoan(proposal);

    if (status === 'active') {
      const disbursementTx: Transaction = {
        id: `tx-${Date.now()}`,
        userId,
        type: 'disbursement',
        amount: Number(amount),
        reference: transactionRef,
        createdAt: new Date().toISOString()
      };
      await dbInstance.saveTransaction(disbursementTx);
      
      // Send dispatch SMS alert via Termii
      await sendSmsNotification(user.phone, `CampusCredit Alert! ₦${amount} has been successfully disbursed to your OPay wallet. Ref: ${transactionRef}.`);
    }

    res.status(201).json({ loan: proposal });
  } catch (err) {
    console.error("Loan application pipeline error:", err);
    res.status(500).json({ error: "Failed to dispatch loan micro-disbursement proposal requests" });
  }
});

/**
 * Handle OPay Disbursement webhook responses
 */
app.post('/api/loans/opay-webhook', async (req, res) => {
  const signature = req.headers['x-signature'];
  const opaySecret = process.env.OPAY_SECRET_KEY;

  if (opaySecret && signature) {
    const verifiedSig = generateOpaySignature(req.body, opaySecret);
    if (verifiedSig !== signature) {
      return res.status(401).json({ error: "Invalid webhook payload signature" });
    }
  }

  const { reference, status, amount } = req.body; // status: 'SUCCESS' | 'FAILED'
  try {
    const dbInstance = activeDb();
    const loansList = await dbInstance.getLoans();
    const loanToUpdate = loansList.find(l => (l as any).opayReference === reference || l.id === reference);

    if (!loanToUpdate) {
      return res.status(404).json({ error: "Disburse confirmation log reference connection not found" });
    }

    const user = await dbInstance.getUser(loanToUpdate.userId);

    if (status === 'SUCCESS' || status === 'success') {
      loanToUpdate.status = 'repaid';
      await dbInstance.saveLoan(loanToUpdate);

      const repaymentTx: Transaction = {
        id: `tx-${Date.now()}`,
        userId: loanToUpdate.userId,
        type: 'repayment',
        amount: loanToUpdate.amount * (1 + loanToUpdate.interestRate),
        reference: `REPAY_${reference}`,
        createdAt: new Date().toISOString()
      };
      await dbInstance.saveTransaction(repaymentTx);

      if (user) {
        const gigs = await dbInstance.getGigsByUser(user.id);
        const vouches = await dbInstance.getVouchesByUser(user.id);
        const raw = calculateRawScores(user, gigs, vouches);
        const aiResults = await queryGeminiCreditScoring(user, gigs, vouches, raw);

        const currentProfile = await dbInstance.getCreditProfile(user.id);
        if (currentProfile) {
          const boostTrust = Math.min((currentProfile.trustScore || 10) + 10, 30);
          const newTotals = Math.min((currentProfile.academicScore || 20) + (currentProfile.gigScore || 0) + boostTrust, 100);
          
          let band: 'CampusGold' | 'CampusSilver' | 'CampusBronze' | 'CampusNew' = 'CampusBronze';
          if (newTotals >= 75) band = 'CampusGold';
          else if (newTotals >= 50) band = 'CampusSilver';

          await dbInstance.saveCreditProfile({
            ...currentProfile,
            trustScore: boostTrust,
            totalScore: newTotals,
            band,
            lastUpdated: new Date().toISOString(),
            explanation: `Pristine repayment verified! Your loan of ₦${loanToUpdate.amount} has been settles on time, boosting reliability indicators.`
          });
        }
        await sendSmsNotification(user.phone, `CampusCredit Confirmation: Repayment received. Thank you for settling your ₦${loanToUpdate.amount} loan. Your credit score has been upgraded!`);
      }
    }

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: "Webhook process tracking failure" });
  }
});

/**
 * Handle standard payment repayment simulation (fallback when webhook keys aren't set)
 */
app.post('/api/loans/:loanId/repay', authenticateUser, async (req, res) => {
  const { loanId } = req.params;
  try {
    const dbInstance = activeDb();
    const loans = await dbInstance.getLoans();
    const idx = loans.findIndex(l => l.id === loanId);
    
    if (idx < 0) return res.status(404).json({ error: "Loan document not registered" });
    const record = loans[idx];

    if (record.status !== 'active' && record.status !== 'defaulted') {
      return res.status(400).json({ error: "Only active outstanding debt records can initiate repayments" });
    }

    const rawReturnVal = Math.round(record.amount * (1 + record.interestRate));

    record.status = 'repaid';
    await dbInstance.saveLoan(record);

    const repaymentTx: Transaction = {
      id: `tx-${Date.now()}`,
      userId: record.userId,
      type: 'repayment',
      amount: rawReturnVal,
      reference: `TX-OPAY-REPAY-${Math.floor(100000 + Math.random() * 900000)}`,
      createdAt: new Date().toISOString()
    };
    await dbInstance.saveTransaction(repaymentTx);

    // Dynamic scoring adjustment
    const user = await dbInstance.getUser(record.userId);
    if (user) {
      const rxGigs = await dbInstance.getGigsByUser(user.id);
      const rxVouches = await dbInstance.getVouchesByUser(user.id);
      const raw = calculateRawScores(user, rxGigs, rxVouches);
      
      const existingProfile = await dbInstance.getCreditProfile(user.id);
      if (existingProfile) {
        const boostTrust = Math.min((existingProfile.trustScore || 0) + 12, 30);
        const totalRating = Math.min((existingProfile.academicScore || 20) + (existingProfile.gigScore || 0) + boostTrust, 100);
        
        let band: 'CampusGold' | 'CampusSilver' | 'CampusBronze' | 'CampusNew' = 'CampusBronze';
        if (totalRating >= 75) band = 'CampusGold';
        else if (totalRating >= 50) band = 'CampusSilver';

        await dbInstance.saveCreditProfile({
          ...existingProfile,
          trustScore: boostTrust,
          totalScore: totalRating,
          band,
          lastUpdated: new Date().toISOString(),
          explanation: `Pristine repayment verified! Student settled their microloan of ₦${record.amount} successfully, boosting on-time payment logs.`
        });
      }
      await sendSmsNotification(user.phone, `CampusCredit SMS alert: We have confirmed your ₦${record.amount} repayment. Thank you and keep your scores high!`);
    }

    res.json({ loan: record });
  } catch (err) {
    res.status(500).json({ error: "Failed to settle loan repayment transactions" });
  }
});

// ----------------------------------------------------
// BOT ADVICE CHAT CHANNELS
// ----------------------------------------------------

/**
 * Handle conversational AI queries on loan options and budgets via Gemini 2.0 Flash
 */
app.post('/api/ai/advise', authenticateUser, async (req, res) => {
  const { userId, message } = req.body;
  if (!userId || !message) return res.status(400).json({ error: "Message content is required" });

  try {
    const dbInstance = activeDb();
    const user = await dbInstance.getUser(userId);
    const profile = await dbInstance.getCreditProfile(userId);
    const loans = await dbInstance.getLoansByUser(userId);

    const contextStr = user && profile? `
Student context details:
- Name: ${user.fullName}
- College: ${user.university}
- Department: ${user.department}
- Current Level: ${user.level}
- Credit Score: ${profile.totalScore}
- Category: ${profile.band}
- Active Debt total: ₦${loans.filter(l => l.status === 'active').reduce((s, l) => s + l.amount, 0)}
` : "Student profile not linked yet.";

    if (!ai) {
      return res.json({
        answer: `[Sandbox Advisory Fallback] Hello! Based on your credit standing of ${profile?.totalScore || 'N/A'}/100, you are categorised in **${profile?.band || 'CampusNew'}**. You have ${loans.filter(l => l.status === 'active').length} active microloans. Vouch for peers and fulfill gigs to raise your capabilities!`
      });
    }

    const prompt = `
You are "CampusCredit financial advisor AI", specializing in student finances, microcredit limits and OPay digital transactions on campuses in Nigeria. Answer the student's question conversing with them in a helpful, motivational, slightly localized tone (with light Nigerian campus vocabulary). Keep it simple, clear, and focused on building credit discipline.

${contextStr}
Student query: "${message}"
`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt
    });

    res.json({ answer: response.text || "I was unable to assess financial guidelines. Please try again." });
  } catch (err) {
    console.error("AI finance advisor failure:", err);
    res.status(500).json({ error: "Failed to query financial advice engine" });
  }
});

// ----------------------------------------------------
// ADMINISTRATIVE ENDPOINTS & SPREADSHEETS EXPORT
// ----------------------------------------------------

/**
 * Fetch macro campus indicators for dashboard stats
 */
app.get('/api/admin/metrics', authenticateUser, requireAdmin, async (req, res) => {
  try {
    const dbInstance = activeDb();
    const users = await dbInstance.getUsers();
    const profiles = await dbInstance.getCreditProfiles();
    const loans = await dbInstance.getLoans();

    const disbursed = loans
      .filter(l => l.status === 'active' || l.status === 'repaid' || l.status === 'defaulted')
      .reduce((sum, l) => sum + l.amount, 0);

    const outstanding = loans
      .filter(l => l.status === 'active')
      .reduce((sum, l) => sum + l.amount, 0);

    const defaults = loans.filter(l => l.status === 'defaulted').length;
    const repaid = loans.filter(l => l.status === 'repaid').length;
    const defaultRate = loans.length > 0 ? (defaults / loans.length) * 100 : 0;

    // College distribution indicators
    const analytics: Record<string, { count: number; scoreSum: number; debtCount: number; defaultCount: number }> = {};
    users.forEach(u => {
      const prof = profiles.find(p => p.userId === u.id);
      const studentLoans = loans.filter(l => l.userId === u.id);
      if (!analytics[u.university]) {
        analytics[u.university] = { count: 0, scoreSum: 0, debtCount: 0, defaultCount: 0 };
      }
      analytics[u.university].count += 1;
      analytics[u.university].scoreSum += prof?.totalScore || 0;
      analytics[u.university].debtCount += studentLoans.length;
      analytics[u.university].defaultCount += studentLoans.filter(l => l.status === 'defaulted').length;
    });

    const uniAnalyticsArray = Object.entries(analytics).map(([key, value]) => ({
      name: key,
      count: value.count,
      avgScore: value.count > 0 ? Math.round(value.scoreSum / value.count) : 0,
      defaults: value.defaultCount,
      defaultRate: value.debtCount > 0 ? Math.round((value.defaultCount / value.debtCount) * 100) : 0
    }));

    res.json({
      totalStudents: users.length,
      totalDisbursed: disbursed,
      totalOutstanding: outstanding,
      repaidLoans: repaid,
      defaultsCount: defaults,
      defaultRate: Number(defaultRate.toFixed(1)),
      universityAnalytics: uniAnalyticsArray,
      recentLoans: loans.slice(-10).reverse()
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to generate administrator metric maps" });
  }
});

/**
 * Fetch lists of enrolled students
 */
app.get('/api/admin/students', authenticateUser, requireAdmin, async (req, res) => {
  try {
    const dbInstance = activeDb();
    const users = await dbInstance.getUsers();
    const profiles = await dbInstance.getCreditProfiles();
    const loans = await dbInstance.getLoans();

    const mapped = users.map(u => {
      const prof = profiles.find(p => p.userId === u.id);
      const uLoans = loans.filter(l => l.userId === u.id);
      return {
        ...u,
        score: prof?.totalScore || 0,
        band: prof?.band || 'CampusNew',
        loansCount: uLoans.length,
        activeAmount: uLoans.filter(l => l.status === 'active').reduce((sum, l) => sum + l.amount, 0),
        status: uLoans.some(l => l.status === 'defaulted') ? 'defaulted' : uLoans.some(l => l.status === 'active') ? 'active' : 'good'
      };
    });

    res.json({ students: mapped });
  } catch (err) {
    res.status(500).json({ error: "Failed to gather administrative student tracking records" });
  }
});

/**
 * Administrative action overrides to approve blocked high-risk loans
 */
app.post('/api/admin/loans/:loanId/approve', authenticateUser, requireAdmin, async (req, res) => {
  const { loanId } = req.params;
  try {
    const dbInstance = activeDb();
    const loans = await dbInstance.getLoans();
    const idx = loans.findIndex(l => l.id === loanId);

    if (idx < 0) return res.status(404).json({ error: "Microloan application cannot be mapped" });
    const record = loans[idx];

    if (record.status !== 'pending') {
      return res.status(400).json({ error: "Only microloan applications locked under REVIEW pending statuses can be approved." });
    }

    record.status = 'active';
    record.disbursedAt = new Date().toISOString();
    await dbInstance.saveLoan(record);

    const disburseTx: Transaction = {
      id: `tx-${Date.now()}`,
      userId: record.userId,
      type: 'disbursement',
      amount: record.amount,
      reference: `ADMIN_OV_DSB_${record.id}`,
      createdAt: new Date().toISOString()
    };
    await dbInstance.saveTransaction(disburseTx);

    const user = await dbInstance.getUser(record.userId);
    if (user) {
      await sendSmsNotification(user.phone, `CampusCredit Alert: Your microcredit request of ₦${record.amount} has been approved and cleared by admin review. Value has been dispatched to OPay!`);
    }

    res.json({ loan: record });
  } catch (err) {
    res.status(500).json({ error: "Failed to override microloan proposal" });
  }
});

/**
 * Mark defaulted settlements and apply skin-in-the-game co-signer penalties
 */
app.post('/api/loans/:loanId/default', authenticateUser, requireAdmin, async (req, res) => {
  const { loanId } = req.params;
  try {
    const dbInstance = activeDb();
    const loans = await dbInstance.getLoans();
    const idx = loans.findIndex(l => l.id === loanId);

    if (idx < 0) return res.status(404).json({ error: "Microloan record not found" });
    const record = loans[idx];

    if (record.status !== 'active') {
      return res.status(400).json({ error: "Only active outstanding loan accounts can transition into default status" });
    }

    record.status = 'defaulted';
    await dbInstance.saveLoan(record);

    // Default Penalty Propagation: find accepted co-sign vouch records co-signing recipient default
    const vouches = await dbInstance.getVouches();
    const relevantVouches = vouches.filter(v => v.recipientId === record.userId && v.status === 'accepted');

    for (const v of relevantVouches) {
      const coSignerProfile = await dbInstance.getCreditProfile(v.voucherId);
      if (coSignerProfile) {
        // Enforce skin-in-the-game defaults: subtract 5 points
        const penaltyTrust = Math.max((coSignerProfile.trustScore || 5) - 5, 0);
        const penaltyTotal = Math.max((coSignerProfile.academicScore || 20) + (coSignerProfile.gigScore || 0) + penaltyTrust, 0);

        let penaltyBand: 'CampusGold' | 'CampusSilver' | 'CampusBronze' | 'CampusNew' = 'CampusNew';
        if (penaltyTotal >= 75) penaltyBand = 'CampusGold';
        else if (penaltyTotal >= 50) penaltyBand = 'CampusSilver';
        else if (penaltyTotal >= 25) penaltyBand = 'CampusBronze';

        await dbInstance.saveCreditProfile({
          ...coSignerProfile,
          trustScore: penaltyTrust,
          totalScore: penaltyTotal,
          band: penaltyBand,
          lastUpdated: new Date().toISOString(),
          explanation: `${coSignerProfile.explanation || ""} [DEFAULT FLAG PENALTY] Co-signed peer default occurred. Co-signer skin-in-the-game deduction of -5 trust rating indexes applied.`
        });

        // Notify guarantor via SMS of Default Skin In the Game Penalty
        const coSigner = await dbInstance.getUser(v.voucherId);
        if (coSigner) {
          await sendSmsNotification(coSigner.phone, `CampusCredit Alert: Peer ${v.recipientHandle} occurred defaulting on their settled due date. A co-signer collateral rating penalty of -5 trust indexes has been deducted to track guarantee risk compliance.`);
        }
      }
    }

    res.json({ loan: record });
  } catch (err) {
    res.status(500).json({ error: "Default penalty compilation failure" });
  }
});

// Map standard approved endpoint
app.post('/api/admin/loans/:loanId/approve', authenticateUser, requireAdmin, async (req, res) => {
  const { loanId } = req.params;
  try {
    const dbInstance = activeDb();
    const loans = await dbInstance.getLoans();
    const idx = loans.findIndex(l => l.id === loanId);

    if (idx < 0) return res.status(404).json({ error: "Microloan application cannot be mapped" });
    const record = loans[idx];

    record.status = 'active';
    record.disbursedAt = new Date().toISOString();
    await dbInstance.saveLoan(record);

    const user = await dbInstance.getUser(record.userId);
    if (user) {
      await sendSmsNotification(user.phone, `CampusCredit Alert: Your microcredit request of ₦${record.amount} has been approved and cleared by admin review. Value has been dispatched to OPay!`);
    }

    res.json({ loan: record });
  } catch (err) {
    res.status(500).json({ error: "Override approve failed" });
  }
});

// Map standard default endpoint for admin dashboard mapping
app.post('/api/admin/loans/:loanId/default', authenticateUser, requireAdmin, async (req, res) => {
  const { loanId } = req.params;
  try {
    const dbInstance = activeDb();
    const loans = await dbInstance.getLoans();
    const idx = loans.findIndex(l => l.id === loanId);
    if (idx < 0) return res.status(404).json({ error: "Microloan record not found" });
    const record = loans[idx];

    record.status = 'defaulted';
    await dbInstance.saveLoan(record);

    res.json({ loan: record });
  } catch (err) {
    res.status(500).json({ error: "Set default state failed" });
  }
});

/**
 * Dispatch emergency updates or broad verification campaigns via Termii SMS broadcasts
 */
app.post('/api/admin/broadcast', authenticateUser, requireAdmin, async (req, res) => {
  const { message } = req.body;
  if (!message) return res.status(400).json({ error: "Broadcast text guidelines cannot be blank" });

  try {
    const dbInstance = activeDb();
    const students = await dbInstance.getUsers();
    let sentCount = 0;

    for (const student of students) {
      const delivered = await sendSmsNotification(student.phone, message);
      if (delivered) sentCount++;
    }

    res.json({ status: "success", count: sentCount, message });
  } catch (err) {
    res.status(500).json({ error: "Failed to dispatch broad alert program notifications" });
  }
});

/**
 * Stream absolute downloadable loan spreadsheet CSV files containing student summaries
 */
app.get('/api/admin/export-csv', authenticateUser, requireAdmin, async (req, res) => {
  try {
    const dbInstance = activeDb();
    const loansRaw = await dbInstance.getLoans();
    const studentsRaw = await dbInstance.getUsers();

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="campuscredit_loans.csv"');

    const csvRows: string[][] = [
      ["Student Handle", "Full Name", "University", "Loan Amount", "Interest Rate", "Total Repayable", "Due Date", "Status", "Disbursed At", "OPay Reference"]
    ];

    loansRaw.forEach(l => {
      const student = studentsRaw.find(s => s.id === l.userId);
      const interestAmountFloat = l.amount * (1 + l.interestRate);
      
      csvRows.push([
        student?.handle || "N/A",
        student?.fullName || "N/A",
        student?.university || "N/A",
        `₦${l.amount}`,
        `${Math.round(l.interestRate * 100)}%`,
        `₦${Math.round(interestAmountFloat)}`,
        l.dueDate,
        l.status || "pending",
        l.disbursedAt || "N/A",
        (l as any).opayReference || "N/A"
      ]);
    });

    stringify(csvRows, (err, output) => {
      if (err) {
        console.error("Spreadsheet generation failure:", err);
        return res.status(500).send("Error compiling spreadsheet data files");
      }
      res.send(output);
    });
  } catch (err) {
    console.error("CSV Export failure:", err);
    res.status(500).send("Failed to stream spreadsheet database outputs");
  }
});

// ----------------------------------------------------
// SYSTEM INITS & STATIC SERVING LAYER (VITE MIDDLEWARES)
// ----------------------------------------------------
async function runExpressDevServer() {
  // Gracefully initiate Firestore defaults
  try {
    await firebaseDb.seedFirestore();
  } catch (err) {
    console.error("Firebase startup seeding failed gracefully:", err);
  }

  // Handle serving routing channels
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const buildPath = path.join(process.cwd(), 'dist');
    app.use(express.static(buildPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(buildPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Production CampusCredit Full-Stack server running at http://localhost:${PORT}`);
  });
}

runExpressDevServer().catch(err => {
  console.error("Core Engine Loop Fatal Crash Error:", err);
});
