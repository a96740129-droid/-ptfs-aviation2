import {
  Airline,
  AirlineApplication,
  ETicket,
  Flight,
  FlightStatus,
  PtfsAirport,
  RuleClause,
  RuleSection,
  TravelClass,
} from '../types';

/** Non-PTFS external airline codes removed during data cleanup/migration */
export const REMOVED_EXTERNAL_AIRLINE_CODES = new Set(['RB', 'MS', 'RJ']);

/**
 * Approved virtual airlines start empty (Clean Slate) so the platform only lists
 * real airlines approved through the Admin Portal.
 */
export const CORE_AIRLINES: Airline[] = [];

/**
 * Complete directory of official PTFS map airports only.
 * Note: Larnaca's official PTFS ICAO code is ILAR (legacy typo ICLA is migrated automatically).
 */
export const PTFS_AIRPORTS: PtfsAirport[] = [
  {
    icao: 'IRFD',
    nameEn: 'Greater Rockford',
    nameAr: 'روكفورد الكبرى الدولي',
    island: 'جزيرة روكفورد',
    elevationFt: 112,
    runways: ['25R / 07L', '25L / 07R'],
    gates: ['A1', 'A2', 'A3', 'B1', 'B2', 'B3', 'C1', 'C2'],
    towerFreq: '118.100',
    groundFreq: '121.900',
    approachFreq: '124.200',
    atisFreq: '127.850',
    notes: 'المطار الدولي الرئيسي في PTFS وأكبر محور للطائرات الثقيلة.',
  },
  {
    icao: 'IZOL',
    nameEn: 'Izolirani',
    nameAr: 'إيزوليراني الدولي',
    island: 'جزيرة إيزوليراني',
    elevationFt: 68,
    runways: ['10 / 28'],
    gates: ['G1', 'G2', 'G3', 'G4', 'G5'],
    towerFreq: '119.450',
    groundFreq: '121.600',
    approachFreq: '126.150',
    atisFreq: '128.400',
    notes: 'وجهة دولية رئيسية شرق الخريطة بمدرج واسع للطائرات عريضة البدن.',
  },
  {
    icao: 'IPPH',
    nameEn: 'Perth',
    nameAr: 'بيرث الدولي',
    island: 'جزيرة بيرث',
    elevationFt: 84,
    runways: ['11 / 29', '15 / 33'],
    gates: ['P1', 'P2', 'P3', 'P4', 'P5', 'P6'],
    towerFreq: '120.500',
    groundFreq: '121.700',
    approachFreq: '123.600',
    atisFreq: '126.750',
    notes: 'محور استراتيجي في الجنوب الغربي يتميز بمدرجين متقاطعين.',
  },
  {
    icao: 'ITKO',
    nameEn: 'Tokyo',
    nameAr: 'طوكيو الدولي',
    island: 'جزيرة أورينجي',
    elevationFt: 42,
    runways: ['13 / 31', '02 / 20'],
    gates: ['T1', 'T2', 'T3', 'T4', 'T5', 'T6'],
    towerFreq: '118.800',
    groundFreq: '121.800',
    approachFreq: '119.100',
    atisFreq: '128.800',
    notes: 'أكبر مطارات الجنوب الشرقي، مثالي لرحلات B777 و A380 الدولية.',
  },
  {
    icao: 'ILAR',
    nameEn: 'Larnaca',
    nameAr: 'لارنكا الدولي',
    island: 'جزيرة قبرص',
    elevationFt: 55,
    runways: ['06 / 24'],
    gates: ['L1', 'L2', 'L3', 'L4'],
    towerFreq: '119.700',
    groundFreq: '121.550',
    approachFreq: '125.100',
    atisFreq: '127.950',
    notes: 'مطار قبرص الدولي في PTFS، يقع بين الأحياء السكنية والبحر.',
  },
  {
    icao: 'ISKP',
    nameEn: 'Skopelos',
    nameAr: 'مطار سكوبيلوس',
    island: 'جزيرة سكوبيلوس',
    elevationFt: 145,
    runways: ['05 / 23'],
    gates: ['S1', 'S2', 'S3'],
    towerFreq: '122.400',
    groundFreq: '121.400',
    approachFreq: '123.950',
    atisFreq: '126.200',
    notes: 'مدرج عشبي قصير ومحاط بالصخور، مناسب للطائرات الخفيفة.',
  },
  {
    icao: 'IMLR',
    nameEn: 'Mellor',
    nameAr: 'مطار ميلور الدولي',
    island: 'جزيرة روكفورد',
    elevationFt: 128,
    runways: ['07 / 25'],
    gates: ['M1', 'M2', 'M3', 'M4'],
    towerFreq: '118.300',
    groundFreq: '121.650',
    approachFreq: '124.500',
    atisFreq: '127.150',
    notes: 'مطار إقليمي متوسط شمال غرب جزيرة روكفورد ومركز للتدريب.',
  },
  {
    icao: 'IBTH',
    nameEn: 'Saint Barthélemy',
    nameAr: 'مطار سانت بارتيليمي',
    island: 'جزيرة سانت بارتيليمي',
    elevationFt: 49,
    runways: ['09 / 27'],
    gates: ['B1', 'B2'],
    towerFreq: '118.450',
    groundFreq: '121.300',
    approachFreq: '123.400',
    atisFreq: '126.500',
    notes: 'مطار جزيرة قصير باقتراب جبلي شديد الانحدار فوق الساحل.',
  },
  {
    icao: 'IGAR',
    nameEn: 'Airbase Garry',
    nameAr: 'قاعدة غاري الجوية',
    island: 'جزيرة روكفورد',
    elevationFt: 105,
    runways: ['09 / 27'],
    gates: ['H1', 'H2', 'H3'],
    towerFreq: '126.200',
    groundFreq: '121.850',
    approachFreq: '125.600',
    atisFreq: '127.600',
    notes: 'قاعدة جوية عسكرية في جزيرة روكفورد مخصصة للعمليات الخاصة والتدريب.',
  },
  {
    icao: 'IJAF',
    nameEn: 'Al Najaf',
    nameAr: 'مطار النجف',
    island: 'جزيرة إيزوليراني',
    elevationFt: 162,
    runways: ['07 / 25'],
    gates: ['J1', 'J2', 'J3'],
    towerFreq: '120.150',
    groundFreq: '121.450',
    approachFreq: '124.050',
    atisFreq: '127.250',
    notes: 'مدرج صحراوي طويل في منطقة إيزوليراني مناسب للرحلات الإقليمية.',
  },
  {
    icao: 'ILKL',
    nameEn: 'Lukla',
    nameAr: 'مطار لوكلا',
    island: 'جزيرة بيرث',
    elevationFt: 9334,
    runways: ['09 / 27'],
    gates: ['K1', 'K2'],
    towerFreq: '119.200',
    groundFreq: '121.150',
    approachFreq: '122.900',
    atisFreq: '126.100',
    notes: 'أخطر مطار جبلي قصير في PTFS بمدرج مائل على حافة منحدر صخري.',
  },
  {
    icao: 'IGRV',
    nameEn: 'Grindavik',
    nameAr: 'مطار غريندافيك',
    island: 'جزيرة غريندافيك',
    elevationFt: 96,
    runways: ['06 / 24'],
    gates: ['R1', 'R2', 'R3', 'R4'],
    towerFreq: '118.450',
    groundFreq: '121.250',
    approachFreq: '124.900',
    atisFreq: '127.400',
    notes: 'مطار شمالي ذو طبيعة جبلية ومسارات هبوط مميزة.',
  },
  {
    icao: 'ISAU',
    nameEn: 'Sauthemptona',
    nameAr: 'مطار ساوثهامبتونا',
    island: 'جزيرة ساوثهامبتونا',
    elevationFt: 74,
    runways: ['09 / 27'],
    gates: ['N1', 'N2', 'N3', 'N4'],
    towerFreq: '120.200',
    groundFreq: '121.350',
    approachFreq: '123.150',
    atisFreq: '126.900',
    notes: 'محطة ربط جنوبية حيوية بين مطاري IPPH و ITKO.',
  },
];

