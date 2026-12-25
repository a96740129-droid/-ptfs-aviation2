import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BarChart3,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  EyeOff,
  ImagePlus,
  Inbox,
  KeyRound,
  LogOut,
  Megaphone,
  MessageSquareReply,
  Newspaper,
  Pencil,
  Plane,
  Plus,
  RefreshCw,
  RotateCcw,
  Scale,
  Send,
  ShieldAlert,
  ShieldCheck,
  Ticket,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import {
  PTFS_AIRPORTS,
  RULE_SECTION_META,
  STATUS_META,
  generateAirlineOpsCode,
  getAirline,
  getPtfsAirport,
} from '../data/iataPtfsData';
import {
  Airline,
  AirlineApplication,
  AirlineViolation,
  AuthSession,
  ETicket,
  FirebaseUserInfo,
  Flight,
  FlightStatus,
  NewsCategory,
  NewsItem,
  NotamAlert,
  NotamSeverity,
  RuleClause,
  RuleSection,
  SupportRequest,
  SupportRequestStatus,
  SupportRequestType,
} from '../types';
import { compressImageToBase64 } from '../services/firestoreService';
import OfficialCertificateModal from './OfficialCertificateModal';

interface StaffPortalProps {
  authSession: AuthSession;
  signedInUser: FirebaseUserInfo | null;
  authLoading: boolean;
  authError: string;
  onGoogleLogin: () => Promise<void>;
  onClaimAirline: (opsCode: string) => Promise<void>;
  onLogout: () => Promise<void>;
  discordUrl: string;
  onSaveDiscordUrl: (url: string) => Promise<void>;
  airlines: Airline[];
  flights: Flight[];
  tickets: ETicket[];
  applications: AirlineApplication[];
  newsItems: NewsItem[];
  rules: RuleClause[];
  supportRequests: SupportRequest[];
  notamAlert: NotamAlert;
  violations: AirlineViolation[];
  onPublishNews: (item: Omit<NewsItem, 'id' | 'publishedAt'>) => Promise<void>;
  onDeleteNews: (id: string) => Promise<void>;
  onAddRule: (item: Omit<RuleClause, 'id' | 'updatedAt'>) => Promise<void>;
  onUpdateRule: (id: string, patch: Omit<RuleClause, 'id' | 'updatedAt'>) => Promise<void>;
  onDeleteRule: (id: string) => Promise<void>;
  onResetRules: () => Promise<void>;
  onReplySupport: (
    trackingCode: string,
    reply: string,
    status: SupportRequestStatus
  ) => Promise<void>;
  onDeleteSupport: (trackingCode: string) => Promise<void>;
  onSaveNotam: (notam: NotamAlert) => Promise<void>;
  onClearNotam: () => Promise<void>;
  onAddViolation: (airlineCode: string, reason: string, penalty: string) => Promise<void>;
  onDeleteViolation: (id: string) => Promise<void>;
  onApproveApplication: (
    id: string
  ) => Promise<{ nameAr: string; iataCode: string; opsCode: string } | null>;
  onRejectApplication: (id: string) => Promise<void>;
  onRegisterAirline: (airline: Airline) => Promise<void>;
  onRotateOpsCode: (iataCode: string, oldOpsCode?: string) => Promise<string | null>;
  onRemoveAirline: (iataCode: string) => Promise<void>;
  onUpdateFlightStatus: (id: string, status: FlightStatus) => Promise<void>;
  onDeleteFlight: (id: string) => Promise<void>;
  onQuickAddFlight: () => void;
  onViewAirlineFlights: (iataCode: string) => void;
}

const SUPPORT_TYPE_META: Record<
  SupportRequestType,
  { label: string; cls: string }
> = {
  complaint: {
    label: 'شكوى ضد شركة',
    cls: 'border-rose-200 bg-rose-50 text-rose-800',
  },
  appeal: {
    label: 'اعتراض على مخالفة',
    cls: 'border-amber-200 bg-amber-50 text-amber-800',
  },
  inquiry: {
    label: 'استفسار عام',
    cls: 'border-[#c5d4e8] bg-[#e8eef6] text-[#0b1f3a]',
  },
};

const SUPPORT_STATUS_META: Record<
  SupportRequestStatus,
  { label: string; cls: string }
> = {
  open: {
    label: 'قيد المراجعة',
    cls: 'border-amber-200 bg-amber-50 text-amber-800',
  },
  replied: {
    label: 'تم الرد',
    cls: 'border-[#c5d4e8] bg-[#e8eef6] text-[#0b1f3a]',
  },
  resolved: {
    label: 'تمت المعالجة',
    cls: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  },
};

