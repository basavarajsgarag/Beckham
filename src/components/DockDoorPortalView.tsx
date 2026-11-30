import React from 'react';
import { ArrowRight, ArrowLeft, Radio } from 'lucide-react';
import { ReconciledASNState } from '../types/receiving';

interface DockDoorPortalViewProps {
  reconciled: ReconciledASNState;
  dockDoorId: string;
  isScanning: boolean;
}

export const DockDoorPortalView: React.FC<DockDoorPortalViewProps> = ({
  reconciled,
  dockDoorId,
  isScanning,
}) => {
  const {
    antennaStats,
    stackLight,
    ir1Triggered,
    ir2Triggered,
    irDirection,
    matchedDetectedCount,
    expectedCount,
    extraCartonCount,
    missingEpcs,
    strayEpcs,
    receivingStatus,
  } = reconciled;

  const ant1 = antennaStats.find((a) => a.antennaId === 'ANT-1');
  const ant2 = antennaStats.find((a) => a.antennaId === 'ANT-2');
  const ant3 = antennaStats.find((a) => a.antennaId === 'ANT-3');
  const ant4 = antennaStats.find((a) => a.antennaId === 'ANT-4');

  const statusTone =
    stackLight === 'green'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : stackLight === 'red'
        ? 'bg-red-50 text-red-700 border-red-200'
        : 'bg-amber-50 text-amber-800 border-amber-200';

  const statusLabel = isScanning
    ? 'Active Pallet Transit'
    : receivingStatus === 'WMS Committed'
      ? 'Portal Clear · Committed'
      : receivingStatus === 'Inbound Complete'
        ? 'Portal Verified · Clear'
        : receivingStatus === 'Hold — Exceptions'
          ? 'Hold · Exception Detected'
          : 'Pending Verification';

  const formatRssi = (rssi: number | null | undefined) =>
    rssi !== null && rssi !== undefined ? `${rssi} dBm` : 'Idle';

  return (
    <div className="flex flex-col h-full rounded-xl bg-white border border-slate-200/90 shadow-xs overflow-hidden">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 border-b border-slate-100">
        <div>
          <h2 className="text-sm font-bold text-slate-900">
            Dock Door Portal View
          </h2>
          <p className="text-xs text-slate-500">
            {dockDoorId} · 4-Port UHF Portal &amp; Dual IR Gate (Simulated)
          </p>
        </div>
        <div
          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${statusTone}`}
        >
          <Radio className="h-3.5 w-3.5" />
          <span>{statusLabel}</span>
        </div>
      </div>

      {/* Portal Schematic Illustration */}
      <div className="relative flex-1 bg-gradient-to-b from-[#F5F8FD] to-[#EBF2FB] p-4 flex flex-col justify-between min-h-[380px]">
        {/* Direction Top Bar */}
        <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 mb-2">
          <div
            className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 border ${
              irDirection === 'Inbound'
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-white/80 text-slate-500 border-slate-200'
            }`}
          >
            <span>EXTERIOR · INBOUND</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </div>
          <div className="text-[11px] font-mono text-slate-500 tabular-nums">
            {reconciled.asn.palletId} · {matchedDetectedCount}/{expectedCount} Matched
          </div>
          <div
            className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 border ${
              irDirection === 'Outbound'
                ? 'bg-amber-600 text-white border-amber-600'
                : 'bg-white/80 text-slate-500 border-slate-200'
            }`}
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>STAGING · OUTBOUND</span>
          </div>
        </div>

        {/* Precision SVG Portal Diagram */}
        <div className="relative w-full flex-1 flex items-center justify-center">
          <svg
            viewBox="0 0 640 360"
            className="w-full h-auto max-h-[340px]"
            role="img"
            aria-label="Industrial UHF RFID Dock Door Portal Schematic"
          >
            <defs>
              <pattern
                id="portalGrid"
                width="24"
                height="24"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M 24 0 L 0 0 0 24"
                  fill="none"
                  stroke="#CBD5E1"
                  strokeWidth="0.5"
                  strokeOpacity="0.45"
                />
              </pattern>
              <linearGradient id="steelPost" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#1E293B" />
                <stop offset="50%" stopColor="#334155" />
                <stop offset="100%" stopColor="#0F172A" />
              </linearGradient>
              <linearGradient id="rfFieldLeft" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#3B82F6" stopOpacity="0.0" />
              </linearGradient>
              <linearGradient id="rfFieldRight" x1="1" y1="0" x2="0" y2="0">
                <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#3B82F6" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {/* Technical Floor / Bay Grid */}
            <rect x="0" y="0" width="640" height="360" rx="12" fill="url(#portalGrid)" />

            {/* Dock Concrete Floor Slab */}
            <polygon
              points="40,295 600,295 630,348 10,348"
              fill="#DCE6F3"
              stroke="#B8C8DF"
              strokeWidth="1.5"
            />
            {/* Yellow Safety Lane Markings */}
            <line
              x1="150"
              y1="298"
              x2="120"
              y2="345"
              stroke="#F59E0B"
              strokeWidth="4"
              strokeDasharray="10 6"
            />
            <line
              x1="490"
              y1="298"
              x2="520"
              y2="345"
              stroke="#F59E0B"
              strokeWidth="4"
              strokeDasharray="10 6"
            />

            {/* Warehouse Bay Door Background */}
            <rect
              x="165"
              y="48"
              width="310"
              height="247"
              fill="#F8FAFC"
              stroke="#CBD5E1"
              strokeWidth="2"
            />
            {/* Roll-up door slats */}
            {[74, 98, 122, 146].map((y) => (
              <line
                key={y}
                x1="168"
                y1={y}
                x2="472"
                y2={y}
                stroke="#E2E8F0"
                strokeWidth="1.5"
              />
            ))}

            {/* RF Read Zones (conical glow from antennas) */}
            <polygon points="158,108 320,145 320,210 158,136" fill="url(#rfFieldLeft)" />
            <polygon points="158,204 320,180 320,270 158,242" fill="url(#rfFieldLeft)" />
            <polygon points="482,108 320,145 320,210 482,136" fill="url(#rfFieldRight)" />
            <polygon points="482,204 320,180 320,270 482,242" fill="url(#rfFieldRight)" />

            {/* Portal Steel Arch Frame */}
            {/* Left Vertical Column */}
            <rect x="138" y="42" width="22" height="260" rx="2" fill="url(#steelPost)" />
            {/* Right Vertical Column */}
            <rect x="480" y="42" width="22" height="260" rx="2" fill="url(#steelPost)" />
            {/* Top Crossbeam */}
            <rect x="132" y="32" width="376" height="22" rx="3" fill="#0F172A" />
            {/* Base Anchor Plates */}
            <rect x="128" y="294" width="42" height="10" rx="2" fill="#334155" />
            <rect x="470" y="294" width="42" height="10" rx="2" fill="#334155" />

            {/* GAO 4-Port UHF Reader Box on Top Beam */}
            <rect
              x="266"
              y="26"
              width="108"
              height="32"
              rx="4"
              fill="#1E3A8A"
              stroke="#60A5FA"
              strokeWidth="1.5"
            />
            <text
              x="320"
              y="41"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="9"
              fontWeight="700"
              fontFamily="JetBrains Mono, monospace"
            >
              GAO UHF 4-PORT
            </text>
            <text
              x="320"
              y="52"
              textAnchor="middle"
              fill="#93C5FD"
              fontSize="8"
              fontFamily="JetBrains Mono, monospace"
            >
              PORTAL READER
            </text>

            {/* Physical Stack Light Mounted on Top-Right of Portal */}
            <g transform="translate(454, 4)">
              <rect x="6" y="24" width="6" height="8" fill="#475569" />
              <rect
                x="2"
                y="2"
                width="14"
                height="24"
                rx="3"
                fill="#0F172A"
                stroke="#475569"
                strokeWidth="1"
              />
              {/* Red lens */}
              <circle
                cx="9"
                cy="7"
                r="3"
                fill={stackLight === 'red' ? '#EF4444' : '#450A0A'}
              />
              {/* Amber lens */}
              <circle
                cx="9"
                cy="14"
                r="3"
                fill={stackLight === 'amber' ? '#F59E0B' : '#451A03'}
              />
              {/* Green lens */}
              <circle
                cx="9"
                cy="21"
                r="3"
                fill={stackLight === 'green' ? '#22C55E' : '#052E16'}
              />
            </g>

            {/* Four UHF Panel Antennas */}
            {/* ANT-1 Top Left */}
            <g>
              <rect
                x="148"
                y="90"
                width="18"
                height="48"
                rx="3"
                fill="#FFFFFF"
                stroke="#2563EB"
                strokeWidth="2"
              />
              <path
                d="M 172 106 Q 182 114 172 122"
                fill="none"
                stroke="#2563EB"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              <path
                d="M 178 100 Q 192 114 178 128"
                fill="none"
                stroke="#60A5FA"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              {/* Label callout */}
              <rect
                x="14"
                y="88"
                width="112"
                height="44"
                rx="6"
                fill="#FFFFFF"
                stroke="#CBD5E1"
                strokeWidth="1"
              />
              <text x="24" y="105" fontSize="10" fontWeight="700" fill="#0F172A">
                ANT-1 (Top-L)
              </text>
              <text
                x="24"
                y="121"
                fontSize="10"
                fontWeight="600"
                fill="#2563EB"
                fontFamily="JetBrains Mono, monospace"
              >
                {formatRssi(ant1?.avgRssiDbm)} · {ant1?.readCount ?? 0} rds
              </text>
              <line x1="126" y1="110" x2="148" y2="110" stroke="#94A3B8" strokeWidth="1" />
            </g>

            {/* ANT-3 Bottom Left */}
            <g>
              <rect
                x="148"
                y="198"
                width="18"
                height="48"
                rx="3"
                fill="#FFFFFF"
                stroke="#2563EB"
                strokeWidth="2"
              />
              <path
                d="M 172 214 Q 182 222 172 230"
                fill="none"
                stroke="#2563EB"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              <path
                d="M 178 208 Q 192 222 178 236"
                fill="none"
                stroke="#60A5FA"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <rect
                x="14"
                y="198"
                width="112"
                height="44"
                rx="6"
                fill="#FFFFFF"
                stroke="#CBD5E1"
                strokeWidth="1"
              />
              <text x="24" y="215" fontSize="10" fontWeight="700" fill="#0F172A">
                ANT-3 (Bot-L)
              </text>
              <text
                x="24"
                y="231"
                fontSize="10"
                fontWeight="600"
                fill="#2563EB"
                fontFamily="JetBrains Mono, monospace"
              >
                {formatRssi(ant3?.avgRssiDbm)} · {ant3?.readCount ?? 0} rds
              </text>
              <line x1="126" y1="220" x2="148" y2="220" stroke="#94A3B8" strokeWidth="1" />
            </g>

            {/* ANT-2 Top Right */}
            <g>
              <rect
                x="474"
                y="90"
                width="18"
                height="48"
                rx="3"
                fill="#FFFFFF"
                stroke="#2563EB"
                strokeWidth="2"
              />
              <path
                d="M 468 106 Q 458 114 468 122"
                fill="none"
                stroke="#2563EB"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              <path
                d="M 462 100 Q 448 114 462 128"
                fill="none"
                stroke="#60A5FA"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <rect
                x="514"
                y="88"
                width="112"
                height="44"
                rx="6"
                fill="#FFFFFF"
                stroke="#CBD5E1"
                strokeWidth="1"
              />
              <text x="524" y="105" fontSize="10" fontWeight="700" fill="#0F172A">
                ANT-2 (Top-R)
              </text>
              <text
                x="524"
                y="121"
                fontSize="10"
                fontWeight="600"
                fill="#2563EB"
                fontFamily="JetBrains Mono, monospace"
              >
                {formatRssi(ant2?.avgRssiDbm)} · {ant2?.readCount ?? 0} rds
              </text>
              <line x1="492" y1="110" x2="514" y2="110" stroke="#94A3B8" strokeWidth="1" />
            </g>

            {/* ANT-4 Bottom Right */}
            <g>
              <rect
                x="474"
                y="198"
                width="18"
                height="48"
                rx="3"
                fill="#FFFFFF"
                stroke={strayEpcs.length > 0 ? '#D97706' : '#2563EB'}
                strokeWidth="2"
              />
              <path
                d="M 468 214 Q 458 222 468 230"
                fill="none"
                stroke="#2563EB"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              <path
                d="M 462 208 Q 448 222 462 236"
                fill="none"
                stroke="#60A5FA"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <rect
                x="514"
                y="198"
                width="112"
                height="44"
                rx="6"
                fill="#FFFFFF"
                stroke={strayEpcs.length > 0 ? '#F59E0B' : '#CBD5E1'}
                strokeWidth="1"
              />
              <text x="524" y="215" fontSize="10" fontWeight="700" fill="#0F172A">
                ANT-4 (Bot-R)
              </text>
              <text
                x="524"
                y="231"
                fontSize="10"
                fontWeight="600"
                fill={strayEpcs.length > 0 ? '#D97706' : '#2563EB'}
                fontFamily="JetBrains Mono, monospace"
              >
                {formatRssi(ant4?.avgRssiDbm)} · {ant4?.readCount ?? 0} rds
              </text>
              <line x1="492" y1="220" x2="514" y2="220" stroke="#94A3B8" strokeWidth="1" />
            </g>

            {/* IR Photoelectric Sensors (IR-1 Entry, IR-2 Exit) */}
            {/* IR-1 Post Left */}
            <g>
              <rect x="195" y="254" width="12" height="46" rx="2" fill="#0F172A" />
              <circle
                cx="201"
                cy="265"
                r="4"
                fill={ir1Triggered ? '#EF4444' : '#94A3B8'}
              />
              <line
                x1="201"
                y1="265"
                x2="201"
                y2="306"
                stroke={ir1Triggered ? '#EF4444' : '#94A3B8'}
                strokeWidth="1.5"
                strokeDasharray="3 3"
              />
              <rect
                x="156"
                y="314"
                width="90"
                height="24"
                rx="4"
                fill="#FFFFFF"
                stroke={ir1Triggered ? '#EF4444' : '#CBD5E1'}
              />
              <text
                x="201"
                y="329"
                textAnchor="middle"
                fontSize="9.5"
                fontWeight="700"
                fill={ir1Triggered ? '#DC2626' : '#475569'}
                fontFamily="JetBrains Mono, monospace"
              >
                IR-1: {ir1Triggered ? 'BEAM BREAK' : 'CLEAR'}
              </text>
            </g>

            {/* IR-2 Post Right */}
            <g>
              <rect x="433" y="254" width="12" height="46" rx="2" fill="#0F172A" />
              <circle
                cx="439"
                cy="265"
                r="4"
                fill={ir2Triggered ? '#EF4444' : '#94A3B8'}
              />
              <line
                x1="439"
                y1="265"
                x2="439"
                y2="306"
                stroke={ir2Triggered ? '#EF4444' : '#94A3B8'}
                strokeWidth="1.5"
                strokeDasharray="3 3"
              />
              <rect
                x="394"
                y="314"
                width="90"
                height="24"
                rx="4"
                fill="#FFFFFF"
                stroke={ir2Triggered ? '#EF4444' : '#CBD5E1'}
              />
              <text
                x="439"
                y="329"
                textAnchor="middle"
                fontSize="9.5"
                fontWeight="700"
                fill={ir2Triggered ? '#DC2626' : '#475569'}
                fontFamily="JetBrains Mono, monospace"
              >
                IR-2: {ir2Triggered ? 'BEAM BREAK' : 'CLEAR'}
              </text>
            </g>

            {/* Pallet & Tagged Cartons */}
            <g transform="translate(242, 162)">
              {/* Wooden Pallet Base */}
              <rect
                x="8"
                y="112"
                width="140"
                height="16"
                rx="2"
                fill="#B45309"
                stroke="#78350F"
                strokeWidth="1.5"
              />
              <rect x="18" y="116" width="24" height="8" fill="#451A03" />
              <rect x="66" y="116" width="24" height="8" fill="#451A03" />
              <rect x="114" y="116" width="24" height="8" fill="#451A03" />
              {/* Pallet Jack Forks & Handle */}
              <rect x="2" y="128" width="152" height="6" rx="2" fill="#334155" />
              <circle cx="24" cy="136" r="5" fill="#0F172A" />
              <circle cx="132" cy="136" r="5" fill="#0F172A" />
              <line
                x1="8"
                y1="128"
                x2="-16"
                y2="72"
                stroke="#334155"
                strokeWidth="4"
                strokeLinecap="round"
              />

              {/* Stacked Tagged Cartons (3x2 grid + conditional missing/extra) */}
              {/* Bottom Row */}
              <g>
                <rect
                  x="14"
                  y="70"
                  width="40"
                  height="40"
                  rx="3"
                  fill="#DBEAFE"
                  stroke="#2563EB"
                  strokeWidth="1.5"
                />
                <rect x="20" y="76" width="14" height="6" rx="1" fill="#2563EB" />
                <text x="34" y="102" textAnchor="middle" fontSize="8" fontWeight="700" fill="#1E40AF">
                  EPC
                </text>
              </g>
              <g>
                <rect
                  x="58"
                  y="70"
                  width="40"
                  height="40"
                  rx="3"
                  fill="#DBEAFE"
                  stroke="#2563EB"
                  strokeWidth="1.5"
                />
                <rect x="64" y="76" width="14" height="6" rx="1" fill="#2563EB" />
                <text x="78" y="102" textAnchor="middle" fontSize="8" fontWeight="700" fill="#1E40AF">
                  EPC
                </text>
              </g>
              <g>
                <rect
                  x="102"
                  y="70"
                  width="40"
                  height="40"
                  rx="3"
                  fill="#DBEAFE"
                  stroke="#2563EB"
                  strokeWidth="1.5"
                />
                <rect x="108" y="76" width="14" height="6" rx="1" fill="#2563EB" />
                <text x="122" y="102" textAnchor="middle" fontSize="8" fontWeight="700" fill="#1E40AF">
                  EPC
                </text>
              </g>

              {/* Top Row */}
              <g>
                <rect
                  x="14"
                  y="26"
                  width="40"
                  height="40"
                  rx="3"
                  fill="#DCFCE7"
                  stroke="#16A34A"
                  strokeWidth="1.5"
                />
                <rect x="20" y="32" width="14" height="6" rx="1" fill="#16A34A" />
                <text x="34" y="58" textAnchor="middle" fontSize="8" fontWeight="700" fill="#166534">
                  TAG
                </text>
              </g>

              {/* Middle Top Slot: Missing / Unread OR Normal */}
              {missingEpcs.length > 0 ? (
                <g>
                  <rect
                    x="58"
                    y="26"
                    width="40"
                    height="40"
                    rx="3"
                    fill="#FEF2F2"
                    stroke="#DC2626"
                    strokeWidth="1.5"
                    strokeDasharray="4 3"
                  />
                  <text
                    x="78"
                    y="45"
                    textAnchor="middle"
                    fontSize="8"
                    fontWeight="700"
                    fill="#DC2626"
                  >
                    MISS
                  </text>
                  <text
                    x="78"
                    y="56"
                    textAnchor="middle"
                    fontSize="7.5"
                    fontWeight="600"
                    fill="#DC2626"
                  >
                    ({missingEpcs.length})
                  </text>
                </g>
              ) : (
                <g>
                  <rect
                    x="58"
                    y="26"
                    width="40"
                    height="40"
                    rx="3"
                    fill="#DCFCE7"
                    stroke="#16A34A"
                    strokeWidth="1.5"
                  />
                  <rect x="64" y="32" width="14" height="6" rx="1" fill="#16A34A" />
                  <text x="78" y="58" textAnchor="middle" fontSize="8" fontWeight="700" fill="#166534">
                    TAG
                  </text>
                </g>
              )}

              {/* Right Top Slot: Purple Extra Carton OR Normal */}
              {extraCartonCount > 0 ? (
                <g>
                  <rect
                    x="102"
                    y="26"
                    width="40"
                    height="40"
                    rx="3"
                    fill="#F3E8FF"
                    stroke="#7C3AED"
                    strokeWidth="2"
                  />
                  <rect x="108" y="32" width="14" height="6" rx="1" fill="#7C3AED" />
                  <text
                    x="122"
                    y="55"
                    textAnchor="middle"
                    fontSize="8"
                    fontWeight="700"
                    fill="#6D28D9"
                  >
                    +EXTRA
                  </text>
                </g>
              ) : (
                <g>
                  <rect
                    x="102"
                    y="26"
                    width="40"
                    height="40"
                    rx="3"
                    fill="#DCFCE7"
                    stroke="#16A34A"
                    strokeWidth="1.5"
                  />
                  <rect x="108" y="32" width="14" height="6" rx="1" fill="#16A34A" />
                  <text x="122" y="58" textAnchor="middle" fontSize="8" fontWeight="700" fill="#166534">
                    TAG
                  </text>
                </g>
              )}
            </g>

            {/* Optional Adjacent Stationary Stray Carton on Right Rack */}
            {strayEpcs.length > 0 && (
              <g>
                <rect
                  x="536"
                  y="258"
                  width="76"
                  height="36"
                  rx="4"
                  fill="#FFFBEB"
                  stroke="#D97706"
                  strokeWidth="1.5"
                  strokeDasharray="4 2"
                />
                <text
                  x="574"
                  y="274"
                  textAnchor="middle"
                  fontSize="8.5"
                  fontWeight="700"
                  fill="#B45309"
                >
                  STRAY RACK TAG
                </text>
                <text
                  x="574"
                  y="286"
                  textAnchor="middle"
                  fontSize="8"
                  fontFamily="JetBrains Mono, monospace"
                  fill="#D97706"
                >
                  -74 dBm (Static)
                </text>
                <line
                  x1="536"
                  y1="270"
                  x2="492"
                  y2="232"
                  stroke="#F59E0B"
                  strokeWidth="1.5"
                  strokeDasharray="3 3"
                />
              </g>
            )}
          </svg>
        </div>

        {/* Bottom Portal Legend */}
        <div className="mt-2 pt-2.5 border-t border-blue-200/70 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-blue-600 inline-block" />
              Matched Tag
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-red-600 inline-block" />
              Missing / Unread
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-purple-600 inline-block" />
              Extra Carton
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-amber-500 inline-block" />
              Stray / Verify
            </span>
          </div>
          <span className="font-mono text-[11px] text-slate-500">
            2.0m × 2.4m Arch · EPC Gen2
          </span>
        </div>
      </div>
    </div>
  );
};