export const VALID_PTFS_AIRPORT_CODES = new Set(PTFS_AIRPORTS.map((a) => a.icao));

export function normalizePtfsIcao(code: string): string {
  const upper = code.trim().toUpperCase();
  if (upper === 'ICLA') return 'ILAR';
  return VALID_PTFS_AIRPORT_CODES.has(upper) ? upper : 'IRFD';
}

export const AIRCRAFT_LIST = [
  'Airbus A350-1000',
  'Airbus A380-800',
  'Boeing 777-300ER',
  'Boeing 787-9',
  'Boeing 747-400',
  'Airbus A320neo',
  'Boeing 737-800',
  'CRJ-700',
  'Cessna 172',
];

export const STATUS_META: Record<
  FlightStatus,
  { label: string; textClass: string; bgClass: string; borderClass: string }
> = {
  ontime: {
    label: 'في الموعد',
    textClass: 'text-emerald-800',
    bgClass: 'bg-emerald-50',
    borderClass: 'border-emerald-200',
  },
  boarding: {
    label: 'صعود الركاب',
    textClass: 'text-amber-800',
    bgClass: 'bg-amber-50',
    borderClass: 'border-amber-200',
  },
  departed: {
    label: 'أقلعت',
    textClass: 'text-[#0b1f3a]',
    bgClass: 'bg-[#e8eef6]',
    borderClass: 'border-[#c5d4e8]',
  },
  delayed: {
    label: 'متأخرة',
    textClass: 'text-rose-800',
    bgClass: 'bg-rose-50',
    borderClass: 'border-rose-200',
  },
};

