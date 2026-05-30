import fs from 'fs';
import path from 'path';
import { User, CreditProfile, Vouch, Loan, GigRecord, Transaction } from '../types.js';

interface DBSchema {
  users: User[];
  creditProfiles: CreditProfile[];
  loans: Loan[];
  vouches: Vouch[];
  gigRecords: GigRecord[];
  transactions: Transaction[];
}

const DB_DIR = path.join(process.cwd(), 'data');
const DB_FILE = path.join(DB_DIR, 'db.json');

// Real-world sample peer students to populate database for realistic operations
const SEED_USERS: User[] = [
  {
    id: "user-seed-1",
    fullName: "Josh Adebayo",
    email: "josh@unilag.edu.ng",
    phone: "08012345678",
    university: "University of Lagos (UNILAG)",
    department: "Computer Science & Engineering",
    level: "300",
    studentIdUrl: "https://placeholder.com/josh",
    opayWalletId: "08012345678",
    handle: "@josh_unilag",
    createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
    role: "student"
  },
  {
    id: "user-seed-2",
    fullName: "Chioma Nnaji",
    email: "chioma@unn.edu.ng",
    phone: "08198765432",
    university: "University of Nigeria, Nsukka (UNN)",
    department: "Economics & Development Studies",
    level: "400",
    studentIdUrl: "https://placeholder.com/chioma",
    opayWalletId: "08198765432",
    handle: "@chioma_unn",
    createdAt: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000).toISOString(),
    role: "student"
  },
  {
    id: "user-seed-3",
    fullName: "Fatima Kabir",
    email: "fatima@abu.edu.ng",
    phone: "09055566677",
    university: "Ahmadu Bello University (ABU)",
    department: "Medicine & Surgery",
    level: "500",
    studentIdUrl: "https://placeholder.com/fatima",
    opayWalletId: "09055566677",
    handle: "@fatima_abu",
    createdAt: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString(),
    role: "student"
  },
  {
    id: "user-seed-admin",
    fullName: "CampusCredit Admin",
    email: "admin@campuscredit.ng",
    phone: "08000000000",
    university: "CampusCredit Headquarters",
    department: "Risk Operations",
    level: "500",
    studentIdUrl: "https://placeholder.com/admin",
    opayWalletId: "08000000000",
    handle: "@admin_campuscredit",
    createdAt: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString(),
    role: "admin"
  }
];

const SEED_PROFILES: CreditProfile[] = [
  {
    id: "prof-seed-1",
    userId: "user-seed-1",
    academicScore: 32,
    gigScore: 28,
    trustScore: 24,
    totalScore: 84,
    band: 'CampusGold',
    lastUpdated: new Date().toISOString(),
    explanation: "Excellent academic consistency with no course failures. Josh is an active developer on CampusGig completing 8 high-paying design tasks. His trust circles include 4 verified peer vouchers co-signing his repayment reliability.",
    improvementTips: [
      "Keep earning on CampusGig to lock in your gig performance score.",
      "Vouch for trusted friends to help grow the community network.",
      "Apply for the Gold bracket loan of up to ₦50,000 when needed."
    ]
  },
  {
    id: "prof-seed-2",
    userId: "user-seed-2",
    academicScore: 28,
    gigScore: 22,
    trustScore: 18,
    totalScore: 68,
    band: 'CampusSilver',
    lastUpdated: new Date().toISOString(),
    explanation: "Solid economics academic record. Chioma performs weekly freelance writing gigs on OPay. Trust network is positive, supported by 2 reliable co-signers with 0 defaults.",
    improvementTips: [
      "Get 1 more voucher from a Gold tier handle to hit the next tier.",
      "Submit another verified gig task report to raise the gig sub-score.",
      "Repay your active micro-loans on time to boost payment historical metrics."
    ]
  },
  {
    id: "prof-seed-3",
    userId: "user-seed-3",
    academicScore: 35,
    gigScore: 30,
    trustScore: 28,
    totalScore: 93,
    band: 'CampusGold',
    lastUpdated: new Date().toISOString(),
    explanation: "Top tier academic profile entering her clinical year. Fatima completes regular medical writing tasks on Fiverr with a pristine 5.0 rating. She is highly trusted on campus and acts as a anchor guarantor. Total score is 93 out of 100.",
    improvementTips: [
      "No critical actions required. Your profile is in the top 3% nation-wide.",
      "Consider raising your limit up to ₦50,000 during final medical exam periods.",
      "Stay active on OPay payments to preserve frequency scores."
    ]
  },
  {
    id: "prof-seed-admin",
    userId: "user-seed-admin",
    academicScore: 35,
    gigScore: 35,
    trustScore: 30,
    totalScore: 100,
    band: 'CampusGold',
    lastUpdated: new Date().toISOString(),
    explanation: "Administrator access rights authenticated with master control keys.",
    improvementTips: [
      "Review outstanding student loan applications under Admin Command.",
      "Check university level default rate indexes.",
      "Manage risk flag calibrations."
    ]
  }
];

