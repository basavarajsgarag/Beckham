import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  PackagePlus,
  RotateCcw,
  ShieldAlert,
  Radio,
} from 'lucide-react';
import {
  ExceptionDisposition,
  ExceptionType,
  NavigationModule,
  ReceivingException,
  ReconciledASNState,
} from '../../types/receiving';

interface ReceivingExceptionsModuleProps {
  reconciled: ReconciledASNState;
  selectedExceptionId: string | null;
  typeFilter: 'ALL' | ExceptionType;
  onChangeTypeFilter: (filter: 'ALL' | ExceptionType) => void;
  onSelectException: (id: string) => void;
  onResolveException: (
    asnNumber: string,
    epc: string,
    disposition: ExceptionDisposition,
    notes?: string
  ) => void;
  onNavigate: (module: NavigationModule) => void;
}

const TYPE_LABEL: Record<ExceptionType, string> = {
  missing_unread: 'Missing / Unread',
  extra_carton: 'Extra Carton',
  stray_read: 'Stray Read',
  ir_sequence_fault: 'IR Sequence Fault',
};

const DISPOSITION_LABEL: Record<ExceptionDisposition, string> = {
  unresolved: 'Pending Verification',
  confirmed_received: 'Confirmed Received (Handheld)',
  short_shipped: 'Confirmed Short Shipment',
  accepted_extra: 'Accepted Extra (Variance Logged)',
  quarantined_extra: 'Quarantined Extra Carton',
  dismissed_stray: 'Dismissed as Stray Read',
};

