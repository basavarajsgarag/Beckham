import React from 'react';
import {
  LayoutDashboard,
  FileSpreadsheet,
  Radio,
  Activity,
  BrainCircuit,
  AlertTriangle,
  ClipboardCheck,
  Database,
  BarChart3,
  Settings,
  X,
  FlaskConical,
} from 'lucide-react';
import { NavigationModule } from '../types/receiving';

interface SidebarProps {
  activeModule: NavigationModule;
  onSelectModule: (module: NavigationModule) => void;
  unresolvedExceptionCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: {
  id: NavigationModule;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'asn-management', label: 'ASN Management', icon: FileSpreadsheet },
  { id: 'live-rfid', label: 'Live RFID Monitoring', icon: Radio },
  { id: 'sensor-monitoring', label: 'Sensor Monitoring', icon: Activity },
  { id: 'ai-verification', label: 'AI Verification', icon: BrainCircuit },
  { id: 'receiving-exceptions', label: 'Receiving Exceptions', icon: AlertTriangle },
  { id: 'operator-inspection', label: 'Operator Inspection', icon: ClipboardCheck },
  { id: 'wms-sandbox', label: 'WMS Sandbox', icon: Database },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeModule,
  onSelectModule,
  unresolvedExceptionCount,
  mobileOpen,
  onCloseMobile,
}) => {
  const sidebarBody = (
    <div className="flex h-full flex-col bg-[#0B162C] text-slate-200 select-none">
      {/* Branding */}
      <div className="flex items-center justify-between px-5 py-5 border-b border-slate-800/80">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white shadow-sm">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="h-5 w-5"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M4 20V7a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v13" />
              <path d="M9 12a3 3 0 0 1 6 0" />
              <path d="M12 12v5" />
              <circle cx="12" cy="12" r="1" fill="currentColor" />
            </svg>
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold tracking-tight text-white truncate">
              Aperture Venture Studio
            </div>
            <div className="text-[11px] font-medium text-blue-300/90 truncate">
              Dock-Door AIoT Portal
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation Modules */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Main navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeModule === item.id;
          const showBadge =
            item.id === 'receiving-exceptions' && unresolvedExceptionCount > 0;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectModule(item.id);
                onCloseMobile();
              }}
              className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isActive
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? 'text-white' : 'text-slate-400'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {showBadge && (
                <span
                  className={`px-1.5 py-0.5 text-[11px] font-semibold rounded-md tabular-nums ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-amber-500/20 text-amber-300 border border-amber-400/30'
                  }`}
                >
                  {unresolvedExceptionCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom Simulated Demo Mode Indicator */}
      <div className="p-3.5 border-t border-slate-800/80">
        <div className="rounded-lg bg-[#122242] border border-blue-500/25 p-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
            <FlaskConical className="h-3.5 w-3.5 shrink-0" />
            <span>Simulated Demo Mode</span>
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-300/90">
            Using simulated Demo 3 RFID &amp; IR telemetry. Hardware adapter disconnected; no writes to live ERP.
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col border-r border-slate-800">
        {sidebarBody}
      </aside>

      {/* Mobile slide-over sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full shadow-xl">
            {sidebarBody}
          </aside>
        </div>
      )}
    </>
  );
};
