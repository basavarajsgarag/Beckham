import React, { useEffect, useState } from 'react';
import { Menu, Clock, ChevronDown, MapPin, User } from 'lucide-react';
import { DockDoorInfo } from '../types/receiving';

interface TopHeaderProps {
  dockDoors: DockDoorInfo[];
  selectedDockDoorId: string;
  onSelectDockDoor: (id: string) => void;
  onOpenMobileNav: () => void;
}

export const TopHeader: React.FC<TopHeaderProps> = ({
  dockDoors,
  selectedDockDoorId,
  onSelectDockDoor,
  onOpenMobileNav,
}) => {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const formattedTime = now.toLocaleTimeString('en-US', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const formattedDate = now.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <header className="bg-white border-b border-slate-200/90 px-4 sm:px-6 py-3.5 shrink-0">
      <div className="flex flex-wrap items-center justify-between gap-4">
        {/* Left: Brand Title & Subtitle */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileNav}
            className="lg:hidden inline-flex items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 truncate">
              AI-Verified Dock-Door Receiving
            </h1>
            <p className="text-xs font-medium text-slate-500 truncate">
              Smart. Accurate. Automated.
            </p>
          </div>
        </div>

        {/* Right: Dock Door Selector, Current Time, User Profile */}
        <div className="flex flex-wrap items-center gap-3 sm:gap-4 shrink-0">
          {/* Dock Door Selector */}
          <div className="relative flex items-center">
            <MapPin className="pointer-events-none absolute left-3 h-4 w-4 text-blue-600" />
            <select
              aria-label="Select Dock Door"
              value={selectedDockDoorId}
              onChange={(e) => onSelectDockDoor(e.target.value)}
              className="appearance-none rounded-lg border border-slate-200 bg-[#F8FAFC] pl-9 pr-8 py-2 text-xs sm:text-sm font-semibold text-slate-800 hover:border-blue-300 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 cursor-pointer transition-colors"
            >
              {dockDoors.map((door) => (
                <option key={door.id} value={door.id}>
                  {door.label}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 h-4 w-4 text-slate-400" />
          </div>

          {/* Current Time */}
          <div className="hidden sm:flex items-center gap-2 rounded-lg border border-slate-200/80 bg-[#F8FAFC] px-3 py-1.5 text-slate-700">
            <Clock className="h-3.5 w-3.5 text-blue-600 shrink-0" />
            <div className="flex items-baseline gap-1.5">
              <span className="font-mono text-xs font-semibold tabular-nums text-slate-900">
                {formattedTime}
              </span>
              <span className="text-[11px] text-slate-500 whitespace-nowrap">
                {formattedDate}
              </span>
            </div>
          </div>

          {/* User Profile */}
          <div className="flex items-center gap-2.5 pl-1">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-50 border border-blue-200 text-blue-700 font-semibold text-xs shrink-0">
              <User className="h-4 w-4" />
            </div>
            <div className="hidden md:block text-left leading-tight">
              <div className="text-xs font-semibold text-slate-900 whitespace-nowrap">
                M. Vance
              </div>
              <div className="text-[11px] text-slate-500 whitespace-nowrap">
                Receiving Lead
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