const SEED_GIGS: GigRecord[] = [
  {
    id: "gig-seed-1",
    userId: "user-seed-1",
    platform: "CampusGig",
    gigTitle: "Figma UI Redesign for Student Union Website",
    amountEarned: 15000,
    completedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
    verified: true
  },
  {
    id: "gig-seed-2",
    userId: "user-seed-1",
    platform: "Upwork",
    gigTitle: "React Native Mobile App Debugging",
    amountEarned: 24500,
    completedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    verified: true
  },
  {
    id: "gig-seed-3",
    userId: "user-seed-2",
    platform: "CampusGig",
    gigTitle: "Econs Department Exam Compendium Typing",
    amountEarned: 8000,
    completedAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(),
    verified: true
  }
];

const SEED_LOANS: Loan[] = [
  {
    id: "loan-seed-1",
    userId: "user-seed-1",
    amount: 15000,
    interestRate: 0.08,
    repaymentPeriod: "4 weeks",
    dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
    status: "active",
    disbursedAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString(),
    riskFlag: "LOW",
    riskReason: "Strong user history and positive credit ratings."
  },
  {
    id: "loan-seed-2",
    userId: "user-seed-2",
    amount: 5000,
    interestRate: 0.05,
    repaymentPeriod: "2 weeks",
    dueDate: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    status: "repaid",
    disbursedAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(),
    riskFlag: "LOW",
    riskReason: "Highly recommended by peers."
  }
];

// Seed some vouches showing a peer network
const SEED_VOUCHES: Vouch[] = [
  {
    id: "vouch-seed-1",
    voucherId: "user-seed-1", // Josh
    voucherHandle: "@josh_unilag",
    recipientId: "user-seed-2", // Chioma
    recipientHandle: "@chioma_unn",
    status: "accepted",
    createdAt: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "vouch-seed-2",
    voucherId: "user-seed-3", // Fatima
    voucherHandle: "@fatima_abu",
    recipientId: "user-seed-1", // Josh
    recipientHandle: "@josh_unilag",
    status: "accepted",
    createdAt: new Date(Date.now() - 18 * 24 * 60 * 60 * 1000).toISOString()
  }
];

const SEED_TRANSACTIONS: Transaction[] = [
  {
    id: "tx-seed-1",
    userId: "user-seed-1",
    type: "disbursement",
    amount: 15000,
    reference: "TX-OPAY-DISB-772911",
    createdAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "tx-seed-2",
    userId: "user-seed-2",
    type: "repayment",
    amount: 5250, // 5000 + 5% interest
    reference: "TX-OPAY-REPAY-665123",
    createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString()
  }
];

class Database {
  private memoryCache: DBSchema | null = null;

  private ensureInitialized() {
    if (!fs.existsSync(DB_DIR)) {
      fs.mkdirSync(DB_DIR, { recursive: true });
    }
    if (!fs.existsSync(DB_FILE)) {
      const initialSchema: DBSchema = {
        users: [...SEED_USERS],
        creditProfiles: [...SEED_PROFILES],
        loans: [...SEED_LOANS],
        vouches: [...SEED_VOUCHES],
        gigRecords: [...SEED_GIGS],
        transactions: [...SEED_TRANSACTIONS],
      };
      fs.writeFileSync(DB_FILE, JSON.stringify(initialSchema, null, 2), 'utf-8');
      this.memoryCache = initialSchema;
    }
  }

  private read(): DBSchema {
    this.ensureInitialized();
    if (this.memoryCache) return this.memoryCache;
    try {
      const data = fs.readFileSync(DB_FILE, 'utf-8');
      this.memoryCache = JSON.parse(data);
      return this.memoryCache!;
    } catch (e) {
      console.error("Database reading error, using fallback state:", e);
      return { users: [], creditProfiles: [], loans: [], vouches: [], gigRecords: [], transactions: [] };
    }
  }

  private write(data: DBSchema) {
    this.ensureInitialized();
    this.memoryCache = data;
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
  }

  // Users Handlers
  getUsers(): User[] {
    return this.read().users;
  }

