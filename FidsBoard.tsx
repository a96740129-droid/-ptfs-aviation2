import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Clock,
  Lock,
  Megaphone,
  Pencil,
  Plane,
  Search,
  ShieldCheck,
  Ticket,
  Trash2,
  X,
} from 'lucide-react';
import {
  AIRCRAFT_LIST,
  PTFS_AIRPORTS,
  STATUS_META,
  getAirline,
  getPtfsAirport,
} from '../data/iataPtfsData';
import { Airline, AuthSession, Flight, FlightStatus, NotamAlert } from '../types';

interface FidsBoardProps {
  airlines: Airline[];
  flights: Flight[];
  ticketsCount: number;
  notamAlert: NotamAlert;
  authSession: AuthSession;
  onAddFlight: (flight: Omit<Flight, 'id' | 'createdAt'>) => void;
  onEditFlight: (
    id: string,
    patch: Partial<Pick<Flight, 'flightNumber' | 'origin' | 'destination' | 'aircraft' | 'gate' | 'scheduledTime' | 'status'>>
  ) => void;
  onUpdateStatus: (id: string, status: FlightStatus) => void;
  onDeleteFlight: (id: string) => void;
  onBookFlight: (flight: Flight) => void;
  isAddModalOpen: boolean;
  onCloseAddModal: () => void;
  initialAirlineFilter?: string;
}

const HERO_IMAGE = '/src/assets/images/hero_light_airport_1798128987319.jpg';

