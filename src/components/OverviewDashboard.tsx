import React from 'react';
import {
  Package,
  Radio,
  AlertTriangle,
  PackagePlus,
  CheckCircle2,
  ShieldAlert,
  ArrowUpRight,
  Play,
  Pause,
  RotateCcw,
  Zap,
  ChevronRight,
} from 'lucide-react';
import {
  ASNRecord,
  NavigationModule,
  ReceivingException,
  ReconciledASNState,
  ScenarioId,
  UHFReadEvent,
} from '../types/receiving';
import { SCENARIO_META } from '../data/demoData';
import { DockDoorPortalView } from './DockDoorPortalView';

interface OverviewDashboardProps {
  reconciled: ReconciledASNState;
  allAsnStates: ReconciledASNState[];
  activeScenario: ScenarioId;
  onRunScenario: (scenario: ScenarioId) => void;
  onSelectAsn: (asnNumber: string) => void;
  onNavigate: (module: NavigationModule) => void;
  onOpenException: (exception: ReceivingException) => void;
  onFilterExceptionsExtra: () => void;
  recentReads: UHFReadEvent[];
  isStreaming: boolean;
  onToggleStreaming: () => void;
  onInjectReadBurst: () => void;
  onResetDemo: () => void;
  isScanning: boolean;
}

const EXCEPTION_TYPE_LABELS: Record<ReceivingException['type'], string> = {
  missing_unread: 'Missing / Unread',
  extra_carton: 'Extra Carton',
  stray_read: 'Stray Read',
  ir_sequence_fault: 'IR Sequence Fault',
};