  getUser(id: string): User | undefined {
    return this.read().users.find(u => u.id === id);
  }

  getUserByHandle(handle: string): User | undefined {
    const cleanHandle = handle.startsWith('@') ? handle : `@${handle}`;
    return this.read().users.find(u => u.handle.toLowerCase() === cleanHandle.toLowerCase());
  }

  saveUser(user: User): User {
    const db = this.read();
    const index = db.users.findIndex(u => u.id === user.id);
    if (index >= 0) {
      db.users[index] = user;
    } else {
      db.users.push(user);
    }
    this.write(db);
    return user;
  }

  // Credit Profiles
  getCreditProfiles(): CreditProfile[] {
    return this.read().creditProfiles;
  }

  getCreditProfile(userId: string): CreditProfile | undefined {
    return this.read().creditProfiles.find(p => p.userId === userId);
  }

  saveCreditProfile(profile: CreditProfile): CreditProfile {
    const db = this.read();
    const index = db.creditProfiles.findIndex(p => p.id === profile.id || p.userId === profile.userId);
    if (index >= 0) {
      db.creditProfiles[index] = { ...db.creditProfiles[index], ...profile };
    } else {
      db.creditProfiles.push(profile);
    }
    this.write(db);
    return profile;
  }

  // Loans
  getLoans(): Loan[] {
    return this.read().loans;
  }

  getLoansByUser(userId: string): Loan[] {
    return this.read().loans.filter(l => l.userId === userId);
  }

  saveLoan(loan: Loan): Loan {
    const db = this.read();
    const index = db.loans.findIndex(l => l.id === loan.id);
    if (index >= 0) {
      db.loans[index] = loan;
    } else {
      db.loans.push(loan);
    }
    this.write(db);
    return loan;
  }

  // Vouches
  getVouches(): Vouch[] {
    return this.read().vouches;
  }

  getVouchesByUser(userId: string): Vouch[] {
    return this.read().vouches.filter(v => v.voucherId === userId || v.recipientId === userId);
  }

  saveVouch(vouch: Vouch): Vouch {
    const db = this.read();
    const index = db.vouches.findIndex(v => v.id === vouch.id);
    if (index >= 0) {
      db.vouches[index] = vouch;
    } else {
      db.vouches.push(vouch);
    }
    this.write(db);
    return vouch;
  }

  // Gig Records
  getGigRecords(): GigRecord[] {
    return this.read().gigRecords;
  }

  getGigsByUser(userId: string): GigRecord[] {
    return this.read().gigRecords.filter(g => g.userId === userId);
  }

  saveGigRecord(gig: GigRecord): GigRecord {
    const db = this.read();
    const index = db.gigRecords.findIndex(g => g.id === gig.id);
    if (index >= 0) {
      db.gigRecords[index] = gig;
    } else {
      db.gigRecords.push(gig);
    }
    this.write(db);
    return gig;
  }

  // Transactions
  getTransactions(): Transaction[] {
    return this.read().transactions;
  }

  getTransactionsByUser(userId: string): Transaction[] {
    return this.read().transactions.filter(t => t.userId === userId);
  }

  saveTransaction(tx: Transaction): Transaction {
    const db = this.read();
    db.transactions.push(tx);
    this.write(db);
    return tx;
  }

  // OTP Sessions InMemory Cache
  private otpCache: Record<string, any> = {};

  getOtpSession(phone: string): any | undefined {
    return this.otpCache[phone];
  }

  saveOtpSession(phone: string, payload: any): void {
    this.otpCache[phone] = {
      phone,
      otp_code: payload.otp_code,
      expires_at: payload.expires_at,
      verified: payload.verified ?? false,
      attempts: payload.attempts ?? 0
    };
  }

  verifyLatestOtpSession(phone: string): void {
    if (this.otpCache[phone]) {
      this.otpCache[phone].verified = true;
    }
  }

  incrementOtpAttempts(phone: string): void {
    if (this.otpCache[phone]) {
      this.otpCache[phone].attempts = (this.otpCache[phone].attempts || 0) + 1;
    }
  }

  // Reset or clear database state
  resetDatabase() {
    this.ensureInitialized();
    const initialSchema: DBSchema = {
      users: [...SEED_USERS],
      creditProfiles: [...SEED_PROFILES],
      loans: [...SEED_LOANS],
      vouches: [...SEED_VOUCHES],
      gigRecords: [...SEED_GIGS],
      transactions: [...SEED_TRANSACTIONS],
    };
    this.write(initialSchema);
  }
}

export const dbService = new Database();
