import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { ShieldAlert } from 'lucide-react';
import AirlineApplicationPage from './components/AirlineApplication';
import ETicketPortal from './components/ETicketPortal';
import FidsBoard from './components/FidsBoard';
import Navbar from './components/Navbar';
import NewsBoard from './components/NewsBoard';
import PtfsDirectory from './components/PtfsDirectory';
import RulesBoard from './components/RulesBoard';
import StaffPortal from './components/StaffPortal';
import SupportAppeals from './components/SupportAppeals';
import {
  INITIAL_RULES,
  deriveIcaoFromName,
  generateAirlineOpsCode,
  generateUniquePrefix,
  getAirline,
} from './data/iataPtfsData';
import { OWNER_EMAIL, auth, googleProvider, testConnection } from './firebase';
import {
  DEFAULT_NOTAM,
  DEFAULT_SETTINGS,
  acknowledgeViolationsDocs,
  addFlightDoc,
  addRuleDoc,
  addViolationDoc,
  approveApplicationDocs,
  cancelTicketByPnr,
  checkIsAdminDoc,
  claimAirlineWithOpsCode,
  deleteFlightDoc,
  deleteNewsDoc,
  deleteRuleDoc,
  deleteSupportRequestDoc,
  deleteViolationDoc,
  getAirlineMembership,
  issueTicketDoc,
  lookupSupportByTrackingCode,
  lookupTicketByPnr,
  publishNewsDoc,
  registerAirlineWithCode,
  rejectApplicationDoc,
  removeAirlineDoc,
  replySupportRequestDoc,
  rotateAirlineOpsCode,
  saveNotamDoc,
  saveSiteSettingsDoc,
  seedDefaultRulesBatch,
  submitApplicationDoc,
  submitSupportRequestDoc,
  subscribeAdminAirlineCodes,
  subscribeAdminSupport,
  subscribeAdminTickets,
  subscribeAdminViolations,
  subscribeAirlineTickets,
  subscribeAirlineViolations,
  subscribeAirlines,
  subscribeApplications,
  subscribeFlights,
  subscribeNetworkStats,
  subscribeNews,
  subscribeNotam,
  subscribeRules,
  subscribeSettings,
  updateFlightDoc,
  updateRuleDoc,
} from './services/firestoreService';
import {
  ActiveTab,
  Airline,
  AirlineApplication,
  AirlineViolation,
  AuthSession,
  ETicket,
  FirebaseUserInfo,
  Flight,
  FlightStatus,
  NewsItem,
  NotamAlert,
  RuleClause,
  SiteSettings,
  SupportRequest,
  SupportRequestStatus,
} from './types';

function formatAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err && 'code' in err
      ? String((err as { code?: unknown }).code ?? '')
      : '';
  if (code === 'auth/popup-closed-by-user') {
    return 'تم إغلاق نافذة تسجيل الدخول قبل إتمام العملية.';
  }
  if (code === 'auth/popup-blocked') {
    return 'قام المتصفح بحظر نافذة تسجيل الدخول. اسمح بالنوافذ المنبثقة ثم حاول مجدداً.';
  }
  if (code === 'auth/unauthorized-domain') {
    return 'هذا النطاق غير مصرّح له في إعدادات Firebase Auth.';
  }
  return 'تعذّر تسجيل الدخول بحساب Google حالياً. يرجى المحاولة مرة أخرى.';
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('fids');
  const [isAddFlightOpen, setIsAddFlightOpen] = useState(false);
  const [fidsAirlineFilter, setFidsAirlineFilter] = useState('all');
  const [prefillFlight, setPrefillFlight] = useState<Flight | null>(null);

  // Auth state
  const [signedInUser, setSignedInUser] = useState<FirebaseUserInfo | null>(null);
  const [authSession, setAuthSession] = useState<AuthSession>({ role: 'none' });
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState('');

  // Public real-time Firestore state
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const [notamAlert, setNotamAlert] = useState<NotamAlert>(DEFAULT_NOTAM);
  const [networkTicketsCount, setNetworkTicketsCount] = useState(0);
  const [rawAirlines, setRawAirlines] = useState<Airline[]>([]);
  const [flights, setFlights] = useState<Flight[]>([]);
  const [newsItems, setNewsItems] = useState<NewsItem[]>([]);
  const [rules, setRules] = useState<RuleClause[]>([]);
  const [applications, setApplications] = useState<AirlineApplication[]>([]);

  // Scoped authenticated real-time Firestore state
  const [adminAirlineCodes, setAdminAirlineCodes] = useState<Record<string, string>>({});
  const [tickets, setTickets] = useState<ETicket[]>([]);
  const [violations, setViolations] = useState<AirlineViolation[]>([]);
  const [supportRequests, setSupportRequests] = useState<SupportRequest[]>([]);

  // Initial Firestore connectivity probe
  useEffect(() => {
    void testConnection();
  }, []);

  // Public real-time listeners
  useEffect(() => {
    const unsubs = [
      subscribeSettings(setSiteSettings),
      subscribeNotam(setNotamAlert),
      subscribeNetworkStats(setNetworkTicketsCount),
      subscribeAirlines(setRawAirlines),
      subscribeFlights(setFlights),
      subscribeNews(setNewsItems),
      subscribeRules(setRules),
      subscribeApplications(setApplications),
    ];
    return () => {
      unsubs.forEach((u) => u());
    };
  }, []);

  // Firebase Auth listener & role resolution
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setAuthError('');
      if (!fbUser) {
        setSignedInUser(null);
        setAuthSession({ role: 'none' });
        setAuthLoading(false);
        return;
      }

      setAuthLoading(true);
      const userInfo: FirebaseUserInfo = {
        uid: fbUser.uid,
        email: fbUser.email ?? '',
        displayName: fbUser.displayName ?? '',
        emailVerified: fbUser.emailVerified,
      };
      setSignedInUser(userInfo);

      try {
        const isBootstrappedOwner =
          fbUser.emailVerified &&
          (fbUser.email ?? '').toLowerCase() === OWNER_EMAIL.toLowerCase();
        const isAdmin = isBootstrappedOwner || (await checkIsAdminDoc(fbUser.uid));

        if (isAdmin) {
          setAuthSession({ role: 'admin', user: userInfo });
          return;
        }

        const boundAirlineCode = await getAirlineMembership(fbUser.uid);
        if (boundAirlineCode) {
          setAuthSession({
            role: 'airline',
            airlineCode: boundAirlineCode,
            user: userInfo,
          });
        } else {
          setAuthSession({ role: 'none' });
        }
      } catch {
        setAuthSession({ role: 'none' });
      } finally {
        setAuthLoading(false);
      }
    });

    return () => unsub();
  }, []);

  // Role-scoped private real-time listeners
  useEffect(() => {
    if (authSession.role === 'admin') {
      const unsubs = [
        subscribeAdminAirlineCodes(setAdminAirlineCodes),
        subscribeAdminTickets(setTickets),
        subscribeAdminViolations(setViolations),
        subscribeAdminSupport(setSupportRequests),
      ];
      return () => {
        unsubs.forEach((u) => u());
      };
    }

    if (authSession.role === 'airline') {
      setAdminAirlineCodes({});
      setSupportRequests([]);
      const unsubs = [
        subscribeAirlineTickets(authSession.airlineCode, setTickets),
        subscribeAirlineViolations(authSession.airlineCode, setViolations),
      ];
      return () => {
        unsubs.forEach((u) => u());
      };
    }

    setAdminAirlineCodes({});
    setTickets([]);
    setViolations([]);
    setSupportRequests([]);
    return undefined;
  }, [authSession]);

  // Attach private opsCode in memory for Admin ONLY; never exposed to visitors or airlines
  const airlines = useMemo<Airline[]>(() => {
    if (authSession.role !== 'admin') return rawAirlines;
    return rawAirlines.map((al) => ({
      ...al,
      opsCode: adminAirlineCodes[al.iataCode],
    }));
  }, [rawAirlines, adminAirlineCodes, authSession.role]);

  // Display default rules publicly if Firestore rules collection is still empty
  const displayedRules = rules.length > 0 ? rules : INITIAL_RULES;

  // Private unacknowledged violation alerts visible ONLY to the penalized airline owner
  const privatePendingAlerts = useMemo(() => {
    if (authSession.role !== 'airline') return [];
    return violations.filter(
      (v) => !v.acknowledgedAt && v.airlineCode === authSession.airlineCode
    );
  }, [authSession, violations]);

  const canManageFlight = (flight: Flight | undefined): boolean => {
    if (!flight) return false;
    if (authSession.role === 'admin') return true;
    return (
      authSession.role === 'airline' &&
      flight.airlineCode === authSession.airlineCode
    );
  };

  // Auth handlers
  const handleGoogleLogin = async () => {
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(formatAuthError(err));
    }
  };

  const handleClaimAirline = async (opsCode: string) => {
    if (!signedInUser) throw new Error('يرجى تسجيل الدخول بحساب Google أولاً.');
    const boundAirlineCode = await claimAirlineWithOpsCode(opsCode);
    setAuthSession({
      role: 'airline',
      airlineCode: boundAirlineCode,
      user: signedInUser,
    });
  };

  const handleLogout = async () => {
    await signOut(auth);
    setAuthSession({ role: 'none' });
    setSignedInUser(null);
    setIsAddFlightOpen(false);
  };

  // Flight handlers
  const handleAddFlight = async (data: Omit<Flight, 'id' | 'createdAt'>) => {
    if (authSession.role === 'none') return;
    const enforcedAirlineCode =
      authSession.role === 'airline' ? authSession.airlineCode : data.airlineCode;
    const numericPart = data.flightNumber.replace(/\D/g, '') || '100';

    await addFlightDoc({
      ...data,
      airlineCode: enforcedAirlineCode,
      flightNumber: `${enforcedAirlineCode}${numericPart}`,
    });
  };

  const handleEditFlight = async (
    id: string,
    patch: Partial<
      Pick<
        Flight,
        | 'flightNumber'
        | 'origin'
        | 'destination'
        | 'aircraft'
        | 'gate'
        | 'scheduledTime'
        | 'status'
      >
    >
  ) => {
    const target = flights.find((fl) => fl.id === id);
    if (!canManageFlight(target)) return;
    await updateFlightDoc(id, patch);
  };

  const handleUpdateFlightStatus = async (id: string, status: FlightStatus) => {
    const target = flights.find((fl) => fl.id === id);
    if (!canManageFlight(target)) return;
    await updateFlightDoc(id, { status });
  };

  const handleDeleteFlight = async (id: string) => {
    const target = flights.find((fl) => fl.id === id);
    if (!canManageFlight(target)) return;
    await deleteFlightDoc(id);
  };

  const handleBookFromFids = (flight: Flight) => {
    setPrefillFlight(flight);
    setActiveTab('eticket');
  };

  // E-Ticket handlers
  const handleIssueTicket = async (ticket: ETicket) => {
    await issueTicketDoc(ticket);
  };

  const handleLookupTicket = async (pnr: string): Promise<ETicket | null> => {
    return lookupTicketByPnr(pnr);
  };

  const handleCancelTicket = async (pnr: string) => {
    await cancelTicketByPnr(pnr);
  };

  // Airline application handlers
  const handleSubmitApplication = async (
    data: Omit<AirlineApplication, 'id' | 'status' | 'submittedAt'>
  ) => {
    await submitApplicationDoc(data);
  };

  const handleApproveApplication = async (
    id: string
  ): Promise<{ nameAr: string; iataCode: string; opsCode: string } | null> => {
    if (authSession.role !== 'admin') return null;
    const target = applications.find((a) => a.id === id);
    if (!target || target.status !== 'pending') return null;

    const existing = airlines.find((a) => a.iataCode === target.proposedIataCode);
    const opsCode =
      existing?.opsCode ?? generateAirlineOpsCode(target.proposedIataCode, airlines);

    const approvedAirline: Omit<Airline, 'opsCode'> = existing
      ? {
          iataCode: existing.iataCode,
          icaoCode: existing.icaoCode,
          accountingPrefix: existing.accountingPrefix,
          nameAr: existing.nameAr,
          nameEn: existing.nameEn,
          countryAr: existing.countryAr,
          hqIcao: existing.hqIcao,
          ownerName: existing.ownerName ?? target.ownerContact,
          violationCount: existing.violationCount ?? 0,
          isCore: existing.isCore ?? false,
          registeredAt: existing.registeredAt,
        }
      : {
          iataCode: target.proposedIataCode,
          icaoCode: deriveIcaoFromName(target.nameEn, airlines),
          accountingPrefix: generateUniquePrefix(airlines),
          nameAr: target.nameAr,
          nameEn: target.nameEn,
          countryAr: 'PTFS',
          hqIcao: target.hqIcao,
          ownerName: target.ownerContact,
          violationCount: 0,
          isCore: false,
          registeredAt: Date.now(),
        };

    await approveApplicationDocs(target, approvedAirline, opsCode);
    return {
      nameAr: target.nameAr,
      iataCode: target.proposedIataCode,
      opsCode,
    };
  };

  const handleRejectApplication = async (id: string) => {
    if (authSession.role !== 'admin') return;
    await rejectApplicationDoc(id);
  };

  const handleRegisterAirline = async (airline: Airline) => {
    if (authSession.role !== 'admin') return;
    const opsCode = airline.opsCode ?? generateAirlineOpsCode(airline.iataCode, airlines);
    await registerAirlineWithCode(airline, opsCode);
  };

  const handleRotateOpsCode = async (
    iataCode: string,
    oldOpsCode?: string
  ): Promise<string | null> => {
    if (authSession.role !== 'admin') return null;
    const nextCode = generateAirlineOpsCode(iataCode, airlines);
    await rotateAirlineOpsCode(iataCode, oldOpsCode, nextCode);
    return nextCode;
  };

  const handleRemoveAirline = async (iataCode: string) => {
    if (authSession.role !== 'admin') return;
    const existing = airlines.find((a) => a.iataCode === iataCode);
    await removeAirlineDoc(iataCode, existing?.opsCode);
    if (fidsAirlineFilter === iataCode) {
      setFidsAirlineFilter('all');
    }
  };

  // Site Settings & NOTAM handlers
  const handleSaveDiscordUrl = async (url: string) => {
    if (authSession.role !== 'admin') return;
    await saveSiteSettingsDoc(url);
  };

  const handleSaveNotam = async (notam: NotamAlert) => {
    if (authSession.role !== 'admin') return;
    await saveNotamDoc(notam);
  };

  const handleClearNotam = async () => {
    if (authSession.role !== 'admin') return;
    await saveNotamDoc({ ...DEFAULT_NOTAM, message: notamAlert.message });
  };

  // Violation handlers
  const handleAddViolation = async (
    airlineCode: string,
    reason: string,
    penalty: string
  ) => {
    if (authSession.role !== 'admin') return;
    await addViolationDoc(airlineCode, reason, penalty);
  };

  const handleDeleteViolation = async (id: string) => {
    if (authSession.role !== 'admin') return;
    const target = violations.find((v) => v.id === id);
    if (!target) return;
    const airline = getAirline(target.airlineCode, airlines);
    await deleteViolationDoc(id, target.airlineCode, airline?.violationCount ?? 0);
  };

  const handleAcknowledgeViolations = async () => {
    if (authSession.role !== 'airline') return;
    const ids = privatePendingAlerts.map((v) => v.id);
    await acknowledgeViolationsDocs(ids);
  };

  // News handlers
  const handlePublishNews = async (item: Omit<NewsItem, 'id' | 'publishedAt'>) => {
    if (authSession.role !== 'admin') return;
    await publishNewsDoc(item);
  };

  const handleDeleteNews = async (id: string) => {
    if (authSession.role !== 'admin') return;
    await deleteNewsDoc(id);
  };

  // Rules handlers
  const handleAddRule = async (item: Omit<RuleClause, 'id' | 'updatedAt'>) => {
    if (authSession.role !== 'admin') return;
    await addRuleDoc(item);
  };

  const handleUpdateRule = async (
    id: string,
    patch: Omit<RuleClause, 'id' | 'updatedAt'>
  ) => {
    if (authSession.role !== 'admin') return;
    await updateRuleDoc(id, patch);
  };

  const handleDeleteRule = async (id: string) => {
    if (authSession.role !== 'admin') return;
    await deleteRuleDoc(id);
  };

  const handleResetRules = async () => {
    if (authSession.role !== 'admin') return;
    await seedDefaultRulesBatch(INITIAL_RULES);
  };

  // Support & Appeals handlers
  const handleSubmitSupport = async (
    item: Pick<SupportRequest, 'type' | 'senderName' | 'airlineCode' | 'message'>
  ): Promise<string> => {
    return submitSupportRequestDoc(item);
  };

  const handleLookupSupport = async (
    trackingCode: string
  ): Promise<SupportRequest | null> => {
    return lookupSupportByTrackingCode(trackingCode);
  };

  const handleReplySupport = async (
    trackingCode: string,
    reply: string,
    status: SupportRequestStatus
  ) => {
    if (authSession.role !== 'admin') return;
    await replySupportRequestDoc(trackingCode, reply, status);
  };

  const handleDeleteSupport = async (trackingCode: string) => {
    if (authSession.role !== 'admin') return;
    await deleteSupportRequestDoc(trackingCode);
  };

  const handleFilterFlightsByAirline = (iataCode: string) => {
    setFidsAirlineFilter(iataCode);
    setActiveTab('fids');
  };

  const handleQuickAddFlight = () => {
    if (authSession.role === 'none') return;
    setActiveTab('fids');
    setIsAddFlightOpen(true);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f6f8fb] text-[#0b1f3a]">
      <Navbar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        authSession={authSession}
        onQuickAddFlight={handleQuickAddFlight}
        discordUrl={siteSettings.discordUrl}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-6 pb-24 sm:px-6 md:pb-12 lg:px-8">
        {activeTab === 'fids' && (
          <FidsBoard
            airlines={airlines}
            flights={flights}
            ticketsCount={networkTicketsCount}
            notamAlert={notamAlert}
            authSession={authSession}
            onAddFlight={handleAddFlight}
            onEditFlight={handleEditFlight}
            onUpdateStatus={handleUpdateFlightStatus}
            onDeleteFlight={handleDeleteFlight}
            onBookFlight={handleBookFromFids}
            isAddModalOpen={isAddFlightOpen}
            onCloseAddModal={() => setIsAddFlightOpen(false)}
            initialAirlineFilter={fidsAirlineFilter}
          />
        )}

        {activeTab === 'eticket' && (
          <ETicketPortal
            airlines={airlines}
            tickets={tickets}
            isStaff={authSession.role !== 'none'}
            prefillFlight={prefillFlight}
            onClearPrefill={() => setPrefillFlight(null)}
            onIssueTicket={handleIssueTicket}
            onLookupTicket={handleLookupTicket}
            onCancelTicket={handleCancelTicket}
          />
        )}

        {activeTab === 'directory' && (
          <PtfsDirectory
            airlines={airlines}
            onFilterFlightsByAirline={handleFilterFlightsByAirline}
          />
        )}

        {activeTab === 'news' && <NewsBoard newsItems={newsItems} />}

        {activeTab === 'rules' && (
          <RulesBoard
            rules={displayedRules}
            authSession={authSession}
            onGoToSupport={() => setActiveTab('support')}
            onGoToAdmin={() => setActiveTab('staff')}
          />
        )}

        {activeTab === 'support' && (
          <SupportAppeals
            airlines={airlines}
            authSession={authSession}
            onSubmitSupport={handleSubmitSupport}
            onLookupSupport={handleLookupSupport}
          />
        )}

        {activeTab === 'apply' && (
          <AirlineApplicationPage
            airlines={airlines}
            applications={applications}
            onSubmitApplication={handleSubmitApplication}
          />
        )}

        {activeTab === 'staff' && (
          <StaffPortal
            authSession={authSession}
            signedInUser={signedInUser}
            authLoading={authLoading}
            authError={authError}
            onGoogleLogin={handleGoogleLogin}
            onClaimAirline={handleClaimAirline}
            onLogout={handleLogout}
            discordUrl={siteSettings.discordUrl}
            onSaveDiscordUrl={handleSaveDiscordUrl}
            airlines={airlines}
            flights={flights}
            tickets={tickets}
            applications={applications}
            newsItems={newsItems}
            rules={displayedRules}
            supportRequests={supportRequests}
            notamAlert={notamAlert}
            violations={violations}
            onPublishNews={handlePublishNews}
            onDeleteNews={handleDeleteNews}
            onAddRule={handleAddRule}
            onUpdateRule={handleUpdateRule}
            onDeleteRule={handleDeleteRule}
            onResetRules={handleResetRules}
            onReplySupport={handleReplySupport}
            onDeleteSupport={handleDeleteSupport}
            onSaveNotam={handleSaveNotam}
            onClearNotam={handleClearNotam}
            onAddViolation={handleAddViolation}
            onDeleteViolation={handleDeleteViolation}
            onApproveApplication={handleApproveApplication}
            onRejectApplication={handleRejectApplication}
            onRegisterAirline={handleRegisterAirline}
            onRotateOpsCode={handleRotateOpsCode}
            onRemoveAirline={handleRemoveAirline}
            onUpdateFlightStatus={handleUpdateFlightStatus}
            onDeleteFlight={handleDeleteFlight}
            onQuickAddFlight={handleQuickAddFlight}
            onViewAirlineFlights={handleFilterFlightsByAirline}
          />
        )}
      </main>

      {/* Private Red Official Violation Alert Modal (visible ONLY to the penalized airline owner upon login) */}
      {privatePendingAlerts.length > 0 && authSession.role === 'airline' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0b1f3a]/65 p-4 backdrop-blur-sm"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="private-violation-title"
        >
          <div className="w-full max-w-lg overflow-hidden rounded-2xl border-2 border-rose-700 bg-white shadow-2xl">
            <div className="flex items-start gap-3 bg-rose-700 px-6 py-5 text-white">
              <ShieldAlert className="mt-0.5 h-6 w-6 shrink-0 text-amber-200" aria-hidden="true" />
              <div>
                <p className="text-[11px] font-bold tracking-wide text-rose-100">
                  إشعار سري خاص بشركتك فقط · IATA Compliance
                </p>
                <h2 id="private-violation-title" className="mt-0.5 text-lg font-bold leading-snug">
                  تنبيه رسمي من إدارة IATA: تم تسجيل مخالفة بحق شركتكم
                </h2>
              </div>
            </div>

            <div className="max-h-[55vh] space-y-3 overflow-y-auto p-6">
              {privatePendingAlerts.map((v) => (
                <div
                  key={v.id}
                  className="space-y-2 rounded-xl border border-rose-200 bg-rose-50/70 p-4 text-sm"
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-rose-800">
                    <span className="font-bold">
                      رمز الشركة:{' '}
                      <span className="font-mono ltr">{v.airlineCode}</span>
                    </span>
                    <span className="font-medium">
                      {new Intl.DateTimeFormat('ar-EG', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                      }).format(new Date(v.createdAt))}
                    </span>
                  </div>
                  <p className="text-[#0b1f3a]">
                    <strong className="text-rose-900">سبب المخالفة:</strong>{' '}
                    {v.reason}
                  </p>
                  <p className="rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs font-bold text-rose-800">
                    العقوبة المقررة: {v.penalty}
                  </p>
                </div>
              ))}
            </div>

            <div className="border-t border-slate-200 bg-[#f8fafc] px-6 py-4">
              <button
                type="button"
                onClick={() => void handleAcknowledgeViolations()}
                className="w-full rounded-lg bg-rose-700 py-3 text-sm font-bold text-white transition-colors hover:bg-rose-800 cursor-pointer"
              >
                تأكيد الاطلاع
              </button>
            </div>
          </div>
        </div>
      )}

      <footer className="hidden border-t border-slate-200 bg-white py-5 lg:block">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 text-xs text-slate-500 sm:px-6 lg:px-8">
          <span>اتحاد النقل الجوي — IATA PTFS (منصة مجتمعية لتنظيم الطيران الافتراضي في روبلوكس)</span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setActiveTab('rules')}
              className="hover:text-[#0b1f3a] cursor-pointer"
            >
              الأنظمة والقوانين
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('support')}
              className="hover:text-[#0b1f3a] cursor-pointer"
            >
              تقديم شكوى / اعتراض
            </button>
            {siteSettings.discordUrl.startsWith('https://') && (
              <a
                href={siteSettings.discordUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#0b1f3a] hover:text-[#9d7424]"
              >
                سيرفر الديسكورد
              </a>
            )}
            <span className="text-slate-300">|</span>
            <span>بيانات سحابية مشتركة ومحدّثة لحظياً</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
