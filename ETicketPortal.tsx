import { useEffect, useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Check,
  Copy,
  Plane,
  Printer,
  Search,
  Ticket,
  Trash2,
} from 'lucide-react';
import {
  AIRCRAFT_LIST,
  CLASS_META,
  PTFS_AIRPORTS,
  generateIataTicketNumber,
  generatePnr,
  generateSeat,
  getAirline,
  getPtfsAirport,
} from '../data/iataPtfsData';
import { Airline, ETicket, Flight, TravelClass } from '../types';

interface ETicketPortalProps {
  airlines: Airline[];
  tickets: ETicket[];
  isStaff: boolean;
  prefillFlight: Flight | null;
  onClearPrefill: () => void;
  onIssueTicket: (ticket: ETicket) => Promise<void>;
  onLookupTicket: (pnr: string) => Promise<ETicket | null>;
  onCancelTicket: (pnr: string) => Promise<void>;
}

/** Crisp linear barcode SVG generated deterministically from ticket number & PNR */
function TicketBarcode({ value }: { value: string }) {
  const bars = useMemo(() => {
    const items: { x: number; w: number }[] = [];
    let x = 2;
    items.push({ x, w: 2 });
    x += 4;
    items.push({ x, w: 1 });
    x += 3;

    for (let i = 0; i < value.length; i++) {
      const code = value.charCodeAt(i);
      const p1 = code & 1 ? 2.8 : 1.3;
      const p2 = code & 2 ? 2.0 : 1.0;
      const p3 = code & 4 ? 2.4 : 1.1;
      const p4 = code & 8 ? 1.8 : 1.0;
      items.push({ x, w: p1 });
      x += p1 + p2 + 0.8;
      items.push({ x, w: p3 });
      x += p3 + p4 + 0.8;
    }

    items.push({ x, w: 2 });
    x += 4;
    items.push({ x, w: 2 });
    return { items, totalWidth: Math.max(180, x + 2) };
  }, [value]);

  return (
    <svg
      viewBox={`0 0 ${bars.totalWidth} 44`}
      className="h-11 w-full"
      preserveAspectRatio="none"
      role="img"
      aria-label={`باركود التذكرة ${value}`}
    >
      {bars.items.map((bar, idx) => (
        <rect key={idx} x={bar.x} y={2} width={bar.w} height={40} fill="#0b1f3a" />
      ))}
    </svg>
  );
}