function useUtcClock(): string {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);
  const hh = String(now.getUTCHours()).padStart(2, '0');
  const mm = String(now.getUTCMinutes()).padStart(2, '0');
  const ss = String(now.getUTCSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss} UTC`;
}

export default function FidsBoard({
  airlines,
  flights,
  ticketsCount,
  notamAlert,
  authSession,
  onAddFlight,
  onEditFlight,
  onUpdateStatus,
  onDeleteFlight,
  onBookFlight,
  isAddModalOpen,
  onCloseAddModal,
  initialAirlineFilter = 'all',
}: FidsBoardProps) {
  const utcClock = useUtcClock();
  const [airlineFilter, setAirlineFilter] = useState(initialAirlineFilter);
  const [statusFilter, setStatusFilter] = useState<'all' | FlightStatus>('all');
  const [query, setQuery] = useState('');
  const [editingFlight, setEditingFlight] = useState<Flight | null>(null);

  const isAuthenticated = authSession.role !== 'none';
  const managedAirline =
    authSession.role === 'airline'
      ? getAirline(authSession.airlineCode, airlines)
      : undefined;

  const canManageFlight = (flight: Flight): boolean =>
    authSession.role === 'admin' ||
    (authSession.role === 'airline' && flight.airlineCode === authSession.airlineCode);

  useEffect(() => {
    setAirlineFilter(initialAirlineFilter);
  }, [initialAirlineFilter]);

  // Add / Edit flight modal form state
  const [airlineCode, setAirlineCode] = useState(
    authSession.role === 'airline'
      ? authSession.airlineCode
      : airlines[0]?.iataCode ?? 'QR'
  );
  const [flightDigits, setFlightDigits] = useState('208');
  const [origin, setOrigin] = useState('IRFD');
  const [destination, setDestination] = useState('IZOL');
  const [aircraft, setAircraft] = useState(AIRCRAFT_LIST[0]);
  const [gate, setGate] = useState('A2');
  const [scheduledTime, setScheduledTime] = useState('18:30');
  const [status, setStatus] = useState<FlightStatus>('ontime');
  const [formError, setFormError] = useState('');

  const openEditModal = (flight: Flight) => {
    setEditingFlight(flight);
    setAirlineCode(flight.airlineCode);
    setFlightDigits(flight.flightNumber.replace(/^[A-Z0-9]{2}/, '') || '100');
    setOrigin(flight.origin);
    setDestination(flight.destination);
    setAircraft(flight.aircraft);
    setGate(flight.gate);
    setScheduledTime(flight.scheduledTime);
    setStatus(flight.status);
    setFormError('');
  };

  const closeFlightModal = () => {
    setEditingFlight(null);
    setFormError('');
    onCloseAddModal();
  };

  useEffect(() => {
    if (authSession.role === 'airline') {
      setAirlineCode(authSession.airlineCode);
    } else if (!airlines.some((a) => a.iataCode === airlineCode)) {
      setAirlineCode(airlines[0]?.iataCode ?? 'QR');
    }
  }, [authSession, airlines, airlineCode]);

  const availableGates = useMemo(() => getPtfsAirport(origin).gates, [origin]);

  useEffect(() => {
    if (!availableGates.includes(gate)) {
      setGate(availableGates[0] ?? 'A1');
    }
  }, [availableGates, gate]);

  const filteredFlights = useMemo(() => {
    const q = query.trim().toLowerCase();
    return flights.filter((f) => {
      if (airlineFilter !== 'all' && f.airlineCode !== airlineFilter) return false;
      if (statusFilter !== 'all' && f.status !== statusFilter) return false;
      if (!q) return true;
      const al = getAirline(f.airlineCode, airlines);
      const from = getPtfsAirport(f.origin);
      const to = getPtfsAirport(f.destination);
      return (
        f.flightNumber.toLowerCase().includes(q) ||
        f.airlineCode.toLowerCase().includes(q) ||
        f.origin.toLowerCase().includes(q) ||
        f.destination.toLowerCase().includes(q) ||
        f.aircraft.toLowerCase().includes(q) ||
        f.gate.toLowerCase().includes(q) ||
        (al?.nameAr ?? '').includes(q) ||
        (al?.nameEn ?? '').toLowerCase().includes(q) ||
        from.nameEn.toLowerCase().includes(q) ||
        to.nameEn.toLowerCase().includes(q)
      );
    });
  }, [flights, airlineFilter, statusFilter, query, airlines]);

  const activeFlightsCount = useMemo(
    () => flights.filter((f) => f.status !== 'departed').length,
    [flights]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const digits = flightDigits.replace(/\D/g, '').slice(0, 4);
    if (!digits) {
      setFormError('يرجى إدخال رقم الرحلة (أرقام فقط، مثل 104).');
      return;
    }
    if (origin === destination) {
      setFormError('يجب اختيار مطار وصول مختلف عن مطار الإقلاع.');
      return;
    }
    if (editingFlight) {
      onEditFlight(editingFlight.id, {
        flightNumber: `${editingFlight.airlineCode}${digits}`,
        origin,
        destination,
        aircraft,
        gate: gate.trim().toUpperCase() || 'A1',
        scheduledTime: scheduledTime || '12:00',
        status,
      });
      setEditingFlight(null);
      setFormError('');
      return;
    }

    const effectiveAirline =
      authSession.role === 'airline' ? authSession.airlineCode : airlineCode;
    if (!effectiveAirline || !airlines.some((a) => a.iataCode === effectiveAirline)) {
      setFormError('لا توجد شركات طيران معتمدة حالياً. يرجى اعتماد شركة أولاً.');
      return;
    }
    onAddFlight({
      flightNumber: `${effectiveAirline}${digits}`,
      airlineCode: effectiveAirline,
      origin,
      destination,
      aircraft,
      gate: gate.trim().toUpperCase() || 'A1',
      scheduledTime: scheduledTime || '12:00',
      status,
    });
    setFormError('');
    setFlightDigits(String(Math.floor(100 + Math.random() * 890)));
    onCloseAddModal();
  };

  return (
    <section className="space-y-6">
      {/* Prestigious Daylight Terminal Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-[#163156]/15 bg-[#0b1f3a] shadow-sm">
        <img
          src={HERO_IMAGE}
          alt="صالة مطار دولية حديثة بإضاءة نهارية طبيعية"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-45"
        />
        <div className="absolute inset-0 bg-gradient-to-l from-[#0b1f3a]/95 via-[#0b1f3a]/82 to-[#0b1f3a]/40" />

        <div className="relative z-10 flex flex-col gap-6 p-6 sm:p-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl space-y-2.5">
            <p className="text-sm font-medium text-[#e6c276]">
              الاتحاد الدولي للنقل الجوي الافتراضي · Global PTFS FIDS
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-4xl [text-wrap:balance]">
              لوحة رحلات PTFS الموحدة
            </h1>
            <p className="text-sm leading-relaxed text-slate-200 sm:text-base">
              جدول مركزي يجمع رحلات شركات PTFS الافتراضية المعتمدة فقط بين مطارات خريطة اللعبة (IRFD, IZOL, IPPH, ITKO, ILAR, ISKP, IMLR, IBTH, IGAR, IJAF, ILKL) مع إمكانية التصفية والإصدار المباشر للتذاكر.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 lg:flex-col lg:items-end">
            <div className="flex items-center gap-2 rounded-lg border border-white/20 bg-[#071426]/70 px-3.5 py-2 backdrop-blur-md">
              <Clock className="h-4 w-4 text-[#e6c276]" aria-hidden="true" />
              <span className="font-mono text-sm font-semibold text-white tabular-nums ltr">
                {utcClock}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Live Network Stats (3 auto-updating cards) */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        <div className="clean-card flex items-center justify-between rounded-xl px-5 py-4">
          <div>
            <p className="text-xs font-semibold text-slate-500">إجمالي الشركات المعتمدة</p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#0b1f3a] tabular-nums">
              {airlines.length}
            </p>
          </div>
          <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#c99a3e]/40 bg-[#fdf8ec] text-[#9d7424]">
            <Building2 className="h-5 w-5" aria-hidden="true" />
          </span>
        </div>

        <div className="clean-card flex items-center justify-between rounded-xl px-5 py-4">
          <div>
            <p className="text-xs font-semibold text-slate-500">الرحلات النشطة حالياً</p>
            <div className="mt-1 flex items-baseline gap-2">
              <p className="font-mono text-2xl font-bold text-[#0b1f3a] tabular-nums">
                {activeFlightsCount}
              </p>
              {flights.length > activeFlightsCount && (
                <span className="text-[11px] font-medium text-slate-400">
                  من {flights.length}
                </span>
              )}
            </div>
          </div>
          <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#0b1f3a]/15 bg-[#eef3f9] text-[#0b1f3a]">
            <Plane className="h-5 w-5" aria-hidden="true" />
          </span>
        </div>

        <div className="clean-card flex items-center justify-between rounded-xl px-5 py-4">
          <div>
            <p className="text-xs font-semibold text-slate-500">إجمالي التذاكر المصدرة</p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#0b1f3a] tabular-nums">
              {ticketsCount}
            </p>
          </div>
          <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#c99a3e]/40 bg-[#fdf8ec] text-[#9d7424]">
            <Ticket className="h-5 w-5" aria-hidden="true" />
          </span>
        </div>
      </div>

      {/* Prominent IATA Alerts / NOTAM Banner (auto-hidden when inactive) */}
      {notamAlert.active && notamAlert.message.trim() && (
        <div
          role="alert"
          className={`flex items-start gap-3 rounded-xl border px-5 py-3.5 shadow-sm ${
            notamAlert.severity === 'urgent'
              ? 'border-rose-900/20 bg-rose-700 text-white'
              : 'border-[#c99a3e]/60 bg-[#0b1f3a] text-white'
          }`}
        >
          {notamAlert.severity === 'urgent' ? (
            <AlertTriangle
              className="mt-0.5 h-5 w-5 shrink-0 text-amber-200"
              aria-hidden="true"
            />
          ) : (
            <Megaphone
              className="mt-0.5 h-5 w-5 shrink-0 text-[#e6c276]"
              aria-hidden="true"
            />
          )}
          <div className="min-w-0 flex-1 space-y-0.5">
            <p
              className={`text-[11px] font-bold tracking-wide ${
                notamAlert.severity === 'urgent' ? 'text-rose-100' : 'text-[#e6c276]'
              }`}
            >
              {notamAlert.severity === 'urgent'
                ? 'تحذير عاجل · URGENT NOTAM'
                : 'تنبيه رسمي · IATA NOTAM'}
            </p>
            <p className="text-sm font-semibold leading-relaxed text-white">
              {notamAlert.message}
            </p>
          </div>
        </div>
      )}

      {/* Role Status Strip (visible only to authenticated Airline Managers or General Manager) */}
      {authSession.role === 'airline' && managedAirline && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#c99a3e]/45 bg-[#fdf8ec] px-4 py-3">
          <div className="flex items-center gap-2.5 text-xs sm:text-sm text-[#0b1f3a]">
            <ShieldCheck className="h-4.5 w-4.5 shrink-0 text-[#b88a32]" aria-hidden="true" />
            <span>
              مسجّل الدخول بصفتك{' '}
              <strong className="font-bold">مدير شركة {managedAirline.nameAr} ({managedAirline.iataCode})</strong>
              <span className="hidden sm:inline text-slate-600">
                {' '}— يمكنك تعديل وحذف رحلات شركتك فقط، وبقية الرحلات للعرض فقط.
              </span>
            </span>
          </div>
          <button
            type="button"
            onClick={() =>
              setAirlineFilter((prev) =>
                prev === managedAirline.iataCode ? 'all' : managedAirline.iataCode
              )
            }
            className="rounded-lg border border-[#0b1f3a]/20 bg-white px-3 py-1.5 text-xs font-bold text-[#0b1f3a] hover:border-[#0b1f3a] cursor-pointer whitespace-nowrap"
          >
            {airlineFilter === managedAirline.iataCode
              ? 'عرض جميع الشركات'
              : 'عرض رحلات شركتي فقط'}
          </button>
        </div>
      )}

      {/* Filters Toolbar */}
      <div className="clean-card flex flex-col gap-3 rounded-xl p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="تصفية حسب شركة الطيران"
            value={airlineFilter}
            onChange={(e) => setAirlineFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-[#0b1f3a] focus:border-[#0b1f3a] focus:outline-none"
          >
            <option value="all">جميع شركات الطيران ({airlines.length})</option>
            {airlines.map((al) => (
              <option key={al.iataCode} value={al.iataCode}>
                {al.iataCode} — {al.nameAr}
              </option>
            ))}
          </select>

          <select
            aria-label="تصفية حسب حالة الرحلة"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | FlightStatus)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-[#0b1f3a] focus:border-[#0b1f3a] focus:outline-none"
          >
            <option value="all">جميع الحالات</option>
            <option value="ontime">في الموعد</option>
            <option value="boarding">صعود الركاب</option>
            <option value="departed">أقلعت</option>
            <option value="delayed">متأخرة</option>
          </select>

          {airlineFilter !== 'all' && (
            <button
              type="button"
              onClick={() => setAirlineFilter('all')}
              className="px-2 text-xs font-semibold text-[#9d7424] hover:text-[#0b1f3a] cursor-pointer"
            >
              إلغاء التصفية
            </button>
          )}
        </div>

        <div className="relative w-full lg:w-72">
          <Search
            className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث برقم الرحلة أو المطار أو الطائرة..."
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-9 pl-3 text-sm text-[#0b1f3a] placeholder:text-slate-400 focus:border-[#0b1f3a] focus:outline-none"
          />
        </div>
      </div>

      {/* Desktop Clean White Table */}
      <div className="clean-card hidden overflow-hidden rounded-2xl md:block">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-right">
            <thead>
              <tr className="border-b border-slate-200 bg-[#f8fafc] text-xs font-bold text-[#0b1f3a]">
                <th className="px-4 py-3.5 whitespace-nowrap">رقم الرحلة</th>
                <th className="px-4 py-3.5 whitespace-nowrap">الشركة المشغلة</th>
                <th className="px-4 py-3.5 whitespace-nowrap">مطار الإقلاع</th>
                <th className="px-4 py-3.5 whitespace-nowrap">مطار الوصول</th>
                <th className="px-4 py-3.5 whitespace-nowrap">نوع الطائرة</th>
                <th className="px-4 py-3.5 whitespace-nowrap text-center">البوابة</th>
                <th className="px-4 py-3.5 whitespace-nowrap">حالة الرحلة</th>
                <th className="px-4 py-3.5 whitespace-nowrap text-center">إجراء</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredFlights.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-16 text-center">
                    <Plane className="mx-auto mb-3 h-9 w-9 text-slate-300" aria-hidden="true" />
                    <p className="text-base font-bold text-[#0b1f3a]">
                      {flights.length === 0
                        ? 'لا توجد رحلات مجدولة حاليًا'
                        : 'لا توجد رحلات مطابقة للبحث الحالي'}
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      {flights.length === 0
                        ? 'بمجرد اعتماد شركات الطيران وإضافة رحلاتها من بوابة الإدارة أو تشغيل الشركات ستظهر هنا مباشرة.'
                        : 'غيّر تصفية شركة الطيران أو كلمات البحث لعرض الرحلات المتاحة.'}
                    </p>
                  </td>
                </tr>
              ) : (
                filteredFlights.map((flight) => {
                  const al = getAirline(flight.airlineCode, airlines);
                  const from = getPtfsAirport(flight.origin);
                  const to = getPtfsAirport(flight.destination);
                  const meta = STATUS_META[flight.status];
                  return (
                    <tr
                      key={flight.id}
                      className="transition-colors hover:bg-[#f6f8fb]"
                    >
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className="font-mono text-sm font-bold text-[#0b1f3a] tabular-nums ltr">
                          {flight.flightNumber}
                        </span>
                        <span className="block font-mono text-[11px] text-slate-500 tabular-nums ltr text-right">
                          {flight.scheduledTime}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-7 w-9 shrink-0 items-center justify-center rounded border border-[#c99a3e]/40 bg-[#f8f1e1] font-mono text-xs font-bold text-[#8a651d] ltr">
                            {flight.airlineCode}
                          </span>
                          <div>
                            <p className="font-semibold text-[#0b1f3a]">
                              {al?.nameAr ?? flight.airlineCode}
                            </p>
                            <p className="font-mono text-[11px] text-slate-500 ltr text-right">
                              {al?.nameEn ?? ''}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <p className="font-mono text-sm font-bold text-[#0b1f3a] ltr text-right">
                          {from.icao}
                        </p>
                        <p className="text-xs text-slate-500">{from.nameEn}</p>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <p className="font-mono text-sm font-bold text-[#0b1f3a] ltr text-right">
                          {to.icao}
                        </p>
                        <p className="text-xs text-slate-500">{to.nameEn}</p>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-slate-700 whitespace-nowrap ltr text-right">
                        {flight.aircraft}
                      </td>
                      <td className="px-4 py-3.5 text-center whitespace-nowrap">
                        <span className="inline-block min-w-[2.5rem] rounded-md border border-slate-200 bg-[#f8fafc] px-2 py-0.5 font-mono text-xs font-bold text-[#0b1f3a] tabular-nums ltr">
                          {flight.gate}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        {canManageFlight(flight) ? (
                          <select
                            aria-label={`حالة الرحلة ${flight.flightNumber}`}
                            value={flight.status}
                            onChange={(e) =>
                              onUpdateStatus(flight.id, e.target.value as FlightStatus)
                            }
                            className={`rounded-md border px-2.5 py-1 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-[#0b1f3a]/25 cursor-pointer ${meta.bgClass} ${meta.borderClass} ${meta.textClass}`}
                          >
                            <option value="ontime" className="bg-white text-emerald-800">
                              في الموعد
                            </option>
                            <option value="boarding" className="bg-white text-amber-800">
                              صعود الركاب
                            </option>
                            <option value="departed" className="bg-white text-[#0b1f3a]">
                              أقلعت
                            </option>
                            <option value="delayed" className="bg-white text-rose-800">
                              متأخرة
                            </option>
                          </select>
                        ) : (
                          <span
                            className={`inline-block rounded-md border px-2.5 py-1 text-xs font-bold ${meta.bgClass} ${meta.borderClass} ${meta.textClass}`}
                          >
                            {meta.label}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onBookFlight(flight)}
                            className="inline-flex items-center gap-1 rounded-md border border-[#0b1f3a] bg-[#0b1f3a] px-2.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#16345c] cursor-pointer"
                          >
                            <Ticket className="h-3.5 w-3.5 text-[#e6c276]" aria-hidden="true" />
                            <span>احجز</span>
                          </button>
                          {canManageFlight(flight) && (
                            <>
                              <button
                                type="button"
                                onClick={() => openEditModal(flight)}
                                aria-label={`تعديل الرحلة ${flight.flightNumber}`}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-[#e8eef6] hover:text-[#0b1f3a] cursor-pointer"
                              >
                                <Pencil className="h-4 w-4" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteFlight(flight.id)}
                                aria-label={`حذف الرحلة ${flight.flightNumber}`}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                              >
                                <Trash2 className="h-4 w-4" aria-hidden="true" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Clean Cards */}
      <div className="space-y-3 md:hidden">
        {filteredFlights.length === 0 ? (
          <div className="clean-card rounded-xl px-5 py-14 text-center">
            <Plane className="mx-auto mb-3 h-9 w-9 text-slate-300" aria-hidden="true" />
            <p className="text-sm font-bold text-[#0b1f3a]">
              {flights.length === 0
                ? 'لا توجد رحلات مجدولة حاليًا'
                : 'لا توجد رحلات مطابقة للبحث الحالي'}
            </p>
            {flights.length === 0 && (
              <p className="mt-1 text-xs text-slate-500">
                ستظهر الرحلات هنا فور اعتماد الشركات وجدولة رحلاتها.
              </p>
            )}
          </div>
        ) : (
          filteredFlights.map((flight) => {
            const al = getAirline(flight.airlineCode, airlines);
            const from = getPtfsAirport(flight.origin);
            const to = getPtfsAirport(flight.destination);
            const meta = STATUS_META[flight.status];
            return (
              <div
                key={flight.id}
                className="clean-card rounded-xl p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="flex h-8 w-10 shrink-0 items-center justify-center rounded border border-[#c99a3e]/40 bg-[#f8f1e1] font-mono text-xs font-bold text-[#8a651d] ltr">
                      {flight.airlineCode}
                    </span>
                    <div className="min-w-0">
                      <p className="font-mono text-sm font-bold text-[#0b1f3a] ltr text-right">
                        {flight.flightNumber}{' '}
                        <span className="font-sans text-xs font-normal text-slate-500">
                          · {al?.nameAr ?? flight.airlineCode}
                        </span>
                      </p>
                      <p className="font-mono text-[11px] text-slate-500 ltr text-right">
                        {flight.aircraft} · {flight.scheduledTime}
                      </p>
                    </div>
                  </div>
                  <span className="rounded border border-slate-200 bg-[#f8fafc] px-2 py-0.5 font-mono text-xs font-bold text-[#0b1f3a] ltr shrink-0">
                    {flight.gate}
                  </span>
                </div>

                {/* Route display */}
                <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-[#f8fafc] px-3.5 py-2.5">
                  <div>
                    <p className="font-mono text-lg font-bold text-[#0b1f3a] ltr">{from.icao}</p>
                    <p className="text-[11px] text-slate-500">{from.nameEn}</p>
                  </div>
                  <div className="flex flex-1 flex-col items-center px-2">
                    <Plane className="h-4 w-4 text-[#b88a32] rotate-[-135deg]" aria-hidden="true" />
                    <div className="mt-1 h-px w-full bg-slate-300" />
                  </div>
                  <div className="text-left">
                    <p className="font-mono text-lg font-bold text-[#0b1f3a] ltr">{to.icao}</p>
                    <p className="text-[11px] text-slate-500">{to.nameEn}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2">
                  {canManageFlight(flight) ? (
                    <select
                      aria-label={`حالة الرحلة ${flight.flightNumber}`}
                      value={flight.status}
                      onChange={(e) =>
                        onUpdateStatus(flight.id, e.target.value as FlightStatus)
                      }
                      className={`rounded-md border px-2.5 py-1.5 text-xs font-bold focus:outline-none ${meta.bgClass} ${meta.borderClass} ${meta.textClass}`}
                    >
                      <option value="ontime" className="bg-white text-emerald-800">في الموعد</option>
                      <option value="boarding" className="bg-white text-amber-800">صعود الركاب</option>
                      <option value="departed" className="bg-white text-[#0b1f3a]">أقلعت</option>
                      <option value="delayed" className="bg-white text-rose-800">متأخرة</option>
                    </select>
                  ) : (
                    <span
                      className={`inline-block rounded-md border px-2.5 py-1.5 text-xs font-bold ${meta.bgClass} ${meta.borderClass} ${meta.textClass}`}
                    >
                      {meta.label}
                    </span>
                  )}

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onBookFlight(flight)}
                      className="inline-flex items-center gap-1 rounded-md bg-[#0b1f3a] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                    >
                      <Ticket className="h-3.5 w-3.5 text-[#e6c276]" aria-hidden="true" />
                      <span>إصدار تذكرة</span>
                    </button>
                    {canManageFlight(flight) && (
                      <>
                        <button
                          type="button"
                          onClick={() => openEditModal(flight)}
                          aria-label={`تعديل الرحلة ${flight.flightNumber}`}
                          className="flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-[#e8eef6] hover:text-[#0b1f3a] cursor-pointer"
                        >
                          <Pencil className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteFlight(flight.id)}
                          aria-label={`حذف الرحلة ${flight.flightNumber}`}
                          className="flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Add / Edit Flight Modal (accessible to General Manager or Airline Manager) */}
      {isAuthenticated && (isAddModalOpen || editingFlight) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0b1f3a]/50 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-ptfs-flight-title"
          onClick={closeFlightModal}
        >
          <div
            className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-5 flex items-center justify-between border-b border-slate-200 pb-4">
              <div>
                <h2 id="add-ptfs-flight-title" className="text-lg font-bold text-[#0b1f3a]">
                  {editingFlight
                    ? `تعديل الرحلة ${editingFlight.flightNumber}`
                    : authSession.role === 'airline' && managedAirline
                    ? `إضافة رحلة جديدة — ${managedAirline.nameAr}`
                    : 'إضافة رحلة جديدة إلى لوحة PTFS'}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {editingFlight
                    ? 'عدّل البوابة أو موعد الإقلاع أو المسار أو الطائرة وسيُحدّث الجدول للجميع فوراً.'
                    : authSession.role === 'airline'
                    ? 'تم تحديد شركتك تلقائياً ولا يمكن إضافة رحلة باسم شركة أخرى.'
                    : 'اختر الشركة المشغلة ومطاري الإقلاع والوصول في اللعبة.'}
                </p>
              </div>
              <button
                type="button"
                onClick={closeFlightModal}
                aria-label="إغلاق"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-[#0b1f3a] cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {airlines.length === 0 ? (
              <div className="space-y-4 py-6 text-center">
                <p className="text-sm font-bold text-[#0b1f3a]">
                  لا توجد شركات طيران معتمدة حالياً
                </p>
                <p className="text-xs text-slate-500">
                  يرجى قبول طلب انضمام أو تسجيل شركة طيران مباشرة من تبويب «الاعتماد» أولاً قبل جدولة الرحلات.
                </p>
                <button
                  type="button"
                  onClick={onCloseAddModal}
                  className="rounded-lg bg-[#0b1f3a] px-5 py-2 text-xs font-bold text-white cursor-pointer"
                >
                  حسناً
                </button>
              </div>
            ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#0b1f3a]">
                    الشركة المشغلة (IATA)
                  </label>
                  {editingFlight ? (
                    <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-100 px-3 py-2.5 text-sm font-bold text-[#0b1f3a]">
                      <span className="truncate">
                        {editingFlight.airlineCode} — {getAirline(editingFlight.airlineCode, airlines)?.nameAr ?? editingFlight.airlineCode}
                      </span>
                      <Lock className="h-3.5 w-3.5 shrink-0 text-slate-500" aria-hidden="true" />
                    </div>
                  ) : authSession.role === 'airline' && managedAirline ? (
                    <div className="flex items-center justify-between rounded-lg border border-[#c99a3e]/50 bg-[#fdf8ec] px-3 py-2.5 text-sm font-bold text-[#0b1f3a]">
                      <span className="truncate">
                        {managedAirline.iataCode} — {managedAirline.nameAr}
                      </span>
                      <Lock
                        className="h-3.5 w-3.5 shrink-0 text-[#9d7424]"
                        aria-label="مقفول على شركتك"
                      />
                    </div>
                  ) : (
                    <select
                      value={airlineCode}
                      onChange={(e) => setAirlineCode(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-[#0b1f3a] focus:border-[#0b1f3a] focus:outline-none"
                    >
                      {airlines.map((al) => (
                        <option key={al.iataCode} value={al.iataCode}>
                          {al.iataCode} — {al.nameAr}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#0b1f3a]">
                    رقم الرحلة
                  </label>
                  <div className="flex overflow-hidden rounded-lg border border-slate-300 bg-white">
                    <span className="flex items-center border-l border-slate-200 bg-[#f8f1e1] px-3 font-mono text-sm font-bold text-[#8a651d] ltr">
                      {airlineCode}
                    </span>
                    <input
                      type="text"
                      required
                      maxLength={4}
                      value={flightDigits}
                      onChange={(e) => setFlightDigits(e.target.value.replace(/\D/g, ''))}
                      placeholder="104"
                      className="w-full px-3 py-2.5 font-mono text-sm text-[#0b1f3a] focus:outline-none ltr text-right"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#0b1f3a]">
                    مطار الإقلاع
                  </label>
                  <select
                    value={origin}
                    onChange={(e) => setOrigin(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-[#0b1f3a] focus:border-[#0b1f3a] focus:outline-none"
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
                    مطار الوصول
                  </label>
                  <select
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-[#0b1f3a] focus:border-[#0b1f3a] focus:outline-none"
                  >
                    {PTFS_AIRPORTS.map((ap) => (
                      <option key={ap.icao} value={ap.icao}>
                        {ap.icao} — {ap.nameEn}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#0b1f3a]">
                    نوع الطائرة
                  </label>
                  <select
                    value={aircraft}
                    onChange={(e) => setAircraft(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-[#0b1f3a] focus:border-[#0b1f3a] focus:outline-none"
                  >
                    {AIRCRAFT_LIST.map((ac) => (
                      <option key={ac} value={ac}>
                        {ac}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#0b1f3a]">
                    البوابة
                  </label>
                  <select
                    value={gate}
                    onChange={(e) => setGate(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-mono text-sm text-[#0b1f3a] focus:border-[#0b1f3a] focus:outline-none"
                  >
                    {availableGates.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#0b1f3a]">
                    موعد الإقلاع
                  </label>
                  <input
                    type="time"
                    value={scheduledTime}
                    onChange={(e) => setScheduledTime(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-mono text-sm text-[#0b1f3a] focus:border-[#0b1f3a] focus:outline-none ltr"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#0b1f3a]">
                    حالة الرحلة
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as FlightStatus)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-[#0b1f3a] focus:border-[#0b1f3a] focus:outline-none"
                  >
                    <option value="ontime">في الموعد</option>
                    <option value="boarding">صعود الركاب</option>
                    <option value="departed">أقلعت</option>
                    <option value="delayed">متأخرة</option>
                  </select>
                </div>
              </div>

              {formError && (
                <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                  {formError}
                </p>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeFlightModal}
                  className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#0b1f3a] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#16345c] cursor-pointer"
                >
                  {editingFlight ? 'حفظ التعديلات' : 'نشر الرحلة'}
                </button>
              </div>
            </form>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
