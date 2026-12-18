export interface StatePricing {
  code: string;
  name: string;
  stampDuty: number; // Indicative baseline for standard authorized capital <= 10L
  notes?: string;
}

export const STAMP_DUTY_DISCLAIMER =
  'Indicative baseline estimates for standard authorized capital up to ₹10,00,000. Actual stamp duty depends on exact authorized share capital, subscriber count, and prevailing State Stamp Act schedules on the MCA SPICe+ portal.';

export const STATE_STAMP_DUTY: Record<string, StatePricing> = {
  MH: { code: 'MH', name: 'Maharashtra', stampDuty: 1000, notes: 'Indicative AOA/MOA slab under Maharashtra Stamp Act (≤ ₹10L capital)' },
  DL: { code: 'DL', name: 'Delhi', stampDuty: 860, notes: 'Indicative Delhi Stamp Schedule (varies by capital slab)' },
  KA: { code: 'KA', name: 'Karnataka', stampDuty: 2000, notes: 'Indicative Karnataka Stamp Act Schedule (Art. 10 / 20)' },
  TS: { code: 'TS', name: 'Telangana', stampDuty: 1300, notes: 'Indicative Telangana Stamp Rules (≤ ₹10L capital)' },
  TN: { code: 'TN', name: 'Tamil Nadu', stampDuty: 1500, notes: 'Indicative Tamil Nadu Stamp Act (≤ ₹10L capital)' },
  GJ: { code: 'GJ', name: 'Gujarat', stampDuty: 1000, notes: 'Indicative Gujarat Stamp Act (varies by authorized capital)' },
  UP: { code: 'UP', name: 'Uttar Pradesh', stampDuty: 1250, notes: 'Indicative UP Stamp Act Schedule' },
  PB: { code: 'PB', name: 'Punjab', stampDuty: 10000, notes: 'Indicative Punjab Stamp Schedule (scales with Authorized Capital)' },
  KL: { code: 'KL', name: 'Kerala', stampDuty: 5000, notes: 'Indicative Kerala Stamp Act Schedule' },
  WB: { code: 'WB', name: 'West Bengal', stampDuty: 1500, notes: 'Indicative West Bengal Stamp Act' },
  RJ: { code: 'RJ', name: 'Rajasthan', stampDuty: 1100, notes: 'Indicative Rajasthan Stamp Rules' },
  HR: { code: 'HR', name: 'Haryana', stampDuty: 950, notes: 'Indicative Haryana Stamp Rules' },
  MP: { code: 'MP', name: 'Madhya Pradesh', stampDuty: 1800, notes: 'Indicative MP Stamp Act' },
  AP: { code: 'AP', name: 'Andhra Pradesh', stampDuty: 1400, notes: 'Indicative AP Stamp Rules' },
  BR: { code: 'BR', name: 'Bihar', stampDuty: 1200, notes: 'Indicative Bihar Stamp Act' },
  OD: { code: 'OD', name: 'Odisha', stampDuty: 1350, notes: 'Indicative Odisha Stamp Act' },
  AS: { code: 'AS', name: 'Assam', stampDuty: 1100, notes: 'Indicative Assam Stamp Act' },
  JH: { code: 'JH', name: 'Jharkhand', stampDuty: 1200, notes: 'Indicative Jharkhand Stamp Act' },
  CT: { code: 'CT', name: 'Chhattisgarh', stampDuty: 1400, notes: 'Indicative Chhattisgarh Stamp Act' },
  UK: { code: 'UK', name: 'Uttarakhand', stampDuty: 1050, notes: 'Indicative Uttarakhand Stamp Act' },
  GA: { code: 'GA', name: 'Goa', stampDuty: 1500, notes: 'Indicative Goa Stamp Act' },
  HP: { code: 'HP', name: 'Himachal Pradesh', stampDuty: 1100, notes: 'Indicative HP Stamp Act' }
};

export interface EntityType {
  id: string;
  name: string;
  badge: string;
  description: string;
  minDirectors: number;
  baseFee: number;
}

export const ENTITY_TYPES: EntityType[] = [
  {
    id: 'pvt_ltd',
    name: 'Private Limited Company',
    badge: 'Most Popular',
    description: 'Gold standard for startups raising venture capital, hiring employees & scaling with limited liability.',
    minDirectors: 2,
    baseFee: 2499
  },
  {
    id: 'opc',
    name: 'One Person Company (OPC)',
    badge: 'Solo Founder',
    description: 'Corporate status for single entrepreneurs with limited liability protection and sole control.',
    minDirectors: 1,
    baseFee: 2199
  },
  {
    id: 'llp',
    name: 'Limited Liability Partnership (LLP)',
    badge: 'Low Compliance',
    description: 'Ideal for consulting firms, professional practices & bootstrapped businesses with zero audit mandate up to 40L turnover.',
    minDirectors: 2,
    baseFee: 1999
  }
];

export const CAPITAL_OPTIONS = [
  { value: 100000, label: '₹ 1,00,000 (Standard Startup Capital)', rocFee: 0 },
  { value: 500000, label: '₹ 5,00,000 (Medium Scale)', rocFee: 0 },
  { value: 1000000, label: '₹ 10,00,000 (High Scale)', rocFee: 0 },
  { value: 1500000, label: '₹ 15,00,000 (Govt Fee Threshold)', rocFee: 0 },
  { value: 2500000, label: '₹ 25,00,000 (Statutory ROC Fee applies)', rocFee: 4000 }
];

export const DSC_TOKEN_UNIT_PRICE = 600; // Class-3 USB Cryptographic Token (ProxKey / ePass2003)
export const GST_RATE = 0.18; // 18% GST on taxable professional components
