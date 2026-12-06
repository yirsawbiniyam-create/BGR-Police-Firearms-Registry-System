import React, { useState, useEffect } from 'react';
import { SystemProvider, useSystem } from './context/SystemContext.tsx';
import { FirearmRegistration } from './types/index.ts';
import { LoginForm } from './components/LoginForm.tsx';
import { Navbar } from './components/Navbar.tsx';
import { Dashboard } from './components/Dashboard.tsx';
import { DispatchFormView } from './components/DispatchFormView.tsx';
import { FirearmsList } from './components/FirearmsList.tsx';
import { ApprovalQueue } from './components/ApprovalQueue.tsx';
import { SystemSettings } from './components/SystemSettings.tsx';
import { IdCardView } from './components/IdCardView.tsx';
import { CertificateView } from './components/CertificateView.tsx';
import { PublicVerificationView } from './components/PublicVerificationView.tsx';
import { SystemDocumentation } from './components/SystemDocumentation.tsx';
import { ArmoryView } from './components/ArmoryView.tsx';
import { ArmoryReportsView } from './components/ArmoryReportsView.tsx';
import { DesktopOnlyGuard } from './components/DesktopOnlyGuard.tsx';
import {
  ArrowLeft,
  IdCard,
  FileText,
  PanelLeftOpen,
  PanelLeftClose,
  Maximize2,
  Minimize2,
} from 'lucide-react';

type AppView = 
  | 'dashboard' 
  | 'armory'
  | 'reports'
  | 'dispatch'
  | 'records' 
  | 'approvals' 
  | 'settings' 
  | 'documentation'
  | 'viewIdCard' 
  | 'viewCertificate';

