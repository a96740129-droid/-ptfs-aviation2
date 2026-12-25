export type ActiveTab =
  | 'fids'
  | 'eticket'
  | 'directory'
  | 'news'
  | 'rules'
  | 'support'
  | 'apply'
  | 'staff';

export type FlightStatus = 'ontime' | 'boarding' | 'departed' | 'delayed';

export type TravelClass = 'economy' | 'business' | 'first';

export type ApplicationStatus = 'pending' | 'approved' | 'rejected';

export type NotamSeverity = 'info' | 'urgent';

export interface SiteSettings {
  discordUrl: string;
  updatedAt: number;
}

export interface NotamAlert {
  active: boolean;
  message: string;
  severity: NotamSeverity;
  updatedAt: number;
}

export type NewsCategory = 'news' | 'update' | 'event';

export interface NewsItem {
  id: string;
  title: string;
  body: string;
  imageUrl?: string; // Compressed Base64 data URL or external URL
  category: NewsCategory;
  publishedAt: number;
}

export type RuleSection = 'accreditation' | 'operations' | 'violations' | 'passengers';

export interface RuleClause {
  id: string;
  section: RuleSection;
  title: string;
  body: string;
  updatedAt: number;
}

export type SupportRequestType = 'complaint' | 'appeal' | 'inquiry';
export type SupportRequestStatus = 'open' | 'replied' | 'resolved';

export interface SupportRequest {
  id: string;
  trackingCode: string; // e.g. SUP-7K4M
  type: SupportRequestType;
  senderName: string;
  airlineCode?: string;
  message: string;
  status: SupportRequestStatus;
  adminReply?: string;
  repliedAt?: number;
  createdAt: number;
}

export interface AirlineViolation {
  id: string;
  airlineCode: string;
  reason: string;
  penalty: string; // Assigned penalty e.g. إيقاف رحلات لمدة 24 ساعة
  createdAt: number;
  acknowledgedAt?: number; // Set when airline owner clicks "تأكيد الاطلاع"
}

export interface AirlineCodeRecord {
  opsCode: string; // e.g. QR-4821
  airlineCode: string; // e.g. QR
  createdAt: number;
}

export interface FirebaseUserInfo {
  uid: string;
  email: string;
  displayName: string;
  emailVerified: boolean;
}

export type AuthSession =
  | { role: 'none' }
  | { role: 'admin'; user: FirebaseUserInfo }
  | { role: 'airline'; airlineCode: string; user: FirebaseUserInfo };

export interface Airline {
  iataCode: string; // 2-letter code e.g. QR, SV, EK
  icaoCode: string; // 3-letter code e.g. QTR, SVA, UAE
  accountingPrefix: string; // 3-digit ticket prefix e.g. 157, 065, 176
  nameAr: string;
  nameEn: string;
  countryAr: string;
  hqIcao: string; // PTFS airport ICAO code
  ownerName?: string; // Recorded airline owner account (for official certificate)
  opsCode?: string; // Populated in-memory for Admin ONLY from private /airlineCodes collection
  violationCount: number; // Public aggregate count only (no reason/penalty leaked)
  isCore?: boolean;
  registeredAt: number;
}

export interface AirlineApplication {
  id: string;
  ownerContact: string; // Roblox username / Discord
  nameAr: string;
  nameEn: string;
  proposedIataCode: string; // 2-letter uppercase
  hqIcao: string;
  fleetCount: number;
  fleetTypes: string;
  status: ApplicationStatus;
  submittedAt: number;
  reviewedAt?: number;
}

export interface PtfsAirport {
  icao: string;
  nameEn: string;
  nameAr: string;
  island: string;
  elevationFt: number;
  runways: string[];
  gates: string[];
  towerFreq: string;
  groundFreq: string;
  approachFreq: string;
  atisFreq: string;
  notes: string;
}

export interface Flight {
  id: string;
  flightNumber: string; // e.g. QR104
  airlineCode: string; // 2-letter IATA code
  origin: string; // PTFS ICAO code
  destination: string; // PTFS ICAO code
  aircraft: string;
  gate: string;
  scheduledTime: string; // HH:MM
  status: FlightStatus;
  createdAt: number;
  updatedAt?: number;
}

export interface ETicket {
  id: string;
  ticketNumber: string; // 13 digits formatted XXX-XXXXXXXXXX
  ticketDigits: string; // 13 raw digits
  pnr: string; // 6 uppercase chars
  robloxUsername: string;
  airlineCode: string;
  flightNumber: string;
  origin: string;
  destination: string;
  aircraft: string;
  travelClass: TravelClass;
  seat: string;
  gate: string;
  boardingTime: string;
  departureTime: string;
  terminal: string;
  travelDate: string; // YYYY-MM-DD
  issuedAt: number;
}