export const CLASS_META: Record<
  TravelClass,
  { label: string; labelEn: string; rbd: string; badgeClass: string; seatRows: number[] }
> = {
  economy: {
    label: 'الدرجة السياحية',
    labelEn: 'Economy',
    rbd: 'Y',
    badgeClass: 'border-slate-300 bg-slate-100 text-slate-700',
    seatRows: [12, 14, 15, 18, 21, 24, 27, 30],
  },
  business: {
    label: 'درجة رجال الأعمال',
    labelEn: 'Business',
    rbd: 'J',
    badgeClass: 'border-[#0b1f3a]/25 bg-[#e8eef6] text-[#0b1f3a]',
    seatRows: [5, 6, 7, 8, 9],
  },
  first: {
    label: 'الدرجة الأولى',
    labelEn: 'First Class',
    rbd: 'F',
    badgeClass: 'border-[#c99a3e]/50 bg-[#f8f1e1] text-[#8a651d]',
    seatRows: [1, 2, 3],
  },
};

export const INITIAL_FLIGHTS: Flight[] = [];

export const INITIAL_TICKETS: ETicket[] = [];

export const INITIAL_APPLICATIONS: AirlineApplication[] = [];

export function getPtfsAirport(icao: string): PtfsAirport {
  const normalized = normalizePtfsIcao(icao);
  return PTFS_AIRPORTS.find((a) => a.icao === normalized) ?? PTFS_AIRPORTS[0];
}

export function getAirline(code: string, airlines: Airline[]): Airline | undefined {
  return airlines.find((a) => a.iataCode === code);
}

export function generateIataTicketNumber(prefix: string): {
  formatted: string;
  digits: string;
} {
  const safePrefix = /^\d{3}$/.test(prefix) ? prefix : '999';
  let serial = '';
  for (let i = 0; i < 10; i++) {
    serial += Math.floor(Math.random() * 10);
  }
  const digits = `${safePrefix}${serial}`;
  return {
    digits,
    formatted: `${safePrefix}-${serial}`,
  };
}

