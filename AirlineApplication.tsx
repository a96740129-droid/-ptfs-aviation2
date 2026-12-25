import { useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Clock,
  Send,
  XCircle,
} from 'lucide-react';
import { AIRCRAFT_LIST, PTFS_AIRPORTS } from '../data/iataPtfsData';
import { Airline, AirlineApplication, ApplicationStatus } from '../types';

interface AirlineApplicationProps {
  airlines: Airline[];
  applications: AirlineApplication[];
  onSubmitApplication: (
    app: Omit<AirlineApplication, 'id' | 'status' | 'submittedAt'>
  ) => void;
}

const APP_STATUS_META: Record<
  ApplicationStatus,
  { label: string; cls: string; icon: typeof Clock }
> = {
  pending: {
    label: 'قيد المراجعة',
    cls: 'border-amber-200 bg-amber-50 text-amber-800',
    icon: Clock,
  },
  approved: {
    label: 'تم القبول والاعتماد',
    cls: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    icon: CheckCircle2,
  },
  rejected: {
    label: 'مرفوض',
    cls: 'border-rose-200 bg-rose-50 text-rose-800',
    icon: XCircle,
  },
};

export default function AirlineApplicationPage({
  airlines,
  applications,
  onSubmitApplication,
}: AirlineApplicationProps) {
  const [ownerContact, setOwnerContact] = useState('');
  const [nameAr, setNameAr] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [proposedIataCode, setProposedIataCode] = useState('');
  const [hqIcao, setHqIcao] = useState('IRFD');
  const [fleetCount, setFleetCount] = useState('4');
  const [selectedAircraft, setSelectedAircraft] = useState<string[]>([
    'Airbus A320neo',
    'Boeing 777-300ER',
  ]);
  const [customFleetNote, setCustomFleetNote] = useState('');
  const [error, setError] = useState('');
  const [submittedSuccess, setSubmittedSuccess] = useState(false);

  const toggleAircraft = (ac: string) => {
    setSelectedAircraft((prev) =>
      prev.includes(ac) ? prev.filter((item) => item !== ac) : [...prev, ac]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const code = proposedIataCode.trim().toUpperCase();
    const count = parseInt(fleetCount, 10);

    if (ownerContact.trim().length < 2) {
      setError('يرجى إدخال اسم مالك الشركة (حساب روبلوكس أو ديسكورد).');
      return;
    }
    if (!nameAr.trim() || !nameEn.trim()) {
      setError('يرجى إدخال اسم شركة الطيران باللغتين العربية والإنجليزية.');
      return;
    }
    if (!/^[A-Z0-9]{2}$/.test(code)) {
      setError('يجب أن يتكون رمز IATA المقترح من حرفين أو رقمين إنجليزيين بالضبط (مثل RW أو QR).');
      return;
    }
    if (airlines.some((a) => a.iataCode === code)) {
      setError(`الرمز (${code}) محجوز بالفعل لشركة معتمدة أخرى. يرجى اختيار رمز مختلف.`);
      return;
    }
    if (
      applications.some(
        (app) => app.status === 'pending' && app.proposedIataCode === code
      )
    ) {
      setError(`يوجد طلب قيد المراجعة يستخدم الرمز (${code}) حالياً.`);
      return;
    }
    if (!Number.isFinite(count) || count < 1 || count > 200) {
      setError('يرجى إدخال عدد صحيح للطائرات في الأسطول (من 1 إلى 200).');
      return;
    }

    const fleetParts = [...selectedAircraft];
    if (customFleetNote.trim()) {
      fleetParts.push(customFleetNote.trim());
    }
    if (fleetParts.length === 0) {
      setError('يرجى اختيار نوع طائرة واحد على الأقل ضمن الأسطول.');
      return;
    }

    onSubmitApplication({
      ownerContact: ownerContact.trim(),
      nameAr: nameAr.trim(),
      nameEn: nameEn.trim(),
      proposedIataCode: code,
      hqIcao,
      fleetCount: count,
      fleetTypes: fleetParts.join(', '),
    });

    setOwnerContact('');
    setNameAr('');
    setNameEn('');
    setProposedIataCode('');
    setFleetCount('4');
    setCustomFleetNote('');
    setError('');
    setSubmittedSuccess(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <section className="space-y-8">
      {/* Header */}
      <div className="space-y-2">
        <p className="text-sm font-semibold text-[#9d7424]">
          طلبات العضوية والانضمام · Airline Membership
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-[#0b1f3a] sm:text-3xl [text-wrap:balance]">
          تسجيل واعتماد شركة طيران جديدة
        </h1>
        <p className="max-w-2xl text-sm text-slate-600">
          قدّم طلب انضمام شركتك الافتراضية في PTFS إلى اتحاد النقل الجوي للحصول على رمز IATA رسمي من حرفين وإدراجها في لوحة الرحلات ونظام التذاكر الإلكترونية بعد موافقة الإدارة.
        </p>
      </div>

      {/* Confirmation Banner */}
      {submittedSuccess && (
        <div className="flex flex-col gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-bold text-emerald-900">
                تم إرسال طلب تسجيل الشركة بنجاح — قيد المراجعة
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-emerald-800">
                تم حفظ طلبك في النظام بحالة "قيد المراجعة"، وهو الآن بانتظار موافقة واعتماد إدارة اتحاد IATA. بمجرد الاعتماد ستظهر شركتك تلقائياً في الدليل وقوائم الحجز والرحلات.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSubmittedSuccess(false)}
            className="self-start rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 cursor-pointer whitespace-nowrap sm:self-center"
          >
            إخفاء الرسالة
          </button>
        </div>
      )}

      {/* Main Split: Form + Submitted Applications Status */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Application Form */}
        <form
          onSubmit={handleSubmit}
          className="clean-card rounded-2xl p-6 space-y-5 lg:col-span-7"
        >
          <div className="flex items-center gap-2 border-b border-slate-200 pb-3.5">
            <Building2 className="h-5 w-5 text-[#b88a32]" aria-hidden="true" />
            <h2 className="text-lg font-bold text-[#0b1f3a]">
              نموذج طلب انضمام شركة طيران
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label
                htmlFor="app-owner"
                className="mb-1.5 block text-xs font-semibold text-[#0b1f3a]"
              >
                اسم مالك الشركة (حساب روبلوكس / ديسكورد)
              </label>
              <input
                id="app-owner"
                type="text"
                required
                maxLength={50}
                value={ownerContact}
                onChange={(e) => setOwnerContact(e.target.value)}
                placeholder="مثال: CaptainAhmed_PTFS / ahmed#1234"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0b1f3a] placeholder:text-slate-400 focus:border-[#0b1f3a] focus:outline-none ltr text-right"
              />
            </div>

            <div>
              <label
                htmlFor="app-name-ar"
                className="mb-1.5 block text-xs font-semibold text-[#0b1f3a]"
              >
                اسم شركة الطيران (بالعربي)
              </label>
              <input
                id="app-name-ar"
                type="text"
                required
                maxLength={40}
                value={nameAr}
                onChange={(e) => setNameAr(e.target.value)}
                placeholder="مثال: أجنحة روكفورد الافتراضية"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0b1f3a] placeholder:text-slate-400 focus:border-[#0b1f3a] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="app-name-en"
                className="mb-1.5 block text-xs font-semibold text-[#0b1f3a]"
              >
                اسم شركة الطيران (بالإنجليزي)
              </label>
              <input
                id="app-name-en"
                type="text"
                required
                maxLength={45}
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
                placeholder="Rockford Wings Virtual"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0b1f3a] placeholder:text-slate-400 focus:border-[#0b1f3a] focus:outline-none ltr text-right"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="app-iata"
                className="mb-1.5 block text-xs font-semibold text-[#0b1f3a]"
              >
                رمز الشركة المقترح (IATA)
              </label>
              <input
                id="app-iata"
                type="text"
                required
                maxLength={2}
                value={proposedIataCode}
                onChange={(e) =>
                  setProposedIataCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))
                }
                placeholder="RW"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-center font-mono text-base font-bold tracking-widest text-[#9d7424] uppercase placeholder:text-slate-400 focus:border-[#0b1f3a] focus:outline-none ltr"
              />
            </div>

            <div>
              <label
                htmlFor="app-hq"
                className="mb-1.5 block text-xs font-semibold text-[#0b1f3a]"
              >
                المطار الرئيسي (PTFS)
              </label>
              <select
                id="app-hq"
                value={hqIcao}
                onChange={(e) => setHqIcao(e.target.value)}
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
              <label
                htmlFor="app-fleet-count"
                className="mb-1.5 block text-xs font-semibold text-[#0b1f3a]"
              >
                عدد الطائرات في الأسطول
              </label>
              <input
                id="app-fleet-count"
                type="number"
                min={1}
                max={200}
                required
                value={fleetCount}
                onChange={(e) => setFleetCount(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm text-[#0b1f3a] focus:border-[#0b1f3a] focus:outline-none ltr text-right"
              />
            </div>
          </div>

          <div className="space-y-2">
            <span className="block text-xs font-semibold text-[#0b1f3a]">
              أنواع الطائرات في الأسطول (يمكن اختيار أكثر من طراز)
            </span>
            <div className="flex flex-wrap gap-2">
              {AIRCRAFT_LIST.map((ac) => {
                const selected = selectedAircraft.includes(ac);
                return (
                  <button
                    key={ac}
                    type="button"
                    onClick={() => toggleAircraft(ac)}
                    className={`rounded-lg border px-3 py-1.5 font-mono text-xs font-semibold transition-colors cursor-pointer ltr ${
                      selected
                        ? 'border-[#0b1f3a] bg-[#0b1f3a] text-[#f0d18a]'
                        : 'border-slate-300 bg-white text-slate-600 hover:border-[#0b1f3a]'
                    }`}
                  >
                    {ac}
                  </button>
                );
              })}
            </div>
            <input
              type="text"
              maxLength={80}
              value={customFleetNote}
              onChange={(e) => setCustomFleetNote(e.target.value)}
              placeholder="إضافة طراز آخر غير موجود بالقائمة (اختياري)..."
              className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs text-[#0b1f3a] placeholder:text-slate-400 focus:border-[#0b1f3a] focus:outline-none"
            />
          </div>

          {error && (
            <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#0b1f3a] px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-[#16345c] cursor-pointer"
          >
            <Send className="h-4 w-4 text-[#e6c276]" aria-hidden="true" />
            <span>إرسال طلب العضوية والاعتماد</span>
          </button>
        </form>

        {/* Application Status Tracker */}
        <div className="space-y-4 lg:col-span-5">
          <div className="clean-card rounded-2xl p-6 space-y-4">
            <div className="border-b border-slate-200 pb-3">
              <h2 className="text-base font-bold text-[#0b1f3a]">
                حالة طلبات الانضمام ({applications.length})
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                تتم مراجعة الطلبات واعتمادها من قِبل الإدارة في قسم «الاعتماد».
              </p>
            </div>

            {applications.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">
                لا توجد طلبات انضمام مرسلة حالياً.
              </p>
            ) : (
              <div className="space-y-3">
                {applications.map((app) => {
                  const meta = APP_STATUS_META[app.status];
                  const Icon = meta.icon;
                  return (
                    <div
                      key={app.id}
                      className="rounded-xl border border-slate-200 bg-[#f8fafc] p-4 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-8 w-10 shrink-0 items-center justify-center rounded border border-[#c99a3e]/45 bg-[#f8f1e1] font-mono text-xs font-bold text-[#8a651d] ltr">
                            {app.proposedIataCode}
                          </span>
                          <div>
                            <p className="text-sm font-bold text-[#0b1f3a]">
                              {app.nameAr}
                            </p>
                            <p className="font-mono text-[11px] text-slate-500 ltr text-right">
                              {app.nameEn}
                            </p>
                          </div>
                        </div>

                        <span
                          className={`inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-bold whitespace-nowrap ${meta.cls}`}
                        >
                          <Icon className="h-3 w-3" aria-hidden="true" />
                          <span>{meta.label}</span>
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600 pt-1">
                        <span>
                          المقر:{' '}
                          <strong className="font-mono text-[#0b1f3a] ltr">
                            {app.hqIcao}
                          </strong>
                        </span>
                        <span className="text-slate-300">|</span>
                        <span>
                          الأسطول:{' '}
                          <strong className="font-mono text-[#0b1f3a]">
                            {app.fleetCount}
                          </strong>{' '}
                          طائرات
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
