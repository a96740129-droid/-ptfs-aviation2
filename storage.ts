import {
  generateAirlineOpsCode,
  normalizePtfsIcao,
} from '../data/iataPtfsData';
import {
  Airline,
  AirlineApplication,
  AirlineViolation,
  AuthSession,
  ETicket,
  Flight,
  NewsItem,
  NotamAlert,
  RuleClause,
  SupportRequest,
} from '../types';

const KEYS = {
  AIRLINES: 'iata_ptfs_airlines_v4',
  FLIGHTS: 'iata_ptfs_flights_v4',
  TICKETS: 'iata_ptfs_tickets_v4',
  APPLICATIONS: 'iata_ptfs_applications_v4',
  AUTH: 'iata_ptfs_auth_session_v4',
  NOTAM: 'iata_ptfs_notam_v4',
  VIOLATIONS: 'iata_ptfs_violations_v4',
  NEWS: 'iata_ptfs_news_v4',
  RULES: 'iata_ptfs_rules_v4',
  SUPPORT: 'iata_ptfs_support_v4',
} as const;

const LEGACY_KEYS = [
  'iata_ptfs_airlines_v1',
  'iata_ptfs_flights_v1',
  'iata_ptfs_tickets_v1',
  'iata_ptfs_applications_v1',
  'iata_ptfs_staff_auth_v1',
  'iata_ptfs_airlines_v2',
  'iata_ptfs_flights_v2',
  'iata_ptfs_tickets_v2',
  'iata_ptfs_applications_v2',
  'iata_ptfs_auth_session_v2',
  'iata_ptfs_airlines_v3',
  'iata_ptfs_flights_v3',
  'iata_ptfs_tickets_v3',
  'iata_ptfs_applications_v3',
  'iata_ptfs_auth_session_v3',
  'iata_ptfs_notam_v3',
  'iata_ptfs_violations_v3',
  'iata_ptfs_news_v3',
  'iata_ptfs_rules_v3',
  'iata_ptfs_support_v3',
];