export function generatePnr(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export function generateSeat(travelClass: TravelClass): string {
  const rows = CLASS_META[travelClass].seatRows;
  const row = rows[Math.floor(Math.random() * rows.length)];
  const cols =
    travelClass === 'first'
      ? ['A', 'K']
      : travelClass === 'business'
      ? ['A', 'D', 'G', 'K']
      : ['A', 'B', 'C', 'D', 'E', 'F'];
  return `${row}${cols[Math.floor(Math.random() * cols.length)]}`;
}

export function deriveIcaoFromName(nameEn: string, existingAirlines: Airline[]): string {
  const letters = nameEn.toUpperCase().replace(/[^A-Z]/g, '');
  const candidate = letters.slice(0, 3).padEnd(3, 'X');
  if (!existingAirlines.some((a) => a.icaoCode === candidate)) {
    return candidate;
  }
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  for (const ch of alphabet) {
    const alt = candidate.slice(0, 2) + ch;
    if (!existingAirlines.some((a) => a.icaoCode === alt)) {
      return alt;
    }
  }
  return 'PTF';
}

export function generateUniquePrefix(existingAirlines: Airline[]): string {
  const used = new Set(existingAirlines.map((a) => a.accountingPrefix));
  for (let i = 0; i < 100; i++) {
    const candidate = String(700 + Math.floor(Math.random() * 290));
    if (!used.has(candidate)) return candidate;
  }
  return String(Math.floor(100 + Math.random() * 899));
}

export function generateAirlineOpsCode(
  iataCode: string,
  existingAirlines: Airline[]
): string {
  const prefix = iataCode.trim().toUpperCase().slice(0, 2);
  const used = new Set(
    existingAirlines
      .map((a) => a.opsCode?.toUpperCase())
      .filter((c): c is string => Boolean(c))
  );
  for (let i = 0; i < 200; i++) {
    const digits = String(1000 + Math.floor(Math.random() * 9000));
    const candidate = `${prefix}-${digits}`;
    if (!used.has(candidate)) return candidate;
  }
  return `${prefix}-${String(Date.now()).slice(-4)}`;
}

export const RULE_SECTION_META: Record<
  RuleSection,
  { title: string; subtitle: string; code: string }
> = {
  accreditation: {
    title: 'شروط اعتماد شركات الطيران',
    subtitle: 'معايير التسجيل والحصول على رمز IATA الرسمي في بيئة PTFS',
    code: 'SEC-01',
  },
  operations: {
    title: 'الالتزام بمواعيد الرحلات والبوابات',
    subtitle: 'ضوابط الجدولة، البوابات، وإجراءات أبراج المراقبة ATC',
    code: 'SEC-02',
  },
  violations: {
    title: 'لائحة المخالفات والعقوبات',
    subtitle: 'درجات الإنذارات، الإيقاف المؤقت، وإجراءات الاعتراض',
    code: 'SEC-03',
  },
  passengers: {
    title: 'حقوق المسافرين',
    subtitle: 'التزامات الناقلين تجاه حاملي التذاكر الإلكترونية والركاب',
    code: 'SEC-04',
  },
};

export const INITIAL_RULES: RuleClause[] = [
  {
    id: 'rule-acc-1',
    section: 'accreditation',
    title: 'الهوية الرسمية والرمز المعتمد',
    body: 'يلتزم كل متقدم بتقديم اسم واضح لشركة الطيران باللغتين العربية والإنجليزية، مع اختيار رمز IATA ثنائي فريد غير مستخدم، وتحديد مطار مقر رئيسي من مطارات PTFS المعتمدة فقط.',
    updatedAt: 1735000000000,
  },
  {
    id: 'rule-acc-2',
    section: 'accreditation',
    title: 'سرية كود التشغيل الخاص',
    body: 'يُمنح كل مالك شركة كود تشغيل سري خاص (XX-NNNN) بعد الاعتماد الرسمي؛ ويُحظر مشاركته مع أي طرف خارجي أو إساءة استخدامه. يتحمل المالك كامل المسؤولية عن كافة الرحلات المنشورة عبر كوده.',
    updatedAt: 1735000000000,
  },
  {
    id: 'rule-ops-1',
    section: 'operations',
    title: 'الدقة في مواعيد الإقلاع والحالة المباشرة',
    body: 'يجب على مدير الشركة تحديث حالة الرحلة في لوحة الفيدز الموحدة بانتظام (في الموعد، صعود الركاب، أقلعت، متأخرة) قبل موعد الإقلاع بوقت كافٍ لضمان موثوقية الجدول للمسافرين.',
    updatedAt: 1735000000000,
  },
  {
    id: 'rule-ops-2',
    section: 'operations',
    title: 'الالتزام بالبوابات وتعليمات برج المراقبة',
    body: 'يُمنع حجز بوابات غير متاحة أو الإقلاع دون إذن برج المراقبة (ATC) في السيرفرات المنظمة، كما يجب مطابقة نوع الطائرة المسجل في الرحلة مع الطائرة الفعلية داخل PTFS.',
    updatedAt: 1735000000000,
  },
  {
    id: 'rule-vio-1',
    section: 'violations',
    title: 'الإنذار الرسمي والغرامة المالية',
    body: 'تُسجَّل مخالفة رسمية عند عدم الالتزام بمواعيد الرحلات، أو تقديم بيانات وهمية، أو تجاهل تعليمات المراقبة الجوية. يظهر إشعار أحمر دائم داخل لوحة تحكم الشركة حتى يتم رفعها من الإدارة العامة.',
    updatedAt: 1735000000000,
  },
  {
    id: 'rule-vio-2',
    section: 'violations',
    title: 'الإيقاف المؤقت وسحب الاعتماد',
    body: 'في حال تكرار المخالفات الجسيمة أو تجاهل العقوبة المقررة، يحق للمدير العام إيقاف رحلات الشركة لمدة 24 ساعة أو أكثر، أو سحب تصريح البوابة، وقد يصل الإجراء إلى إلغاء الاعتماد نهائياً.',
    updatedAt: 1735000000000,
  },
  {
    id: 'rule-vio-3',
    section: 'violations',
    title: 'حق الاعتراض على المخالفات',
    body: 'يحق لأي مالك شركة تقديم طلب «اعتراض على مخالفة» رسمي عبر تبويب «الشكاوى»، مع ذكر اسم الحساب ورمز الشركة وتفاصيل الواقعة ليراجعه المدير العام ويبت فيه بعدالة.',
    updatedAt: 1735000000000,
  },
  {
    id: 'rule-pas-1',
    section: 'passengers',
    title: 'التذكرة الإلكترونية وحفظ المقعد',
    body: 'يحق لكل مسافر حاصل على تذكرة إلكترونية رسمية برقم IATA المكوّن من 13 رقماً ورمز حجز (PNR) استرجاع بيانات تذكرته، والحصول على المقعد والدرجة المحجوزة دون استبدال تعسفي.',
    updatedAt: 1735000000000,
  },
  {
    id: 'rule-pas-2',
    section: 'passengers',
    title: 'الشفافية وحق تقديم الشكوى',
    body: 'في حال تأخر الرحلة دون إشعار مسبق أو تعرض المسافر لمعاملة غير لائقة من طاقم الشركة، يحق له تقديم شكوى رسمية ضد شركة الطيران عبر قسم «الشكاوى» لتتخذ الإدارة اللازم.',
    updatedAt: 1735000000000,
  },
];