export default function StaffPortal({
  authSession,
  signedInUser,
  authLoading,
  authError,
  onGoogleLogin,
  onClaimAirline,
  onLogout,
  discordUrl,
  onSaveDiscordUrl,
  airlines,
  flights,
  tickets,
  applications,
  newsItems,
  rules,
  supportRequests,
  notamAlert,
  violations,
  onPublishNews,
  onDeleteNews,
  onAddRule,
  onUpdateRule,
  onDeleteRule,
  onResetRules,
  onReplySupport,
  onDeleteSupport,
  onSaveNotam,
  onClearNotam,
  onAddViolation,
  onDeleteViolation,
  onApproveApplication,
  onRejectApplication,
  onRegisterAirline,
  onRotateOpsCode,
  onRemoveAirline,
  onUpdateFlightStatus,
  onDeleteFlight,
  onQuickAddFlight,
  onViewAirlineFlights,
}: StaffPortalProps) {
  const [opsCodeInput, setOpsCodeInput] = useState('');
  const [claimBusy, setClaimBusy] = useState(false);
  const [claimError, setClaimError] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [rotatingCodeFor, setRotatingCodeFor] = useState<string | null>(null);
  const [latestApproved, setLatestApproved] = useState<{
    nameAr: string;
    iataCode: string;
    opsCode: string;
  } | null>(null);

  // Discord Server Settings state (General Manager only)
  const [discordInput, setDiscordInput] = useState(discordUrl);
  const [discordBusy, setDiscordBusy] = useState(false);
  const [discordFeedback, setDiscordFeedback] = useState('');
  const [discordError, setDiscordError] = useState('');

  // Support replies drafts state (General Manager only)
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [replyStatusDrafts, setReplyStatusDrafts] = useState<Record<string, SupportRequestStatus>>({});
  const [replyBusyId, setReplyBusyId] = useState<string | null>(null);
  const [replyFeedbackId, setReplyFeedbackId] = useState<string | null>(null);

  // Manual quick registration form (General Manager only)
  const [nameAr, setNameAr] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [ownerNameInput, setOwnerNameInput] = useState('');
  const [iataCode, setIataCode] = useState('');
  const [icaoCode, setIcaoCode] = useState('');
  const [prefix, setPrefix] = useState('842');
  const [countryAr, setCountryAr] = useState('');
  const [hqIcao, setHqIcao] = useState('IRFD');
  const [regError, setRegError] = useState('');
  const [regSuccess, setRegSuccess] = useState('');

  // Official certificate modal toggle (Airline Manager only)
  const [showCertificate, setShowCertificate] = useState(false);

  // Rules & Policies Manager state (General Manager only)
  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);
  const [ruleSection, setRuleSection] = useState<RuleSection>('accreditation');
  const [ruleTitle, setRuleTitle] = useState('');
  const [ruleBody, setRuleBody] = useState('');
  const [ruleFeedback, setRuleFeedback] = useState('');

  // NOTAM Alert form state (General Manager only)
  const [notamMessage, setNotamMessage] = useState(notamAlert.message);
  const [notamSeverity, setNotamSeverity] = useState<NotamSeverity>(notamAlert.severity);
  const [notamFeedback, setNotamFeedback] = useState('');

  useEffect(() => {
    setDiscordInput(discordUrl);
  }, [discordUrl]);

  useEffect(() => {
    setNotamMessage(notamAlert.message);
    setNotamSeverity(notamAlert.severity);
  }, [notamAlert.message, notamAlert.severity]);

  // Safety & Violations Log form state (General Manager only)
  const [violationAirline, setViolationAirline] = useState(airlines[0]?.iataCode ?? '');
  const [violationReason, setViolationReason] = useState('');
  const [violationPenalty, setViolationPenalty] = useState('غرامة مالية');
  const [violationError, setViolationError] = useState('');
  const [violationSuccess, setViolationSuccess] = useState('');

  // News & Events Publishing form state (General Manager only)
  const [newsTitle, setNewsTitle] = useState('');
  const [newsCategory, setNewsCategory] = useState<NewsCategory>('news');
  const [newsBody, setNewsBody] = useState('');
  const [newsImageUrl, setNewsImageUrl] = useState('');
  const [newsUploadedBase64, setNewsUploadedBase64] = useState('');
  const [newsUploading, setNewsUploading] = useState(false);
  const [newsError, setNewsError] = useState('');
  const [newsSuccess, setNewsSuccess] = useState('');

  const handleRuleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (ruleTitle.trim().length < 3 || ruleBody.trim().length < 8) return;
    if (editingRuleId) {
      onUpdateRule(editingRuleId, {
        section: ruleSection,
        title: ruleTitle.trim(),
        body: ruleBody.trim(),
      });
      setRuleFeedback('تم تحديث بند القانون بنجاح.');
    } else {
      onAddRule({
        section: ruleSection,
        title: ruleTitle.trim(),
        body: ruleBody.trim(),
      });
      setRuleFeedback('تمت إضافة البند الجديد إلى صفحة «القوانين».');
    }
    setEditingRuleId(null);
    setRuleTitle('');
    setRuleBody('');
    window.setTimeout(() => setRuleFeedback(''), 3500);
  };

  const handleStartEditRule = (rule: RuleClause) => {
    setEditingRuleId(rule.id);
    setRuleSection(rule.section);
    setRuleTitle(rule.title);
    setRuleBody(rule.body);
  };

  const handleCancelEditRule = () => {
    setEditingRuleId(null);
    setRuleTitle('');
    setRuleBody('');
  };

  const handleNewsFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setNewsError('يرجى اختيار ملف صورة صالح (JPG, PNG, WebP).');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setNewsError('حجم الصورة كبير جداً (الحد الأقصى 8 ميجابايت قبل الضغط التلقائي).');
      return;
    }
    setNewsUploading(true);
    setNewsError('');
    try {
      const compressed = await compressImageToBase64(file);
      setNewsUploadedBase64(compressed);
      setNewsImageUrl('');
    } catch (err) {
      setNewsError(
        err instanceof Error
          ? err.message
          : 'تعذّر معالجة الصورة. جرّب صورة أخرى أو استخدم رابطاً مباشراً.'
      );
    } finally {
      setNewsUploading(false);
    }
  };

  const handlePublishNewsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newsTitle.trim().length < 3 || newsBody.trim().length < 5) {
      setNewsError('يرجى كتابة عنوان واضح وتفاصيل كافية للخبر.');
      return;
    }
    const finalImage = newsUploadedBase64 || newsImageUrl.trim() || undefined;
    try {
      await onPublishNews({
        title: newsTitle.trim(),
        body: newsBody.trim(),
        category: newsCategory,
        imageUrl: finalImage,
      });
      setNewsTitle('');
      setNewsBody('');
      setNewsImageUrl('');
      setNewsUploadedBase64('');
      setNewsError('');
      setNewsSuccess('تم نشر الخبر بنجاح في تبويب «الأخبار» وأصبح متاحاً لجميع الزوار.');
      window.setTimeout(() => setNewsSuccess(''), 4000);
    } catch (err) {
      setNewsError(
        err instanceof Error ? err.message : 'تعذّر نشر الخبر حالياً.'
      );
    }
  };

  const handlePublishNotam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!notamMessage.trim()) return;
    onSaveNotam({
      active: true,
      message: notamMessage.trim(),
      severity: notamSeverity,
      updatedAt: Date.now(),
    });
    setNotamFeedback('تم تفعيل الإعلان ونشره في أعلى جدول الرحلات.');
    window.setTimeout(() => setNotamFeedback(''), 3500);
  };

  const handleHideNotam = () => {
    onClearNotam();
    setNotamFeedback('تم إخفاء الإعلان من لوحة الرحلات.');
    window.setTimeout(() => setNotamFeedback(''), 3500);
  };

  const handleAddViolationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetCode = violationAirline || airlines[0]?.iataCode;
    if (!targetCode || !airlines.some((a) => a.iataCode === targetCode)) {
      setViolationError('لا توجد شركات طيران معتمدة لتسجيل مخالفة بحقها.');
      return;
    }
    if (violationReason.trim().length < 3) {
      setViolationError('يرجى كتابة سبب واضح للمخالفة أو الإنذار.');
      return;
    }
    if (violationPenalty.trim().length < 2) {
      setViolationError('يرجى تحديد العقوبة المقررة.');
      return;
    }
    onAddViolation(targetCode, violationReason.trim(), violationPenalty.trim());
    setViolationReason('');
    setViolationError('');
    setViolationSuccess(
      `تم تسجيل المخالفة والعقوبة على الشركة (${targetCode}) وإرسال إشعار خاص يظهر فور دخول صاحبها بكود شركته.`
    );
    window.setTimeout(() => setViolationSuccess(''), 5000);
  };

  const handleCopy = (value: string) => {
    navigator.clipboard?.writeText(value);
    setCopiedCode(value);
    window.setTimeout(() => setCopiedCode(null), 2000);
  };

  const handleSaveDiscordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setDiscordError('');
    setDiscordFeedback('');
    const trimmed = discordInput.trim();
    if (trimmed && !trimmed.startsWith('https://')) {
      setDiscordError('يجب أن يبدأ رابط سيرفر الديسكورد بـ https://');
      return;
    }
    setDiscordBusy(true);
    try {
      await onSaveDiscordUrl(trimmed);
      setDiscordFeedback(
        trimmed
          ? 'تم حفظ رابط سيرفر الديسكورد ويظهر الآن في شريط الموقع لجميع الزوار.'
          : 'تم إخفاء زر سيرفر الديسكورد من الشريط العلوي.'
      );
      window.setTimeout(() => setDiscordFeedback(''), 4000);
    } catch (err) {
      setDiscordError(
        err instanceof Error ? err.message : 'تعذّر حفظ رابط الديسكورد حالياً.'
      );
    } finally {
      setDiscordBusy(false);
    }
  };

  const handleReplySubmit = async (req: SupportRequest) => {
    const draft = (replyDrafts[req.trackingCode] ?? req.adminReply ?? '').trim();
    if (draft.length < 2) return;
    const status = replyStatusDrafts[req.trackingCode] ?? 'replied';
    setReplyBusyId(req.trackingCode);
    try {
      await onReplySupport(req.trackingCode, draft, status);
      setReplyFeedbackId(req.trackingCode);
      window.setTimeout(() => setReplyFeedbackId(null), 3500);
    } finally {
      setReplyBusyId(null);
    }
  };

  const handleGoogleSignInClick = async () => {
    setLoginBusy(true);
    setClaimError('');
    try {
      await onGoogleLogin();
    } finally {
      setLoginBusy(false);
    }
  };

  const handleClaimSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setClaimError('');
    setClaimBusy(true);
    try {
      await onClaimAirline(opsCodeInput);
      setOpsCodeInput('');
    } catch (err) {
      setClaimError(
        err instanceof Error
          ? err.message
          : 'تعذّر التحقق من كود التشغيل. تأكد من إدخاله بشكل صحيح.'
      );
    } finally {
      setClaimBusy(false);
    }
  };

  const handleApprove = async (id: string) => {
    const result = await onApproveApplication(id);
    if (result) {
      setLatestApproved(result);
    }
  };

  const handleRotateCode = async (iataCode: string, oldOpsCode?: string) => {
    setRotatingCodeFor(iataCode);
    try {
      const nextCode = await onRotateOpsCode(iataCode, oldOpsCode);
      if (nextCode) {
        const al = getAirline(iataCode, airlines);
        setLatestApproved({
          nameAr: al?.nameAr ?? iataCode,
          iataCode,
          opsCode: nextCode,
        });
      }
    } finally {
      setRotatingCodeFor(null);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    const code2 = iataCode.trim().toUpperCase();
    const code3 = icaoCode.trim().toUpperCase();
    const pref = prefix.replace(/\D/g, '').slice(0, 3);

    if (!nameAr.trim() || !nameEn.trim() || !countryAr.trim()) {
      setRegError('يرجى تعبئة الاسم العربي والإنجليزي والدولة / الإقليم.');
      return;
    }
    if (!/^[A-Z0-9]{2}$/.test(code2)) {
      setRegError('يجب أن يتكون رمز IATA من حرفين أو رقمين إنجليزيين بالضبط.');
      return;
    }
    if (airlines.some((a) => a.iataCode === code2)) {
      setRegError(`رمز IATA (${code2}) مسجّل بالفعل لشركة أخرى.`);
      return;
    }
    if (!/^[A-Z]{3}$/.test(code3)) {
      setRegError('يجب أن يتكون رمز ICAO من 3 أحرف إنجليزية بالضبط.');
      return;
    }
    if (pref.length !== 3) {
      setRegError('يجب أن تتكون بادئة التذكرة المحاسبية من 3 أرقام.');
      return;
    }

    const opsCode = generateAirlineOpsCode(code2, airlines);

    await onRegisterAirline({
      iataCode: code2,
      icaoCode: code3,
      accountingPrefix: pref,
      nameAr: nameAr.trim(),
      nameEn: nameEn.trim(),
      countryAr: countryAr.trim(),
      hqIcao,
      ownerName: ownerNameInput.trim() || undefined,
      opsCode,
      violationCount: 0,
      isCore: false,
      registeredAt: Date.now(),
    });

    setLatestApproved({
      nameAr: nameAr.trim(),
      iataCode: code2,
      opsCode,
    });
    setRegSuccess(
      `تم اعتماد "${nameAr.trim()}" (${code2}) وتوليد كود التشغيل الخاص بها: ${opsCode}`
    );
    setRegError('');
    setNameAr('');
    setNameEn('');
    setOwnerNameInput('');
    setIataCode('');
    setIcaoCode('');
    setCountryAr('');
    setPrefix(String(Math.floor(700 + Math.random() * 290)));
    window.setTimeout(() => setRegSuccess(''), 6000);
  };

  const pendingApps = useMemo(
    () => applications.filter((a) => a.status === 'pending'),
    [applications]
  );

  const statsByAirline = useMemo(() => {
    const map = new Map<
      string,
      { airline: Airline; total: number; economy: number; business: number; first: number }
    >();
    airlines.forEach((al) => {
      map.set(al.iataCode, {
        airline: al,
        total: 0,
        economy: 0,
        business: 0,
        first: 0,
      });
    });
    tickets.forEach((t) => {
      const rec = map.get(t.airlineCode);
      if (!rec) return;
      rec.total += 1;
      rec[t.travelClass] += 1;
    });
    return Array.from(map.values()).sort((a, b) => b.total - a.total);
  }, [airlines, tickets]);

  const maxTickets = Math.max(1, ...statsByAirline.map((s) => s.total));

  // Unauthenticated view (Google Sign-In + optional Airline Operating Code binding)
  if (authSession.role === 'none') {
    return (
      <section className="flex min-h-[60vh] items-center justify-center py-8">
        <div className="clean-card w-full max-w-md rounded-2xl p-8 space-y-6 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0b1f3a] text-[#e6c276]">
            <ShieldCheck className="h-6 w-6" aria-hidden="true" />
          </div>

          {authLoading ? (
            <div className="space-y-2 py-4">
              <div className="mx-auto h-7 w-7 animate-spin rounded-full border-2 border-[#0b1f3a] border-t-[#c99a3e]" />
              <p className="text-sm font-semibold text-[#0b1f3a]">
                جاري التحقق من صلاحية الحساب...
              </p>
            </div>
          ) : !signedInUser ? (
            <>
              <div className="space-y-2">
                <h1 className="text-2xl font-bold text-[#0b1f3a]">
                  بوابة الدخول والاعتماد
                </h1>
                <p className="text-sm leading-relaxed text-slate-600">
                  سجّل الدخول بحساب Google الموثّق للوصول إلى لوحة الإدارة العامة أو لربط حسابك بكود تشغيل شركتك المعتمدة.
                </p>
              </div>

              {authError && (
                <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-center text-xs text-rose-800">
                  {authError}
                </p>
              )}

              <button
                type="button"
                disabled={loginBusy}
                onClick={() => void handleGoogleSignInClick()}
                className="flex w-full items-center justify-center gap-3 rounded-lg bg-[#0b1f3a] py-3 px-4 text-sm font-bold text-white transition-colors hover:bg-[#16345c] disabled:opacity-60 cursor-pointer"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-xs font-extrabold text-[#0b1f3a]">
                  G
                </span>
                <span>{loginBusy ? 'جاري فتح نافذة الدخول...' : 'تسجيل الدخول بحساب Google'}</span>
              </button>
            </>
          ) : (
            <>
              <div className="space-y-2">
                <h1 className="text-xl font-bold text-[#0b1f3a]">
                  ربط كود تشغيل شركتك
                </h1>
                <p className="text-xs leading-relaxed text-slate-600">
                  تم تسجيل الدخول بالحساب{' '}
                  <strong className="font-mono text-[#0b1f3a] ltr">
                    {signedInUser.email}
                  </strong>
                  . إذا كنت مالك شركة طيران معتمدة، أدخل كود التشغيل الخاص بشركتك لربطه بحسابك مرة واحدة فقط.
                </p>
              </div>

              <form onSubmit={(e) => void handleClaimSubmit(e)} className="space-y-4 text-right">
                <div>
                  <label
                    htmlFor="airline-ops-code-claim"
                    className="mb-1.5 block text-xs font-semibold text-[#0b1f3a]"
                  >
                    كود تشغيل الشركة
                  </label>
                  <input
                    id="airline-ops-code-claim"
                    type="text"
                    required
                    autoComplete="off"
                    value={opsCodeInput}
                    onChange={(e) => setOpsCodeInput(e.target.value.toUpperCase())}
                    placeholder="XX-0000"
                    className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-center font-mono text-base font-bold tracking-widest text-[#0b1f3a] uppercase placeholder:font-sans placeholder:text-sm placeholder:tracking-normal placeholder:text-slate-400 focus:border-[#0b1f3a] focus:outline-none ltr"
                  />
                </div>

                {(claimError || authError) && (
                  <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-center text-xs text-rose-800">
                    {claimError || authError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={claimBusy}
                  className="w-full rounded-lg bg-[#0b1f3a] py-3 text-sm font-bold text-white transition-colors hover:bg-[#16345c] disabled:opacity-60 cursor-pointer"
                >
                  {claimBusy ? 'جاري التحقق والربط...' : 'تفعيل لوحة تحكم الشركة'}
                </button>
              </form>

              <button
                type="button"
                onClick={() => void onLogout()}
                className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-rose-700 hover:underline cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>تسجيل الخروج واستخدام حساب آخر</span>
              </button>
            </>
          )}
        </div>
      </section>
    );
  }

  // Airline Operations Manager View (strictly scoped to their own airline)
  if (authSession.role === 'airline') {
    const myAirline = getAirline(authSession.airlineCode, airlines);
    const myFlights = flights.filter((f) => f.airlineCode === authSession.airlineCode);
    const myTickets = tickets.filter((t) => t.airlineCode === authSession.airlineCode);
    const boardingCount = myFlights.filter((f) => f.status === 'boarding').length;

    if (!myAirline) {
      return (
        <section className="flex min-h-[50vh] items-center justify-center">
          <div className="clean-card rounded-2xl p-8 text-center space-y-4">
            <p className="text-base font-bold text-[#0b1f3a]">
              لم تعد هذه الشركة نشطة في النظام
            </p>
            <button
              type="button"
              onClick={onLogout}
              className="rounded-lg bg-[#0b1f3a] px-4 py-2 text-xs font-bold text-white cursor-pointer"
            >
              العودة لتسجيل الدخول
            </button>
          </div>
        </section>
      );
    }

    const myViolations = violations.filter(
      (v) => v.airlineCode === authSession.airlineCode
    );

    const resolvedOwnerName =
      myAirline.ownerName ||
      applications.find(
        (a) => a.proposedIataCode === myAirline.iataCode && a.status === 'approved'
      )?.ownerContact ||
      `مالك شركة ${myAirline.nameAr}`;

    return (
      <section className="space-y-8">
        {/* Permanent Active Violation Alert Box (cannot be dismissed or deleted by airline owner) */}
        {myViolations.length > 0 && (
          <div
            role="alert"
            className="overflow-hidden rounded-2xl border-2 border-rose-700 bg-rose-50 shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 bg-rose-700 px-5 py-3.5 text-white">
              <div className="flex items-center gap-2.5">
                <ShieldAlert className="h-5 w-5 shrink-0 text-amber-200" aria-hidden="true" />
                <h2 className="text-sm sm:text-base font-bold">
                  ⚠️ تنبيه مخالفة نشط على كود الشركة
                </h2>
              </div>
              <span className="rounded-md bg-white/15 px-2.5 py-0.5 font-mono text-xs font-bold text-white tabular-nums">
                {myViolations.length === 1
                  ? 'مخالفة واحدة نشطة'
                  : `${myViolations.length} مخالفات نشطة`}
              </span>
            </div>

            <div className="divide-y divide-rose-200 p-4 sm:p-5 space-y-3">
              {myViolations.map((v) => (
                <div
                  key={v.id}
                  className="pt-3 first:pt-0 space-y-2 text-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-rose-800">
                    <span className="font-bold">
                      رمز الشركة:{' '}
                      <span className="font-mono ltr">{v.airlineCode}</span>
                    </span>
                    <span className="font-semibold">
                      تاريخ التسجيل:{' '}
                      {new Intl.DateTimeFormat('ar-EG', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                      }).format(new Date(v.createdAt))}
                    </span>
                  </div>
                  <p className="text-[#0b1f3a] leading-relaxed">
                    <strong className="text-rose-900">سبب المخالفة:</strong>{' '}
                    {v.reason}
                  </p>
                  <div className="rounded-lg border border-rose-200 bg-white px-3.5 py-2 text-xs sm:text-sm font-bold text-rose-800">
                    العقوبة المقررة: {v.penalty}
                  </div>
                </div>
              ))}
              <p className="pt-3 text-[11px] font-semibold text-rose-800/85">
                هذا التنبيه مثبت بشكل دائم ولا يختفي تلقائياً حتى يقوم المدير العام برفع المخالفة أو حذفها من لوحة الإدارة العامة.
              </p>
            </div>
          </div>
        )}

        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1.5">
            <p className="text-sm font-semibold text-[#9d7424]">
              بوابة تشغيل شركات الطيران · Airline Operations Portal
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <span className="flex h-10 w-12 items-center justify-center rounded-lg border border-[#c99a3e]/50 bg-[#f8f1e1] font-mono text-base font-bold text-[#8a651d] ltr">
                {myAirline.iataCode}
              </span>
              <h1 className="text-2xl font-bold tracking-tight text-[#0b1f3a] sm:text-3xl">
                مدير شركة {myAirline.nameAr}
              </h1>
            </div>
            <p className="text-xs text-slate-500">
              {myAirline.nameEn} · ICAO{' '}
              <span className="font-mono font-semibold text-[#0b1f3a] ltr">
                {myAirline.icaoCode}
              </span>{' '}
              · المقر الرئيسي{' '}
              <span className="font-mono font-semibold text-[#9d7424] ltr">
                {myAirline.hqIcao}
              </span>{' '}
              — يمكنك إضافة وإدارة رحلات شركتك فقط.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowCertificate(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-l from-[#b88a32] via-[#c99a3e] to-[#dcb25c] px-4 py-2 text-xs font-extrabold text-[#0b1f3a] shadow-sm transition-opacity hover:opacity-95 cursor-pointer whitespace-nowrap"
            >
              <Award className="h-4 w-4" aria-hidden="true" />
              <span>عرض شهادة الاعتماد الرسمية</span>
            </button>
            <button
              type="button"
              onClick={onQuickAddFlight}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0b1f3a] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#16345c] cursor-pointer whitespace-nowrap"
            >
              <Plus className="h-4 w-4 text-[#f0d18a]" aria-hidden="true" />
              <span>إضافة رحلة جديدة</span>
            </button>
            <button
              type="button"
              onClick={() => onViewAirlineFlights(myAirline.iataCode)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#0b1f3a] hover:border-[#0b1f3a] cursor-pointer whitespace-nowrap"
            >
              <Plane className="h-4 w-4 text-[#b88a32]" aria-hidden="true" />
              <span>عرضها في اللوحة</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-700 transition-colors hover:border-rose-300 hover:bg-rose-100 cursor-pointer whitespace-nowrap"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>تسجيل الخروج</span>
            </button>
          </div>
        </div>

        {/* Scoped Airline KPI Cards */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="clean-card rounded-xl p-5 space-y-1.5">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-semibold">رحلات شركتك</span>
              <Plane className="h-4 w-4 text-[#b88a32]" aria-hidden="true" />
            </div>
            <p className="font-mono text-2xl font-bold text-[#0b1f3a] tabular-nums">
              {myFlights.length}
            </p>
            <p className="text-[11px] text-slate-500">مسجّلة في لوحة PTFS</p>
          </div>

          <div className="clean-card rounded-xl p-5 space-y-1.5">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-semibold">صعود الركاب الآن</span>
              <Clock className="h-4 w-4 text-amber-600" aria-hidden="true" />
            </div>
            <p className="font-mono text-2xl font-bold text-amber-700 tabular-nums">
              {boardingCount}
            </p>
            <p className="text-[11px] text-slate-500">رحلات جاهزة للإقلاع</p>
          </div>

          <div className="clean-card rounded-xl p-5 space-y-1.5">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-semibold">تذاكر شركتك المصدرة</span>
              <Ticket className="h-4 w-4 text-[#b88a32]" aria-hidden="true" />
            </div>
            <p className="font-mono text-2xl font-bold text-[#0b1f3a] tabular-nums">
              {myTickets.length}
            </p>
            <p className="text-[11px] text-slate-500">بادئة {myAirline.accountingPrefix}</p>
          </div>

          <div className="clean-card rounded-xl p-5 space-y-1.5">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-semibold">المقر الرئيسي</span>
              <Building2 className="h-4 w-4 text-[#b88a32]" aria-hidden="true" />
            </div>
            <p className="font-mono text-2xl font-bold text-[#0b1f3a] ltr text-right">
              {myAirline.hqIcao}
            </p>
            <p className="text-[11px] text-slate-500">
              {getPtfsAirport(myAirline.hqIcao).nameEn}
            </p>
          </div>
        </div>

        {/* Scoped Flights Management Table */}
        <div className="clean-card overflow-hidden rounded-2xl">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-[#f8fafc] px-5 py-4">
            <div>
              <h2 className="text-base font-bold text-[#0b1f3a]">
                إدارة رحلات {myAirline.nameAr}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                يمكنك تحديث حالة أي رحلة أو حذفها، وتظهر التعديلات فوراً في لوحة الرحلات الرئيسية.
              </p>
            </div>
            <span className="rounded-md border border-[#c99a3e]/45 bg-[#f8f1e1] px-2.5 py-1 font-mono text-xs font-bold text-[#8a651d] ltr">
              {myAirline.iataCode} · {myFlights.length} FLTS
            </span>
          </div>

          {myFlights.length === 0 ? (
            <div className="px-6 py-12 text-center space-y-3">
              <Plane className="mx-auto h-8 w-8 text-slate-300" aria-hidden="true" />
              <p className="text-sm font-bold text-[#0b1f3a]">
                لا توجد رحلات مضافة لشركتك حالياً
              </p>
              <button
                type="button"
                onClick={onQuickAddFlight}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0b1f3a] px-4 py-2 text-xs font-bold text-white cursor-pointer"
              >
                <Plus className="h-4 w-4 text-[#e6c276]" aria-hidden="true" />
                <span>إضافة أول رحلة</span>
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-right text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-[#f8fafc] text-xs font-bold text-[#0b1f3a]">
                    <th className="px-4 py-3 whitespace-nowrap">رقم الرحلة</th>
                    <th className="px-4 py-3 whitespace-nowrap">المسار</th>
                    <th className="px-4 py-3 whitespace-nowrap">الطائرة</th>
                    <th className="px-4 py-3 whitespace-nowrap text-center">البوابة</th>
                    <th className="px-4 py-3 whitespace-nowrap">حالة الرحلة</th>
                    <th className="px-4 py-3 whitespace-nowrap text-center">حذف</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {myFlights.map((flight) => {
                    const meta = STATUS_META[flight.status];
                    return (
                      <tr key={flight.id} className="hover:bg-[#f6f8fb]">
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <span className="font-mono text-sm font-bold text-[#0b1f3a] ltr">
                            {flight.flightNumber}
                          </span>
                          <span className="block font-mono text-[11px] text-slate-500 ltr text-right">
                            {flight.scheduledTime}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap font-mono text-xs font-bold text-[#0b1f3a] ltr text-right">
                          {flight.origin} → {flight.destination}
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap font-mono text-xs text-slate-600 ltr text-right">
                          {flight.aircraft}
                        </td>
                        <td className="px-4 py-3.5 text-center whitespace-nowrap">
                          <span className="inline-block min-w-[2.4rem] rounded border border-slate-200 bg-[#f8fafc] px-2 py-0.5 font-mono text-xs font-bold text-[#0b1f3a] ltr">
                            {flight.gate}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <select
                            aria-label={`حالة الرحلة ${flight.flightNumber}`}
                            value={flight.status}
                            onChange={(e) =>
                              onUpdateFlightStatus(
                                flight.id,
                                e.target.value as FlightStatus
                              )
                            }
                            className={`rounded-md border px-2.5 py-1 text-xs font-bold focus:outline-none cursor-pointer ${meta.bgClass} ${meta.borderClass} ${meta.textClass}`}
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
                        </td>
                        <td className="px-4 py-3.5 text-center whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onDeleteFlight(flight.id)}
                            aria-label={`حذف الرحلة ${flight.flightNumber}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Official IATA Accreditation Certificate Modal */}
        {showCertificate && (
          <OfficialCertificateModal
            airline={myAirline}
            ownerName={resolvedOwnerName}
            onClose={() => setShowCertificate(false)}
          />
        )}
      </section>
    );
  }

  // General Manager (Admin) View — Full access including approval queue and private airline codes
  return (
    <section className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <p className="text-sm font-semibold text-[#9d7424]">
            إدارة الاتحاد · General Manager Portal
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-[#0b1f3a] sm:text-3xl">
            بوابة اعتماد الشركات والإحصائيات
          </h1>
          <p className="text-xs text-slate-500">
            حساب المدير الموثّق:{' '}
            <strong className="font-mono text-[#0b1f3a] ltr">
              {authSession.user.email}
            </strong>{' '}
            — تحكّم كامل بالرحلات واعتماد الشركات والأكواد السرية والأخبار والقوانين والشكاوى.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setLatestApproved(null);
            onLogout();
          }}
          className="inline-flex w-fit items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-700 transition-colors hover:border-rose-300 hover:bg-rose-100 cursor-pointer whitespace-nowrap"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          <span>تسجيل الخروج</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="clean-card rounded-xl p-5 space-y-1.5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold">طلبات قيد المراجعة</span>
            <Clock className="h-4 w-4 text-amber-600" aria-hidden="true" />
          </div>
          <p className="font-mono text-2xl font-bold text-amber-700 tabular-nums">
            {pendingApps.length}
          </p>
          <p className="text-[11px] text-slate-500">بانتظار قرار الاعتماد</p>
        </div>

        <div className="clean-card rounded-xl p-5 space-y-1.5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold">الشركات المعتمدة</span>
            <Building2 className="h-4 w-4 text-[#b88a32]" aria-hidden="true" />
          </div>
          <p className="font-mono text-2xl font-bold text-[#0b1f3a] tabular-nums">
            {airlines.length}
          </p>
          <p className="text-[11px] text-slate-500">لكل شركة كود تشغيل خاص</p>
        </div>

        <div className="clean-card rounded-xl p-5 space-y-1.5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold">إجمالي التذاكر المصدرة</span>
            <Ticket className="h-4 w-4 text-[#b88a32]" aria-hidden="true" />
          </div>
          <p className="font-mono text-2xl font-bold text-[#0b1f3a] tabular-nums">
            {tickets.length}
          </p>
          <p className="text-[11px] text-slate-500">برقم دولي من 13 رقماً</p>
        </div>

        <div className="clean-card rounded-xl p-5 space-y-1.5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold">مطارات PTFS</span>
            <BarChart3 className="h-4 w-4 text-[#b88a32]" aria-hidden="true" />
          </div>
          <p className="font-mono text-2xl font-bold text-[#0b1f3a] tabular-nums">
            {PTFS_AIRPORTS.length}
          </p>
          <p className="text-[11px] text-slate-500">تشمل IRFD و IZOL و ITKO و IMLR و ILAR</p>
        </div>
      </div>

      {/* Official Discord Server Link Settings (Admin-only) */}
      <form
        onSubmit={(e) => void handleSaveDiscordSubmit(e)}
        className="clean-card rounded-2xl p-5 sm:p-6 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ExternalLink className="h-5 w-5 text-[#b88a32]" aria-hidden="true" />
            <h2 className="text-base font-bold text-[#0b1f3a]">
              رابط سيرفر الديسكورد الرسمي
            </h2>
          </div>
          {discordUrl && (
            <a
              href={discordUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-md border border-[#c99a3e]/50 bg-[#fdf8ec] px-2.5 py-1 text-xs font-bold text-[#8a651d] hover:bg-[#f6ebd0]"
            >
              <span>معاينة الرابط</span>
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
          )}
        </div>
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <input
            type="url"
            value={discordInput}
            onChange={(e) => setDiscordInput(e.target.value)}
            placeholder="https://discord.gg/..."
            className="flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0b1f3a] placeholder:text-slate-400 focus:border-[#0b1f3a] focus:outline-none ltr text-right"
          />
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={discordBusy}
              className="rounded-lg bg-[#0b1f3a] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#16345c] disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              {discordBusy ? 'جاري الحفظ...' : 'حفظ الرابط'}
            </button>
            {discordUrl && (
              <button
                type="button"
                disabled={discordBusy}
                onClick={async () => {
                  setDiscordInput('');
                  setDiscordBusy(true);
                  try {
                    await onSaveDiscordUrl('');
                    setDiscordFeedback('تم إخفاء زر الديسكورد من الشريط العلوي.');
                    window.setTimeout(() => setDiscordFeedback(''), 3500);
                  } finally {
                    setDiscordBusy(false);
                  }
                }}
                className="rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
              >
                إخفاء
              </button>
            )}
          </div>
        </div>
        {discordError && (
          <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
            {discordError}
          </p>
        )}
        {discordFeedback && (
          <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
            {discordFeedback}
          </p>
        )}
      </form>

      {/* Admin-only NOTAM Alerts & Safety Violations Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 items-start">
        {/* IATA Alerts / NOTAM Manager */}
        <form
          onSubmit={handlePublishNotam}
          className="clean-card rounded-2xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-3">
            <div className="flex items-center gap-2">
              <Megaphone className="h-5 w-5 text-[#b88a32]" aria-hidden="true" />
              <h2 className="text-base font-bold text-[#0b1f3a]">
                التنبيهات العاجلة للمدير (IATA NOTAM)
              </h2>
            </div>
            <span
              className={`rounded-md border px-2 py-0.5 text-[11px] font-bold ${
                notamAlert.active
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-slate-200 bg-slate-100 text-slate-500'
              }`}
            >
              {notamAlert.active ? 'مفعّل حالياً' : 'مخفي'}
            </span>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#0b1f3a]">
              نص الإعلان أو التنبيه
            </label>
            <textarea
              rows={3}
              required
              maxLength={240}
              value={notamMessage}
              onChange={(e) => setNotamMessage(e.target.value)}
              placeholder="مثال: يُرجى الالتزام بتعليمات برج المراقبة في مطار IRFD بسبب الازدحام الجوي..."
              className="w-full resize-none rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0b1f3a] placeholder:text-slate-400 focus:border-[#0b1f3a] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setNotamSeverity('info')}
              className={`flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-bold transition-colors cursor-pointer ${
                notamSeverity === 'info'
                  ? 'border-[#0b1f3a] bg-[#0b1f3a] text-white'
                  : 'border-slate-300 bg-white text-slate-600 hover:border-[#0b1f3a]'
              }`}
            >
              <Megaphone className="h-3.5 w-3.5 text-[#e6c276]" aria-hidden="true" />
              <span>تنبيه عادي (كحلي)</span>
            </button>
            <button
              type="button"
              onClick={() => setNotamSeverity('urgent')}
              className={`flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-bold transition-colors cursor-pointer ${
                notamSeverity === 'urgent'
                  ? 'border-rose-700 bg-rose-700 text-white'
                  : 'border-slate-300 bg-white text-slate-600 hover:border-rose-400'
              }`}
            >
              <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>تحذير عاجل (أحمر)</span>
            </button>
          </div>

          {notamFeedback && (
            <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
              {notamFeedback}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="submit"
              className="flex-1 rounded-lg bg-[#0b1f3a] px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#16345c] cursor-pointer"
            >
              تفعيل الإعلان ونشره
            </button>
            <button
              type="button"
              onClick={handleHideNotam}
              disabled={!notamAlert.active}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
            >
              <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
              <span>إخفاء الإعلان</span>
            </button>
          </div>
        </form>

        {/* Safety & Violations Log Manager */}
        <div className="clean-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-3">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-rose-700" aria-hidden="true" />
              <h2 className="text-base font-bold text-[#0b1f3a]">
                سجل المخالفات والتقييم الأمني
              </h2>
            </div>
            <span className="rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-bold text-[#0b1f3a] tabular-nums">
              {violations.length}
            </span>
          </div>

          <form onSubmit={handleAddViolationSubmit} className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0b1f3a]">
                  الشركة المخالِفة
                </label>
                <select
                  value={violationAirline || airlines[0]?.iataCode || ''}
                  onChange={(e) => setViolationAirline(e.target.value)}
                  disabled={airlines.length === 0}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-[#0b1f3a] focus:border-[#0b1f3a] focus:outline-none disabled:bg-slate-100 disabled:text-slate-400"
                >
                  {airlines.length === 0 ? (
                    <option value="">لا توجد شركات</option>
                  ) : (
                    airlines.map((al) => (
                      <option key={al.iataCode} value={al.iataCode}>
                        {al.iataCode} — {al.nameAr}
                      </option>
                    ))
                  )}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-[#0b1f3a]">
                  سبب المخالفة أو الإنذار
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={violationReason}
                  onChange={(e) => setViolationReason(e.target.value)}
                  disabled={airlines.length === 0}
                  placeholder="مثال: الإقلاع بدون تصريح برج المراقبة"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#0b1f3a] placeholder:text-slate-400 focus:border-[#0b1f3a] focus:outline-none disabled:bg-slate-100"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#0b1f3a]">
                العقوبة المقررة
              </label>
              <div className="flex flex-wrap gap-1.5">
                {[
                  'غرامة مالية',
                  'إيقاف رحلات لمدة 24 ساعة',
                  'سحب تصريح بوابة',
                  'إنذار رسمي نهائي',
                ].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    disabled={airlines.length === 0}
                    onClick={() => setViolationPenalty(preset)}
                    className={`rounded-md border px-2 py-1 text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-45 ${
                      violationPenalty === preset
                        ? 'border-[#0b1f3a] bg-[#0b1f3a] text-[#f0d18a]'
                        : 'border-slate-300 bg-white text-slate-600 hover:border-[#0b1f3a]'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
              <input
                type="text"
                required
                maxLength={100}
                value={violationPenalty}
                onChange={(e) => setViolationPenalty(e.target.value)}
                disabled={airlines.length === 0}
                placeholder="أو اكتب عقوبة مخصصة..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#0b1f3a] placeholder:text-slate-400 focus:border-[#0b1f3a] focus:outline-none disabled:bg-slate-100"
              />
            </div>

            {violationError && (
              <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                {violationError}
              </p>
            )}
            {violationSuccess && (
              <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                {violationSuccess}
              </p>
            )}

            <button
              type="submit"
              disabled={airlines.length === 0}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 py-2.5 text-xs font-bold text-rose-700 transition-colors hover:border-rose-300 hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
            >
              <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>تسجيل المخالفة وإرسال إشعار خاص</span>
            </button>
          </form>

          {violations.length > 0 ? (
            <div className="max-h-56 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200 bg-[#f8fafc]">
              {violations.map((v) => {
                const al = getAirline(v.airlineCode, airlines);
                const linkedCode = al?.opsCode;
                return (
                  <div
                    key={v.id}
                    className="flex items-start justify-between gap-3 px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded border border-rose-200 bg-rose-50 px-1.5 py-0.5 font-mono text-[10px] font-bold text-rose-800 ltr">
                          {v.airlineCode}
                        </span>
                        <span className="font-bold text-[#0b1f3a] truncate">
                          {al?.nameAr ?? v.airlineCode}
                        </span>
                        {linkedCode && (
                          <span className="rounded border border-[#c99a3e]/40 bg-[#fdf8ec] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#8a651d] ltr">
                            {linkedCode}
                          </span>
                        )}
                      </div>
                      <p className="text-slate-700">
                        <strong className="text-[#0b1f3a]">السبب:</strong> {v.reason}
                      </p>
                      <p className="text-rose-800">
                        <strong>العقوبة:</strong> {v.penalty}
                      </p>
                      <span
                        className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-bold ${
                          v.acknowledgedAt
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-800'
                        }`}
                      >
                        {v.acknowledgedAt ? '✓ تم اطلاع الشركة' : 'بانتظار اطلاع الشركة'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteViolation(v.id)}
                      aria-label={`حذف المخالفة ${v.reason}`}
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-slate-400 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="rounded-lg border border-dashed border-slate-200 px-3 py-4 text-center text-xs text-slate-500">
              لا توجد مخالفات مسجّلة حالياً — جميع الشركات المعتمدة بحالة «ملتزمة 100%».
            </p>
          )}
        </div>
      </div>

      {/* Admin-only IATA News & Events Publisher */}
      <div className="clean-card rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
          <div className="flex items-center gap-2">
            <Newspaper className="h-5 w-5 text-[#b88a32]" aria-hidden="true" />
            <h2 className="text-base font-bold text-[#0b1f3a]">
              نشر خبر أو فعالية جديدة (IATA News & Events)
            </h2>
          </div>
          <span className="rounded-md border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-[#0b1f3a]">
            {newsItems.length} خبر منشور
          </span>
        </div>

        <form onSubmit={handlePublishNewsSubmit} className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-7">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-[#0b1f3a]">
                  عنوان الخبر أو الفعالية
                </label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={newsTitle}
                  onChange={(e) => setNewsTitle(e.target.value)}
                  placeholder="مثال: انطلاق فعالية الطيران الجماعي بين IRFD و ITKO"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0b1f3a] placeholder:text-slate-400 focus:border-[#0b1f3a] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0b1f3a]">
                  التصنيف
                </label>
                <select
                  value={newsCategory}
                  onChange={(e) => setNewsCategory(e.target.value as NewsCategory)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm text-[#0b1f3a] focus:border-[#0b1f3a] focus:outline-none"
                >
                  <option value="news">أخبار الاتحاد</option>
                  <option value="update">تحديثات اللعبة</option>
                  <option value="event">فعاليات الديسكورد</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0b1f3a]">
                تفاصيل الخبر
              </label>
              <textarea
                rows={4}
                required
                maxLength={800}
                value={newsBody}
                onChange={(e) => setNewsBody(e.target.value)}
                placeholder="اكتب كافة التفاصيل والموعد وتعليمات المشاركة..."
                className="w-full resize-none rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0b1f3a] placeholder:text-slate-400 focus:border-[#0b1f3a] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-col justify-between gap-3 lg:col-span-5">
            <div className="space-y-2.5">
              <label className="block text-xs font-semibold text-[#0b1f3a]">
                صورة الخبر (رفع من الجهاز أو رابط خارجي)
              </label>

              {newsUploadedBase64 ? (
                <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                  <img
                    src={newsUploadedBase64}
                    alt="معاينة الصورة المرفوعة"
                    className="h-28 w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setNewsUploadedBase64('')}
                    aria-label="إزالة الصورة"
                    className="absolute top-2 left-2 flex h-7 w-7 items-center justify-center rounded-full bg-[#0b1f3a]/85 text-white hover:bg-rose-700 cursor-pointer"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <label className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-300 bg-[#f8fafc] px-4 py-4 text-center transition-colors hover:border-[#0b1f3a]">
                  <ImagePlus className="h-5 w-5 text-[#9d7424]" aria-hidden="true" />
                  <span className="text-xs font-semibold text-[#0b1f3a]">
                    {newsUploading ? 'جاري ضغط وتجهيز الصورة...' : 'اضغط لرفع صورة من جهازك'}
                  </span>
                  <span className="text-[10px] text-slate-500">
                    JPG / PNG / WebP — تُضغط تلقائياً للحفظ السحابي السريع
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    disabled={newsUploading}
                    onChange={(e) => void handleNewsFileUpload(e)}
                    className="hidden"
                  />
                </label>
              )}

              <input
                type="url"
                value={newsImageUrl}
                onChange={(e) => {
                  setNewsImageUrl(e.target.value);
                  if (e.target.value.trim()) setNewsUploadedBase64('');
                }}
                placeholder="أو الصق رابط صورة مباشر https://..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#0b1f3a] placeholder:text-slate-400 focus:border-[#0b1f3a] focus:outline-none ltr text-right"
              />
            </div>

            {newsError && (
              <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                {newsError}
              </p>
            )}
            {newsSuccess && (
              <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                {newsSuccess}
              </p>
            )}

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#0b1f3a] py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#16345c] cursor-pointer"
            >
              <Plus className="h-4 w-4 text-[#e6c276]" aria-hidden="true" />
              <span>نشر الخبر الآن</span>
            </button>
          </div>
        </form>

        {/* Published News Management List */}
        {newsItems.length > 0 && (
          <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-[#f8fafc]">
            {newsItems.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 px-4 py-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      className="h-10 w-14 shrink-0 rounded-md border border-slate-200 object-cover"
                    />
                  ) : (
                    <span className="flex h-10 w-14 shrink-0 items-center justify-center rounded-md bg-[#0b1f3a] text-[#e6c276]">
                      <Newspaper className="h-4 w-4" aria-hidden="true" />
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[#0b1f3a]">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {new Intl.DateTimeFormat('ar-EG', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      }).format(new Date(item.publishedAt))}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteNews(item.id)}
                  aria-label={`حذف الخبر ${item.title}`}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>حذف</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Admin-only Support & Appeals Inbox */}
      <div className="clean-card overflow-hidden rounded-2xl">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-[#f8fafc] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Inbox className="h-5 w-5 text-[#b88a32]" aria-hidden="true" />
            <div>
              <h2 className="text-base font-bold text-[#0b1f3a]">
                صندوق الشكاوى والاعتراضات (سري للأونر فقط)
              </h2>
              <p className="text-xs text-slate-500">
                يمكنك كتابة رد رسمي يظهر للمرسل عند إدخال كود المتابعة الخاص به، أو حذف الرسالة بعد التعامل معها.
              </p>
            </div>
          </div>
          <span
            className={`rounded-md border px-2.5 py-1 font-mono text-xs font-bold tabular-nums ${
              supportRequests.length > 0
                ? 'border-amber-200 bg-amber-50 text-amber-800'
                : 'border-slate-200 bg-slate-100 text-slate-500'
            }`}
          >
            {supportRequests.length} رسالة
          </span>
        </div>

        {supportRequests.length === 0 ? (
          <p className="px-6 py-10 text-center text-sm text-slate-500">
            لا توجد شكاوى أو اعتراضات جديدة حالياً.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {supportRequests.map((req) => {
              const meta = SUPPORT_TYPE_META[req.type];
              const statusMeta = SUPPORT_STATUS_META[req.status ?? 'open'];
              const relatedAirline = req.airlineCode
                ? getAirline(req.airlineCode, airlines)
                : undefined;
              const draftReply = replyDrafts[req.trackingCode] ?? req.adminReply ?? '';
              const draftStatus = replyStatusDrafts[req.trackingCode] ?? (req.status === 'resolved' ? 'resolved' : 'replied');
              const isBusy = replyBusyId === req.trackingCode;
              const justSaved = replyFeedbackId === req.trackingCode;
              return (
                <div key={req.id} className="space-y-3 p-5">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-md border px-2 py-0.5 text-[11px] font-bold ${meta.cls}`}
                        >
                          {meta.label}
                        </span>
                        <span
                          className={`rounded-md border px-2 py-0.5 text-[11px] font-bold ${statusMeta.cls}`}
                        >
                          {statusMeta.label}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopy(req.trackingCode)}
                          className="inline-flex items-center gap-1 rounded border border-[#c99a3e]/50 bg-[#fdf8ec] px-2 py-0.5 font-mono text-[11px] font-bold text-[#0b1f3a] cursor-pointer ltr"
                          title="نسخ كود المتابعة"
                        >
                          {copiedCode === req.trackingCode ? (
                            <Check className="h-3 w-3 text-emerald-700" aria-hidden="true" />
                          ) : (
                            <Copy className="h-3 w-3 text-[#9d7424]" aria-hidden="true" />
                          )}
                          <span>{req.trackingCode}</span>
                        </button>
                        <span className="text-xs font-bold text-[#0b1f3a]">
                          المرسل:{' '}
                          <span className="font-mono ltr">{req.senderName}</span>
                        </span>
                        {req.airlineCode && (
                          <span className="rounded border border-[#c99a3e]/40 bg-[#fdf8ec] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#8a651d] ltr">
                            {req.airlineCode}
                            {relatedAirline ? ` · ${relatedAirline.nameAr}` : ''}
                          </span>
                        )}
                        <span className="text-[11px] text-slate-500">
                          {new Intl.DateTimeFormat('ar-EG', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          }).format(new Date(req.createdAt))}
                        </span>
                      </div>
                      <p className="text-sm leading-relaxed text-slate-700 whitespace-pre-line">
                        {req.message}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => void onDeleteSupport(req.trackingCode)}
                      className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 cursor-pointer whitespace-nowrap"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>حذف</span>
                    </button>
                  </div>

                  {/* Admin Inline Official Reply Form */}
                  <div className="rounded-xl border border-slate-200 bg-[#f8fafc] p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0b1f3a]">
                        <MessageSquareReply className="h-3.5 w-3.5 text-[#9d7424]" aria-hidden="true" />
                        <span>الرد الرسمي للمرسل (يظهر عبر كود {req.trackingCode})</span>
                      </span>
                      {justSaved && (
                        <span className="text-[11px] font-bold text-emerald-700">
                          ✓ تم حفظ وإرسال الرد
                        </span>
                      )}
                    </div>
                    <textarea
                      rows={2}
                      maxLength={1000}
                      value={draftReply}
                      onChange={(e) =>
                        setReplyDrafts((prev) => ({
                          ...prev,
                          [req.trackingCode]: e.target.value,
                        }))
                      }
                      placeholder="اكتب الرد الرسمي من إدارة الاتحاد..."
                      className="w-full resize-none rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm text-[#0b1f3a] placeholder:text-slate-400 focus:border-[#0b1f3a] focus:outline-none"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <select
                        value={draftStatus}
                        onChange={(e) =>
                          setReplyStatusDrafts((prev) => ({
                            ...prev,
                            [req.trackingCode]: e.target.value as SupportRequestStatus,
                          }))
                        }
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0b1f3a] focus:border-[#0b1f3a] focus:outline-none"
                      >
                        <option value="replied">الحالة: تم الرد</option>
                        <option value="resolved">الحالة: تمت المعالجة والإغلاق</option>
                      </select>
                      <button
                        type="button"
                        disabled={isBusy || draftReply.trim().length < 2}
                        onClick={() => void handleReplySubmit(req)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#0b1f3a] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#16345c] disabled:opacity-50 cursor-pointer"
                      >
                        <Send className="h-3.5 w-3.5 text-[#e6c276]" aria-hidden="true" />
                        <span>{isBusy ? 'جاري الحفظ...' : req.adminReply ? 'تحديث الرد' : 'إرسال الرد'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Admin-only IATA Rules & Policies Manager */}
      <div className="clean-card rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
          <div className="flex items-center gap-2">
            <Scale className="h-5 w-5 text-[#b88a32]" aria-hidden="true" />
            <h2 className="text-base font-bold text-[#0b1f3a]">
              إدارة الأنظمة والقوانين (تعديل وإضافة بنود)
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onResetRules();
                setRuleFeedback('تمت استعادة جميع القوانين الافتراضية المعتمدة بنجاح.');
                window.setTimeout(() => setRuleFeedback(''), 3500);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#c99a3e]/55 bg-[#fdf8ec] px-3 py-1.5 text-xs font-bold text-[#8a651d] hover:bg-[#f6ebd0] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>استعادة القوانين الافتراضية</span>
            </button>
            <span className="rounded-md border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-[#0b1f3a]">
              {rules.length} بند معتمد
            </span>
          </div>
        </div>

        <form onSubmit={handleRuleSubmit} className="space-y-3 rounded-xl border border-slate-200 bg-[#f8fafc] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold text-[#0b1f3a]">
              {editingRuleId ? 'تعديل بند قانوني موجود' : 'إضافة بند قانوني جديد'}
            </p>
            {editingRuleId && (
              <button
                type="button"
                onClick={handleCancelEditRule}
                className="text-xs font-semibold text-rose-700 hover:underline cursor-pointer"
              >
                إلغاء التعديل
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0b1f3a]">
                القسم
              </label>
              <select
                value={ruleSection}
                onChange={(e) => setRuleSection(e.target.value as RuleSection)}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-[#0b1f3a] focus:border-[#0b1f3a] focus:outline-none"
              >
                {(Object.keys(RULE_SECTION_META) as RuleSection[]).map((key) => (
                  <option key={key} value={key}>
                    {RULE_SECTION_META[key].title}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#0b1f3a]">
                عنوان البند
              </label>
              <input
                type="text"
                required
                maxLength={100}
                value={ruleTitle}
                onChange={(e) => setRuleTitle(e.target.value)}
                placeholder="مثال: الالتزام بتحديث حالة الرحلة قبل الإقلاع"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0b1f3a] placeholder:text-slate-400 focus:border-[#0b1f3a] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0b1f3a]">
              نص البند وتفاصيله
            </label>
            <textarea
              rows={2}
              required
              maxLength={600}
              value={ruleBody}
              onChange={(e) => setRuleBody(e.target.value)}
              placeholder="اكتب نص القانون بوضوح ليظهر في تبويب «القوانين»..."
              className="w-full resize-none rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0b1f3a] placeholder:text-slate-400 focus:border-[#0b1f3a] focus:outline-none"
            />
          </div>

          {ruleFeedback && (
            <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
              {ruleFeedback}
            </p>
          )}

          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0b1f3a] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#16345c] cursor-pointer"
          >
            {editingRuleId ? (
              <Check className="h-3.5 w-3.5 text-[#e6c276]" aria-hidden="true" />
            ) : (
              <Plus className="h-3.5 w-3.5 text-[#e6c276]" aria-hidden="true" />
            )}
            <span>{editingRuleId ? 'حفظ التعديلات' : 'إضافة البند للقوانين'}</span>
          </button>
        </form>

        <div className="max-h-72 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200 bg-white">
          {rules.map((clause) => (
            <div
              key={clause.id}
              className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-start sm:justify-between"
            >
              <div className="min-w-0 space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded border border-[#c99a3e]/40 bg-[#fdf8ec] px-2 py-0.5 text-[10px] font-bold text-[#8a651d]">
                    {RULE_SECTION_META[clause.section].title}
                  </span>
                  <p className="text-sm font-bold text-[#0b1f3a]">{clause.title}</p>
                </div>
                <p className="text-xs leading-relaxed text-slate-600">
                  {clause.body}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleStartEditRule(clause)}
                  aria-label={`تعديل البند ${clause.title}`}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-[#f8fafc] px-2.5 py-1 text-[11px] font-semibold text-[#0b1f3a] hover:border-[#0b1f3a] cursor-pointer"
                >
                  <Pencil className="h-3 w-3" aria-hidden="true" />
                  <span>تعديل</span>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteRule(clause.id)}
                  aria-label={`حذف البند ${clause.title}`}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Newly Generated Airline Operating Code Alert (Admin-only) */}
      {latestApproved && (
        <div className="flex flex-col gap-4 rounded-2xl border border-[#c99a3e] bg-[#fdf8ec] p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <KeyRound className="mt-0.5 h-5 w-5 shrink-0 text-[#9d7424]" aria-hidden="true" />
            <div>
              <p className="text-sm font-bold text-[#0b1f3a]">
                تم اعتماد "{latestApproved.nameAr}" ({latestApproved.iataCode}) وتوليد كود التشغيل الخاص بها
              </p>
              <p className="mt-0.5 text-xs text-slate-600">
                انسخ هذا الكود وأرسله لصاحب الشركة ليتمكن من تسجيل الدخول وإدارة رحلات شركته فقط.
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span className="rounded-lg border border-[#c99a3e]/60 bg-white px-4 py-2 font-mono text-base font-bold tracking-widest text-[#0b1f3a] ltr">
              {latestApproved.opsCode}
            </span>
            <button
              type="button"
              onClick={() => handleCopy(latestApproved.opsCode)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0b1f3a] px-3.5 py-2.5 text-xs font-bold text-white hover:bg-[#16345c] cursor-pointer whitespace-nowrap"
            >
              {copiedCode === latestApproved.opsCode ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#e6c276]" aria-hidden="true" />
                  <span>تم النسخ</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-[#e6c276]" aria-hidden="true" />
                  <span>نسخ الكود</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Pending Applications Review Queue (Admin-only) */}
      <div className="clean-card overflow-hidden rounded-2xl">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-[#f8fafc] px-5 py-4">
          <div>
            <h2 className="text-base font-bold text-[#0b1f3a]">
              طلبات انضمام الشركات الجديدة
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              عند الضغط على «قبول واعتماد» تُضاف الشركة تلقائياً ويولّد النظام لها كود تشغيل خاص.
            </p>
          </div>
          <span className="rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-800">
            {pendingApps.length} طلب قيد المراجعة
          </span>
        </div>

        {applications.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-slate-500">
            لا توجد طلبات انضمام مقدّمة حالياً.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {applications.map((app) => {
              const linkedAirline = airlines.find(
                (a) => a.iataCode === app.proposedIataCode
              );
              const codeToDisplay = linkedAirline?.opsCode;
              return (
                <div
                  key={app.id}
                  className="flex flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between"
                >
                  <div className="space-y-2 min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="flex h-8 w-11 shrink-0 items-center justify-center rounded-md border border-[#c99a3e]/50 bg-[#f8f1e1] font-mono text-sm font-bold text-[#8a651d] ltr">
                        {app.proposedIataCode}
                      </span>
                      <div>
                        <p className="text-base font-bold text-[#0b1f3a]">
                          {app.nameAr}
                        </p>
                        <p className="font-mono text-xs text-slate-500 ltr text-right">
                          {app.nameEn}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                      <span>
                        المالك:{' '}
                        <strong className="font-mono text-[#0b1f3a] ltr">
                          {app.ownerContact}
                        </strong>
                      </span>
                      <span className="text-slate-300">|</span>
                      <span>
                        المقر الرئيسي:{' '}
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

                    <p className="text-xs text-slate-500">
                      الطرازات:{' '}
                      <span className="font-mono text-slate-700 ltr">
                        {app.fleetTypes}
                      </span>
                    </p>
                  </div>

                  {/* Review Actions */}
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {app.status === 'pending' ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleApprove(app.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0b1f3a] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-emerald-800 cursor-pointer whitespace-nowrap"
                        >
                          <CheckCircle2 className="h-4 w-4 text-[#e6c276]" aria-hidden="true" />
                          <span>قبول واعتماد</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onRejectApplication(app.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-800 transition-colors hover:bg-rose-100 cursor-pointer whitespace-nowrap"
                        >
                          <XCircle className="h-4 w-4" aria-hidden="true" />
                          <span>رفض</span>
                        </button>
                      </>
                    ) : app.status === 'approved' ? (
                      <div className="flex flex-wrap items-center gap-2">
                        {codeToDisplay && (
                          <button
                            type="button"
                            onClick={() => handleCopy(codeToDisplay)}
                            className="inline-flex items-center gap-1.5 rounded-md border border-[#c99a3e]/50 bg-[#fdf8ec] px-2.5 py-1.5 font-mono text-xs font-bold text-[#0b1f3a] hover:bg-[#f6ebd0] cursor-pointer ltr"
                            title="نسخ كود التشغيل"
                          >
                            {copiedCode === codeToDisplay ? (
                              <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                            ) : (
                              <Copy className="h-3.5 w-3.5 text-[#9d7424]" aria-hidden="true" />
                            )}
                            <span>{codeToDisplay}</span>
                          </button>
                        )}
                        <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800">
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>معتمدة</span>
                        </span>
                      </div>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-800">
                        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>مرفوض</span>
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Main Split: Manual Direct Registration + Issued Tickets & Private Codes Table */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <form
          onSubmit={handleRegister}
          className="clean-card rounded-2xl p-6 space-y-4 lg:col-span-4"
        >
          <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
            <ShieldCheck className="h-5 w-5 text-[#b88a32]" aria-hidden="true" />
            <h2 className="text-base font-bold text-[#0b1f3a]">
              تسجيل مباشر من الإدارة
            </h2>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0b1f3a]">
              اسم الشركة (بالعربية)
            </label>
            <input
              type="text"
              required
              value={nameAr}
              onChange={(e) => setNameAr(e.target.value)}
              placeholder="مثال: أجنحة بيرث الافتراضية"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0b1f3a] placeholder:text-slate-400 focus:border-[#0b1f3a] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0b1f3a]">
              اسم الشركة (بالإنجليزية)
            </label>
            <input
              type="text"
              required
              value={nameEn}
              onChange={(e) => setNameEn(e.target.value)}
              placeholder="Perth Wings Virtual"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0b1f3a] placeholder:text-slate-400 focus:border-[#0b1f3a] focus:outline-none ltr text-right"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#0b1f3a]">
              اسم مالك الشركة (يظهر في الشهادة الرسمية)
            </label>
            <input
              type="text"
              value={ownerNameInput}
              onChange={(e) => setOwnerNameInput(e.target.value)}
              placeholder="مثال: CaptainAhmed_PTFS"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0b1f3a] placeholder:text-slate-400 focus:border-[#0b1f3a] focus:outline-none ltr text-right"
            />
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0b1f3a]">
                IATA
              </label>
              <input
                type="text"
                required
                maxLength={2}
                value={iataCode}
                onChange={(e) => setIataCode(e.target.value.toUpperCase())}
                placeholder="PW"
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-center font-mono text-sm font-bold text-[#9d7424] uppercase focus:border-[#0b1f3a] focus:outline-none ltr"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0b1f3a]">
                ICAO
              </label>
              <input
                type="text"
                required
                maxLength={3}
                value={icaoCode}
                onChange={(e) => setIcaoCode(e.target.value.toUpperCase())}
                placeholder="PWG"
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-center font-mono text-sm font-bold text-[#0b1f3a] uppercase focus:border-[#0b1f3a] focus:outline-none ltr"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0b1f3a]">
                البادئة
              </label>
              <input
                type="text"
                required
                maxLength={3}
                value={prefix}
                onChange={(e) => setPrefix(e.target.value.replace(/\D/g, ''))}
                placeholder="842"
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-center font-mono text-sm text-[#0b1f3a] focus:border-[#0b1f3a] focus:outline-none ltr"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0b1f3a]">
                الدولة / الإقليم
              </label>
              <input
                type="text"
                required
                value={countryAr}
                onChange={(e) => setCountryAr(e.target.value)}
                placeholder="PTFS · بيرث"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0b1f3a] placeholder:text-slate-400 focus:border-[#0b1f3a] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0b1f3a]">
                المقر في PTFS
              </label>
              <select
                value={hqIcao}
                onChange={(e) => setHqIcao(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 font-mono text-sm text-[#0b1f3a] focus:border-[#0b1f3a] focus:outline-none"
              >
                {PTFS_AIRPORTS.map((ap) => (
                  <option key={ap.icao} value={ap.icao}>
                    {ap.icao}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {regError && (
            <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
              {regError}
            </p>
          )}
          {regSuccess && (
            <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
              {regSuccess}
            </p>
          )}

          <button
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#0b1f3a] py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#16345c] cursor-pointer"
          >
            <Plus className="h-4 w-4 text-[#e6c276]" aria-hidden="true" />
            <span>اعتماد الشركة وتوليد الكود</span>
          </button>
        </form>

        {/* Issued Tickets Analytics + Private Airline Operating Codes Table */}
        <div className="clean-card overflow-hidden rounded-2xl lg:col-span-8">
          <div className="border-b border-slate-200 px-5 py-4">
            <h2 className="text-base font-bold text-[#0b1f3a]">
              إحصائيات التذاكر وأكواد تشغيل الشركات (سري للإدارة فقط)
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              لا تظهر أكواد التشغيل إلا للمدير العام هنا — أرسل لكل مالك شركة كوده الخاص فقط.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-right text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-[#f8fafc] text-xs font-bold text-[#0b1f3a]">
                  <th className="px-4 py-3 whitespace-nowrap">الشركة (IATA)</th>
                  <th className="px-4 py-3 whitespace-nowrap">كود التشغيل</th>
                  <th className="px-4 py-3 whitespace-nowrap text-center">التذاكر</th>
                  <th className="px-4 py-3 whitespace-nowrap">الحصة</th>
                  <th className="px-4 py-3 whitespace-nowrap text-center">إدارة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {statsByAirline.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-sm text-slate-500">
                      لا توجد شركات طيران معتمدة حاليًا — اقبل طلب انضمام أو سجّل شركة جديدة مباشرة.
                    </td>
                  </tr>
                ) : (
                statsByAirline.map((row) => {
                  const pct =
                    row.total > 0
                      ? Math.max(8, Math.round((row.total / maxTickets) * 100))
                      : 0;
                  const code = row.airline.opsCode ?? `${row.airline.iataCode}-0000`;
                  return (
                    <tr key={row.airline.iataCode} className="hover:bg-[#f6f8fb]">
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-7 w-9 shrink-0 items-center justify-center rounded border border-[#c99a3e]/45 bg-[#f8f1e1] font-mono text-xs font-bold text-[#8a651d] ltr">
                            {row.airline.iataCode}
                          </span>
                          <div>
                            <p className="font-semibold text-[#0b1f3a]">
                              {row.airline.nameAr}
                            </p>
                            <p className="font-mono text-[10px] text-slate-500 ltr text-right">
                              ICAO {row.airline.icaoCode} · HQ {row.airline.hqIcao}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleCopy(code)}
                            className="inline-flex items-center gap-1.5 rounded-md border border-[#c99a3e]/45 bg-[#fdf8ec] px-2.5 py-1 font-mono text-xs font-bold text-[#0b1f3a] transition-colors hover:bg-[#f5e7c2] cursor-pointer ltr"
                            title="اضغط لنسخ الكود"
                          >
                            {copiedCode === code ? (
                              <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                            ) : (
                              <Copy className="h-3.5 w-3.5 text-[#9d7424]" aria-hidden="true" />
                            )}
                            <span>{code}</span>
                          </button>
                          <button
                            type="button"
                            disabled={rotatingCodeFor === row.airline.iataCode}
                            onClick={() =>
                              void handleRotateCode(row.airline.iataCode, row.airline.opsCode)
                            }
                            aria-label={`تغيير كود التشغيل للشركة ${row.airline.iataCode}`}
                            title="توليد كود جديد وإلغاء القديم"
                            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-500 hover:border-[#0b1f3a] hover:text-[#0b1f3a] disabled:opacity-45 cursor-pointer"
                          >
                            <RefreshCw
                              className={`h-3.5 w-3.5 ${
                                rotatingCodeFor === row.airline.iataCode ? 'animate-spin' : ''
                              }`}
                              aria-hidden="true"
                            />
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-center whitespace-nowrap">
                        <span className="font-mono text-sm font-bold text-[#0b1f3a] tabular-nums">
                          {row.total}
                        </span>
                        <span className="block font-mono text-[10px] text-slate-400 ltr">
                          Y:{row.economy} J:{row.business} F:{row.first}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 min-w-[100px]">
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full bg-[#0b1f3a] transition-all duration-300"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-center whitespace-nowrap">
                        {row.airline.isCore ? (
                          <span className="text-[11px] font-medium text-slate-400">
                            أساسية
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onRemoveAirline(row.airline.iataCode)}
                            aria-label={`حذف الشركة ${row.airline.iataCode}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