export const ReceivingExceptionsModule: React.FC<ReceivingExceptionsModuleProps> = ({
  reconciled,
  selectedExceptionId,
  typeFilter,
  onChangeTypeFilter,
  onSelectException,
  onResolveException,
  onNavigate,
}) => {
  const [notes, setNotes] = useState('');

  const filtered = reconciled.exceptions.filter(
    (e) => typeFilter === 'ALL' || e.type === typeFilter
  );

  const activeExc: ReceivingException | null =
    filtered.find((e) => e.id === selectedExceptionId) ?? filtered[0] ?? null;

  return (
    <div className="space-y-5">
      {/* Header & Type Filters */}
      <div className="rounded-xl bg-white border border-slate-200/90 p-5 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Receiving Exceptions — {reconciled.asn.asnNumber}
            </h2>
            <p className="text-xs text-slate-500">
              {reconciled.unresolvedExceptions.length} unresolved ·{' '}
              {reconciled.unresolvedBlockingCount} blocking WMS commit
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 bg-[#F8FAFC] p-1 rounded-lg border border-slate-200">
          {(
            [
              { id: 'ALL', label: 'All' },
              { id: 'missing_unread', label: 'Missing / Unread' },
              { id: 'extra_carton', label: 'Extra Cartons' },
              { id: 'stray_read', label: 'Stray Reads' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChangeTypeFilter(tab.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                typeFilter === tab.id
                  ? 'bg-white text-blue-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl bg-white border border-slate-200/90 p-10 text-center shadow-xs">
          <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500 mb-3" />
          <div className="text-sm font-bold text-slate-900">
            No Exceptions in This View
          </div>
          <p className="mt-1 text-xs text-slate-500 max-w-md mx-auto">
            All cartons matching this filter are clean. Return to Overview or proceed to WMS Sandbox if ready to commit.
          </p>
          <div className="mt-4 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onChangeTypeFilter('ALL')}
              className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Show All Exceptions
            </button>
            <button
              type="button"
              onClick={() => onNavigate('wms-sandbox')}
              className="rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
            >
              Go to WMS Sandbox
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Exception Queue List */}
          <div className="lg:col-span-5 rounded-xl bg-white border border-slate-200/90 shadow-xs overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 text-xs font-bold text-slate-700">
              Exception Queue ({filtered.length})
            </div>
            <div className="divide-y divide-slate-100">
              {filtered.map((exc) => {
                const isSelected = activeExc?.id === exc.id;
                const isResolved = exc.disposition !== 'unresolved';
                return (
                  <button
                    key={exc.id}
                    type="button"
                    onClick={() => onSelectException(exc.id)}
                    className={`w-full text-left p-4 transition-colors cursor-pointer ${
                      isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-slate-900">
                        {exc.epc}
                      </span>
                      <span
                        className={`rounded-md px-2 py-0.5 text-[11px] font-semibold border ${
                          isResolved
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : exc.type === 'extra_carton'
                              ? 'bg-purple-50 text-purple-700 border-purple-200'
                              : exc.blocking
                                ? 'bg-red-50 text-red-700 border-red-200'
                                : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}
                      >
                        {isResolved ? 'Resolved' : TYPE_LABEL[exc.type]}
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-slate-600 truncate">
                      {exc.description}
                    </div>
                    <div className="mt-1.5 text-[11px] text-slate-500">
                      {DISPOSITION_LABEL[exc.disposition]}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Detail & Resolution Actions */}
          {activeExc && (
            <div className="lg:col-span-7 rounded-xl bg-white border border-slate-200/90 p-5 shadow-xs space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-bold text-slate-900">
                      {activeExc.epc}
                    </span>
                    <span
                      className={`rounded-md px-2 py-0.5 text-[11px] font-semibold border ${
                        activeExc.type === 'extra_carton'
                          ? 'bg-purple-50 text-purple-700 border-purple-200'
                          : activeExc.severity === 'critical'
                            ? 'bg-red-50 text-red-700 border-red-200'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                      }`}
                    >
                      {TYPE_LABEL[activeExc.type]}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    SKU: <span className="font-mono font-semibold">{activeExc.sku}</span> · {activeExc.description}
                  </p>
                </div>

                <span
                  className={`rounded-md px-2.5 py-1 text-xs font-bold ${
                    activeExc.disposition === 'unresolved'
                      ? 'bg-amber-50 text-amber-800 border border-amber-200'
                      : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  }`}
                >
                  {DISPOSITION_LABEL[activeExc.disposition]}
                </span>
              </div>

              {/* RF Evidence & AI Inference */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-lg bg-[#F8FAFC] border border-slate-200/80 p-3.5 space-y-2 text-xs">
                  <div className="font-bold text-slate-800 flex items-center gap-1.5">
                    <Radio className="h-3.5 w-3.5 text-blue-600" />
                    Portal Telemetry Evidence
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Read Count</span>
                    <span className="font-mono font-semibold tabular-nums">
                      {activeExc.readCount}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Antennas Seen</span>
                    <span className="font-mono font-semibold">
                      {activeExc.antennasSeen.length > 0
                        ? activeExc.antennasSeen.join(', ')
                        : 'None'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Peak RSSI</span>
                    <span className="font-mono font-semibold tabular-nums">
                      {activeExc.peakRssiDbm !== null
                        ? `${activeExc.peakRssiDbm} dBm`
                        : '—'}
                    </span>
                  </div>
                </div>

                <div className="rounded-lg bg-[#F8FAFC] border border-slate-200/80 p-3.5 space-y-1.5 text-xs">
                  <div className="font-bold text-slate-800 flex items-center gap-1.5">
                    <ShieldAlert className="h-3.5 w-3.5 text-blue-600" />
                    AI Root-Cause Hypothesis
                  </div>
                  <div className="font-semibold text-blue-700">
                    {activeExc.aiInference.predictedClass}
                  </div>
                  <p className="text-slate-600 leading-relaxed">
                    {activeExc.aiInference.probableRootCause}
                  </p>
                </div>
              </div>

              {/* Operator Notes */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Operator Verification Note (Optional)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g., Verified via handheld scanner on Dock 01 pallet layer 2"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900"
                />
              </div>

              {/* Disposition Actions */}
              <div className="pt-2 border-t border-slate-100 space-y-2.5">
                <div className="text-xs font-bold text-slate-800">
                  Operator Disposition Actions
                </div>
                <div className="flex flex-wrap gap-2">
                  {activeExc.type === 'missing_unread' && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          onResolveException(
                            activeExc.asnNumber,
                            activeExc.epc,
                            'confirmed_received',
                            notes || 'Confirmed physically present via handheld audit'
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Confirm Received (Handheld Rescan)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onResolveException(
                            activeExc.asnNumber,
                            activeExc.epc,
                            'short_shipped',
                            notes || 'Physical audit confirmed carton short-shipped'
                          )
                        }
                        className="rounded-lg bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-700 cursor-pointer"
                      >
                        Confirm Short Shipment
                      </button>
                    </>
                  )}

                  {activeExc.type === 'extra_carton' && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          onResolveException(
                            activeExc.asnNumber,
                            activeExc.epc,
                            'quarantined_extra',
                            notes || 'Moved extra carton to quarantine hold bay'
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg bg-purple-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-purple-700 cursor-pointer"
                      >
                        <PackagePlus className="h-3.5 w-3.5" />
                        <span>Quarantine Extra Carton</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onResolveException(
                            activeExc.asnNumber,
                            activeExc.epc,
                            'accepted_extra',
                            notes || 'Accepted overage with supplier variance ticket'
                          )
                        }
                        className="rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
                      >
                        Accept Extra (Log Variance)
                      </button>
                    </>
                  )}

                  {activeExc.type === 'stray_read' && (
                    <button
                      type="button"
                      onClick={() =>
                        onResolveException(
                          activeExc.asnNumber,
                          activeExc.epc,
                          'dismissed_stray',
                          notes || 'Confirmed adjacent rack tag did not cross portal'
                        )
                      }
                      className="rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
                    >
                      Dismiss as Stationary Stray Read
                    </button>
                  )}

                  {activeExc.type === 'ir_sequence_fault' && (
                    <button
                      type="button"
                      onClick={() =>
                        onResolveException(
                          activeExc.asnNumber,
                          activeExc.epc,
                          'confirmed_received',
                          notes || 'Verified physical inbound direction manually'
                        )
                      }
                      className="rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
                    >
                      Override &amp; Verify Inbound Direction
                    </button>
                  )}

                  {activeExc.disposition !== 'unresolved' && (
                    <button
                      type="button"
                      onClick={() =>
                        onResolveException(
                          activeExc.asnNumber,
                          activeExc.epc,
                          'unresolved'
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Reopen Exception</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
