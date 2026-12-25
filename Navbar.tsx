import {
  BookOpen,
  Building2,
  ExternalLink,
  Globe,
  MessageSquareWarning,
  Newspaper,
  PlaneTakeoff,
  Scale,
  ShieldCheck,
  Ticket,
} from 'lucide-react';
import { ActiveTab, AuthSession } from '../types';

interface NavbarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  authSession: AuthSession;
  onQuickAddFlight: () => void;
  discordUrl?: string;
}

const NAV_ITEMS: { id: ActiveTab; label: string; shortLabel: string; icon: typeof PlaneTakeoff }[] = [
  { id: 'fids', label: 'الرحلات', shortLabel: 'الرحلات', icon: Globe },
  { id: 'eticket', label: 'التذاكر', shortLabel: 'التذاكر', icon: Ticket },
  { id: 'directory', label: 'الدليل', shortLabel: 'الدليل', icon: BookOpen },
  { id: 'news', label: 'الأخبار', shortLabel: 'الأخبار', icon: Newspaper },
  { id: 'rules', label: 'القوانين', shortLabel: 'القوانين', icon: Scale },
  { id: 'support', label: 'الشكاوى', shortLabel: 'الشكاوى', icon: MessageSquareWarning },
  { id: 'apply', label: 'تسجيل شركة', shortLabel: 'تسجيل', icon: Building2 },
  { id: 'staff', label: 'الاعتماد', shortLabel: 'الاعتماد', icon: ShieldCheck },
];

export default function Navbar({
  activeTab,
  onSelectTab,
  authSession,
  onQuickAddFlight,
  discordUrl,
}: NavbarProps) {
  const safeDiscordUrl =
    discordUrl && discordUrl.startsWith('https://') ? discordUrl : '';

  return (
    <>
      {/* Royal Navy Top Bar */}
      <header className="sticky top-0 z-40 border-b border-[#163156] bg-[#0b1f3a] text-white shadow-sm">
        <div className="mx-auto flex h-14 md:h-16 max-w-7xl items-center justify-between gap-3 lg:gap-5 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Single-line Brand wordmark */}
          <button
            type="button"
            onClick={() => onSelectTab('fids')}
            className="flex items-center gap-2.5 text-sm sm:text-base lg:text-lg font-bold tracking-tight text-white transition-opacity hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c99a3e] rounded-md"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#c99a3e]/50 bg-[#c99a3e]/15 text-[#e6c276]">
              <PlaneTakeoff className="h-4 w-4" aria-hidden="true" />
            </span>
            <span>اتحاد النقل الجوي · IATA PTFS</span>
          </button>

          {/* Zone 2: Desktop Single-line Navigation Links */}
          <nav
            aria-label="التنقل الرئيسي"
            className="hidden lg:flex items-center gap-4 xl:gap-5 text-sm font-medium"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`relative py-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c99a3e] rounded-sm ${
                    isActive
                      ? 'text-[#f0d18a]'
                      : 'text-slate-200 hover:text-white'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span className="absolute inset-x-0 -bottom-[17px] h-0.5 bg-[#c99a3e]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Discord Link + Admin/Airline Add Flight button */}
          <div className="flex items-center gap-2 shrink-0 min-w-[1px]">
            {safeDiscordUrl && (
              <a
                href={safeDiscordUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-[#c99a3e]/50 bg-[#c99a3e]/12 px-3 py-1.5 text-xs font-bold text-[#f0d18a] transition-colors hover:bg-[#c99a3e]/25 whitespace-nowrap shrink-0"
              >
                <span>الديسكورد</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            )}
            {authSession.role !== 'none' && (
              <button
                type="button"
                onClick={onQuickAddFlight}
                className="rounded-lg bg-[#c99a3e] px-3 sm:px-3.5 py-1.5 sm:py-2 text-xs sm:text-sm font-bold text-[#0b1f3a] transition-colors hover:bg-[#dcb25c] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                {authSession.role === 'airline' ? 'إضافة رحلة جديدة' : 'إضافة رحلة'}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile & Tablet Bottom Navigation Bar */}
      <nav
        aria-label="التنقل للهواتف"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/98 backdrop-blur-md shadow-[0_-2px_12px_rgba(11,31,58,0.06)] lg:hidden pb-[env(safe-area-inset-bottom)]"
      >
        <div className="flex h-14 items-center overflow-x-auto no-scrollbar px-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative flex min-h-[44px] min-w-[64px] flex-1 shrink-0 flex-col items-center justify-center gap-0.5 px-1.5 text-[10px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'text-[#0b1f3a]'
                    : 'text-slate-500 hover:text-[#0b1f3a]'
                }`}
              >
                {isActive && (
                  <span className="absolute top-0 inset-x-2.5 h-0.5 rounded-full bg-[#c99a3e]" />
                )}
                <Icon
                  className={`h-4 w-4 ${isActive ? 'text-[#b88a32]' : ''}`}
                  aria-hidden="true"
                />
                <span>{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
