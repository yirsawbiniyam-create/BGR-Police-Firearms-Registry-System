import React from 'react';
import { useSystem } from '../context/SystemContext.tsx';
import {
  Send,
  FileText,
  CheckCircle,
  Settings,
  LogOut,
  BarChart2,
  Menu,
  X,
  BookOpen,
  Warehouse,
  FileBarChart2,
  ChevronRight,
  PanelLeftClose,
} from 'lucide-react';

interface NavbarProps {
  currentView: string;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
  onNavigate: (
    view:
      | 'dashboard'
      | 'armory'
      | 'reports'
      | 'dispatch'
      | 'records'
      | 'approvals'
      | 'settings'
      | 'documentation'
  ) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentView,
  isCollapsed = false,
  onToggleCollapse,
  onNavigate,
}) => {
  const { user, logout, branding, armoryWeapons } = useSystem();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  const pendingCount = armoryWeapons.filter((w) => w.status === 'የወጪ ጥያቄ').length;
  const isOfficial = user?.role === 'OFFICIAL';

  // Vertical Left Navigation Items ordered from Dashboard (ዳሽቦርድ) down to Documentation (ሰነድ)
  const navItems = isOfficial
    ? [
        { id: 'dashboard', label: 'ዳሽቦርድ', icon: BarChart2 },
        { id: 'armory', label: 'ግምጃ ቤት', icon: Warehouse },
        { id: 'dispatch', label: 'ወጪ የተደረጉ', icon: Send },
        { id: 'approvals', label: 'ማጽደቂያ', icon: CheckCircle, badge: pendingCount },
        { id: 'records', label: 'ማህደሮች', icon: FileText },
        { id: 'reports', label: 'ሪፖርቶች', icon: FileBarChart2 },
        { id: 'settings', label: 'ቅንብር', icon: Settings },
        { id: 'documentation', label: 'ሰነድ', icon: BookOpen },
      ]
    : [
        { id: 'dashboard', label: 'ዳሽቦርድ', icon: BarChart2 },
        { id: 'armory', label: 'ግምጃ ቤት', icon: Warehouse },
        { id: 'dispatch', label: '+ ወጪ ማድረጊያ', icon: Send },
        { id: 'approvals', label: 'ማጽደቂያ', icon: CheckCircle, badge: pendingCount },
        { id: 'records', label: 'ማህደሮች', icon: FileText },
        { id: 'reports', label: 'ሪፖርቶች', icon: FileBarChart2 },
        { id: 'settings', label: 'ቅንብር', icon: Settings },
        { id: 'documentation', label: 'ሰነድ', icon: BookOpen },
      ];

  return (
    <>
      {/* Desktop Vertical Left Sidebar */}
      {!isCollapsed && (
        <aside className="no-print hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:justify-between lg:sticky lg:top-0 lg:h-screen border-r border-[#163661] bg-[#0B2240] text-white shadow-md">
          <div className="flex flex-col min-h-0 flex-1">
            {/* Brand & Emblem Logo + Collapse Button */}
            <div className="flex items-center justify-between gap-2 border-b border-[#163661] px-3.5 py-4">
              <div
                onClick={() => onNavigate('dashboard')}
                className="flex items-center gap-2.5 cursor-pointer group min-w-0 flex-1"
              >
                <div className="h-14 w-14 overflow-hidden rounded-full border-2 border-amber-400 bg-white p-0.5 transition group-hover:scale-105 shadow-md shrink-0 flex items-center justify-center">
                  <img
                    src={branding.policeLogo}
                    alt="Police Crest"
                    className={`h-full w-full rounded-full bg-white ${
                      branding.policeLogo.startsWith('data:image/svg+xml')
                        ? 'object-contain'
                        : 'object-cover object-center'
                    }`}
                  />
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-xs font-black text-amber-300 tracking-wide leading-snug group-hover:text-amber-200 line-clamp-2">
                    {branding.commissionNameAm}
                  </span>
                  <span className="text-[10px] font-semibold text-sky-200/90 leading-tight mt-0.5 line-clamp-2">
                    {branding.processNameAm}
                  </span>
                </div>
              </div>

              {onToggleCollapse && (
                <button
                  type="button"
                  onClick={onToggleCollapse}
                  title="ምናሌውን ደብቅ / ሙሉ ስክሪን"
                  className="shrink-0 rounded-lg border border-white/15 bg-[#13345E] p-1.5 text-slate-200 hover:bg-amber-500 hover:text-slate-950 transition cursor-pointer"
                >
                  <PanelLeftClose className="h-4 w-4" />
                </button>
              )}
            </div>

          {/* Vertical Navigation List (ዳሽቦርድ -> ሰነድ) */}
          <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentView === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onNavigate(item.id as any)}
                  className={`w-full flex items-center justify-between gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-bold transition cursor-pointer ${
                    isActive
                      ? 'bg-amber-500 text-slate-950 shadow-xs'
                      : 'text-slate-100 hover:bg-[#13345E] hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {item.badge !== undefined && item.badge > 0 && (
                      <span
                        className={`rounded-md px-1.5 py-0.5 text-[10px] font-black tabular-nums ${
                          isActive ? 'bg-[#0B2240] text-amber-300' : 'bg-amber-500 text-slate-950'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                    {isActive && <ChevronRight className="h-3.5 w-3.5 opacity-80" />}
                  </div>
                </button>
              );
            })}
          </nav>
        </div>

        {/* User Profile & Logout Footer */}
        <div className="border-t border-[#163661] p-3 space-y-2.5 bg-[#081A33]">
          <div className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-[#13345E]/80 py-2.5 px-3">
            <div
              className={`h-2.5 w-2.5 rounded-full shrink-0 ${
                isOfficial ? 'bg-emerald-400' : 'bg-amber-400'
              }`}
            ></div>
            <div className="flex flex-col min-w-0">
              <span className="text-[11px] font-extrabold text-white leading-tight truncate">
                {user?.fullName}
              </span>
              <span className="text-[9.5px] font-mono text-amber-300 leading-tight truncate mt-0.5">
                {isOfficial
                  ? `የግዥ/ንብረት ሃላፊ (${user?.username})`
                  : `ግምጃ ቤት አድሚን (${user?.username})`}
              </span>
            </div>
          </div>

          <button
            onClick={logout}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#13345E] py-2 px-3 text-xs font-bold text-slate-200 hover:bg-rose-600 hover:border-rose-500 hover:text-white transition cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>ውጣ (Logout)</span>
          </button>
        </div>
      </aside>
      )}

      {/* Mobile / Narrow Fallback Top Header */}
      <header className="no-print sticky top-0 z-40 border-b border-[#163661] bg-[#0B2240] text-white shadow-sm lg:hidden">
        <div className="flex items-center justify-between px-4 py-3">
          <div
            onClick={() => onNavigate('dashboard')}
            className="flex items-center gap-2.5 cursor-pointer"
          >
            <div className="h-11 w-11 overflow-hidden rounded-full border-2 border-amber-400 bg-white p-0.5 shrink-0 flex items-center justify-center">
              <img
                src={branding.policeLogo}
                alt="Police Crest"
                className={`h-full w-full rounded-full bg-white ${
                  branding.policeLogo.startsWith('data:image/svg+xml')
                    ? 'object-contain'
                    : 'object-cover object-center'
                }`}
              />
            </div>
            <span className="text-xs font-black text-amber-300 truncate">
              {branding.commissionNameAm}
            </span>
          </div>

          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="rounded-xl border border-white/20 bg-[#13345E] p-2 text-white"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-[#163661] bg-[#0B2240] p-3 space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentView === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    onNavigate(item.id as any);
                    setMobileMenuOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-xl p-2.5 text-xs font-bold ${
                    isActive ? 'bg-amber-500 text-slate-950' : 'text-slate-100 hover:bg-[#13345E]'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </div>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="rounded-md bg-amber-400 px-2 py-0.5 text-[10px] font-bold text-slate-950">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
            <div className="border-t border-[#163661] pt-3 flex items-center justify-between px-1">
              <span className="text-xs text-slate-200">{user?.fullName}</span>
              <button
                onClick={logout}
                className="flex items-center gap-1 text-xs text-rose-300 font-bold"
              >
                <LogOut className="h-3.5 w-3.5" /> ውጣ
              </button>
            </div>
          </div>
        )}
      </header>
    </>
  );
};
