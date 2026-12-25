import { Printer, X } from 'lucide-react';
import { getPtfsAirport } from '../data/iataPtfsData';
import { Airline } from '../types';

interface OfficialCertificateModalProps {
  airline: Airline;
  ownerName: string;
  onClose: () => void;
}

export default function OfficialCertificateModal({
  airline,
  ownerName,
  onClose,
}: OfficialCertificateModalProps) {
  const approvalDate = new Intl.DateTimeFormat('ar-EG', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(new Date(airline.registeredAt));

  const hqAirport = getPtfsAirport(airline.hqIcao);
  const certNumber = `IATA-PTFS-${airline.iataCode}-${airline.accountingPrefix}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#0b1f3a]/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="iata-cert-heading"
    >
      <div className="w-full max-w-3xl space-y-3 my-auto">
        {/* Action bar kept OUTSIDE the certificate card so screenshots capture a pure document */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/15 bg-[#0b1f3a] px-4 py-2.5 text-white shadow-lg print:hidden">
          <p className="text-xs font-semibold text-[#f0d18a]">
            يمكنك أخذ لقطة شاشة (Screenshot) مباشرة للإطار الأبيض أدناه
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#c99a3e] px-3 py-1.5 text-xs font-bold text-[#0b1f3a] hover:bg-[#dcb25c] cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              <span>طباعة / PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق الشهادة"
              className="inline-flex items-center gap-1 rounded-lg border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/20 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>إغلاق</span>
            </button>
          </div>
        </div>

        {/* Luxurious Screenshot-Ready Certificate Frame */}
        <div
          id="iata-official-certificate"
          className="relative overflow-hidden rounded-xl border-[6px] border-[#0b1f3a] bg-white p-2 sm:p-3 shadow-2xl"
        >
          <div className="relative border-2 border-[#c99a3e] bg-white px-6 py-8 sm:px-12 sm:py-10">
            {/* Subtle ornate inner hairline border */}
            <div className="pointer-events-none absolute inset-2 border border-[#c99a3e]/45" />

            {/* Decorative Gold Corner Brackets */}
            <span className="pointer-events-none absolute top-2 right-2 h-6 w-6 border-t-[3px] border-r-[3px] border-[#0b1f3a]" />
            <span className="pointer-events-none absolute top-2 left-2 h-6 w-6 border-t-[3px] border-l-[3px] border-[#0b1f3a]" />
            <span className="pointer-events-none absolute bottom-2 right-2 h-6 w-6 border-b-[3px] border-r-[3px] border-[#0b1f3a]" />
            <span className="pointer-events-none absolute bottom-2 left-2 h-6 w-6 border-b-[3px] border-l-[3px] border-[#0b1f3a]" />

            {/* Subtle background watermark emblem */}
            <div
              className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-[0.035]"
              aria-hidden="true"
            >
              <svg viewBox="0 0 200 200" className="h-64 w-64 fill-[#0b1f3a]">
                <circle cx="100" cy="100" r="88" fill="none" stroke="#0b1f3a" strokeWidth="4" />
                <circle cx="100" cy="100" r="72" fill="none" stroke="#0b1f3a" strokeWidth="2" />
                <text
                  x="100"
                  y="108"
                  textAnchor="middle"
                  fontSize="36"
                  fontWeight="800"
                  fontFamily="monospace"
                >
                  IATA
                </text>
              </svg>
            </div>

            <div className="relative z-10 text-center space-y-6">
              {/* Top Authority Emblem */}
              <div className="space-y-2.5">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#c99a3e] bg-[#0b1f3a] text-[#f0d18a] shadow-sm">
                  <svg
                    viewBox="0 0 24 24"
                    className="h-6 w-6 fill-none stroke-current"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M12 2L4 5v6.09c0 5.05 3.41 9.76 8 10.91 4.59-1.15 8-5.86 8-10.91V5l-8-3z" />
                    <path d="m9 12 2 2 4-4" />
                  </svg>
                </div>

                <p className="font-mono text-[11px] font-bold tracking-[0.22em] text-[#9d7424] uppercase ltr">
                  OFFICIAL AIRLINE ACCREDITATION CERTIFICATE
                </p>

                <h2
                  id="iata-cert-heading"
                  className="text-xl sm:text-2xl font-bold leading-snug text-[#0b1f3a]"
                >
                  شهادة اعتماد رسمية - اتحاد النقل الجوي IATA PTFS
                </h2>

                <div className="mx-auto flex max-w-xs items-center justify-center gap-3">
                  <span className="h-px flex-1 bg-gradient-to-l from-[#c99a3e] to-transparent" />
                  <span className="h-1.5 w-1.5 rotate-45 bg-[#c99a3e]" />
                  <span className="h-px flex-1 bg-gradient-to-r from-[#c99a3e] to-transparent" />
                </div>
              </div>

              {/* Certification Statement */}
              <div className="space-y-2">
                <p className="text-xs sm:text-sm text-slate-600">
                  يشهد اتحاد النقل الجوي الافتراضي في روبلوكس (IATA PTFS) بأن شركة الطيران التالية قد استوفت كافة شروط الاعتماد والتشغيل الرسمية وأصبحت عضواً معتمداً في الشبكة:
                </p>

                <div className="pt-2">
                  <p className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#0b1f3a]">
                    {airline.nameAr}
                  </p>
                  <p className="mt-1 font-mono text-sm sm:text-base font-semibold tracking-wider text-[#9d7424] ltr">
                    {airline.nameEn}
                  </p>
                </div>
              </div>

              {/* Official Details Grid */}
              <div className="mx-auto grid max-w-2xl grid-cols-1 gap-3 border-y border-[#c99a3e]/40 bg-[#fdfbf6] px-4 py-4 sm:grid-cols-3">
                <div className="space-y-1">
                  <p className="text-[11px] font-semibold text-slate-500">
                    الرمز المعتمد (IATA Code)
                  </p>
                  <p className="font-mono text-xl font-extrabold tracking-widest text-[#0b1f3a] ltr">
                    {airline.iataCode}
                  </p>
                  <p className="font-mono text-[10px] text-slate-500 ltr">
                    ICAO {airline.icaoCode} · PFX {airline.accountingPrefix}
                  </p>
                </div>

                <div className="space-y-1 border-y border-[#c99a3e]/25 py-2.5 sm:border-x sm:border-y-0 sm:py-0 sm:px-3">
                  <p className="text-[11px] font-semibold text-slate-500">
                    اسم المالك المعتمد
                  </p>
                  <p className="font-mono text-sm sm:text-base font-bold text-[#0b1f3a] break-all ltr">
                    {ownerName}
                  </p>
                  <p className="text-[10px] text-slate-500">
                    المقر: <span className="font-mono font-bold ltr">{airline.hqIcao}</span> ({hqAirport.nameEn})
                  </p>
                </div>

                <div className="space-y-1">
                  <p className="text-[11px] font-semibold text-slate-500">
                    تاريخ الاعتماد الرسمي
                  </p>
                  <p className="text-sm sm:text-base font-bold text-[#0b1f3a]">
                    {approvalDate}
                  </p>
                  <p className="font-mono text-[10px] font-semibold text-[#9d7424] ltr">
                    {certNumber}
                  </p>
                </div>
              </div>

              {/* Footer Signatures + Golden Official Seal */}
              <div className="flex flex-col items-center justify-between gap-6 pt-2 sm:flex-row sm:px-4">
                <div className="text-center sm:text-right space-y-1.5">
                  <p className="text-[11px] font-semibold text-slate-500">
                    سلطة الاعتماد والتنظيم
                  </p>
                  <p className="font-bold text-sm text-[#0b1f3a]">
                    الإدارة العامة — اتحاد النقل الجوي PTFS
                  </p>
                  <div className="mx-auto sm:mx-0 h-0.5 w-36 bg-[#0b1f3a]/25" />
                  <p className="font-mono text-[10px] text-slate-400 ltr">
                    General Manager · IATA PTFS
                  </p>
                </div>

                {/* Ornate Golden Seal SVG */}
                <div className="relative flex h-28 w-28 shrink-0 items-center justify-center">
                  <svg
                    viewBox="0 0 120 120"
                    className="h-28 w-28 drop-shadow-sm"
                    aria-label="ختم الاعتماد الذهبي لاتحاد IATA PTFS"
                  >
                    <defs>
                      <linearGradient id="goldSealGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#f0d18a" />
                        <stop offset="45%" stopColor="#c99a3e" />
                        <stop offset="100%" stopColor="#8a651d" />
                      </linearGradient>
                    </defs>
                    {/* Starburst scalloped rim */}
                    <path
                      d="M60 4 L67 11 L77 8 L82 17 L92 18 L94 28 L103 33 L102 43 L110 50 L106 60 L110 70 L102 77 L103 87 L94 92 L92 102 L82 103 L77 112 L67 109 L60 116 L53 109 L43 112 L38 103 L28 102 L26 92 L17 87 L18 77 L10 70 L14 60 L10 50 L18 43 L17 33 L26 28 L28 18 L38 17 L43 8 L53 11 Z"
                      fill="url(#goldSealGrad)"
                    />
                    <circle cx="60" cy="60" r="41" fill="#0b1f3a" />
                    <circle
                      cx="60"
                      cy="60"
                      r="36"
                      fill="none"
                      stroke="#f0d18a"
                      strokeWidth="1.2"
                      strokeDasharray="3 2"
                    />
                    <text
                      x="60"
                      y="47"
                      textAnchor="middle"
                      fill="#f0d18a"
                      fontSize="9"
                      fontWeight="700"
                      fontFamily="monospace"
                      letterSpacing="1.2"
                    >
                      OFFICIAL
                    </text>
                    <text
                      x="60"
                      y="64"
                      textAnchor="middle"
                      fill="#ffffff"
                      fontSize="16"
                      fontWeight="800"
                      fontFamily="monospace"
                      letterSpacing="1"
                    >
                      IATA
                    </text>
                    <text
                      x="60"
                      y="78"
                      textAnchor="middle"
                      fill="#f0d18a"
                      fontSize="9"
                      fontWeight="700"
                      fontFamily="monospace"
                      letterSpacing="1.5"
                    >
                      PTFS
                    </text>
                  </svg>
                </div>

                <div className="text-center sm:text-left space-y-1.5">
                  <p className="text-[11px] font-semibold text-slate-500">
                    حالة العضوية
                  </p>
                  <p className="inline-flex items-center rounded-md border border-[#c99a3e] bg-[#fdf8ec] px-3 py-1 text-xs font-bold text-[#0b1f3a]">
                    معتمدة وفعّالة
                  </p>
                  <p className="font-mono text-[10px] text-slate-400 ltr">
                    Verified Member Carrier
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
