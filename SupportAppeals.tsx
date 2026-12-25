import { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  HelpCircle,
  MessageSquareReply,
  MessageSquareWarning,
  Scale,
  Search,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { getAirline } from '../data/iataPtfsData';
import {
  Airline,
  AuthSession,
  SupportRequest,
  SupportRequestStatus,
  SupportRequestType,
} from '../types';

interface SupportAppealsProps {
  airlines: Airline[];
  authSession: AuthSession;
  onSubmitSupport: (
    item: Pick<SupportRequest, 'type' | 'senderName' | 'airlineCode' | 'message'>
  ) => Promise<string>;
  onLookupSupport: (code: string) => Promise<SupportRequest | null>;
}

const REQUEST_TYPES: {
  id: SupportRequestType;
  label: string;
  desc: string;
  icon: typeof MessageSquareWarning;
}[] = [
  {
    id: 'complaint',
    label: 'شكوى ضد شركة طيران',
    desc: 'إبلاغ عن مخالفة تشغيلية أو سوء تعامل أو تأخير غير مبرر.',
    icon: MessageSquareWarning,
  },
  {
    id: 'appeal',
    label: 'اعتراض على مخالفة',
    desc: 'طلب مراجعة مخالفة أو عقوبة مسجّلة على كود شركة طيران.',
    icon: Scale,
  },
  {
    id: 'inquiry',
    label: 'استفسار عام',
    desc: 'سؤال عام لإدارة الاتحاد حول الاعتماد أو اللوائح أو الفعاليات.',
    icon: HelpCircle,
  },
];

const STATUS_META: Record<SupportRequestStatus, { label: string; cls: string }> = {
  open: {
    label: 'قيد المراجعة',
    cls: 'border-amber-200 bg-amber-50 text-amber-800',
  },
  replied: {
    label: 'تم الرد من الإدارة',
    cls: 'border-[#c5d4e8] bg-[#e8eef6] text-[#0b1f3a]',
  },
  resolved: {
    label: 'تمت المعالجة والإغلاق',
    cls: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  },
};

export default function SupportAppeals({
  airlines,
  authSession,
  onSubmitSupport,
  onLookupSupport,
}: SupportAppealsProps) {
  const loggedAirline =
    authSession.role === 'airline'
      ? getAirline(authSession.airlineCode, airlines)
      : undefined;

  const [mode, setMode] = useState<'submit' | 'track'>('submit');
  const [type, setType] = useState<SupportRequestType>(
    loggedAirline ? 'appeal' : 'complaint'
  );
  const [senderName, setSenderName] = useState(loggedAirline?.ownerName ?? '');
  const [airlineCode, setAirlineCode] = useState(loggedAirline?.iataCode ?? '');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedCode, setSubmittedCode] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  // Tracking lookup state
  const [trackInput, setTrackInput] = useState('');
  const [trackLoading, setTrackLoading] = useState(false);
  const [trackSearched, setTrackSearched] = useState(false);
  const [trackResult, setTrackResult] = useState<SupportRequest | null>(null);
  const [trackError, setTrackError] = useState('');

  const handleCopy = (code: string) => {
    navigator.clipboard?.writeText(code);
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (senderName.trim().length < 2) {
      setError('يرجى إدخال اسم حسابك (روبلوكس أو ديسكورد).');
      return;
    }
    if (message.trim().length < 8) {
      setError('يرجى كتابة تفاصيل واضحة للرسالة لا تقل عن 8 أحرف.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const code = await onSubmitSupport({
        type,
        senderName: senderName.trim(),
        airlineCode: type === 'inquiry' ? undefined : airlineCode || undefined,
        message: message.trim(),
      });
      setSubmittedCode(code);
      setMessage('');
      if (!loggedAirline) {
        setSenderName('');
        setAirlineCode('');
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذّر إرسال الطلب، حاول مرة أخرى.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setTrackError('');
    setTrackSearched(false);
    setTrackLoading(true);
    try {
      const found = await onLookupSupport(trackInput);
      setTrackResult(found);
      setTrackSearched(true);
    } catch (err) {
      setTrackError(
        err instanceof Error ? err.message : 'تعذّر البحث عن الطلب حالياً.'
      );
    } finally {
      setTrackLoading(false);
    }
  };

  return (
    <section className="space-y-8">
      {/* Header + Mode Switcher */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <p className="text-sm font-semibold text-[#9d7424]">
            الدعم الفني والمراجعات الرسمية · Support & Appeals
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-[#0b1f3a] sm:text-3xl [text-wrap:balance]">
            تقديم شكوى / اعتراض
          </h1>
          <p className="max-w-2xl text-sm text-slate-600">
            تصل جميع الرسائل بسرية إلى صندوق الأونر، ويُمنح كل طلب رمز متابعة خاص لقراءة رد الإدارة في أي وقت.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-[#f1f5f9] p-1 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setMode('submit')}
            className={`rounded-lg px-4 py-2 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
              mode === 'submit'
                ? 'bg-[#0b1f3a] text-white'
                : 'text-slate-600 hover:text-[#0b1f3a]'
            }`}
          >
            تقديم طلب جديد
          </button>
          <button
            type="button"
            onClick={() => setMode('track')}
            className={`rounded-lg px-4 py-2 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
              mode === 'track'
                ? 'bg-[#0b1f3a] text-white'
                : 'text-slate-600 hover:text-[#0b1f3a]'
            }`}
          >
            متابعة طلب / الردود
          </button>
        </div>
      </div>

      {/* Confirmation Banner with Tracking Code */}
      {mode === 'submit' && submittedCode && (
        <div className="flex flex-col gap-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />
            <div className="space-y-1">
              <h2 className="text-sm font-bold text-emerald-900">
                تم إرسال طلبك بنجاح إلى إدارة الاتحاد
              </h2>
              <p className="text-xs leading-relaxed text-emerald-800">
                احتفظ برمز المتابعة الخاص بك لتستعلم عن حالة الطلب وتقرأ رد الأونر لاحقاً من تبويب «متابعة طلب / الردود».
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span className="rounded-lg border border-emerald-300 bg-white px-4 py-2 font-mono text-base font-extrabold tracking-widest text-[#0b1f3a] ltr">
              {submittedCode}
            </span>
            <button
              type="button"
              onClick={() => handleCopy(submittedCode)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0b1f3a] px-3 py-2 text-xs font-bold text-white hover:bg-[#16345c] cursor-pointer"
            >
              {copiedCode ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#f0d18a]" aria-hidden="true" />
                  <span>تم النسخ</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-[#f0d18a]" aria-hidden="true" />
                  <span>نسخ الرمز</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {mode === 'submit' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          {/* Main Submission Form */}
          <form
            onSubmit={handleSubmit}
            className="clean-card rounded-2xl p-6 space-y-5 lg:col-span-8"
          >
            <div className="space-y-2.5">
              <label className="block text-xs font-bold text-[#0b1f3a]">
                نوع الطلب
              </label>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {REQUEST_TYPES.map((item) => {
                  const Icon = item.icon;
                  const active = type === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setType(item.id)}
                      className={`flex flex-col items-start gap-1.5 rounded-xl border p-4 text-right transition-colors cursor-pointer ${
                        active
                          ? 'border-[#0b1f3a] bg-[#0b1f3a] text-white'
                          : 'border-slate-200 bg-[#f8fafc] text-[#0b1f3a] hover:border-[#0b1f3a]'
                      }`}
                    >
                      <Icon
                        className={`h-5 w-5 ${active ? 'text-[#f0d18a]' : 'text-[#9d7424]'}`}
                        aria-hidden="true"
                      />
                      <span className="text-sm font-bold">{item.label}</span>
                      <span
                        className={`text-[11px] leading-relaxed ${
                          active ? 'text-slate-300' : 'text-slate-500'
                        }`}
                      >
                        {item.desc}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="support-sender"
                  className="mb-1.5 block text-xs font-semibold text-[#0b1f3a]"
                >
                  اسم حسابك (روبلوكس / ديسكورد)
                </label>
                <input
                  id="support-sender"
                  type="text"
                  required
                  maxLength={60}
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  placeholder="مثال: Pilot_User / user#1234"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0b1f3a] placeholder:text-slate-400 focus:border-[#0b1f3a] focus:outline-none ltr text-right"
                />
              </div>

              {type !== 'inquiry' && (
                <div>
                  <label
                    htmlFor="support-airline"
                    className="mb-1.5 block text-xs font-semibold text-[#0b1f3a]"
                  >
                    {type === 'appeal'
                      ? 'شركة الطيران المعترِضة (اختياري)'
                      : 'شركة الطيران المعنية بالشكوى (اختياري)'}
                  </label>
                  <select
                    id="support-airline"
                    value={airlineCode}
                    onChange={(e) => setAirlineCode(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-[#0b1f3a] focus:border-[#0b1f3a] focus:outline-none"
                  >
                    <option value="">غير محدد / أخرى</option>
                    {airlines.map((al) => (
                      <option key={al.iataCode} value={al.iataCode}>
                        {al.iataCode} — {al.nameAr}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div>
              <label
                htmlFor="support-message"
                className="mb-1.5 block text-xs font-semibold text-[#0b1f3a]"
              >
                تفاصيل الرسالة
              </label>
              <textarea
                id="support-message"
                rows={5}
                required
                maxLength={1000}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={
                  type === 'appeal'
                    ? 'اشرح سبب اعتراضك على المخالفة وأرفق رقم الرحلة أو التوقيت إن وجد...'
                    : type === 'complaint'
                    ? 'اذكر تفاصيل الشكوى ورقم الرحلة والمطار وتاريخ الواقعة بدقة...'
                    : 'اكتب استفسارك بوضوح وسيجيب عليك فريق الإدارة...'
                }
                className="w-full resize-none rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-[#0b1f3a] placeholder:text-slate-400 focus:border-[#0b1f3a] focus:outline-none"
              />
              <p className="mt-1 text-left font-mono text-[10px] text-slate-400 ltr">
                {message.length} / 1000
              </p>
            </div>

            {error && (
              <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#0b1f3a] py-3 text-sm font-bold text-white transition-colors hover:bg-[#16345c] disabled:opacity-60 cursor-pointer"
            >
              <Send className="h-4 w-4 text-[#f0d18a]" aria-hidden="true" />
              <span>{submitting ? 'جارٍ الإرسال...' : 'إرسال الطلب والحصول على رمز متابعة'}</span>
            </button>
          </form>

          {/* Privacy & Guidelines Side Panel */}
          <aside className="clean-card rounded-2xl p-6 space-y-4 lg:col-span-4">
            <div className="flex items-center gap-2.5 border-b border-slate-200 pb-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#fdf8ec] border border-[#c99a3e]/40 text-[#9d7424]">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 className="text-base font-bold text-[#0b1f3a]">
                الخصوصية وآلية المتابعة
              </h2>
            </div>

            <ul className="space-y-3 text-xs leading-relaxed text-slate-600">
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#c99a3e]" />
                <span>لا تظهر الشكاوى للعامة أبداً، بل تصل مباشرة إلى صندوق الأونر فقط.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#c99a3e]" />
                <span>كل طلب يحصل على رمز متابعة خاص (مثل <span className="font-mono font-bold ltr">SUP-7K4M</span>) يمكنك إدخاله لاحقاً لمعرفة حالة الطلب وقراءة الرد الرسمي.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#c99a3e]" />
                <span>يُرجى ذكر رقم الرحلة وتاريخ الواقعة بدقة لتسريع البت في الشكاوى والاعتراضات.</span>
              </li>
            </ul>
          </aside>
        </div>
      ) : (
        /* Mode 2: Tracking Code Lookup & Admin Reply Viewer */
        <div className="space-y-6">
          <form
            onSubmit={handleTrack}
            className="clean-card rounded-2xl p-6 space-y-4"
          >
            <div>
              <h2 className="text-lg font-bold text-[#0b1f3a]">
                متابعة حالة شكوى / اعتراض
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                أدخل رمز المتابعة الذي حصلت عليه عند إرسال الطلب لقراءة حالة الطلب ورد الإدارة.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                type="text"
                required
                value={trackInput}
                onChange={(e) => setTrackInput(e.target.value.toUpperCase())}
                placeholder="مثال: SUP-7K4M"
                className="flex-1 rounded-lg border border-slate-300 bg-white px-4 py-2.5 font-mono text-sm font-bold tracking-widest text-[#0b1f3a] placeholder:font-sans placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-400 focus:border-[#0b1f3a] focus:outline-none ltr text-right"
              />
              <button
                type="submit"
                disabled={trackLoading}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0b1f3a] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#16345c] disabled:opacity-60 cursor-pointer whitespace-nowrap"
              >
                <Search className="h-4 w-4 text-[#f0d18a]" aria-hidden="true" />
                <span>{trackLoading ? 'جارٍ البحث...' : 'بحث عن الطلب'}</span>
              </button>
            </div>
            {trackError && (
              <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                {trackError}
              </p>
            )}
          </form>

          {trackSearched && !trackResult && (
            <div className="clean-card rounded-2xl px-6 py-12 text-center space-y-2">
              <p className="text-base font-bold text-[#0b1f3a]">
                لم يتم العثور على طلب بهذا الرمز
              </p>
              <p className="text-xs text-slate-500">
                تحقق من كتابة رمز المتابعة بشكل صحيح (مثل SUP-XXXX)، أو قد يكون تم حذفه بعد إغلاقه من الإدارة.
              </p>
            </div>
          )}

          {trackResult && (
            <div className="clean-card rounded-2xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="rounded-lg border border-[#c99a3e]/50 bg-[#fdf8ec] px-3 py-1 font-mono text-sm font-extrabold text-[#0b1f3a] ltr">
                    {trackResult.trackingCode}
                  </span>
                  <span
                    className={`rounded-md border px-2.5 py-1 text-xs font-bold ${
                      STATUS_META[trackResult.status].cls
                    }`}
                  >
                    {STATUS_META[trackResult.status].label}
                  </span>
                </div>
                <span className="text-xs text-slate-500">
                  {new Intl.DateTimeFormat('ar-EG', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  }).format(new Date(trackResult.createdAt))}
                </span>
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-bold text-slate-500">نص رسالتك:</p>
                <p className="rounded-xl border border-slate-200 bg-[#f8fafc] p-4 text-sm leading-relaxed text-[#0b1f3a] whitespace-pre-line">
                  {trackResult.message}
                </p>
              </div>

              {trackResult.adminReply ? (
                <div className="rounded-xl border-2 border-[#c99a3e] bg-[#fdfbf6] p-5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-[#0b1f3a]">
                      <MessageSquareReply className="h-4.5 w-4.5 text-[#9d7424]" aria-hidden="true" />
                      <span className="text-sm font-bold">رد إدارة اتحاد IATA PTFS</span>
                    </div>
                    {trackResult.repliedAt && (
                      <span className="text-[11px] text-slate-500">
                        {new Intl.DateTimeFormat('ar-EG', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        }).format(new Date(trackResult.repliedAt))}
                      </span>
                    )}
                  </div>
                  <p className="text-sm leading-relaxed text-[#0b1f3a] whitespace-pre-line">
                    {trackResult.adminReply}
                  </p>
                </div>
              ) : (
                <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-4 text-center text-xs font-medium text-slate-500">
                  طلبك قيد المراجعة حالياً من قِبل المدير العام، وسيظهر الرد هنا فور صدوره.
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
