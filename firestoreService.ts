import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  OperationType,
  auth,
  db,
  handleFirestoreError,
} from '../firebase';
import {
  Airline,
  AirlineApplication,
  AirlineCodeRecord,
  AirlineViolation,
  ETicket,
  Flight,
  NewsItem,
  NotamAlert,
  RuleClause,
  SiteSettings,
  SupportRequest,
  SupportRequestStatus,
} from '../types';

export const DEFAULT_NOTAM: NotamAlert = {
  active: false,
  message: '',
  severity: 'info',
  updatedAt: 0,
};

export const DEFAULT_SETTINGS: SiteSettings = {
  discordUrl: '',
  updatedAt: 0,
};

/** Generate unique 8-char uppercase tracking code e.g. SUP-7K4M */
export function generateTrackingCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `SUP-${suffix}`;
}

/** Compress uploaded image file to JPEG Base64 safely under Firestore's 1MB doc limit */
export function compressImageToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('تعذّر قراءة الصورة.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('ملف الصورة غير صالح.'));
      img.onload = () => {
        const maxWidth = 1200;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('تعذّر معالجة الصورة.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const compressed = canvas.toDataURL('image/jpeg', 0.78);
        if (compressed.length > 680000) {
          const smaller = canvas.toDataURL('image/jpeg', 0.58);
          resolve(smaller);
        } else {
          resolve(compressed);
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

// Helper to strip undefined properties before Firestore writes
function cleanObj<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) out[k] = v;
  }
  return out;
}

// ---- Public Real-Time Subscriptions ----

export function subscribeSettings(cb: (settings: SiteSettings) => void): Unsubscribe {
  const path = 'settings/site';
  return onSnapshot(
    doc(db, 'settings', 'site'),
    (snap) => {
      if (snap.exists()) {
        const d = snap.data() as Partial<SiteSettings>;
        cb({
          discordUrl: typeof d.discordUrl === 'string' ? d.discordUrl : '',
          updatedAt: typeof d.updatedAt === 'number' ? d.updatedAt : 0,
        });
      } else {
        cb(DEFAULT_SETTINGS);
      }
    },
    (err) => {
      handleFirestoreError(err, OperationType.GET, path);
    }
  );
}

export function subscribeNotam(cb: (notam: NotamAlert) => void): Unsubscribe {
  const path = 'notam/current';
  return onSnapshot(
    doc(db, 'notam', 'current'),
    (snap) => {
      if (snap.exists()) {
        const d = snap.data() as Partial<NotamAlert>;
        cb({
          active: Boolean(d.active),
          message: typeof d.message === 'string' ? d.message : '',
          severity: d.severity === 'urgent' ? 'urgent' : 'info',
          updatedAt: typeof d.updatedAt === 'number' ? d.updatedAt : 0,
        });
      } else {
        cb(DEFAULT_NOTAM);
      }
    },
    (err) => {
      handleFirestoreError(err, OperationType.GET, path);
    }
  );
}

export function subscribeNetworkStats(cb: (ticketsCount: number) => void): Unsubscribe {
  const path = 'stats/network';
  return onSnapshot(
    doc(db, 'stats', 'network'),
    (snap) => {
      if (snap.exists()) {
        const d = snap.data();
        cb(typeof d.ticketsCount === 'number' && d.ticketsCount >= 0 ? d.ticketsCount : 0);
      } else {
        cb(0);
      }
    },
    (err) => {
      handleFirestoreError(err, OperationType.GET, path);
    }
  );
}

export function subscribeAirlines(cb: (airlines: Airline[]) => void): Unsubscribe {
  const path = 'airlines';
  const q = query(collection(db, path), orderBy('registeredAt', 'desc'), limit(200));
  return onSnapshot(
    q,
    (snap) => {
      const list: Airline[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          iataCode: String(data.iataCode ?? d.id),
          icaoCode: String(data.icaoCode ?? 'PTF'),
          accountingPrefix: String(data.accountingPrefix ?? '999'),
          nameAr: String(data.nameAr ?? ''),
          nameEn: String(data.nameEn ?? ''),
          countryAr: String(data.countryAr ?? 'PTFS'),
          hqIcao: String(data.hqIcao ?? 'IRFD'),
          ownerName: typeof data.ownerName === 'string' ? data.ownerName : undefined,
          violationCount: typeof data.violationCount === 'number' ? data.violationCount : 0,
          isCore: Boolean(data.isCore),
          registeredAt: typeof data.registeredAt === 'number' ? data.registeredAt : 0,
        };
      });
      cb(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export function subscribeFlights(cb: (flights: Flight[]) => void): Unsubscribe {
  const path = 'flights';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(250));
  return onSnapshot(
    q,
    (snap) => {
      const list: Flight[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          flightNumber: String(data.flightNumber ?? ''),
          airlineCode: String(data.airlineCode ?? ''),
          origin: String(data.origin ?? 'IRFD'),
          destination: String(data.destination ?? 'IZOL'),
          aircraft: String(data.aircraft ?? ''),
          gate: String(data.gate ?? ''),
          scheduledTime: String(data.scheduledTime ?? '00:00'),
          status: (data.status as Flight['status']) ?? 'ontime',
          createdAt: typeof data.createdAt === 'number' ? data.createdAt : 0,
          updatedAt: typeof data.updatedAt === 'number' ? data.updatedAt : undefined,
        };
      });
      cb(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export function subscribeNews(cb: (items: NewsItem[]) => void): Unsubscribe {
  const path = 'news';
  const q = query(collection(db, path), orderBy('publishedAt', 'desc'), limit(60));
  return onSnapshot(
    q,
    (snap) => {
      const list: NewsItem[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          title: String(data.title ?? ''),
          body: String(data.body ?? ''),
          category: (data.category as NewsItem['category']) ?? 'news',
          imageUrl: typeof data.imageUrl === 'string' ? data.imageUrl : undefined,
          publishedAt: typeof data.publishedAt === 'number' ? data.publishedAt : 0,
        };
      });
      cb(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export function subscribeRules(cb: (rules: RuleClause[]) => void): Unsubscribe {
  const path = 'rules';
  const q = query(collection(db, path), limit(120));
  return onSnapshot(
    q,
    (snap) => {
      const list: RuleClause[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          section: (data.section as RuleClause['section']) ?? 'accreditation',
          title: String(data.title ?? ''),
          body: String(data.body ?? ''),
          updatedAt: typeof data.updatedAt === 'number' ? data.updatedAt : 0,
        };
      });
      cb(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export function subscribeApplications(cb: (apps: AirlineApplication[]) => void): Unsubscribe {
  const path = 'applications';
  const q = query(collection(db, path), orderBy('submittedAt', 'desc'), limit(120));
  return onSnapshot(
    q,
    (snap) => {
      const list: AirlineApplication[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerContact: String(data.ownerContact ?? ''),
          nameAr: String(data.nameAr ?? ''),
          nameEn: String(data.nameEn ?? ''),
          proposedIataCode: String(data.proposedIataCode ?? ''),
          hqIcao: String(data.hqIcao ?? 'IRFD'),
          fleetCount: typeof data.fleetCount === 'number' ? data.fleetCount : 1,
          fleetTypes: String(data.fleetTypes ?? ''),
          status: (data.status as AirlineApplication['status']) ?? 'pending',
          submittedAt: typeof data.submittedAt === 'number' ? data.submittedAt : 0,
          reviewedAt: typeof data.reviewedAt === 'number' ? data.reviewedAt : undefined,
        };
      });
      cb(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

// ---- Authenticated Scoped Subscriptions ----

export function subscribeAdminAirlineCodes(
  cb: (codes: Record<string, string>) => void
): Unsubscribe {
  const path = 'airlineCodes';
  const q = query(collection(db, path), limit(200));
  return onSnapshot(
    q,
    (snap) => {
      const map: Record<string, string> = {};
      snap.docs.forEach((d) => {
        const data = d.data();
        if (typeof data.airlineCode === 'string' && typeof data.opsCode === 'string') {
          map[data.airlineCode] = data.opsCode;
        }
      });
      cb(map);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export function subscribeAdminTickets(cb: (tickets: ETicket[]) => void): Unsubscribe {
  const path = 'tickets';
  const q = query(collection(db, path), orderBy('issuedAt', 'desc'), limit(200));
  return onSnapshot(
    q,
    (snap) => {
      const list: ETicket[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<ETicket, 'id'>),
      }));
      cb(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export function subscribeAirlineTickets(
  airlineCode: string,
  cb: (tickets: ETicket[]) => void
): Unsubscribe {
  const path = 'tickets';
  const q = query(
    collection(db, path),
    where('airlineCode', '==', airlineCode),
    limit(200)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: ETicket[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<ETicket, 'id'>),
      }));
      cb(list.sort((a, b) => b.issuedAt - a.issuedAt));
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export function subscribeAdminViolations(cb: (items: AirlineViolation[]) => void): Unsubscribe {
  const path = 'violations';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(200));
  return onSnapshot(
    q,
    (snap) => {
      const list: AirlineViolation[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          airlineCode: String(data.airlineCode ?? ''),
          reason: String(data.reason ?? ''),
          penalty: String(data.penalty ?? ''),
          createdAt: typeof data.createdAt === 'number' ? data.createdAt : 0,
          acknowledgedAt:
            typeof data.acknowledgedAt === 'number' ? data.acknowledgedAt : undefined,
        };
      });
      cb(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export function subscribeAirlineViolations(
  airlineCode: string,
  cb: (items: AirlineViolation[]) => void
): Unsubscribe {
  const path = 'violations';
  const q = query(
    collection(db, path),
    where('airlineCode', '==', airlineCode),
    limit(100)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: AirlineViolation[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          airlineCode: String(data.airlineCode ?? ''),
          reason: String(data.reason ?? ''),
          penalty: String(data.penalty ?? ''),
          createdAt: typeof data.createdAt === 'number' ? data.createdAt : 0,
          acknowledgedAt:
            typeof data.acknowledgedAt === 'number' ? data.acknowledgedAt : undefined,
        };
      });
      cb(list.sort((a, b) => b.createdAt - a.createdAt));
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export function subscribeAdminSupport(cb: (items: SupportRequest[]) => void): Unsubscribe {
  const path = 'supportRequests';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(200));
  return onSnapshot(
    q,
    (snap) => {
      const list: SupportRequest[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          trackingCode: String(data.trackingCode ?? d.id),
          type: (data.type as SupportRequest['type']) ?? 'inquiry',
          senderName: String(data.senderName ?? ''),
          airlineCode: typeof data.airlineCode === 'string' ? data.airlineCode : undefined,
          message: String(data.message ?? ''),
          status: (data.status as SupportRequestStatus) ?? 'open',
          adminReply: typeof data.adminReply === 'string' ? data.adminReply : undefined,
          repliedAt: typeof data.repliedAt === 'number' ? data.repliedAt : undefined,
          createdAt: typeof data.createdAt === 'number' ? data.createdAt : 0,
        };
      });
      cb(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

// ---- Membership & Role Lookup ----

export async function checkIsAdminDoc(uid: string): Promise<boolean> {
  const path = `admins/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function getAirlineMembership(uid: string): Promise<string | null> {
  const path = `airlineMembers/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'airlineMembers', uid));
    if (!snap.exists()) return null;
    const code = snap.data().airlineCode;
    return typeof code === 'string' ? code : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function claimAirlineWithOpsCode(
  opsCodeInput: string
): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error('يجب تسجيل الدخول بحساب Google أولاً.');
  const normalized = opsCodeInput.trim().toUpperCase();
  if (!/^[A-Z0-9]{2}-[0-9]{4}$/.test(normalized)) {
    throw new Error('صيغة كود التشغيل غير صحيحة.');
  }

  let codeSnap;
  try {
    codeSnap = await getDoc(doc(db, 'airlineCodes', normalized));
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `airlineCodes/${normalized}`);
  }

  if (!codeSnap.exists()) {
    throw new Error('كود التشغيل غير صحيح أو تم إلغاؤه من الإدارة.');
  }

  const airlineCode = String(codeSnap.data().airlineCode ?? '');
  if (!airlineCode) throw new Error('تعذّر تحديد الشركة المرتبطة بهذا الكود.');

  const memberPath = `airlineMembers/${user.uid}`;
  try {
    await setDoc(doc(db, 'airlineMembers', user.uid), {
      uid: user.uid,
      airlineCode,
      claimCode: normalized,
      claimedAt: Date.now(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, memberPath);
  }

  return airlineCode;
}

// ---- Mutations ----

export async function saveSiteSettingsDoc(discordUrl: string): Promise<void> {
  const path = 'settings/site';
  const trimmed = discordUrl.trim().slice(0, 300);
  if (trimmed && !trimmed.startsWith('https://')) {
    throw new Error('يجب أن يبدأ رابط سيرفر الديسكورد بـ https://');
  }
  try {
    await setDoc(doc(db, 'settings', 'site'), {
      discordUrl: trimmed,
      updatedAt: Date.now(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveNotamDoc(notam: NotamAlert): Promise<void> {
  const path = 'notam/current';
  try {
    await setDoc(doc(db, 'notam', 'current'), {
      active: Boolean(notam.active),
      message: notam.message.trim().slice(0, 240),
      severity: notam.severity === 'urgent' ? 'urgent' : 'info',
      updatedAt: Date.now(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function addFlightDoc(
  data: Omit<Flight, 'id' | 'createdAt'>
): Promise<void> {
  const id = `pt-${Date.now()}`;
  const path = `flights/${id}`;
  try {
    await setDoc(
      doc(db, 'flights', id),
      cleanObj({
        flightNumber: data.flightNumber.toUpperCase().slice(0, 10),
        airlineCode: data.airlineCode.toUpperCase().slice(0, 2),
        origin: data.origin.toUpperCase().slice(0, 4),
        destination: data.destination.toUpperCase().slice(0, 4),
        aircraft: data.aircraft.trim().slice(0, 50),
        gate: data.gate.trim().toUpperCase().slice(0, 10),
        scheduledTime: data.scheduledTime.slice(0, 5),
        status: data.status,
        createdAt: Date.now(),
      })
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateFlightDoc(
  id: string,
  patch: Partial<Pick<Flight, 'flightNumber' | 'origin' | 'destination' | 'aircraft' | 'gate' | 'scheduledTime' | 'status'>>
): Promise<void> {
  const path = `flights/${id}`;
  try {
    await updateDoc(
      doc(db, 'flights', id),
      cleanObj({
        flightNumber: patch.flightNumber?.toUpperCase().slice(0, 10),
        origin: patch.origin?.toUpperCase().slice(0, 4),
        destination: patch.destination?.toUpperCase().slice(0, 4),
        aircraft: patch.aircraft?.trim().slice(0, 50),
        gate: patch.gate?.trim().toUpperCase().slice(0, 10),
        scheduledTime: patch.scheduledTime?.slice(0, 5),
        status: patch.status,
        updatedAt: Date.now(),
      })
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteFlightDoc(id: string): Promise<void> {
  const path = `flights/${id}`;
  try {
    await deleteDoc(doc(db, 'flights', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function issueTicketDoc(ticket: ETicket): Promise<void> {
  const pnr = ticket.pnr.toUpperCase().slice(0, 6);
  const path = `tickets/${pnr}`;
  try {
    const batch = writeBatch(db);
    const { id: _ignored, ...rest } = ticket;
    batch.set(doc(db, 'tickets', pnr), cleanObj({ ...rest, pnr }));
    const statsRef = doc(db, 'stats', 'network');
    const statsSnap = await getDoc(statsRef);
    if (statsSnap.exists()) {
      batch.update(statsRef, {
        ticketsCount: increment(1),
        updatedAt: Date.now(),
      });
    } else {
      batch.set(statsRef, {
        ticketsCount: 1,
        updatedAt: Date.now(),
      });
    }
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function lookupTicketByPnr(pnrInput: string): Promise<ETicket | null> {
  const pnr = pnrInput.trim().toUpperCase();
  if (!/^[A-Z0-9]{6}$/.test(pnr)) return null;
  const path = `tickets/${pnr}`;
  try {
    const snap = await getDoc(doc(db, 'tickets', pnr));
    if (!snap.exists()) return null;
    return {
      id: snap.id,
      ...(snap.data() as Omit<ETicket, 'id'>),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function cancelTicketByPnr(pnrInput: string): Promise<void> {
  const pnr = pnrInput.trim().toUpperCase();
  const path = `tickets/${pnr}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'tickets', pnr));
    const statsRef = doc(db, 'stats', 'network');
    const statsSnap = await getDoc(statsRef);
    if (statsSnap.exists() && (statsSnap.data().ticketsCount ?? 0) > 0) {
      batch.update(statsRef, {
        ticketsCount: increment(-1),
        updatedAt: Date.now(),
      });
    }
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function submitApplicationDoc(
  data: Omit<AirlineApplication, 'id' | 'status' | 'submittedAt'>
): Promise<void> {
  const id = `app-${Date.now()}`;
  const path = `applications/${id}`;
  try {
    await setDoc(doc(db, 'applications', id), {
      ownerContact: data.ownerContact.trim().slice(0, 80),
      nameAr: data.nameAr.trim().slice(0, 60),
      nameEn: data.nameEn.trim().slice(0, 60),
      proposedIataCode: data.proposedIataCode.toUpperCase().slice(0, 2),
      hqIcao: data.hqIcao.toUpperCase().slice(0, 4),
      fleetCount: Math.max(1, Math.min(200, Math.round(data.fleetCount))),
      fleetTypes: data.fleetTypes.trim().slice(0, 300),
      status: 'pending',
      submittedAt: Date.now(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function approveApplicationDocs(
  app: AirlineApplication,
  airline: Omit<Airline, 'opsCode'>,
  opsCode: string
): Promise<void> {
  const path = `airlines/${airline.iataCode}`;
  try {
    const batch = writeBatch(db);
    const { opsCode: _unused, ...publicAirline } = airline as Airline;
    batch.set(
      doc(db, 'airlines', airline.iataCode),
      cleanObj({
        ...publicAirline,
        violationCount: 0,
      })
    );
    const codeRecord: AirlineCodeRecord = {
      opsCode,
      airlineCode: airline.iataCode,
      createdAt: Date.now(),
    };
    batch.set(doc(db, 'airlineCodes', opsCode), codeRecord);
    batch.update(doc(db, 'applications', app.id), {
      status: 'approved',
      reviewedAt: Date.now(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function rejectApplicationDoc(id: string): Promise<void> {
  const path = `applications/${id}`;
  try {
    await updateDoc(doc(db, 'applications', id), {
      status: 'rejected',
      reviewedAt: Date.now(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function registerAirlineWithCode(
  airline: Airline,
  opsCode: string
): Promise<void> {
  const path = `airlines/${airline.iataCode}`;
  try {
    const batch = writeBatch(db);
    const { opsCode: _unused, ...publicAirline } = airline;
    batch.set(
      doc(db, 'airlines', airline.iataCode),
      cleanObj({
        ...publicAirline,
        violationCount: 0,
      })
    );
    batch.set(doc(db, 'airlineCodes', opsCode), {
      opsCode,
      airlineCode: airline.iataCode,
      createdAt: Date.now(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function rotateAirlineOpsCode(
  airlineCode: string,
  oldOpsCode: string | undefined,
  newOpsCode: string
): Promise<void> {
  const path = `airlineCodes/${newOpsCode}`;
  try {
    const batch = writeBatch(db);
    if (oldOpsCode && oldOpsCode !== newOpsCode) {
      batch.delete(doc(db, 'airlineCodes', oldOpsCode));
    }
    batch.set(doc(db, 'airlineCodes', newOpsCode), {
      opsCode: newOpsCode,
      airlineCode,
      createdAt: Date.now(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function removeAirlineDoc(
  iataCode: string,
  opsCode?: string
): Promise<void> {
  const path = `airlines/${iataCode}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'airlines', iataCode));
    if (opsCode) {
      batch.delete(doc(db, 'airlineCodes', opsCode));
    }
    // Clean up matching violations & memberships best-effort
    const vSnap = await getDocs(
      query(collection(db, 'violations'), where('airlineCode', '==', iataCode))
    );
    vSnap.forEach((d) => batch.delete(d.ref));
    const mSnap = await getDocs(
      query(collection(db, 'airlineMembers'), where('airlineCode', '==', iataCode))
    );
    mSnap.forEach((d) => batch.delete(d.ref));
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function addViolationDoc(
  airlineCode: string,
  reason: string,
  penalty: string
): Promise<void> {
  const id = `vio-${Date.now()}`;
  const path = `violations/${id}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'violations', id), {
      airlineCode,
      reason: reason.trim().slice(0, 240),
      penalty: penalty.trim().slice(0, 120),
      createdAt: Date.now(),
    });
    batch.update(doc(db, 'airlines', airlineCode), {
      violationCount: increment(1),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function deleteViolationDoc(
  id: string,
  airlineCode: string,
  currentCount: number
): Promise<void> {
  const path = `violations/${id}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'violations', id));
    if (currentCount > 0) {
      batch.update(doc(db, 'airlines', airlineCode), {
        violationCount: increment(-1),
      });
    }
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function acknowledgeViolationsDocs(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  const path = 'violations';
  try {
    const batch = writeBatch(db);
    const now = Date.now();
    ids.forEach((id) => {
      batch.update(doc(db, 'violations', id), { acknowledgedAt: now });
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function publishNewsDoc(
  item: Omit<NewsItem, 'id' | 'publishedAt'>
): Promise<void> {
  const id = `news-${Date.now()}`;
  const path = `news/${id}`;
  try {
    await setDoc(
      doc(db, 'news', id),
      cleanObj({
        title: item.title.trim().slice(0, 120),
        body: item.body.trim().slice(0, 1000),
        category: item.category,
        imageUrl: item.imageUrl ? item.imageUrl.slice(0, 700000) : undefined,
        publishedAt: Date.now(),
      })
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function deleteNewsDoc(id: string): Promise<void> {
  const path = `news/${id}`;
  try {
    await deleteDoc(doc(db, 'news', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function addRuleDoc(
  item: Omit<RuleClause, 'id' | 'updatedAt'>
): Promise<void> {
  const id = `rule-${Date.now()}`;
  const path = `rules/${id}`;
  try {
    await setDoc(doc(db, 'rules', id), {
      section: item.section,
      title: item.title.trim().slice(0, 120),
      body: item.body.trim().slice(0, 800),
      updatedAt: Date.now(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateRuleDoc(
  id: string,
  patch: Omit<RuleClause, 'id' | 'updatedAt'>
): Promise<void> {
  const path = `rules/${id}`;
  try {
    await updateDoc(doc(db, 'rules', id), {
      section: patch.section,
      title: patch.title.trim().slice(0, 120),
      body: patch.body.trim().slice(0, 800),
      updatedAt: Date.now(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteRuleDoc(id: string): Promise<void> {
  const path = `rules/${id}`;
  try {
    await deleteDoc(doc(db, 'rules', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function seedDefaultRulesBatch(defaults: RuleClause[]): Promise<void> {
  const path = 'rules';
  try {
    const batch = writeBatch(db);
    defaults.forEach((rule) => {
      batch.set(doc(db, 'rules', rule.id), {
        section: rule.section,
        title: rule.title,
        body: rule.body,
        updatedAt: Date.now(),
      });
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function submitSupportRequestDoc(
  data: Pick<SupportRequest, 'type' | 'senderName' | 'airlineCode' | 'message'>
): Promise<string> {
  const trackingCode = generateTrackingCode();
  const path = `supportRequests/${trackingCode}`;
  try {
    await setDoc(
      doc(db, 'supportRequests', trackingCode),
      cleanObj({
        trackingCode,
        type: data.type,
        senderName: data.senderName.trim().slice(0, 80),
        airlineCode: data.airlineCode ? data.airlineCode.toUpperCase().slice(0, 2) : undefined,
        message: data.message.trim().slice(0, 1000),
        status: 'open',
        createdAt: Date.now(),
      })
    );
    return trackingCode;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function lookupSupportByTrackingCode(
  codeInput: string
): Promise<SupportRequest | null> {
  const code = codeInput.trim().toUpperCase();
  if (!/^[A-Z0-9\-]{8,12}$/.test(code)) return null;
  const path = `supportRequests/${code}`;
  try {
    const snap = await getDoc(doc(db, 'supportRequests', code));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      id: snap.id,
      trackingCode: String(data.trackingCode ?? snap.id),
      type: (data.type as SupportRequest['type']) ?? 'inquiry',
      senderName: String(data.senderName ?? ''),
      airlineCode: typeof data.airlineCode === 'string' ? data.airlineCode : undefined,
      message: String(data.message ?? ''),
      status: (data.status as SupportRequestStatus) ?? 'open',
      adminReply: typeof data.adminReply === 'string' ? data.adminReply : undefined,
      repliedAt: typeof data.repliedAt === 'number' ? data.repliedAt : undefined,
      createdAt: typeof data.createdAt === 'number' ? data.createdAt : 0,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function replySupportRequestDoc(
  trackingCode: string,
  reply: string,
  status: SupportRequestStatus
): Promise<void> {
  const path = `supportRequests/${trackingCode}`;
  try {
    await updateDoc(doc(db, 'supportRequests', trackingCode), {
      adminReply: reply.trim().slice(0, 1000),
      status,
      repliedAt: Date.now(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteSupportRequestDoc(trackingCode: string): Promise<void> {
  const path = `supportRequests/${trackingCode}`;
  try {
    await deleteDoc(doc(db, 'supportRequests', trackingCode));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}