function clearLegacyKeys(): void {
  try {
    for (const key of LEGACY_KEYS) {
      localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage errors
  }
}

function sanitizeAirline(al: Airline, acc: Airline[]): Airline {
  const opsCode =
    al.opsCode && /^[A-Z0-9]{2}-\d{4}$/.test(al.opsCode.toUpperCase())
      ? al.opsCode.toUpperCase()
      : generateAirlineOpsCode(al.iataCode, acc);
  return {
    ...al,
    hqIcao: normalizePtfsIcao(al.hqIcao),
    opsCode,
  };
}

function sanitizeAirlinesList(list: Airline[]): Airline[] {
  const result: Airline[] = [];
  for (const item of list) {
    if (!item || !item.iataCode) continue;
    result.push(sanitizeAirline(item, result));
  }
  return result;
}

function sanitizeFlight(fl: Flight): Flight {
  return {
    ...fl,
    origin: normalizePtfsIcao(fl.origin),
    destination: normalizePtfsIcao(fl.destination),
  };
}

function sanitizeTicket(t: ETicket): ETicket {
  return {
    ...t,
    origin: normalizePtfsIcao(t.origin),
    destination: normalizePtfsIcao(t.destination),
  };
}

function sanitizeApplication(app: AirlineApplication): AirlineApplication {
  return {
    ...app,
    hqIcao: normalizePtfsIcao(app.hqIcao),
  };
}

export function loadAirlines(fallback: Airline[]): Airline[] {
  try {
    clearLegacyKeys();
    const raw = localStorage.getItem(KEYS.AIRLINES);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? sanitizeAirlinesList(parsed) : fallback;
  } catch {
    return fallback;
  }
}

export function saveAirlines(airlines: Airline[]): void {
  try {
    localStorage.setItem(KEYS.AIRLINES, JSON.stringify(airlines));
  } catch {
    // Ignore storage errors
  }
}

export function loadFlights(fallback: Flight[]): Flight[] {
  try {
    const raw = localStorage.getItem(KEYS.FLIGHTS);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(sanitizeFlight) : fallback;
  } catch {
    return fallback;
  }
}

export function saveFlights(flights: Flight[]): void {
  try {
    localStorage.setItem(KEYS.FLIGHTS, JSON.stringify(flights));
  } catch {
    // Ignore storage errors
  }
}

export function loadTickets(fallback: ETicket[]): ETicket[] {
  try {
    const raw = localStorage.getItem(KEYS.TICKETS);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(sanitizeTicket) : fallback;
  } catch {
    return fallback;
  }
}

export function saveTickets(tickets: ETicket[]): void {
  try {
    localStorage.setItem(KEYS.TICKETS, JSON.stringify(tickets));
  } catch {
    // Ignore storage errors
  }
}

export function loadApplications(fallback: AirlineApplication[]): AirlineApplication[] {
  try {
    const raw = localStorage.getItem(KEYS.APPLICATIONS);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(sanitizeApplication) : fallback;
  } catch {
    return fallback;
  }
}

export function saveApplications(apps: AirlineApplication[]): void {
  try {
    localStorage.setItem(KEYS.APPLICATIONS, JSON.stringify(apps));
  } catch {
    // Ignore storage errors
  }
}

export function loadAuthSession(airlines: Airline[]): AuthSession {
  try {
    const raw = localStorage.getItem(KEYS.AUTH);
    if (!raw) return { role: 'none' };
    const parsed = JSON.parse(raw) as AuthSession;
    if (parsed?.role === 'admin') return { role: 'admin' };
    if (
      parsed?.role === 'airline' &&
      typeof parsed.airlineCode === 'string' &&
      airlines.some((a) => a.iataCode === parsed.airlineCode)
    ) {
      return { role: 'airline', airlineCode: parsed.airlineCode };
    }
    return { role: 'none' };
  } catch {
    return { role: 'none' };
  }
}

export function saveAuthSession(session: AuthSession): void {
  try {
    if (session.role === 'none') {
      localStorage.removeItem(KEYS.AUTH);
    } else {
      localStorage.setItem(KEYS.AUTH, JSON.stringify(session));
    }
  } catch {
    // Ignore storage errors
  }
}

export const EMPTY_NOTAM: NotamAlert = {
  active: false,
  message: '',
  severity: 'info',
  updatedAt: 0,
};

export function loadNotam(): NotamAlert {
  try {
    const raw = localStorage.getItem(KEYS.NOTAM);
    if (!raw) return EMPTY_NOTAM;
    const parsed = JSON.parse(raw) as Partial<NotamAlert>;
    return {
      active: Boolean(parsed.active),
      message: typeof parsed.message === 'string' ? parsed.message : '',
      severity: parsed.severity === 'urgent' ? 'urgent' : 'info',
      updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : 0,
    };
  } catch {
    return EMPTY_NOTAM;
  }
}

export function saveNotam(notam: NotamAlert): void {
  try {
    localStorage.setItem(KEYS.NOTAM, JSON.stringify(notam));
  } catch {
    // Ignore storage errors
  }
}

export function loadViolations(): AirlineViolation[] {
  try {
    const raw = localStorage.getItem(KEYS.VIOLATIONS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((v: Partial<AirlineViolation>) => ({
      id: typeof v.id === 'string' ? v.id : `vio-${Date.now()}`,
      airlineCode: typeof v.airlineCode === 'string' ? v.airlineCode : '',
      airlineOpsCode: typeof v.airlineOpsCode === 'string' ? v.airlineOpsCode : undefined,
      reason: typeof v.reason === 'string' ? v.reason : '',
      penalty: typeof v.penalty === 'string' && v.penalty.trim() ? v.penalty : 'إنذار رسمي',
      createdAt: typeof v.createdAt === 'number' ? v.createdAt : Date.now(),
      acknowledgedAt: typeof v.acknowledgedAt === 'number' ? v.acknowledgedAt : undefined,
    }));
  } catch {
    return [];
  }
}

export function saveViolations(violations: AirlineViolation[]): void {
  try {
    localStorage.setItem(KEYS.VIOLATIONS, JSON.stringify(violations));
  } catch {
    // Ignore storage errors
  }
}

export function loadNews(): NewsItem[] {
  try {
    const raw = localStorage.getItem(KEYS.NEWS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveNews(news: NewsItem[]): void {
  try {
    localStorage.setItem(KEYS.NEWS, JSON.stringify(news));
  } catch {
    // Ignore storage errors (e.g. quota exceeded for large images)
  }
}

export function loadRules(fallback: RuleClause[]): RuleClause[] {
  try {
    const raw = localStorage.getItem(KEYS.RULES);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : fallback;
  } catch {
    return fallback;
  }
}

export function saveRules(rules: RuleClause[]): void {
  try {
    localStorage.setItem(KEYS.RULES, JSON.stringify(rules));
  } catch {
    // Ignore storage errors
  }
}

export function loadSupportRequests(): SupportRequest[] {
  try {
    const raw = localStorage.getItem(KEYS.SUPPORT);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveSupportRequests(items: SupportRequest[]): void {
  try {
    localStorage.setItem(KEYS.SUPPORT, JSON.stringify(items));
  } catch {
    // Ignore storage errors
  }
}
