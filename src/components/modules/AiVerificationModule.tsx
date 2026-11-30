import React from 'react';
import { BrainCircuit, CheckCircle2, AlertTriangle } from 'lucide-react';
import { NavigationModule, ReconciledASNState } from '../../types/receiving';

interface AiVerificationModuleProps {
  reconciled: ReconciledASNState;
  onNavigate: (module: NavigationModule) => void;
}

export const AiVerificationModule: React.FC<AiVerificationModuleProps> = ({
  reconciled,
  onNavigate,
}) => {
  const { exceptions, matchedDetectedCount, expectedCount } = reconciled;

  return (
    <div className="space-y-5">
      {/* Banner */}
      <div className="rounded-xl bg-white border border-slate-200/90 p-5 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
            <BrainCircuit className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              AI Verification &amp; Sensor-Fusion Inference
            </h2>
            <p className="text-xs text-slate-500">
              Simulated Demo 3 inference: Missing-vs-Unread probability, Stray-Read rejection, and Adaptive Inspection policy
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('receiving-exceptions')}
          className="rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
        >
          Open Exception Resolution →
        </button>
      </div>

      {/* Rules Baseline vs AI Fusion Comparison */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="rounded-xl bg-white border border-slate-200/90 p-5 shadow-xs">
          <h3 className="text-sm font-bold text-slate-900">
            Rules-Only Baseline vs. AI Sensor Fusion
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Comparing naive EPC presence matching against multi-antenna + IR + packaging features
          </p>
          <div className="mt-4 divide-y divide-slate-100 text-xs">
            <div className="py-2.5 flex justify-between">
              <span className="text-slate-600">Naive Rule Match</span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {matchedDetectedCount}/{expectedCount} EPCs matched
              </span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-slate-600">Stationary Stray Tags Filtered</span>
              <span className="font-mono font-semibold text-amber-700 tabular-nums">
                {reconciled.strayEpcs.length} isolated for confirmation
              </span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-slate-600">Missing vs. Unread Distinction</span>
              <span className="font-mono font-semibold text-blue-700 tabular-nums">
                {
                  exceptions.filter(
                    (e) =>
                      e.aiInference.predictedClass ===
                      'Likely Unread (RF Shadow)'
                  ).length
                }{' '}
                RF Shadow ·{' '}
                {
                  exceptions.filter(
                    (e) =>
                      e.aiInference.predictedClass === 'Likely Short Shipment'
                  ).length
                }{' '}
                Short
              </span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-slate-600">Model Identifier</span>
              <span className="font-mono text-slate-700">
                demo3-rf-fusion-sim-v1.2 (Experimental)
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-xl bg-white border border-slate-200/90 p-5 shadow-xs">
          <h3 className="text-sm font-bold text-slate-900">
            Adaptive Inspection Recommendation
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Human-in-the-loop verification policy based on discrepancy severity
          </p>
          <div className="mt-4 rounded-lg border border-slate-200 bg-[#F8FAFC] p-4">
            {exceptions.length === 0 ? (
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-bold text-slate-900">
                    Policy: Auto-Accept Eligible (Human Commit Required)
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    All {expectedCount} expected cartons passed IR-1 → IR-2 with multi-antenna confirmation. Operator may commit to WMS Sandbox.
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-bold text-slate-900">
                    Policy:{' '}
                    {reconciled.unresolvedBlockingCount > 1 ||
                    reconciled.extraCartonCount > 0
                      ? 'Full Pallet Audit Required'
                      : 'Targeted Handheld Rescan / Confirmation'}
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    Estimated operator inspection effort:{' '}
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      {exceptions
                        .reduce(
                          (sum, e) => sum + e.aiInference.estimatedCheckMinutes,
                          0
                        )
                        .toFixed(1)}{' '}
                      min
                    </span>
                    . WMS Sandbox commit remains locked until verified.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Per-Exception AI Feature Attribution */}
      <div className="rounded-xl bg-white border border-slate-200/90 shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100">
          <h3 className="text-sm font-bold text-slate-900">
            Scored Exception Hypotheses &amp; Contributing Features
          </h3>
        </div>

        {exceptions.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No anomalous EPCs scored for {reconciled.asn.asnNumber}. Switch scenarios on Overview to inspect Missing-vs-Unread or Stray-Read AI scoring.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {exceptions.map((exc) => (
              <div key={exc.id} className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className="lg:col-span-4 space-y-1">
                  <div className="font-mono text-xs font-bold text-slate-900">
                    {exc.epc}
                  </div>
                  <div className="text-xs font-semibold text-blue-700">
                    {exc.aiInference.predictedClass}
                  </div>
                  <p className="text-xs text-slate-600">
                    {exc.aiInference.probableRootCause}
                  </p>
                </div>

                <div className="lg:col-span-4 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-lg bg-[#F8FAFC] border border-slate-100 p-2">
                    <div className="text-[10px] text-slate-500">P(Transit)</div>
                    <div className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                      {Math.round(exc.aiInference.passageProbability * 100)}%
                    </div>
                  </div>
                  <div className="rounded-lg bg-[#F8FAFC] border border-slate-100 p-2">
                    <div className="text-[10px] text-slate-500">P(Unread)</div>
                    <div className="font-mono text-sm font-bold text-amber-700 tabular-nums">
                      {Math.round(exc.aiInference.unreadProbability * 100)}%
                    </div>
                  </div>
                  <div className="rounded-lg bg-[#F8FAFC] border border-slate-100 p-2">
                    <div className="text-[10px] text-slate-500">P(Stray)</div>
                    <div className="font-mono text-sm font-bold text-blue-700 tabular-nums">
                      {Math.round(exc.aiInference.strayProbability * 100)}%
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-4 space-y-1">
                  <div className="text-[11px] font-semibold text-slate-500">
                    Top Evidence Features
                  </div>
                  {exc.aiInference.topFeatures.map((f) => (
                    <div
                      key={f.feature}
                      className="flex items-center justify-between text-xs"
                    >
                      <span className="text-slate-600">{f.feature}</span>
                      <span className="font-mono text-[11px] font-semibold text-slate-800">
                        {f.impact}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
