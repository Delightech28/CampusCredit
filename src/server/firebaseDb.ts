import { adminDb } from './firebase.js';
import { User, CreditProfile, Loan, Vouch, GigRecord, Transaction } from '../types.js';

// Types of error operations
export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: any;
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: "system_admin_api"
    },
    operationType,
    path
  };
  console.error('Firestore Database Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Helper to convert any Firestore timing type (Timestamp, ISO string) to readable ISO string
export function formatTimestamp(val: any): string {
  if (!val) return new Date().toISOString();
  if (typeof val === 'string') return val;
  if (typeof val.toDate === 'function') return val.toDate().toISOString();
  if (val._seconds !== undefined) return new Date(val._seconds * 1000).toISOString();
  return new Date(val).toISOString();
}

// ----------------------------------------------------
// MAPPER UTILITIES (SNAKE_CASE FIRESTORE <-> CAMELCASE FRONTEND)
// ----------------------------------------------------

export function userFromFirestore(docId: string, data: any): User & { isVerified?: boolean } {
  return {
    id: docId,
    fullName: data.full_name || data.fullName || '',
    email: data.email || '',
    phone: data.phone || '',
    university: data.university || '',
    department: data.department || '',
    level: data.level || '100',
    studentIdUrl: data.student_id_url || data.studentIdUrl || '',
    opayWalletId: data.opay_wallet_id || data.opayWalletId || '',
    handle: data.handle || '',
    createdAt: formatTimestamp(data.created_at || data.createdAt),
    role: (data.role as 'student' | 'admin') || 'student',
    isVerified: data.is_verified ?? data.isVerified ?? false,
  };
}

export function userToFirestore(user: User & { isVerified?: boolean }): any {
  return {
    uid: user.id,
    full_name: user.fullName || '',
    email: user.email || '',
    phone: user.phone || '',
    university: user.university || '',
    department: user.department || '',
    level: user.level || '100',
    student_id_url: user.studentIdUrl || '',
    opay_wallet_id: user.opayWalletId || '',
    handle: user.handle || '',
    role: user.role || 'student',
    created_at: user.createdAt || new Date().toISOString(),
    is_verified: user.isVerified ?? false,
  };
}

export function profileFromFirestore(docId: string, data: any): CreditProfile {
  return {
    id: docId,
    userId: data.user_id || data.userId || docId,
    academicScore: Number(data.academic_score ?? data.academicScore ?? 0),
    gigScore: Number(data.gig_score ?? data.gigScore ?? 0),
    trustScore: Number(data.trust_score ?? data.trustScore ?? 0),
    totalScore: Number(data.total_score ?? data.totalScore ?? 0),
    band: (data.band as any) || 'CampusNew',
    lastUpdated: formatTimestamp(data.last_updated || data.lastUpdated),
    explanation: data.gemini_explanation || data.explanation || '',
    improvementTips: data.improvement_tips || data.improvementTips || [],
  };
}

export function profileToFirestore(profile: CreditProfile): any {
  return {
    user_id: profile.userId,
    academic_score: profile.academicScore,
    gig_score: profile.gigScore,
    trust_score: profile.trustScore,
    total_score: profile.totalScore,
    band: profile.band || 'CampusNew',
    gemini_explanation: profile.explanation || '',
    improvement_tips: profile.improvementTips || [],
    last_updated: profile.lastUpdated || new Date().toISOString(),
  };
}

export function loanFromFirestore(docId: string, data: any): Loan {
  // Translate numeric weeks back to "X weeks" format for React compatibility
  let periodStr = "2 weeks";
  const numWeeks = Number(data.repayment_period ?? 2);
  if (numWeeks === 4) periodStr = "4 weeks";
  else if (numWeeks === 6) periodStr = "6 weeks";

  return {
    id: docId,
    userId: data.user_id || data.userId || '',
    amount: Number(data.amount ?? 0),
    interestRate: Number(data.interest_rate ?? data.interestRate ?? 0.05),
    repaymentPeriod: data.repaymentPeriod || periodStr,
    dueDate: formatTimestamp(data.due_date || data.dueDate),
    status: (data.status as any) || 'pending',
    disbursedAt: data.disbursed_at || data.disbursedAt ? formatTimestamp(data.disbursed_at || data.disbursedAt) : null,
    riskFlag: data.risk_flag || data.riskFlag || 'LOW',
    riskReason: data.risk_reason || data.riskReason || '',
  };
}

export function loanToFirestore(loan: Loan): any {
  // Translate "X weeks" string down to raw number for standard DB format
  let weeksNum = 2;
  const match = loan.repaymentPeriod?.match(/\d+/);
  if (match) weeksNum = parseInt(match[0], 10);

  return {
    id: loan.id,
    user_id: loan.userId,
    amount: loan.amount,
    interest_rate: loan.interestRate,
    repayment_period: weeksNum,
    total_repayable: Math.round(loan.amount * (1 + loan.interestRate)),
    due_date: loan.dueDate,
    status: loan.status || 'pending',
    disbursed_at: loan.disbursedAt || null,
    opay_reference: (loan as any).opayReference || (loan as any).reference || '',
    risk_flag: loan.riskFlag || 'LOW',
    risk_reason: loan.riskReason || '',
  };
}

export function vouchFromFirestore(docId: string, data: any): Vouch {
  return {
    id: docId,
    voucherId: data.voucher_id || data.voucherId || '',
    voucherHandle: data.voucher_handle || data.voucherHandle || '',
    recipientId: data.recipient_id || data.recipientId || '',
    recipientHandle: data.recipient_handle || data.recipientHandle || '',
    status: (data.status as any) || 'pending',
    createdAt: formatTimestamp(data.created_at || data.createdAt),
  };
}

export function vouchToFirestore(vouch: Vouch): any {
  return {
    id: vouch.id,
    voucher_id: vouch.voucherId,
    voucher_handle: vouch.voucherHandle || '',
    recipient_id: vouch.recipientId,
    recipient_handle: vouch.recipientHandle || '',
    status: vouch.status || 'pending',
    created_at: vouch.createdAt || new Date().toISOString(),
  };
}

export function gigFromFirestore(docId: string, data: any): GigRecord {
  return {
    id: docId,
    userId: data.user_id || data.userId || '',
    platform: data.platform || 'Local',
    gigTitle: data.gig_title || data.gigTitle || '',
    amountEarned: Number(data.amount_earned ?? data.amountEarned ?? 0),
    completedAt: formatTimestamp(data.completed_at || data.completedAt),
    verified: data.verified ?? false,
  };
}

export function gigToFirestore(gig: GigRecord): any {
  return {
    id: gig.id,
    user_id: gig.userId,
    platform: gig.platform || 'Local',
    gig_title: gig.gigTitle || '',
    amount_earned: gig.amountEarned,
    completed_at: gig.completedAt || new Date().toISOString(),
    verified: gig.verified ?? false,
  };
}

export function transactionFromFirestore(docId: string, data: any): Transaction {
  return {
    id: docId,
    userId: data.user_id || data.userId || '',
    type: (data.type as any) || 'disbursement',
    amount: Number(data.amount ?? 0),
    reference: data.reference || '',
    createdAt: formatTimestamp(data.created_at || data.createdAt),
  };
}

export function transactionToFirestore(tx: Transaction): any {
  return {
    id: tx.id,
    user_id: tx.userId,
    type: tx.type || 'disbursement',
    amount: tx.amount,
    reference: tx.reference || '',
    status: (tx as any).status || 'success',
    created_at: tx.createdAt || new Date().toISOString(),
  };
}

// ----------------------------------------------------
// FIRESTORE DATABASE SERVICE IMPLEMENTATIONS
// ----------------------------------------------------

class FirebaseDbService {
  // Users Collection
  async getUsers(): Promise<(User & { isVerified?: boolean })[]> {
    const path = 'users';
    try {
      const snapshot = await adminDb.collection(path).get();
      return snapshot.docs.map(doc => userFromFirestore(doc.id, doc.data()));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  }

  async getUser(id: string): Promise<(User & { isVerified?: boolean }) | undefined> {
    const path = `users/${id}`;
    if (!id) return undefined;
    try {
      const doc = await adminDb.collection('users').doc(id).get();
      if (!doc.exists) return undefined;
      return userFromFirestore(doc.id, doc.data());
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, path);
    }
  }

  async getUserByHandle(handle: string): Promise<(User & { isVerified?: boolean }) | undefined> {
    const path = 'users';
    try {
      const cleanHandle = handle.startsWith('@') ? handle.toLowerCase() : `@${handle.toLowerCase()}`;
      const snapshot = await adminDb.collection(path).get();
      const users = snapshot.docs.map(doc => userFromFirestore(doc.id, doc.data()));
      return users.find(u => u.handle.toLowerCase() === cleanHandle);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  }

  async saveUser(user: User & { isVerified?: boolean }): Promise<User & { isVerified?: boolean }> {
    const path = `users/${user.id}`;
    try {
      const payload = userToFirestore(user);
      await adminDb.collection('users').doc(user.id).set(payload, { merge: true });
      return user;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  }

  // Credit Profiles Collection
  async getCreditProfiles(): Promise<CreditProfile[]> {
    const path = 'credit_profiles';
    try {
      const snapshot = await adminDb.collection(path).get();
      return snapshot.docs.map(doc => profileFromFirestore(doc.id, doc.data()));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  }

  async getCreditProfile(userId: string): Promise<CreditProfile | undefined> {
    const path = `credit_profiles/${userId}`;
    if (!userId) return undefined;
    try {
      const doc = await adminDb.collection('credit_profiles').doc(userId).get();
      if (!doc.exists) return undefined;
      return profileFromFirestore(doc.id, doc.data());
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, path);
    }
  }

  async saveCreditProfile(profile: CreditProfile): Promise<CreditProfile> {
    const path = `credit_profiles/${profile.userId}`;
    try {
      const payload = profileToFirestore(profile);
      await adminDb.collection('credit_profiles').doc(profile.userId).set(payload, { merge: true });
      return profile;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  }

  // Loans Collection
  async getLoans(): Promise<Loan[]> {
    const path = 'loans';
    try {
      const snapshot = await adminDb.collection(path).get();
      return snapshot.docs.map(doc => loanFromFirestore(doc.id, doc.data()));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  }

  async getLoansByUser(userId: string): Promise<Loan[]> {
    const path = 'loans';
    try {
      const snapshot = await adminDb.collection(path).where('user_id', '==', userId).get();
      if (snapshot.empty) {
        // Double check camelCase layout
        const fallback = await adminDb.collection(path).where('userId', '==', userId).get();
        if (!fallback.empty) {
          return fallback.docs.map(doc => loanFromFirestore(doc.id, doc.data()));
        }
        return [];
      }
      return snapshot.docs.map(doc => loanFromFirestore(doc.id, doc.data()));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  }

  async saveLoan(loan: Loan): Promise<Loan> {
    const path = `loans/${loan.id}`;
    try {
      const payload = loanToFirestore(loan);
      await adminDb.collection('loans').doc(loan.id).set(payload, { merge: true });
      return loan;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  }

  // Vouches Collection
  async getVouches(): Promise<Vouch[]> {
    const path = 'vouches';
    try {
      const snapshot = await adminDb.collection(path).get();
      return snapshot.docs.map(doc => vouchFromFirestore(doc.id, doc.data()));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  }

  async getVouchesByUser(userId: string): Promise<Vouch[]> {
    const path = 'vouches';
    try {
      const ref = adminDb.collection(path);
      const [snap1, snap2] = await Promise.all([
        ref.where('voucher_id', '==', userId).get(),
        ref.where('recipient_id', '==', userId).get()
      ]);
      const res: Vouch[] = [];
      snap1.docs.forEach(doc => res.push(vouchFromFirestore(doc.id, doc.data())));
      snap2.docs.forEach(doc => res.push(vouchFromFirestore(doc.id, doc.data())));
      return res;
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  }

  async saveVouch(vouch: Vouch): Promise<Vouch> {
    const path = `vouches/${vouch.id}`;
    try {
      const payload = vouchToFirestore(vouch);
      await adminDb.collection('vouches').doc(vouch.id).set(payload, { merge: true });
      return vouch;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  }

  // Gig Records Collection
  async getGigRecords(): Promise<GigRecord[]> {
    const path = 'gig_records';
    try {
      const snapshot = await adminDb.collection(path).get();
      return snapshot.docs.map(doc => gigFromFirestore(doc.id, doc.data()));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  }

  async getGigsByUser(userId: string): Promise<GigRecord[]> {
    const path = 'gig_records';
    try {
      const snapshot = await adminDb.collection(path).where('user_id', '==', userId).get();
      return snapshot.docs.map(doc => gigFromFirestore(doc.id, doc.data()));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  }

  async saveGigRecord(gig: GigRecord): Promise<GigRecord> {
    const path = `gig_records/${gig.id}`;
    try {
      const payload = gigToFirestore(gig);
      await adminDb.collection('gig_records').doc(gig.id).set(payload, { merge: true });
      return gig;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  }

  // Transactions Collection
  async getTransactions(): Promise<Transaction[]> {
    const path = 'transactions';
    try {
      const snapshot = await adminDb.collection(path).get();
      return snapshot.docs.map(doc => transactionFromFirestore(doc.id, doc.data()));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  }

  async getTransactionsByUser(userId: string): Promise<Transaction[]> {
    const path = 'transactions';
    try {
      const snapshot = await adminDb.collection(path).where('user_id', '==', userId).get();
      return snapshot.docs.map(doc => transactionFromFirestore(doc.id, doc.data()));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  }

  async saveTransaction(tx: Transaction): Promise<Transaction> {
    const path = `transactions/${tx.id}`;
    try {
      const payload = transactionToFirestore(tx);
      await adminDb.collection('transactions').doc(tx.id).set(payload, { merge: true });
      return tx;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  }

  // OTP Sessions Collection
  async getOtpSession(phone: string): Promise<any | undefined> {
    const path = `otp_sessions/${phone}`;
    try {
      // Find the most recent active session
      const snapshot = await adminDb.collection('otp_sessions').where('phone', '==', phone).get();
      if (snapshot.empty) return undefined;
      const sorted = snapshot.docs
        .map(doc => doc.data())
        .sort((a, b) => new Date(formatTimestamp(b.expires_at)).getTime() - new Date(formatTimestamp(a.expires_at)).getTime());
      return sorted[0];
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, path);
    }
  }

  async saveOtpSession(phone: string, payload: any): Promise<void> {
    const docId = `otp-${phone}-${Date.now()}`;
    const path = `otp_sessions/${docId}`;
    try {
      await adminDb.collection('otp_sessions').doc(docId).set({
        phone,
        otp_code: payload.otp_code,
        expires_at: payload.expires_at,
        verified: payload.verified ?? false,
        attempts: payload.attempts ?? 0,
        createdAt: new Date().toISOString()
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  }

  async verifyLatestOtpSession(phone: string): Promise<void> {
    const path = `otp_sessions`;
    try {
      const snapshot = await adminDb.collection(path).where('phone', '==', phone).get();
      if (!snapshot.empty) {
        // Find latest document and update verified = true
        const latestDoc = snapshot.docs
          .sort((a, b) => new Date(formatTimestamp(b.data().expires_at)).getTime() - new Date(formatTimestamp(a.data().expires_at)).getTime())[0];
        await latestDoc.ref.update({ verified: true });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  }

  async incrementOtpAttempts(phone: string): Promise<void> {
    const path = `otp_sessions`;
    try {
      const snapshot = await adminDb.collection(path).where('phone', '==', phone).get();
      if (!snapshot.empty) {
        const latestDoc = snapshot.docs
          .sort((a, b) => new Date(formatTimestamp(b.data().expires_at)).getTime() - new Date(formatTimestamp(a.data().expires_at)).getTime())[0];
        const attempts = (latestDoc.data().attempts || 0) + 1;
        await latestDoc.ref.update({ attempts });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  }

  // DB Seeding helper
  async seedFirestore() {
    try {
      const usersSnap = await adminDb.collection('users').get();
      if (usersSnap.empty) {
        console.log("🌱 Firestore is empty, seeding default campus data...");
        
        // Seed Standard Users
        const userSeeds = [
          {
            uid: "user-seed-1",
            full_name: "Josh Adebayo",
            email: "josh@unilag.edu.ng",
            phone: "+2348012345678",
            university: "University of Lagos (UNILAG)",
            department: "Computer Science & Engineering",
            level: "300",
            student_id_url: "https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&q=80",
            opay_wallet_id: "08012345678",
            handle: "@josh_unilag",
            role: "student",
            created_at: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
            is_verified: true
          },
          {
            uid: "user-seed-2",
            full_name: "Chioma Nnaji",
            email: "chioma@unn.edu.ng",
            phone: "+2348198765432",
            university: "University of Nigeria, Nsukka (UNN)",
            department: "Economics & Development Studies",
            level: "400",
            student_id_url: "https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&q=80",
            opay_wallet_id: "08198765432",
            handle: "@chioma_unn",
            role: "student",
            created_at: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000).toISOString(),
            is_verified: true
          },
          {
            uid: "user-seed-3",
            full_name: "Fatima Kabir",
            email: "fatima@abu.edu.ng",
            phone: "+2349055566677",
            university: "Ahmadu Bello University (ABU)",
            department: "Medicine & Surgery",
            level: "500",
            student_id_url: "https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&q=80",
            opay_wallet_id: "09055566677",
            handle: "@fatima_abu",
            role: "student",
            created_at: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString(),
            is_verified: true
          },
          {
            uid: "user-seed-admin",
            full_name: "CampusCredit Admin",
            email: "admin@campuscredit.ng",
            phone: "+2348000000000",
            university: "CampusCredit Headquarters",
            department: "Risk Operations",
            level: "50000 Level",
            student_id_url: "https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&q=80",
            opay_wallet_id: "08000000000",
            handle: "@admin_campuscredit",
            role: "admin",
            created_at: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString(),
            is_verified: true
          }
        ];

        for (const user of userSeeds) {
          await adminDb.collection('users').doc(user.uid).set(user);
        }

        // Seed Profiles
        const profileSeeds = [
          {
            user_id: "user-seed-1",
            academic_score: 28,
            gig_score: 28,
            trust_score: 24,
            total_score: 80,
            band: "CampusGold",
            gemini_explanation: "Outstanding software developer consistency and positive peer vouches. Verified student from senior course levels.",
            improvement_tips: [
              "Continue delivering OPay developer tasks to secure high scores.",
              "Grow your social circle and keep a spotless payback history.",
              "Draw Gold Tier microloans up to ₦50,000 when necessary."
            ],
            last_updated: new Date().toISOString()
          },
          {
            user_id: "user-seed-2",
            academic_score: 32,
            gig_score: 18,
            trust_score: 16,
            total_score: 66,
            band: "CampusSilver",
            gemini_explanation: "Solid grade progress in Economics. Steady freelance copywriter activities with consistent trust networks on-campus.",
            improvement_tips: [
              "Unlock Gold Tier by verifying one extra gig work completion.",
              "Repay active loans early to boost payment speed subscores.",
              "Vouch for other Bronze tier profiles to expand network size."
            ],
            last_updated: new Date().toISOString()
          },
          {
            user_id: "user-seed-3",
            academic_score: 35,
            gig_score: 32,
            trust_score: 28,
            total_score: 95,
            band: "CampusGold",
            gemini_explanation: "Phenomenal medical student with impeccable reputation. Leading developer of writing gig completions on Upwork. Top 1% system standing.",
            improvement_tips: [
              "Enjoy Gold tier maximum borrowing eligibility of up to ₦50,000.",
              "Ensure peer verification details stay active each semester.",
              "Support junior students inside UNN and COOU student loan brackets."
            ],
            last_updated: new Date().toISOString()
          },
          {
            user_id: "user-seed-admin",
            academic_score: 35,
            gig_score: 35,
            trust_score: 30,
            total_score: 100,
            band: "CampusGold",
            gemini_explanation: "Pristine administrative privileges.",
            improvement_tips: [
              "Keep tracking Nigerian campus default compliance rates.",
              "Manage risk profiles in high debt brackets.",
              "Export loan history spreadsheets securely."
            ],
            last_updated: new Date().toISOString()
          }
        ];

        for (const prof of profileSeeds) {
          await adminDb.collection('credit_profiles').doc(prof.user_id).set(prof);
        }

        // Seed Gigs
        const gigSeeds = [
          {
            id: "gig-seed-1",
            user_id: "user-seed-1",
            platform: "CampusGig",
            gig_title: "Figma UI Redesign for Student Union Website",
            amount_earned: 15000,
            completed_at: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
            verified: true
          },
          {
            id: "gig-seed-2",
            user_id: "user-seed-1",
            platform: "Upwork",
            gig_title: "React Native Mobile App Debugging",
            amount_earned: 24500,
            completed_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
            verified: true
          },
          {
            id: "gig-seed-3",
            user_id: "user-seed-2",
            platform: "CampusGig",
            gig_title: "Econs Department Exam Compendium Typing",
            amount_earned: 8000,
            completed_at: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(),
            verified: true
          }
        ];

        for (const gig of gigSeeds) {
          await adminDb.collection('gig_records').doc(gig.id).set(gig);
        }

        // Seed Loans
        const loanSeeds = [
          {
            id: "loan-seed-1",
            user_id: "user-seed-1",
            amount: 15000,
            interest_rate: 0.08,
            repayment_period: 4,
            total_repayable: 16200,
            due_date: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
            status: "active",
            disbursed_at: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString(),
            opay_reference: "OPY-DSB-SEED-11",
            risk_flag: "LOW",
            risk_reason: "High score standing and certified identity"
          }
        ];

        for (const loan of loanSeeds) {
          await adminDb.collection('loans').doc(loan.id).set(loan);
        }

        // Seed Vouches
        const vouchSeeds = [
          {
            id: "vouch-seed-1",
            voucher_id: "user-seed-1",
            recipient_id: "user-seed-2",
            voucher_handle: "@josh_unilag",
            recipient_handle: "@chioma_unn",
            status: "accepted",
            created_at: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000).toISOString()
          },
          {
            id: "vouch-seed-2",
            voucher_id: "user-seed-3",
            recipient_id: "user-seed-1",
            voucher_handle: "@fatima_abu",
            recipient_handle: "@josh_unilag",
            status: "accepted",
            created_at: new Date(Date.now() - 18 * 24 * 60 * 60 * 1000).toISOString()
          }
        ];

        for (const vouch of vouchSeeds) {
          await adminDb.collection('vouches').doc(vouch.id).set(vouch);
        }

        // Seed Transactions
        const txSeeds = [
          {
            id: "tx-seed-1",
            user_id: "user-seed-1",
            type: "disbursement",
            amount: 15000,
            reference: "OPY-DSB-SEED-11",
            status: "success",
            created_at: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString()
          }
        ];

        for (const tx of txSeeds) {
          await adminDb.collection('transactions').doc(tx.id).set(tx);
        }

        console.log("🌱 Firestore seeding complete. Admin user admin@campuscredit.ng now fully available.");
      }
    } catch (e) {
      console.error("⚠️ Failed to seed Firestore database:", e);
    }
  }
}

export const firebaseDb = new FirebaseDbService();