const MainApp: React.FC = () => {
  const { user, records, branding } = useSystem();
  const [currentView, setCurrentView] = useState<AppView>('dashboard');
  const [activeRecord, setActiveRecord] = useState<FirearmRegistration | null>(null);
  const [dispatchPreselectId, setDispatchPreselectId] = useState<string | null>(null);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isBrowserFullscreen, setIsBrowserFullscreen] = useState(false);
  const [verifyIdParam] = useState<string | null>(() => {
    try {
      return new URLSearchParams(window.location.search).get('verify');
    } catch {
      return null;
    }
  });

  useEffect(() => {
    const handleFsChange = () => {
      setIsBrowserFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  const toggleBrowserFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setIsSidebarCollapsed(true);
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fallback: at least toggle sidebar collapse if iframe blocks native fullscreen
      setIsSidebarCollapsed((prev) => !prev);
    }
  };

  // When QR code is scanned: Isolated public verification view.
  // Strictly verifies authenticity and validity only; prevents entry into the main dashboard/system.
  if (verifyIdParam) {
    const cleanParam = decodeURIComponent(verifyIdParam).trim().toLowerCase();
    const normalizedParam = cleanParam.replace(/ቤጌፖ/g, 'ቤጉፖ');
    const targetRecord = records.find((r) => {
      const recId = (r.idCardNumber || '').toLowerCase();
      return recId === cleanParam || recId === normalizedParam || recId.replace(/ቤጌፖ/g, 'ቤጉፖ') === normalizedParam;
    }) || null;

    return (
      <PublicVerificationView
        registration={targetRecord}
        idNumber={verifyIdParam}
        branding={branding}
      />
    );
  }

  // If not authenticated, render Desktop-Enforced Login Screen
  if (!user) {
    return (
      <DesktopOnlyGuard branding={branding}>
        <LoginForm />
      </DesktopOnlyGuard>
    );
  }

  // Handlers
  const handleSelectRecord = (record: FirearmRegistration, targetView: 'idCard' | 'certificate') => {
    setActiveRecord(record);
    setCurrentView(targetView === 'idCard' ? 'viewIdCard' : 'viewCertificate');
  };

  return (
    <DesktopOnlyGuard branding={branding}>
      <div className="min-h-screen bg-slate-100 text-slate-900 flex flex-col lg:flex-row selection:bg-[#0B2240] selection:text-white">
        {/* Vertical Left Sidebar Navigation */}
        <Navbar
          currentView={currentView}
          isCollapsed={isSidebarCollapsed}
          onToggleCollapse={() => setIsSidebarCollapsed(true)}
          onNavigate={(view) => {
            setCurrentView(view);
            setActiveRecord(null);
          }}
        />

        {/* Right Content Area */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Compact Workspace Display Bar (Sidebar Toggle + Fullscreen) */}
          <div className="no-print hidden lg:flex items-center justify-between border-b border-slate-200 bg-white/90 px-6 py-2 backdrop-blur-xs sticky top-0 z-30">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsSidebarCollapsed((prev) => !prev)}
                className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-[#0B2240] hover:bg-[#0B2240] hover:text-white transition cursor-pointer"
              >
                {isSidebarCollapsed ? (
                  <>
                    <PanelLeftOpen className="h-3.5 w-3.5 text-amber-600" />
                    <span>ምናሌውን መልስ (Show Menu)</span>
                  </>
                ) : (
                  <>
                    <PanelLeftClose className="h-3.5 w-3.5" />
                    <span>ምናሌውን ደብቅ (ሰፊ እይታ)</span>
                  </>
                )}
              </button>
            </div>

            <button
              type="button"
              onClick={toggleBrowserFullscreen}
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-200 transition cursor-pointer"
            >
              {isBrowserFullscreen ? (
                <>
                  <Minimize2 className="h-3.5 w-3.5 text-amber-600" />
                  <span>ከሙሉ ስክሪን ውጣ</span>
                </>
              ) : (
                <>
                  <Maximize2 className="h-3.5 w-3.5 text-[#0B2240]" />
                  <span>ሙሉ ስክሪን (Full Screen)</span>
                </>
              )}
            </button>
          </div>

          {/* Main Container */}
          <main
            className={`flex-1 py-6 w-full mx-auto transition-all ${
              isSidebarCollapsed ? 'px-4 md:px-6 max-w-none' : 'px-4 md:px-8 max-w-7xl'
            }`}
          >
        {/* VIEW 1: DASHBOARD */}
        {currentView === 'dashboard' && (
          <Dashboard
            onNavigateToRecord={handleSelectRecord}
            onNavigateToDispatch={() => setCurrentView('dispatch')}
            onNavigateToApprovals={() => setCurrentView('approvals')}
            onNavigateToArmory={() => setCurrentView('armory')}
            onNavigateToReports={() => setCurrentView('reports')}
          />
        )}

        {/* VIEW: COMMISSION ARMORY & INVENTORY */}
        {currentView === 'armory' && (
          <ArmoryView
            onNavigateToDispatchForm={(weaponId) => {
              setDispatchPreselectId(weaponId || null);
              setCurrentView('dispatch');
            }}
            onViewRecord={handleSelectRecord}
            onNavigateToApprovals={() => setCurrentView('approvals')}
            onNavigateToReports={() => setCurrentView('reports')}
          />
        )}

        {/* VIEW: DEDICATED ARMORY DISPATCH FORM & DISPATCHED LIST */}
        {currentView === 'dispatch' && (
          <DispatchFormView
            preselectedWeaponId={dispatchPreselectId}
            onClearPreselected={() => setDispatchPreselectId(null)}
            onViewRecord={handleSelectRecord}
            onNavigateToApproval={() => setCurrentView('approvals')}
            onNavigateToArmory={() => setCurrentView('armory')}
          />
        )}

        {/* VIEW: ARMORY & AMMUNITION REPORTS */}
        {currentView === 'reports' && (
          <ArmoryReportsView />
        )}

        {/* VIEW 4: MASTER RECORDS FILES (VIEW-ONLY SYNCED WITH PREVENTION) */}
        {currentView === 'records' && (
          <FirearmsList
            onSelectRecord={handleSelectRecord}
          />
        )}

        {/* VIEW 5: OFFICIAL APPROVAL QUEUE */}
        {currentView === 'approvals' && (
          <ApprovalQueue
            onViewRecord={handleSelectRecord}
          />
        )}

        {/* VIEW 6: SYSTEM ASSETS & BRANDING SETTINGS */}
        {currentView === 'settings' && (
          <SystemSettings />
        )}

        {/* VIEW: OFFICIAL SYSTEM DOCUMENTATION */}
        {currentView === 'documentation' && (
          <SystemDocumentation
            onBack={() => setCurrentView('dashboard')}
          />
        )}

        {/* VIEW 7: ATM-SIZED ID CARD (FRONT & BACK - ARMORY VIEW-ONLY) */}
        {currentView === 'viewIdCard' && activeRecord && (
          <div className="space-y-6">
            <div className="no-print flex items-center justify-between border-b border-slate-200 pb-4">
              <button
                onClick={() => setCurrentView('records')}
                className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer shadow-2xs"
              >
                <ArrowLeft className="h-4 w-4" /> ወደ ሰነዶች ዝርዝር ተመለስ
              </button>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setCurrentView('viewCertificate')}
                  className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-[#0B2240] hover:bg-slate-50 transition cursor-pointer shadow-2xs"
                >
                  <FileText className="h-4 w-4 text-amber-600" /> የA4 ሰርቲፊኬቱን እይ
                </button>
              </div>
            </div>

            <IdCardView
              registration={activeRecord}
              branding={branding}
              isApprover={user.role === 'OFFICIAL'}
              showPrintActions={true}
              allowPrint={false}
            />
          </div>
        )}

        {/* VIEW 8: A4 REGISTRATION CERTIFICATE (ARMORY VIEW-ONLY) */}
        {currentView === 'viewCertificate' && activeRecord && (
          <div className="space-y-6">
            <div className="no-print flex items-center justify-between border-b border-slate-200 pb-4">
              <button
                onClick={() => setCurrentView('records')}
                className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer shadow-2xs"
              >
                <ArrowLeft className="h-4 w-4" /> ወደ ሰነዶች ዝርዝር ተመለስ
              </button>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setCurrentView('viewIdCard')}
                  className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-[#0B2240] hover:bg-slate-50 transition cursor-pointer shadow-2xs"
                >
                  <IdCard className="h-4 w-4 text-amber-600" /> የኤቲኤም መታወቂያውን እይ
                </button>
              </div>
            </div>

            <CertificateView
              registration={activeRecord}
              branding={branding}
              onBack={() => setCurrentView('records')}
              showActions={true}
              allowPrint={false}
            />
          </div>
        )}
          </main>

          {/* Footer */}
          <footer className="no-print mt-auto border-t border-slate-200 bg-white py-4 text-center text-xs text-slate-600">
            <p className="font-semibold text-slate-700">
              የቤኒሻንጉል ጉሙዝ ክልል ፖሊስ ኮሚሽን የጦር መሳሪያ ግምጃ ቤት እና ቁጥጥር ሲስተም
            </p>
            <p className="text-[10px] text-slate-500 mt-0.5">
              የተዘጋጀው በቤኒሻንጉል ጉሙዝ ክልል ፖሊስ ኮሚሽን ቴክኖሎጂ ማስፋፊያና መረጃ ማዕከል (D.I BY) • Desktop-Only Secure Portal
            </p>
          </footer>
        </div>
      </div>
    </DesktopOnlyGuard>
  );
};

export default function App() {
  return (
    <SystemProvider>
      <MainApp />
    </SystemProvider>
  );
}
