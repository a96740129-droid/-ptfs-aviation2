import { useState } from 'react';
import {
  BookOpenCheck,
  Clock,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { RULE_SECTION_META } from '../data/iataPtfsData';
import { AuthSession, RuleClause, RuleSection } from '../types';

interface RulesBoardProps {
  rules: RuleClause[];
  authSession: AuthSession;
  onGoToSupport: () => void;
  onGoToAdmin: () => void;
}

const SECTION_ORDER: RuleSection[] = [
  'accreditation',
  'operations',
  'violations',
  'passengers',
];

const SECTION_ICONS: Record<RuleSection, typeof ShieldCheck> = {
  accreditation: ShieldCheck,
  operations: Clock,
  violations: ShieldAlert,
  passengers: Users,
};

export default function RulesBoard({
  rules,
  authSession,
  onGoToSupport,
  onGoToAdmin,
}: RulesBoardProps) {
  const [selectedSection, setSelectedSection] = useState<RuleSection | 'all'>('all');

  const visibleSections =
    selectedSection === 'all' ? SECTION_ORDER : [selectedSection];

  const latestUpdate = rules.reduce(
    (max, item) => (item.updatedAt > max ? item.updatedAt : max),
    0
  );

  return (
    <section className="space-y-8">
      {/* Official Header Banner */}
      <div className="overflow-hidden rounded-2xl border border-[#163156] bg-[#0b1f3a] text-white shadow-sm">
        <div className="flex flex-col gap-6 p-6 sm:p-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-md border border-[#c99a3e]/40 bg-[#c99a3e]/10 px-3 py-1 text-xs font-semibold text-[#f0d18a]">
              <Scale className="h-3.5 w-3.5" aria-hidden="true" />
              <span>اللوائح الرسمية المعتمدة · IATA PTFS Regulations</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl [text-wrap:balance]">
              الأنظمة والقوانين الرسمية لاتحاد النقل الجوي
            </h1>
            <p className="text-sm leading-relaxed text-slate-300">
              تُطبّق هذه البنود على جميع شركات الطيران الافتراضية المعتمدة وأصحابها والمسافرين داخل شبكة PTFS، وذلك لضمان الانضباط التشغيلي والعدالة وجودة الطيران الجماعي.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-right">
              <p className="text-[11px] text-slate-300">إجمالي البنود المعتمدة</p>
              <p className="font-mono text-lg font-bold text-[#f0d18a] tabular-nums">
                {rules.length}
              </p>
            </div>
            {latestUpdate > 0 && (
              <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-right">
                <p className="text-[11px] text-slate-300">آخر تحديث رسمي</p>
                <p className="text-xs font-bold text-white">
                  {new Intl.DateTimeFormat('ar-EG', {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                  }).format(new Date(latestUpdate))}
                </p>
              </div>
            )}
          </div>
        </div>
        <div className="h-1 bg-gradient-to-l from-[#c99a3e] via-[#f0d18a] to-[#9d7424]" />
      </div>

      {/* Section Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedSection('all')}
            className={`rounded-lg border px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
              selectedSection === 'all'
                ? 'border-[#0b1f3a] bg-[#0b1f3a] text-[#f0d18a]'
                : 'border-slate-300 bg-white text-slate-700 hover:border-[#0b1f3a]'
            }`}
          >
            جميع الأقسام ({rules.length})
          </button>
          {SECTION_ORDER.map((section) => {
            const count = rules.filter((r) => r.section === section).length;
            const active = selectedSection === section;
            return (
              <button
                key={section}
                type="button"
                onClick={() => setSelectedSection(section)}
                className={`rounded-lg border px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
                  active
                    ? 'border-[#0b1f3a] bg-[#0b1f3a] text-[#f0d18a]'
                    : 'border-slate-300 bg-white text-slate-700 hover:border-[#0b1f3a]'
                }`}
              >
                {RULE_SECTION_META[section].title} ({count})
              </button>
            );
          })}
        </div>

        {authSession.role === 'admin' && (
          <button
            type="button"
            onClick={onGoToAdmin}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#c99a3e]/55 bg-[#fdf8ec] px-3.5 py-2 text-xs font-bold text-[#8a651d] hover:bg-[#f6ebd0] cursor-pointer"
          >
            <BookOpenCheck className="h-4 w-4" aria-hidden="true" />
            <span>إدارة وتعديل القوانين من لوحة الإدارة</span>
          </button>
        )}
      </div>

      {/* Organized Official Policy Sections */}
      <div className="space-y-6">
        {visibleSections.map((section) => {
          const meta = RULE_SECTION_META[section];
          const Icon = SECTION_ICONS[section];
          const sectionRules = rules.filter((r) => r.section === section);

          return (
            <article
              key={section}
              className="clean-card overflow-hidden rounded-2xl"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-[#f8fafc] px-6 py-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0b1f3a] text-[#f0d18a]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="text-base sm:text-lg font-bold text-[#0b1f3a]">
                      {meta.title}
                    </h2>
                    <p className="text-xs text-slate-500">{meta.subtitle}</p>
                  </div>
                </div>
                <span className="rounded-md border border-[#c99a3e]/45 bg-[#fdf8ec] px-2.5 py-1 font-mono text-[11px] font-bold text-[#8a651d] ltr">
                  {meta.code}
                </span>
              </div>

              {sectionRules.length === 0 ? (
                <p className="px-6 py-8 text-center text-sm text-slate-500">
                  لا توجد بنود مضافة في هذا القسم حالياً.
                </p>
              ) : (
                <ol className="divide-y divide-slate-100">
                  {sectionRules.map((clause, idx) => (
                    <li
                      key={clause.id}
                      className="flex flex-col gap-2 px-6 py-5 sm:flex-row sm:items-start sm:gap-4"
                    >
                      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-[#f6f8fb] font-mono text-xs font-bold text-[#0b1f3a] tabular-nums">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <div className="space-y-1.5 min-w-0">
                        <h3 className="text-sm sm:text-base font-bold text-[#0b1f3a]">
                          {clause.title}
                        </h3>
                        <p className="text-sm leading-relaxed text-slate-600">
                          {clause.body}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </article>
          );
        })}
      </div>

      {/* Bottom Notice Linking to Complaints & Appeals */}
      <div className="flex flex-col gap-4 rounded-2xl border border-[#c99a3e]/45 bg-[#fdf8ec] p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h2 className="text-sm sm:text-base font-bold text-[#0b1f3a]">
            هل لديك اعتراض على مخالفة أو شكوى ضد شركة طيران؟
          </h2>
          <p className="text-xs text-slate-600">
            تُرفع جميع الشكاوى والاعتراضات الرسمية بسرية مباشرة إلى صندوق المدير العام لمراجعتها والبت فيها.
          </p>
        </div>
        <button
          type="button"
          onClick={onGoToSupport}
          className="inline-flex shrink-0 items-center justify-center rounded-lg bg-[#0b1f3a] px-5 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#16345c] cursor-pointer whitespace-nowrap"
        >
          تقديم شكوى / اعتراض
        </button>
      </div>
    </section>
  );
}