export const OverviewDashboard: React.FC<OverviewDashboardProps> = ({
  reconciled,
  allAsnStates,
  activeScenario,
  onRunScenario,
  onSelectAsn,
  onNavigate,
  onOpenException,
  onFilterExceptionsExtra,
  recentReads,
  isStreaming,
  onToggleStreaming,
  onInjectReadBurst,
  onResetDemo,
  isScanning,
}) => {
  const {
    asn,
    expectedCount,
    matchedDetectedCount,
    detectionPct,
    cartonsRequiringVerification,
    extraCartonCount,
    receivingStatus,
    stackLight,
    stackLightReason,
    antennaStats,
    exceptions,
    comparisonMessage,
    missingEpcs,
  } = reconciled;

  const maxBarValue = Math.max(expectedCount, matchedDetectedCount, 1);

  const statusTone =
    receivingStatus === 'Inbound Complete' || receivingStatus === 'WMS Committed'
      ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
      : receivingStatus === 'Hold — Exceptions'
        ? 'text-red-700 bg-red-50 border-red-200'
        : 'text-amber-800 bg-amber-50 border-amber-200';

  const formatTimeOnly = (iso: string) => {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toISOString().slice(11, 23);
  };

  return (
    <div className="space-y-5">
      {/* Scenario Simulator Toolbar */}
      <div className="rounded-xl bg-white border border-slate-200/90 px-4 py-3 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-600 mr-1 whitespace-nowrap">
            Demo 3 Scenario Simulator:
          </span>
          {(Object.keys(SCENARIO_META) as ScenarioId[]).map((scenarioId) => {
            const active = activeScenario === scenarioId;
            return (
              <button
                key={scenarioId}
                type="button"
                onClick={() => onRunScenario(scenarioId)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                  active
                    ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                    : 'bg-[#F8FAFC] text-slate-700 border-slate-200 hover:bg-blue-50 hover:text-blue-700 hover:border-blue-200'
                }`}
                title={SCENARIO_META[scenarioId].description}
              >
                {SCENARIO_META[scenarioId].shortLabel}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onInjectReadBurst}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Zap className="h-3.5 w-3.5" />
            <span>Simulate Read Burst</span>
          </button>
          <button
            type="button"
            onClick={onToggleStreaming}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isStreaming
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
            }`}
          >
            {isStreaming ? (
              <>
                <Pause className="h-3.5 w-3.5" />
                <span>Live Feed: Active</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" />
                <span>Live Feed: Paused</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onResetDemo}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white text-slate-600 border border-slate-200 hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* TOP 5 KPI CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* KPI 1: Active ASN & Expected Cartons */}
        <button
          type="button"
          onClick={() => onNavigate('asn-management')}
          className="text-left rounded-xl bg-white border border-slate-200/90 p-4 shadow-xs hover:border-blue-300 hover:shadow-sm transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              Active ASN &amp; Expected
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <Package className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 tabular-nums">
              {expectedCount}
            </span>
            <span className="text-xs font-medium text-slate-500">cartons</span>
          </div>
          <div className="mt-2 flex items-center justify-between text-xs">
            <span className="font-mono font-semibold text-blue-700 truncate">
              {asn.asnNumber}
            </span>
            <ArrowUpRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-blue-600 shrink-0" />
          </div>
        </button>

        {/* KPI 2: Detected Cartons & Detection Percentage */}
        <button
          type="button"
          onClick={() => onNavigate('live-rfid')}
          className="text-left rounded-xl bg-white border border-slate-200/90 p-4 shadow-xs hover:border-blue-300 hover:shadow-sm transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              Detected Cartons
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <Radio className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2.5 flex items-baseline justify-between gap-2">
            <div>
              <span className="text-2xl font-bold text-slate-900 tabular-nums">
                {matchedDetectedCount}
              </span>
              <span className="text-xs font-medium text-slate-500 ml-1 tabular-nums">
                / {expectedCount} unique
              </span>
            </div>
            <span
              className={`text-sm font-bold tabular-nums ${
                detectionPct === 100 ? 'text-emerald-600' : 'text-blue-600'
              }`}
            >
              {detectionPct}%
            </span>
          </div>
          <div className="mt-2.5 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                detectionPct === 100 ? 'bg-emerald-500' : 'bg-blue-600'
              }`}
              style={{ width: `${detectionPct}%` }}
            />
          </div>
        </button>

        {/* KPI 3: Cartons Requiring Verification */}
        <button
          type="button"
          onClick={() => onNavigate('receiving-exceptions')}
          className="text-left rounded-xl bg-white border border-slate-200/90 p-4 shadow-xs hover:border-amber-300 hover:shadow-sm transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              Requiring Verification
            </span>
            <span
              className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                cartonsRequiringVerification > 0
                  ? 'bg-amber-50 text-amber-600'
                  : 'bg-emerald-50 text-emerald-600'
              }`}
            >
              <AlertTriangle className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span
              className={`text-2xl font-bold tabular-nums ${
                cartonsRequiringVerification > 0
                  ? 'text-amber-600'
                  : 'text-emerald-600'
              }`}
            >
              {cartonsRequiringVerification}
            </span>
            <span className="text-xs font-medium text-slate-500">
              {cartonsRequiringVerification === 1 ? 'item' : 'items'}
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
            <span className="truncate">
              {cartonsRequiringVerification > 0
                ? 'Open exception queue'
                : 'No pending verifications'}
            </span>
            <ArrowUpRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-amber-600 shrink-0" />
          </div>
        </button>

        {/* KPI 4: Extra Carton Count (Purple) */}
        <button
          type="button"
          onClick={onFilterExceptionsExtra}
          className="text-left rounded-xl bg-white border border-slate-200/90 p-4 shadow-xs hover:border-purple-300 hover:shadow-sm transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              Extra Carton Count
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-50 text-purple-600">
              <PackagePlus className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span
              className={`text-2xl font-bold tabular-nums ${
                extraCartonCount > 0 ? 'text-purple-700' : 'text-slate-900'
              }`}
            >
              {extraCartonCount}
            </span>
            <span className="text-xs font-medium text-slate-500">
              unlisted EPCs
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
            <span className="truncate">
              {extraCartonCount > 0
                ? 'Not in ASN manifest'
                : 'Zero unmanifested tags'}
            </span>
            <ArrowUpRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-purple-600 shrink-0" />
          </div>
        </button>

        {/* KPI 5: Receiving Completion Status */}
        <button
          type="button"
          onClick={() => onNavigate('wms-sandbox')}
          className="text-left rounded-xl bg-white border border-slate-200/90 p-4 shadow-xs hover:border-blue-300 hover:shadow-sm transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              Receiving Status
            </span>
            <span
              className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                stackLight === 'green'
                  ? 'bg-emerald-50 text-emerald-600'
                  : stackLight === 'red'
                    ? 'bg-red-50 text-red-600'
                    : 'bg-amber-50 text-amber-600'
              }`}
            >
              {stackLight === 'green' ? (
                <CheckCircle2 className="h-4 w-4" />
              ) : (
                <ShieldAlert className="h-4 w-4" />
              )}
            </span>
          </div>
          <div className="mt-2.5">
            <span
              className={`inline-block rounded-md border px-2 py-0.5 text-xs font-bold ${statusTone}`}
            >
              {receivingStatus}
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
            <span className="truncate">
              {reconciled.isWmsCommitted
                ? 'Committed to WMS Sandbox'
                : reconciled.wmsReadyToCommit
                  ? 'Ready for WMS commit'
                  : 'WMS auto-commit blocked'}
            </span>
            <ArrowUpRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-blue-600 shrink-0" />
          </div>
        </button>
      </div>

      {/* MAIN THREE-COLUMN LAYOUT */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* LEFT COLUMN: Dock Door Portal View */}
        <div className="xl:col-span-5">
          <DockDoorPortalView
            reconciled={reconciled}
            dockDoorId={asn.dockDoorId}
            isScanning={isScanning}
          />
        </div>

        {/* CENTER COLUMN: ASN Comparison + Exception Summary */}
        <div className="xl:col-span-4 flex flex-col gap-5">
          {/* ASN Comparison Panel */}
          <div className="rounded-xl bg-white border border-slate-200/90 p-5 shadow-xs">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  ASN Comparison
                </h2>
                <p className="text-xs text-slate-500">
                  {asn.asnNumber} · {asn.supplier}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('asn-management')}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-50 hover:border-blue-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Manage ASNs</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Expected vs Detected Bar Chart */}
            <div className="space-y-3">
              {/* Expected */}
              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-medium text-slate-600">
                    Expected Cartons (Manifest)
                  </span>
                  <span className="font-mono font-bold text-slate-900 tabular-nums">
                    {expectedCount}
                  </span>
                </div>
                <div className="h-3 w-full rounded-md bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-md bg-slate-700 transition-all duration-300"
                    style={{ width: `${(expectedCount / maxBarValue) * 100}%` }}
                  />
                </div>
              </div>

              {/* Detected Matched */}
              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-medium text-slate-600">
                    Detected Unique EPCs (Matched)
                  </span>
                  <span className="font-mono font-bold text-blue-700 tabular-nums">
                    {matchedDetectedCount} ({detectionPct}%)
                  </span>
                </div>
                <div className="h-3 w-full rounded-md bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-md transition-all duration-300 ${
                      matchedDetectedCount === expectedCount
                        ? 'bg-emerald-500'
                        : 'bg-blue-600'
                    }`}
                    style={{
                      width: `${(matchedDetectedCount / maxBarValue) * 100}%`,
                    }}
                  />
                </div>
              </div>

              {/* Missing / Unread & Extra inline comparison bars */}
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-medium text-slate-600">
                      Missing / Unread
                    </span>
                    <span
                      className={`font-mono font-bold tabular-nums ${
                        missingEpcs.length > 0 ? 'text-red-600' : 'text-slate-700'
                      }`}
                    >
                      {missingEpcs.length}
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-md bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-md bg-red-500 transition-all duration-300"
                      style={{
                        width: `${Math.min(
                          100,
                          (missingEpcs.length / maxBarValue) * 100 * 3
                        )}%`,
                      }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-medium text-slate-600">
                      Extra Cartons
                    </span>
                    <span
                      className={`font-mono font-bold tabular-nums ${
                        extraCartonCount > 0 ? 'text-purple-700' : 'text-slate-700'
                      }`}
                    >
                      {extraCartonCount}
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-md bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-md bg-purple-600 transition-all duration-300"
                      style={{
                        width: `${Math.min(
                          100,
                          (extraCartonCount / maxBarValue) * 100 * 3
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Clear Success or Warning Message */}
            <div
              className={`mt-4 rounded-lg border p-3 ${
                comparisonMessage.tone === 'success'
                  ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                  : comparisonMessage.tone === 'critical'
                    ? 'bg-red-50/80 border-red-200 text-red-900'
                    : 'bg-amber-50/80 border-amber-200 text-amber-900'
              }`}
            >
              <div className="flex items-start gap-2.5">
                {comparisonMessage.tone === 'success' ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle
                    className={`h-4 w-4 shrink-0 mt-0.5 ${
                      comparisonMessage.tone === 'critical'
                        ? 'text-red-600'
                        : 'text-amber-600'
                    }`}
                  />
                )}
                <div className="min-w-0">
                  <div className="text-xs font-bold leading-snug">
                    {comparisonMessage.headline}
                  </div>
                  <p className="mt-0.5 text-[11px] leading-relaxed opacity-90">
                    {comparisonMessage.detail}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Exception Summary Panel */}
          <div className="flex-1 rounded-xl bg-white border border-slate-200/90 p-5 shadow-xs flex flex-col">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Exception Summary
                </h2>
                <p className="text-xs text-slate-500">
                  Click any exception to inspect &amp; resolve
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('receiving-exceptions')}
                className="text-xs font-semibold text-blue-600 hover:text-blue-800 whitespace-nowrap cursor-pointer"
              >
                View All ({exceptions.length})
              </button>
            </div>

            {exceptions.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-[#F8FAFC] p-6 text-center">
                <CheckCircle2 className="h-7 w-7 text-emerald-500 mb-2" />
                <div className="text-xs font-semibold text-slate-800">
                  No Active Receiving Exceptions
                </div>
                <p className="mt-1 text-[11px] text-slate-500 max-w-xs">
                  All expected manifest EPCs matched with zero stray or extra cartons.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 border border-slate-100 rounded-lg overflow-hidden">
                {exceptions.slice(0, 5).map((exc) => {
                  const resolved = exc.disposition !== 'unresolved';
                  const typeBadge =
                    exc.type === 'extra_carton'
                      ? 'bg-purple-50 text-purple-700 border-purple-200'
                      : exc.type === 'missing_unread'
                        ? exc.severity === 'critical'
                          ? 'bg-red-50 text-red-700 border-red-200'
                          : 'bg-amber-50 text-amber-800 border-amber-200'
                        : 'bg-amber-50 text-amber-800 border-amber-200';

                  return (
                    <button
                      key={exc.id}
                      type="button"
                      onClick={() => onOpenException(exc)}
                      className="w-full text-left px-3 py-2.5 hover:bg-blue-50/50 transition-colors flex items-center justify-between gap-3 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="font-mono text-xs font-semibold text-slate-900 truncate">
                          {exc.epc}
                        </div>
                        <div className="mt-1 flex items-center gap-2">
                          <span
                            className={`inline-block rounded border px-1.5 py-0.5 text-[10px] font-semibold ${typeBadge}`}
                          >
                            {EXCEPTION_TYPE_LABELS[exc.type]}
                          </span>
                          <span className="text-[11px] text-slate-500 truncate">
                            {exc.aiInference.predictedClass}
                          </span>
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        <span
                          className={`inline-block rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                            resolved
                              ? 'bg-emerald-50 text-emerald-700'
                              : exc.blocking
                                ? 'bg-red-50 text-red-700'
                                : 'bg-amber-50 text-amber-800'
                          }`}
                        >
                          {resolved
                            ? 'Verified'
                            : exc.blocking
                              ? 'Blocking'
                              : 'Pending'}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Antenna Signal Profile + Stack Light */}
        <div className="xl:col-span-3 flex flex-col gap-5">
          {/* Antenna Signal Profile Panel */}
          <div className="rounded-xl bg-white border border-slate-200/90 p-5 shadow-xs">
            <div className="flex items-center justify-between mb-3.5">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Antenna Signal Profile
                </h2>
                <p className="text-xs text-slate-500">
                  4-Port UHF Portal Telemetry
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('live-rfid')}
                className="text-xs font-semibold text-blue-600 hover:text-blue-800 cursor-pointer"
              >
                Raw Reads
              </button>
            </div>

            <div className="space-y-3.5">
              {antennaStats.map((ant) => (
                <div key={ant.antennaId} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-slate-900">
                        {ant.antennaId}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        {ant.positionLabel}
                      </span>
                    </div>
                    <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums">
                      {ant.avgRssiDbm !== null ? `${ant.avgRssiDbm} dBm` : '—'}
                    </span>
                  </div>

                  <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        ant.status === 'Degraded'
                          ? 'bg-amber-500'
                          : ant.status === 'Active'
                            ? 'bg-blue-600'
                            : 'bg-slate-300'
                      }`}
                      style={{ width: `${ant.signalStrengthPct}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-500 tabular-nums">
                    <span>{ant.readCount} reads</span>
                    <span>{ant.uniqueEpcs} unique EPCs</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Stack Light Panel */}
          <div className="flex-1 rounded-xl bg-white border border-slate-200/90 p-5 shadow-xs flex flex-col justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Portal Stack Light
              </h2>
              <p className="text-xs text-slate-500">
                Driven by verified receiving state
              </p>
            </div>

            <div className="my-4 flex items-center gap-4">
              {/* Industrial 3-tier vertical housing */}
              <div className="flex flex-col items-center justify-center gap-2 rounded-xl bg-slate-900 p-3 border border-slate-700 shadow-inner shrink-0">
                {/* RED */}
                <div
                  className={`h-8 w-8 rounded-full border-2 transition-all ${
                    stackLight === 'red'
                      ? 'bg-red-500 border-red-300 shadow-[0_0_16px_rgba(239,68,68,0.75)]'
                      : 'bg-red-950/60 border-slate-700 opacity-40'
                  }`}
                  title="Red: Critical / Blocking Exception"
                />
                {/* AMBER */}
                <div
                  className={`h-8 w-8 rounded-full border-2 transition-all ${
                    stackLight === 'amber'
                      ? 'bg-amber-400 border-amber-200 shadow-[0_0_16px_rgba(245,158,11,0.75)]'
                      : 'bg-amber-950/60 border-slate-700 opacity-40'
                  }`}
                  title="Amber: Warning / Verification Required"
                />
                {/* GREEN */}
                <div
                  className={`h-8 w-8 rounded-full border-2 transition-all ${
                    stackLight === 'green'
                      ? 'bg-emerald-500 border-emerald-300 shadow-[0_0_16px_rgba(16,185,129,0.75)]'
                      : 'bg-emerald-950/60 border-slate-700 opacity-40'
                  }`}
                  title="Green: Verified Clear"
                />
              </div>

              <div className="min-w-0 space-y-1.5">
                <div
                  className={`inline-block rounded-md px-2.5 py-1 text-xs font-bold uppercase tracking-wide ${
                    stackLight === 'green'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : stackLight === 'red'
                        ? 'bg-red-50 text-red-700 border border-red-200'
                        : 'bg-amber-50 text-amber-800 border border-amber-200'
                  }`}
                >
                  {stackLight === 'green'
                    ? 'GREEN · CLEAR'
                    : stackLight === 'red'
                      ? 'RED · HOLD'
                      : 'AMBER · VERIFY'}
                </div>
                <p className="text-xs leading-relaxed text-slate-600">
                  {stackLightReason}
                </p>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
              <span>IR Direction: {reconciled.irDirection}</span>
              <button
                type="button"
                onClick={() => onNavigate('operator-inspection')}
                className="font-semibold text-blue-600 hover:text-blue-800 cursor-pointer"
              >
                Operator Audit →
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* BOTTOM TWO WIDE PANELS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* 1. Recent Shipments (ASNs) Table */}
        <div className="rounded-xl bg-white border border-slate-200/90 shadow-xs overflow-hidden flex flex-col">
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Recent Shipments (ASNs)
              </h2>
              <p className="text-xs text-slate-500">
                Select any ASN row to load its portal telemetry
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('asn-management')}
              className="text-xs font-semibold text-blue-600 hover:text-blue-800 whitespace-nowrap cursor-pointer"
            >
              Manage ASNs →
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-[#F8FAFC] text-[11px] font-semibold text-slate-500">
                  <th className="py-2.5 px-4">ASN Number</th>
                  <th className="py-2.5 px-4">Supplier</th>
                  <th className="py-2.5 px-4 text-right">Cartons</th>
                  <th className="py-2.5 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {allAsnStates.map((state) => {
                  const isSelected = state.asn.asnNumber === asn.asnNumber;
                  const badgeClass =
                    state.receivingStatus === 'Inbound Complete' ||
                    state.receivingStatus === 'WMS Committed'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : state.receivingStatus === 'Hold — Exceptions'
                        ? 'bg-red-50 text-red-700 border-red-200'
                        : 'bg-amber-50 text-amber-800 border-amber-200';

                  return (
                    <tr
                      key={state.asn.asnNumber}
                      onClick={() => onSelectAsn(state.asn.asnNumber)}
                      className={`cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-blue-50/70'
                          : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-2.5 px-4 font-mono font-semibold text-slate-900 whitespace-nowrap">
                        {state.asn.asnNumber}
                        {isSelected && (
                          <span className="ml-2 text-[10px] font-sans font-semibold text-blue-600">
                            Active
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-slate-700 truncate max-w-[200px]">
                        {state.asn.supplier}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-800 whitespace-nowrap">
                        {state.matchedDetectedCount} / {state.expectedCount}
                        {state.extraCartonCount > 0 && (
                          <span className="ml-1 text-purple-700 font-semibold">
                            (+{state.extraCartonCount})
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        <span
                          className={`inline-block rounded-md border px-2 py-0.5 text-[11px] font-semibold ${badgeClass}`}
                        >
                          {state.receivingStatus}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* 2. Live Portal Activity Table */}
        <div className="rounded-xl bg-white border border-slate-200/90 shadow-xs overflow-hidden flex flex-col">
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Live Portal Activity
              </h2>
              <p className="text-xs text-slate-500">
                Simulated UHF portal read stream ({recentReads.length} recent events)
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('live-rfid')}
              className="text-xs font-semibold text-blue-600 hover:text-blue-800 whitespace-nowrap cursor-pointer"
            >
              Full Stream →
            </button>
          </div>
          <div className="overflow-x-auto max-h-[260px] overflow-y-auto">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 bg-[#F8FAFC] z-10">
                <tr className="border-b border-slate-100 text-[11px] font-semibold text-slate-500">
                  <th className="py-2.5 px-4">EPC</th>
                  <th className="py-2.5 px-4">Antenna</th>
                  <th className="py-2.5 px-4 text-right">RSSI</th>
                  <th className="py-2.5 px-4 text-right">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {recentReads.slice(0, 12).map((rd) => {
                  const classColor =
                    rd.classification === 'Extra EPC'
                      ? 'text-purple-700 font-semibold'
                      : rd.classification === 'Stray Candidate'
                        ? 'text-amber-700 font-semibold'
                        : 'text-slate-900';

                  return (
                    <tr key={rd.id} className="hover:bg-slate-50/80">
                      <td className={`py-2 px-4 font-mono whitespace-nowrap ${classColor}`}>
                        {rd.epc}
                        {rd.classification !== 'Transit' && (
                          <span className="ml-1.5 text-[10px] font-sans opacity-85">
                            ({rd.classification})
                          </span>
                        )}
                      </td>
                      <td className="py-2 px-4 font-mono text-slate-600 whitespace-nowrap">
                        {rd.antennaId}
                      </td>
                      <td className="py-2 px-4 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                        {rd.rssiDbm} dBm
                      </td>
                      <td className="py-2 px-4 text-right font-mono tabular-nums text-slate-500 whitespace-nowrap">
                        {formatTimeOnly(rd.tsUtc)}
                      </td>
                    </tr>
                  );
                })}
                {recentReads.length === 0 && (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-xs text-slate-500">
                      No UHF reads recorded for this ASN yet. Trigger a scenario or read burst.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
