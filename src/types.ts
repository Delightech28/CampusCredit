/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Core database collections / tables
export interface User {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  university: string;
  department: string;
  level: string; // e.g. "100", "200", "300", "400", "500"
  studentIdUrl: string; // Base64 or mock photo URL
  opayWalletId: string; // Phone number connected to OPay
  handle: string; // e.g. @delight_coou
  createdAt: string;
  role: 'student' | 'admin';
}

export interface CreditProfile {
  id: string;
  userId: string;
  academicScore: number; // 0-35 points
  gigScore: number; // 0-35 points
  trustScore: number; // 0-30 points
  totalScore: number; // 0-100 sum
  band: 'CampusGold' | 'CampusSilver' | 'CampusBronze' | 'CampusNew';
  lastUpdated: string;
  explanation: string;
  improvementTips: string[];
}

export interface Loan {
  id: string;
  userId: string;
  amount: number;
  interestRate: number; // e.g. 0.05, 0.08, 0.12
  repaymentPeriod: string; // "2 weeks", "4 weeks", "6 weeks"
  dueDate: string;
  status: 'pending' | 'active' | 'repaid' | 'defaulted';
  disbursedAt: string | null;
  riskFlag?: 'LOW' | 'MEDIUM' | 'HIGH';
  riskReason?: string;
}

export interface Vouch {
  id: string;
  voucherId: string; // the user who vouches
  voucherHandle: string; // handle of the vouching user
  recipientId: string; // the user who asked for vouch
  recipientHandle: string; // handle of the recipient
  status: 'pending' | 'accepted' | 'declined';
  createdAt: string;
}

export interface GigRecord {
  id: string;
  userId: string;
  platform: string; // e.g., "CampusGig", "Upwork", "Fiverr", "Local"
  gigTitle: string;
  amountEarned: number;
  completedAt: string;
  verified: boolean;
}

export interface Transaction {
  id: string;
  userId: string;
  type: 'disbursement' | 'repayment';
  amount: number;
  reference: string;
  createdAt: string;
}

// UI State & Options
export const SCORE_BANDS = {
  CampusGold: { min: 75, max: 100, maxLoan: 50000, color: '#00D4AA' },
  CampusSilver: { min: 50, max: 74, maxLoan: 25000, color: '#FCD34D' },
  CampusBronze: { min: 25, max: 49, maxLoan: 10000, color: '#F97316' },
  CampusNew: { min: 0, max: 24, maxLoan: 0, color: '#EF4444' }
};

export const UNIVERSITIES = [
  "Chukwuemeka Odumegwu Ojukwu University (COOU)",
  "University of Ibadan (UI)",
  "University of Lagos (UNILAG)",
  "Ahmadu Bello University (ABU)",
  "University of Nigeria, Nsukka (UNN)",
  "Obafemi Awolowo University (OAU)",
  "Federal University of Technology, Minna (FUTMINNA)",
  "Covenant University",
  "Nnamdi Azikiwe University (UNIZIK)",
  "Lagos State University (LASU)"
];

export const DEPARTMENTS = [
  "Computer Science & Engineering",
  "Medicine & Surgery",
  "Mechanical Engineering",
  "Law",
  "Economics & Development Studies",
  "Accountancy / Finance",
  "Microbiology",
  "Mass Communication",
  "Business Administration"
];

export const LEVELS = ["100", "200", "300", "400", "500"];
