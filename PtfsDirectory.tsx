import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  Radio,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { PTFS_AIRPORTS } from '../data/iataPtfsData';
import { Airline } from '../types';

interface PtfsDirectoryProps {
  airlines: Airline[];
  onFilterFlightsByAirline: (iataCode: string) => void;
}

export default function PtfsDirectory({
  airlines,
  onFilterFlightsByAirline,
}: PtfsDirectoryProps) {
  const [scope, setScope] = useState<'all' | 'airports' | 'airlines'>('all');
  const [query, setQuery] = useState('');

  const q = query.trim().toLowerCase();

  const matchedAirports = useMemo(() => {
    if (scope === 'airlines') return [];
    if (!q) return PTFS_AIRPORTS;
    return PTFS_AIRPORTS.filter(
      (ap) =>
        ap.icao.toLowerCase().includes(q) ||
        ap.nameEn.toLowerCase().includes(q) ||
        ap.nameAr.includes(q) ||
        ap.island.includes(q) ||
        ap.towerFreq.includes(q) ||
        ap.runways.some((r) => r.toLowerCase().includes(q))
    );
  }, [scope, q]);

  const matchedAirlines = useMemo(() => {
    if (scope === 'airports') return [];
    if (!q) return airlines;
    return airlines.filter(
      (al) =>
        al.iataCode.toLowerCase().includes(q) ||
        al.icaoCode.toLowerCase().includes(q) ||
        al.nameAr.includes(q) ||
        al.nameEn.toLowerCase().includes(q) ||
        al.hqIcao.toLowerCase().includes(q) ||
        al.countryAr.includes(q)
    );
  }, [scope, q, airlines]);

  return (
    <section className="space-y-8">
      {/* Header */}
      <div className="space-y-2">
        <p className="text-sm font-semibold text-[#9d7424]">
          المرجع الرسمي للعبة · PTFS Directory
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-[#0b1f3a] sm:text-3xl [text-wrap:balance]">
          دليل مطارات وشركات PTFS
        </h1>
        <p className="max-w-2xl text-sm text-slate-600">
          استعرض مطارات لعبة PTFS الرئيسية مع أرقام المدارج وترددات برج المراقبة الجوية (ATC)، إلى جانب جميع شركات الطيران الافتراضية المعتمدة في الاتحاد ورموزها الرسمية.
        </p>
      </div>

      {/* Search & Scope Controls */}
      <div className="clean-card flex flex-col gap-4 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-xl">
          <Search
            className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث عن مطار (IRFD, IZOL...) أو تردد أو رمز شركة (QR, SV)..."
            className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-10 pl-4 text-sm text-[#0b1f3a] placeholder:text-slate-400 focus:border-[#0b1f3a] focus:outline-none"
          />
        </div>

        <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-[#f1f5f9] p-1 self-start sm:self-auto">
          {(
            [
              { id: 'all', label: 'الكل' },
              { id: 'airports', label: 'مطارات PTFS' },
              { id: 'airlines', label: 'الشركات' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setScope(item.id)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                scope === item.id
                  ? 'bg-[#0b1f3a] text-white'
                  : 'text-slate-600 hover:text-[#0b1f3a]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Accredited Airlines Cards */}
      {matchedAirlines.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
            <Building2 className="h-4.5 w-4.5 text-[#b88a32]" aria-hidden="true" />
            <h2 className="text-lg font-bold text-[#0b1f3a]">
              شركات الطيران المعتمدة ({matchedAirlines.length})
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {matchedAirlines.map((al) => {
              const vCount = al.violationCount ?? 0;
              const isCompliant = vCount === 0;
              const isSevere = vCount >= 2;

              return (
                <div
                  key={al.iataCode}
                  className="clean-card flex flex-col justify-between gap-4 rounded-xl p-5 transition-all hover:border-[#0b1f3a]/35"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-base font-bold text-[#0b1f3a] truncate">
                        {al.nameAr}
                      </h3>
                      <p className="font-mono text-xs text-slate-500 ltr text-right truncate">
                        {al.nameEn}
                      </p>
                    </div>
                    <span className="flex h-10 w-12 shrink-0 items-center justify-center rounded-lg border border-[#c99a3e]/50 bg-[#f8f1e1] font-mono text-base font-bold text-[#8a651d] ltr">
                      {al.iataCode}
                    </span>
                  </div>

                  {/* Safety & Compliance Status Badge */}
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-bold ${
                        isCompliant
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                          : isSevere
                          ? 'border-rose-200 bg-rose-50 text-rose-800'
                          : 'border-amber-300 bg-amber-50 text-amber-900'
                      }`}
                    >
                      {isCompliant ? (
                        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>{isCompliant ? 'ملتزمة 100%' : 'تحت المراقبة'}</span>
                    </span>

                    <span
                      className={`text-[11px] font-semibold tabular-nums ${
                        isCompliant
                          ? 'text-emerald-700'
                          : isSevere
                          ? 'text-rose-700'
                          : 'text-amber-800'
                      }`}
                    >
                      {isCompliant
                        ? '0 مخالفات'
                        : vCount === 1
                        ? 'مخالفة واحدة'
                        : `المخالفات: ${vCount}`}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 rounded-lg border border-slate-200 bg-[#f8fafc] p-2.5 text-center text-xs">
                    <div>
                      <p className="text-[10px] text-slate-500">IATA</p>
                      <p className="font-mono font-bold text-[#0b1f3a] ltr">
                        {al.iataCode}
                      </p>
                    </div>
                    <div className="border-x border-slate-200">
                      <p className="text-[10px] text-slate-500">ICAO</p>
                      <p className="font-mono font-bold text-[#0b1f3a] ltr">
                        {al.icaoCode}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-500">المقر</p>
                      <p className="font-mono font-bold text-[#9d7424] ltr">
                        {al.hqIcao}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500">
                      {al.countryAr} · بادئة{' '}
                      <span className="font-mono font-semibold text-[#0b1f3a] ltr">
                        {al.accountingPrefix}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => onFilterFlightsByAirline(al.iataCode)}
                      className="inline-flex items-center gap-1 font-bold text-[#0b1f3a] hover:text-[#9d7424] cursor-pointer whitespace-nowrap"
                    >
                      <span>الرحلات</span>
                      <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* PTFS Airports Table (Runways + ATC Frequencies) */}
      {matchedAirports.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
            <Radio className="h-4.5 w-4.5 text-[#b88a32]" aria-hidden="true" />
            <h2 className="text-lg font-bold text-[#0b1f3a]">
              مطارات PTFS الرئيسية والترددات ({matchedAirports.length})
            </h2>
          </div>

          <div className="clean-card overflow-hidden rounded-2xl">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-right text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-[#f8fafc] text-xs font-bold text-[#0b1f3a]">
                    <th className="px-4 py-3.5 whitespace-nowrap">رمز المطار</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">اسم المطار</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">المدارج (Runways)</th>
                    <th className="px-4 py-3.5 whitespace-nowrap text-center">Tower</th>
                    <th className="px-4 py-3.5 whitespace-nowrap text-center">Ground</th>
                    <th className="px-4 py-3.5 whitespace-nowrap text-center">Approach</th>
                    <th className="px-4 py-3.5 whitespace-nowrap text-center">ATIS</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">البوابات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {matchedAirports.map((ap) => (
                    <tr key={ap.icao} className="hover:bg-[#f6f8fb]">
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className="inline-block min-w-[3.2rem] rounded-md bg-[#0b1f3a] px-2.5 py-1 text-center font-mono text-xs font-bold text-[#f0d18a] ltr">
                          {ap.icao}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <p className="font-bold text-[#0b1f3a]">{ap.nameAr}</p>
                        <p className="font-mono text-[11px] text-slate-500 ltr text-right">
                          {ap.nameEn} · {ap.elevationFt} FT
                        </p>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs font-semibold text-[#0b1f3a] whitespace-nowrap ltr text-right">
                        {ap.runways.join(' | ')}
                      </td>
                      <td className="px-4 py-3.5 text-center font-mono text-xs font-bold text-[#0b1f3a] tabular-nums ltr whitespace-nowrap">
                        {ap.towerFreq}
                      </td>
                      <td className="px-4 py-3.5 text-center font-mono text-xs text-slate-700 tabular-nums ltr whitespace-nowrap">
                        {ap.groundFreq}
                      </td>
                      <td className="px-4 py-3.5 text-center font-mono text-xs text-slate-700 tabular-nums ltr whitespace-nowrap">
                        {ap.approachFreq}
                      </td>
                      <td className="px-4 py-3.5 text-center font-mono text-xs text-[#9d7424] font-semibold tabular-nums ltr whitespace-nowrap">
                        {ap.atisFreq}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-[11px] text-slate-600 whitespace-nowrap ltr text-right">
                        {ap.gates.join(', ')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {matchedAirports.length === 0 && matchedAirlines.length === 0 && (
        <div className="clean-card rounded-2xl px-6 py-14 text-center">
          <Building2 className="mx-auto mb-3 h-8 w-8 text-slate-300" aria-hidden="true" />
          <p className="text-base font-bold text-[#0b1f3a]">
            {scope === 'airlines' && airlines.length === 0
              ? 'لا توجد شركات طيران معتمدة حاليًا'
              : 'لا توجد نتائج مطابقة للبحث'}
          </p>
          {scope === 'airlines' && airlines.length === 0 && (
            <p className="mt-1 text-sm text-slate-500">
              يمكن للاعبين تقديم طلب انضمام من تبويب «تسجيل شركة» لتظهر شركاتهم هنا بعد اعتمادها.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