/** Reusable official white & royal navy boarding pass card */
function BoardingPassView({
  ticket,
  airlines,
  copiedId,
  onCopy,
  onCancel,
  confirmCancelId,
  onRequestCancel,
  onAbortCancel,
}: {
  ticket: ETicket;
  airlines: Airline[];
  copiedId: string | null;
  onCopy: (t: ETicket) => void;
  onCancel?: (id: string) => void;
  confirmCancelId?: string | null;
  onRequestCancel?: (id: string) => void;
  onAbortCancel?: () => void;
}) {
  const al = getAirline(ticket.airlineCode, airlines);
  const from = getPtfsAirport(ticket.origin);
  const to = getPtfsAirport(ticket.destination);

  return (
    <div className="space-y-4">
      <div
        id="iata-ptfs-eticket"
        className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_8px_32px_rgba(11,31,58,0.09)]"
      >
        {/* Royal Navy Header Band */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-[#c99a3e] bg-[#0b1f3a] px-6 py-5 text-white">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-14 items-center justify-center rounded-lg border border-[#c99a3e]/60 bg-[#c99a3e]/15 font-mono text-base font-bold text-[#f0d18a] ltr">
              {ticket.airlineCode}
            </span>
            <div>
              <p className="text-[11px] font-medium text-[#e6c276]">
                تذكرة إلكترونية رسمية · IATA PTFS E-TICKET
              </p>
              <h3 className="text-lg font-bold text-white">
                {al?.nameAr ?? ticket.airlineCode}
              </h3>
            </div>
          </div>

          <div className="text-left">
            <p className="text-[10px] text-slate-300">
              رقم التذكرة الدولي (13 رقماً)
            </p>
            <p className="font-mono text-base font-bold tracking-wider text-white tabular-nums ltr">
              {ticket.ticketNumber}
            </p>
          </div>
        </div>

        {/* Ticket White Body */}
        <div className="p-6 space-y-6">
          <div className="grid grid-cols-2 gap-4 border-b border-slate-200 pb-4 sm:grid-cols-4">
            <div className="col-span-2">
              <p className="text-[11px] font-medium text-slate-500">
                اسم المسافر (Roblox Username)
              </p>
              <p className="mt-0.5 truncate font-mono text-base font-bold text-[#0b1f3a] ltr text-right">
                {ticket.robloxUsername}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-slate-500">
                رمز الحجز (PNR)
              </p>
              <p className="mt-0.5 font-mono text-base font-bold tracking-widest text-[#9d7424] ltr text-right">
                {ticket.pnr}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-slate-500">الدرجة</p>
              <span
                className={`mt-1 inline-block rounded border px-2 py-0.5 text-xs font-bold ${
                  CLASS_META[ticket.travelClass].badgeClass
                }`}
              >
                {CLASS_META[ticket.travelClass].label}
              </span>
            </div>
          </div>

          {/* Route Display */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-[#f8fafc] px-5 py-4">
            <div>
              <p className="text-[11px] text-slate-500">الإقلاع</p>
              <p className="font-mono text-3xl font-bold text-[#0b1f3a] ltr">
                {from.icao}
              </p>
              <p className="text-xs text-slate-600">{from.nameEn}</p>
            </div>

            <div className="flex flex-1 min-w-[140px] flex-col items-center px-3">
              <span className="mb-1 font-mono text-xs font-bold text-[#0b1f3a] ltr">
                {ticket.flightNumber} · {ticket.travelDate}
              </span>
              <div className="flex w-full items-center">
                <div className="h-px flex-1 border-t border-dashed border-slate-400" />
                <Plane
                  className="mx-2 h-5 w-5 text-[#b88a32] rotate-[-135deg] shrink-0"
                  aria-hidden="true"
                />
                <div className="h-px flex-1 border-t border-dashed border-slate-400" />
              </div>
              <span className="mt-1 font-mono text-[11px] text-slate-500 ltr">
                {ticket.aircraft}
              </span>
            </div>

            <div className="text-left">
              <p className="text-[11px] text-slate-500">الوصول</p>
              <p className="font-mono text-3xl font-bold text-[#0b1f3a] ltr">
                {to.icao}
              </p>
              <p className="text-xs text-slate-600">{to.nameEn}</p>
            </div>
          </div>

          {/* Gate, Seat, Times */}
          <div className="grid grid-cols-4 gap-3 text-right">
            <div className="rounded-lg border border-slate-200 bg-white px-3 py-2.5">
              <p className="text-[11px] text-slate-500">البوابة</p>
              <p className="mt-0.5 font-mono text-lg font-bold text-[#0b1f3a] tabular-nums ltr text-right">
                {ticket.gate}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white px-3 py-2.5">
              <p className="text-[11px] text-slate-500">المقعد</p>
              <p className="mt-0.5 font-mono text-lg font-bold text-[#9d7424] tabular-nums ltr text-right">
                {ticket.seat}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white px-3 py-2.5">
              <p className="text-[11px] text-slate-500">الصعود</p>
              <p className="mt-0.5 font-mono text-base font-bold text-[#0b1f3a] tabular-nums ltr text-right">
                {ticket.boardingTime}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white px-3 py-2.5">
              <p className="text-[11px] text-slate-500">الإقلاع</p>
              <p className="mt-0.5 font-mono text-base font-bold text-[#0b1f3a] tabular-nums ltr text-right">
                {ticket.departureTime}
              </p>
            </div>
          </div>

          {/* Barcode + QR Section */}
          <div className="flex flex-col items-stretch justify-between gap-4 border-t border-dashed border-slate-300 pt-5 sm:flex-row sm:items-center">
            <div className="flex-1 space-y-1">
              <TicketBarcode value={`${ticket.ticketDigits}${ticket.pnr}`} />
              <div className="flex items-center justify-between font-mono text-[10px] font-semibold tracking-wider text-slate-600 ltr">
                <span>ETKT {ticket.ticketNumber}</span>
                <span>{ticket.terminal} · OK TO BOARD</span>
              </div>
            </div>

            <div className="flex shrink-0 items-center justify-center border-t border-dashed border-slate-300 pt-3 sm:border-t-0 sm:border-r sm:pr-5 sm:pt-0">
              <QRCodeSVG
                value={`IATA-PTFS|TKT:${ticket.ticketDigits}|PNR:${ticket.pnr}|PAX:${ticket.robloxUsername}|FLT:${ticket.flightNumber}|${ticket.origin}-${ticket.destination}|SEAT:${ticket.seat}|GATE:${ticket.gate}`}
                size={76}
                level="M"
                bgColor="#FFFFFF"
                fgColor="#0b1f3a"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-slate-500">
          التذكرة مصممة بدقة عالية ومناسبة لأخذ لقطة شاشة (Screenshot) أو الطباعة.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onCopy(ticket)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#0b1f3a] transition-colors hover:border-[#0b1f3a] cursor-pointer"
          >
            {copiedId === ticket.id ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                <span>تم النسخ</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>نسخ التفاصيل</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#0b1f3a] transition-colors hover:border-[#b88a32] cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            <span>طباعة التذكرة</span>
          </button>
          {onCancel && onRequestCancel && onAbortCancel && (
            confirmCancelId === ticket.id ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onCancel(ticket.id)}
                  className="rounded-lg bg-rose-700 px-3 py-2 text-xs font-bold text-white hover:bg-rose-800 cursor-pointer"
                >
                  تأكيد الإلغاء
                </button>
                <button
                  type="button"
                  onClick={onAbortCancel}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  تراجع
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onRequestCancel(ticket.id)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 transition-colors hover:border-rose-300 hover:bg-rose-100 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>إلغاء الحجز</span>
              </button>
            )
          )}
        </div>
      </div>
    </div>
  );
}

export default function ETicketPortal({
  airlines,
  tickets,
  isStaff,
  prefillFlight,
  onClearPrefill,
  onIssueTicket,
  onLookupTicket,
  onCancelTicket,
}: ETicketPortalProps) {
  const [mode, setMode] = useState<'issue' | 'lookup'>('issue');

  // Booking form state
  const [robloxUsername, setRobloxUsername] = useState('');
  const [airlineCode, setAirlineCode] = useState(airlines[0]?.iataCode ?? '');
  const [origin, setOrigin] = useState('IRFD');
  const [destination, setDestination] = useState('ITKO');
  const [travelClass, setTravelClass] = useState<TravelClass>('business');
  const [travelDate, setTravelDate] = useState(() =>
    new Date(Date.now() + 86400000).toISOString().slice(0, 10)
  );
  const [bookedFromFlight, setBookedFromFlight] = useState<Flight | null>(null);
  const [error, setError] = useState('');
  const [issuing, setIssuing] = useState(false);
  const [sessionTickets, setSessionTickets] = useState<ETicket[]>([]);
  const [selectedTicketPnr, setSelectedTicketPnr] = useState<string | null>(
    tickets[0]?.pnr ?? null
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Manage Booking / PNR Lookup state
  const [lookupQuery, setLookupQuery] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState('');
  const [hasSearched, setHasSearched] = useState(false);
  const [lookupResults, setLookupResults] = useState<ETicket[]>([]);
  const [lookupSelectedPnr, setLookupSelectedPnr] = useState<string | null>(null);
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [cancelMessage, setCancelMessage] = useState('');

  // Merge newly issued session tickets with authorized Firestore list (dedup by PNR)
  const displayTickets = useMemo(() => {
    const map = new Map<string, ETicket>();
    sessionTickets.forEach((t) => map.set(t.pnr, t));
    tickets.forEach((t) => map.set(t.pnr, t));
    return Array.from(map.values()).sort((a, b) => b.issuedAt - a.issuedAt);
  }, [sessionTickets, tickets]);

  useEffect(() => {
    if (airlines.length > 0 && !airlines.some((a) => a.iataCode === airlineCode)) {
      setAirlineCode(airlines[0].iataCode);
    }
  }, [airlines, airlineCode]);

  useEffect(() => {
    if (prefillFlight) {
      setMode('issue');
      setAirlineCode(prefillFlight.airlineCode);
      setOrigin(prefillFlight.origin);
      setDestination(prefillFlight.destination);
      setBookedFromFlight(prefillFlight);
      onClearPrefill();
    }
  }, [prefillFlight, onClearPrefill]);

  const activeTicket =
    displayTickets.find((t) => t.pnr === selectedTicketPnr) ?? displayTickets[0] ?? null;

  const activeLookupTicket =
    lookupResults.find((t) => t.pnr === lookupSelectedPnr) ??
    lookupResults[0] ??
    null;

  const handleIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (airlines.length === 0) {
      setError('لا توجد شركات طيران معتمدة حالياً لإصدار التذاكر.');
      return;
    }
    const cleanUser = robloxUsername.trim();
    if (cleanUser.length < 2) {
      setError('يرجى إدخال اسم حساب روبلوكس صحيح.');
      return;
    }
    if (origin === destination) {
      setError('يجب اختيار مطار وصول مختلف عن مطار الإقلاع.');
      return;
    }

    const airline = getAirline(airlineCode, airlines) ?? airlines[0];
    if (!airline) {
      setError('يرجى اختيار شركة طيران معتمدة.');
      return;
    }
    const tkt = generateIataTicketNumber(airline.accountingPrefix);
    const fromAirport = getPtfsAirport(origin);

    const matchesBooked =
      bookedFromFlight &&
      bookedFromFlight.airlineCode === airlineCode &&
      bookedFromFlight.origin === origin &&
      bookedFromFlight.destination === destination;

    const flightNumber = matchesBooked
      ? bookedFromFlight.flightNumber
      : `${airline.iataCode}${Math.floor(100 + Math.random() * 890)}`;
    const aircraft = matchesBooked
      ? bookedFromFlight.aircraft
      : AIRCRAFT_LIST[Math.floor(Math.random() * 6)];
    const gate = matchesBooked
      ? bookedFromFlight.gate
      : fromAirport.gates[Math.floor(Math.random() * fromAirport.gates.length)] ?? 'A1';

    const now = new Date();
    const dep = new Date(now.getTime() + 45 * 60000);
    const brd = new Date(now.getTime() + 20 * 60000);
    const fmt = (d: Date) =>
      `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

    const pnr = generatePnr();
    const newTicket: ETicket = {
      id: pnr,
      ticketNumber: tkt.formatted,
      ticketDigits: tkt.digits,
      pnr,
      robloxUsername: cleanUser,
      airlineCode: airline.iataCode,
      flightNumber,
      origin,
      destination,
      aircraft,
      travelClass,
      seat: generateSeat(travelClass),
      gate,
      boardingTime: fmt(brd),
      departureTime: matchesBooked ? bookedFromFlight.scheduledTime : fmt(dep),
      terminal: origin === 'IRFD' ? 'T1' : 'T2',
      travelDate,
      issuedAt: Date.now(),
    };

    setIssuing(true);
    setError('');
    try {
      await onIssueTicket(newTicket);
      setSessionTickets((prev) => [newTicket, ...prev.filter((x) => x.pnr !== pnr)]);
      setSelectedTicketPnr(newTicket.pnr);
      setRobloxUsername('');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'تعذّر حفظ التذكرة حالياً. يرجى المحاولة مرة أخرى.'
      );
    } finally {
      setIssuing(false);
    }
  };

  const handleLookupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = lookupQuery.trim();
    if (!raw) return;
    setCancelMessage('');
    setLookupError('');
    setConfirmCancelId(null);
    setLookupLoading(true);
    setHasSearched(true);
    setLookupSelectedPnr(null);

    try {
      const qLower = raw.toLowerCase();
      const map = new Map<string, ETicket>();

      // Match in authorized/session list first (staff can search by Roblox username too)
      displayTickets.forEach((t) => {
        if (
          t.pnr.toLowerCase() === qLower ||
          t.robloxUsername.toLowerCase().includes(qLower) ||
          t.ticketDigits === raw ||
          t.ticketNumber.toLowerCase() === qLower
        ) {
          map.set(t.pnr, t);
        }
      });

      // Always attempt exact cloud lookup by 6-char PNR
      const upper = raw.toUpperCase();
      if (/^[A-Z0-9]{6}$/.test(upper)) {
        const remote = await onLookupTicket(upper);
        if (remote) {
          map.set(remote.pnr, remote);
        }
      }

      const list = Array.from(map.values()).sort((a, b) => b.issuedAt - a.issuedAt);
      setLookupResults(list);
      setLookupSelectedPnr(list[0]?.pnr ?? null);
    } catch (err) {
      setLookupError(
        err instanceof Error ? err.message : 'تعذّر البحث عن التذكرة حالياً.'
      );
      setLookupResults([]);
    } finally {
      setLookupLoading(false);
    }
  };

  const handleConfirmCancel = async (ticketIdOrPnr: string) => {
    const target =
      displayTickets.find((t) => t.id === ticketIdOrPnr || t.pnr === ticketIdOrPnr) ??
      lookupResults.find((t) => t.id === ticketIdOrPnr || t.pnr === ticketIdOrPnr);
    const pnr = target?.pnr ?? ticketIdOrPnr;
    try {
      await onCancelTicket(pnr);
      setSessionTickets((prev) => prev.filter((t) => t.pnr !== pnr));
      setLookupResults((prev) => prev.filter((t) => t.pnr !== pnr));
      setConfirmCancelId(null);
      setCancelMessage('تم إلغاء الحجز وحذف التذكرة من النظام بنجاح.');
      window.setTimeout(() => setCancelMessage(''), 4000);
    } catch (err) {
      setLookupError(
        err instanceof Error ? err.message : 'تعذّر إلغاء الحجز حالياً.'
      );
    }
  };

  const handleCopyTicket = (t: ETicket) => {
    const text = `IATA PTFS E-TICKET | NO: ${t.ticketNumber} | PNR: ${t.pnr} | PAX: ${t.robloxUsername} | FLT: ${t.flightNumber} | ${t.origin}->${t.destination} | ${CLASS_META[t.travelClass].labelEn} | SEAT: ${t.seat} | GATE: ${t.gate}`;
    navigator.clipboard?.writeText(text);
    setCopiedId(t.id);
    window.setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <section className="space-y-6">
      {/* Header + Mode Switcher */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <p className="text-sm font-semibold text-[#9d7424]">
            إصدار واسترجاع التذاكر · IATA E-Ticket & Manage Booking
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-[#0b1f3a] sm:text-3xl [text-wrap:balance]">
            نظام التذاكر الإلكترونية
          </h1>
          <p className="max-w-2xl text-sm text-slate-600">
            أصدر تذكرة إلكترونية جديدة باسم حسابك في روبلوكس واحتفظ برمز الحجز (PNR) لاسترجاع تذكرتك في أي وقت ومن أي جهاز.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-[#f1f5f9] p-1 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setMode('issue')}
            className={`rounded-lg px-4 py-2 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
              mode === 'issue'
                ? 'bg-[#0b1f3a] text-white'
                : 'text-slate-600 hover:text-[#0b1f3a]'
            }`}
          >
            إصدار تذكرة جديدة
          </button>
          <button
            type="button"
            onClick={() => setMode('lookup')}
            className={`rounded-lg px-4 py-2 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
              mode === 'lookup'
                ? 'bg-[#0b1f3a] text-white'
                : 'text-slate-600 hover:text-[#0b1f3a]'
            }`}
          >
            استرجاع تذكرتي
          </button>
        </div>
      </div>

      {/* Mode 1: Issue New Ticket */}
      {mode === 'issue' ? (
        <>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
            {/* Booking Form */}
            <form
              onSubmit={handleIssue}
              className="clean-card rounded-2xl p-6 space-y-4 lg:col-span-5"
            >
              <h2 className="border-b border-slate-200 pb-3 text-lg font-bold text-[#0b1f3a]">
                بيانات حجز التذكرة
              </h2>

              <div>
                <label
                  htmlFor="etkt-roblox-user"
                  className="mb-1.5 block text-xs font-semibold text-[#0b1f3a]"
                >
                  اسم حساب روبلوكس (Roblox Username)
                </label>
                <input
                  id="etkt-roblox-user"
                  type="text"
                  required
                  maxLength={24}
                  value={robloxUsername}
                  onChange={(e) => setRobloxUsername(e.target.value)}
                  placeholder="مثال: CaptainAhmed_PTFS"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0b1f3a] placeholder:text-slate-400 focus:border-[#0b1f3a] focus:outline-none ltr text-right"
                />
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#0b1f3a]">
                    شركة الطيران
                  </label>
                  <select
                    value={airlineCode}
                    onChange={(e) => setAirlineCode(e.target.value)}
                    disabled={airlines.length === 0}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-[#0b1f3a] focus:border-[#0b1f3a] focus:outline-none disabled:bg-slate-100 disabled:text-slate-400"
                  >
                    {airlines.length === 0 ? (
                      <option value="">لا توجد شركات معتمدة بعد</option>
                    ) : (
                      airlines.map((al) => (
                        <option key={al.iataCode} value={al.iataCode}>
                          {al.iataCode} — {al.nameAr}
                        </option>
                      ))
                    )}
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#0b1f3a]">
                    تاريخ الرحلة
                  </label>
                  <input
                    type="date"
                    required
                    value={travelDate}
                    onChange={(e) => setTravelDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-mono text-sm text-[#0b1f3a] focus:border-[#0b1f3a] focus:outline-none ltr"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#0b1f3a]">
                    مطار الإقلاع (PTFS)
                  </label>
                  <select
                    value={origin}
                    onChange={(e) => setOrigin(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2.5 text-sm text-[#0b1f3a] focus:border-[#0b1f3a] focus:outline-none"
                  >
                    {PTFS_AIRPORTS.map((ap) => (
                      <option key={ap.icao} value={ap.icao}>
                        {ap.icao} — {ap.nameEn}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#0b1f3a]">
                    مطار الوصول (PTFS)
                  </label>
                  <select
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2.5 text-sm text-[#0b1f3a] focus:border-[#0b1f3a] focus:outline-none"
                  >
                    {PTFS_AIRPORTS.map((ap) => (
                      <option key={ap.icao} value={ap.icao}>
                        {ap.icao} — {ap.nameEn}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <span className="mb-1.5 block text-xs font-semibold text-[#0b1f3a]">
                  درجة السفر
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {(Object.keys(CLASS_META) as TravelClass[]).map((cls) => {
                    const active = travelClass === cls;
                    return (
                      <button
                        key={cls}
                        type="button"
                        onClick={() => setTravelClass(cls)}
                        className={`rounded-lg border px-2 py-2.5 text-center text-xs font-bold transition-colors cursor-pointer ${
                          active
                            ? 'border-[#0b1f3a] bg-[#0b1f3a] text-white'
                            : 'border-slate-300 bg-white text-slate-600 hover:border-[#0b1f3a]'
                        }`}
                      >
                        <span className="block">
                          {CLASS_META[cls].label.replace('درجة ', '').replace('الدرجة ', '')}
                        </span>
                        <span
                          className={`mt-0.5 block font-mono text-[10px] ${
                            active ? 'text-[#e6c276]' : 'text-slate-400'
                          }`}
                        >
                          RBD {CLASS_META[cls].rbd}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {error && (
                <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                  {error}
                </p>
              )}

              {airlines.length === 0 && (
                <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                  لا توجد شركات طيران معتمدة حالياً. يمكنك تسجيل شركة عبر تبويب «تسجيل شركة» وانتظار اعتمادها لبدء إصدار التذاكر.
                </p>
              )}

              <button
                type="submit"
                disabled={airlines.length === 0 || issuing}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#0b1f3a] px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-[#16345c] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
              >
                <Ticket className="h-4 w-4 text-[#e6c276]" aria-hidden="true" />
                <span>{issuing ? 'جاري إصدار وحفظ التذكرة...' : 'إصدار التذكرة الإلكترونية الرسمية'}</span>
              </button>
            </form>

            {/* Official Boarding Pass */}
            <div className="lg:col-span-7">
              {activeTicket ? (
                <BoardingPassView
                  ticket={activeTicket}
                  airlines={airlines}
                  copiedId={copiedId}
                  onCopy={handleCopyTicket}
                />
              ) : (
                <div className="clean-card flex min-h-[340px] flex-col items-center justify-center rounded-2xl p-8 text-center">
                  <Ticket className="mb-3 h-10 w-10 text-slate-300" aria-hidden="true" />
                  <p className="text-base font-bold text-[#0b1f3a]">
                    لا توجد تذاكر مصدرة حالياً
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    أدخل اسم حسابك في روبلوكس وأصدر أول تذكرة إلكترونية رسمية.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Saved Tickets List */}
          {displayTickets.length > 0 && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-[#0b1f3a]">
                {isStaff ? `التذاكر المسجّلة (${displayTickets.length})` : `تذاكرك في هذه الجلسة (${displayTickets.length})`}
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {displayTickets.map((t) => {
                  const isSelected = activeTicket?.pnr === t.pnr;
                  return (
                    <div
                      key={t.pnr}
                      onClick={() => setSelectedTicketPnr(t.pnr)}
                      className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border bg-white p-4 transition-all ${
                        isSelected
                          ? 'border-[#0b1f3a] shadow-md ring-1 ring-[#0b1f3a]/10'
                          : 'border-slate-200 hover:border-slate-400'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-[#0b1f3a] ltr">
                            {t.origin} → {t.destination}
                          </span>
                          <span className="font-mono text-xs font-semibold text-[#9d7424] ltr">
                            {t.pnr}
                          </span>
                        </div>
                        <p className="mt-1 truncate font-mono text-xs text-slate-700 ltr text-right">
                          {t.robloxUsername}
                        </p>
                        <p className="mt-0.5 font-mono text-[11px] text-slate-500 tabular-nums ltr text-right">
                          {t.ticketNumber}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleConfirmCancel(t.pnr);
                        }}
                        aria-label={`حذف التذكرة ${t.ticketNumber}`}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-slate-400 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      ) : (
        /* Mode 2: Manage Booking / PNR Lookup */
        <div className="space-y-6">
          <form
            onSubmit={handleLookupSubmit}
            className="clean-card rounded-2xl p-6 space-y-4"
          >
            <div>
              <h2 className="text-lg font-bold text-[#0b1f3a]">
                استرجاع تذكرتي (Manage Booking / PNR)
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {isStaff
                  ? 'أدخل رمز الحجز (PNR) المكون من 6 أحرف، أو ابحث باسم حساب روبلوكس للوصول لتذاكر شركتك.'
                  : 'أدخل رمز الحجز (PNR) المكون من 6 أحرف أو أرقام لعرض بطاقة الصعود وطباعتها أو إلغاء الحجز.'}
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  required
                  value={lookupQuery}
                  onChange={(e) => setLookupQuery(e.target.value)}
                  placeholder={
                    isStaff
                      ? 'رمز PNR مثل QR7M2K أو اسم حساب روبلوكس'
                      : 'أدخل رمز الحجز PNR (مثال: QR7M2K)'
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pr-10 pl-4 text-sm text-[#0b1f3a] placeholder:text-slate-400 focus:border-[#0b1f3a] focus:outline-none ltr text-right"
                />
              </div>
              <button
                type="submit"
                disabled={lookupLoading}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0b1f3a] px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#16345c] disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                <Search className="h-4 w-4 text-[#e6c276]" aria-hidden="true" />
                <span>{lookupLoading ? 'جاري البحث...' : 'بحث عن التذكرة'}</span>
              </button>
            </div>

            {lookupError && (
              <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                {lookupError}
              </p>
            )}

            {cancelMessage && (
              <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">
                {cancelMessage}
              </p>
            )}
          </form>

          {hasSearched && !lookupLoading && (
            lookupResults.length === 0 ? (
              <div className="clean-card rounded-2xl px-6 py-14 text-center space-y-2">
                <Ticket className="mx-auto h-9 w-9 text-slate-300" aria-hidden="true" />
                <p className="text-base font-bold text-[#0b1f3a]">
                  لم يتم العثور على تذكرة مطابقة
                </p>
                <p className="text-xs text-slate-500">
                  {isStaff
                    ? 'تحقق من كتابة رمز الحجز (PNR) أو اسم حساب روبلوكس بشكل صحيح ثم أعد المحاولة.'
                    : 'تأكد من كتابة رمز الحجز (PNR) المكون من 6 أحرف أو أرقام بشكل صحيح ثم أعد المحاولة.'}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
                <div className="space-y-3 lg:col-span-4">
                  <p className="text-xs font-bold text-[#0b1f3a]">
                    نتائج البحث ({lookupResults.length})
                  </p>
                  {lookupResults.map((t) => {
                    const selected = activeLookupTicket?.pnr === t.pnr;
                    return (
                      <button
                        key={t.pnr}
                        type="button"
                        onClick={() => {
                          setLookupSelectedPnr(t.pnr);
                          setConfirmCancelId(null);
                        }}
                        className={`w-full rounded-xl border bg-white p-4 text-right transition-all cursor-pointer ${
                          selected
                            ? 'border-[#0b1f3a] shadow-sm ring-1 ring-[#0b1f3a]/10'
                            : 'border-slate-200 hover:border-slate-400'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-bold text-[#0b1f3a] ltr">
                            {t.origin} → {t.destination}
                          </span>
                          <span className="font-mono text-xs font-bold text-[#9d7424] ltr">
                            {t.pnr}
                          </span>
                        </div>
                        <p className="mt-1 font-mono text-xs font-semibold text-slate-700 ltr text-right">
                          {t.robloxUsername}
                        </p>
                        <p className="mt-0.5 font-mono text-[11px] text-slate-500 ltr text-right">
                          {t.flightNumber} · {t.travelDate}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {activeLookupTicket && (
                  <div className="lg:col-span-8">
                    <BoardingPassView
                      ticket={activeLookupTicket}
                      airlines={airlines}
                      copiedId={copiedId}
                      onCopy={handleCopyTicket}
                      onCancel={(id) => void handleConfirmCancel(id)}
                      confirmCancelId={confirmCancelId}
                      onRequestCancel={setConfirmCancelId}
                      onAbortCancel={() => setConfirmCancelId(null)}
                    />
                  </div>
                )}
              </div>
            )
          )}
        </div>
      )}
    </section>
  );
}
