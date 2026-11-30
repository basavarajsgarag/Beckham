import React from 'react';
import { BarChart3, Download } from 'lucide-react';
import { ReconciledASNState } from '../../types/receiving';

interface ReportsModuleProps {
  reconciled: ReconciledASNState;
  allAsnStates: ReconciledASNState[];
}

export const ReportsModule: React.FC<ReportsModuleProps> = ({
  reconciled,
  allAsnStates,
}) => {
  const handleExportRunRecord = () => {
    const record = {
      runId: `DEMO-03-20261120-001`,
      mode: 'SIMULATED_DEMO_MODE',
      asnNumber: reconciled.asn.asnNumber,
      dockDoorId: reconciled.asn.dockDoorId,
      expectedCartons: reconciled.expectedCount,
      matchedDetectedCartons: reconciled.matchedDetectedCount,
      extraCartons: reconciled.extraCartonCount,
      strayReadCandidates: reconciled.strayEpcs.length,
      unresolvedExceptions: reconciled.unresolvedExceptions.length,
      stackLight: reconciled.stackLight,
      receivingStatus: reconciled.receivingStatus,
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(record, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `run_record_${reconciled.asn.asnNumber}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="rounded-xl bg-white border border-slate-200/90 p-5 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
            <BarChart3 className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Demo 3 Test Run Reports &amp; Evaluation Metrics
            </h2>
            <p className="text-xs text-slate-500">
              Simulated run records, latency breakdown, and precision/recall evaluation summary
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleExportRunRecord}
          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
        >
          <Download className="h-4 w-4" />
          <span>Export Run Record (JSON)</span>
        </button>
      </div>

      {/* Simulated Evaluation Scorecard */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl bg-white border border-slate-200/90 p-4 shadow-xs">
          <div className="text-xs font-semibold text-slate-500">
            Simulated Passage Precision
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
            96.4%
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            Simulated held-out runs (n=140 passages)
          </div>
        </div>
        <div className="rounded-xl bg-white border border-slate-200/90 p-4 shadow-xs">
          <div className="text-xs font-semibold text-slate-500">
            Stray-Read Rejection Rate
          </div>
          <div className="mt-2 text-2xl font-bold text-blue-700 tabular-nums">
            94.1%
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            Adjacent rack stationary tags isolated
          </div>
        </div>
        <div className="rounded-xl bg-white border border-slate-200/90 p-4 shadow-xs">
          <div className="text-xs font-semibold text-slate-500">
            P50 / P95 Simulated Latency
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
            42 / 88 ms
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            Edge inference + UI reconciliation
          </div>
        </div>
        <div className="rounded-xl bg-white border border-slate-200/90 p-4 shadow-xs">
          <div className="text-xs font-semibold text-slate-500">
            Active ASNs Evaluated
          </div>
          <div className="mt-2 text-2xl font-bold text-emerald-700 tabular-nums">
            {allAsnStates.length}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            Demo 3 receiving scenarios loaded
          </div>
        </div>
      </div>

      {/* Run Matrix Table */}
      <div className="rounded-xl bg-white border border-slate-200/90 shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100">
          <h3 className="text-sm font-bold text-slate-900">
            Active Session Reconciliation Summary
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 bg-[#F8FAFC] text-[11px] font-semibold text-slate-500">
                <th className="py-2.5 px-4">ASN Number</th>
                <th className="py-2.5 px-4">Dock</th>
                <th className="py-2.5 px-4 text-right">Expected</th>
                <th className="py-2.5 px-4 text-right">Matched</th>
                <th className="py-2.5 px-4 text-right">Extra</th>
                <th className="py-2.5 px-4 text-right">Verify Pending</th>
                <th className="py-2.5 px-4 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {allAsnStates.map((s) => (
                <tr key={s.asn.asnNumber} className="hover:bg-slate-50">
                  <td className="py-2.5 px-4 font-mono font-semibold text-slate-900">
                    {s.asn.asnNumber}
                  </td>
                  <td className="py-2.5 px-4 font-mono text-slate-600">
                    {s.asn.dockDoorId}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                    {s.expectedCount}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                    {s.matchedDetectedCount}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-purple-700 font-semibold">
                    {s.extraCartonCount}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                    {s.cartonsRequiringVerification}
                  </td>
                  <td className="py-2.5 px-4 text-right font-semibold text-slate-800">
                    {s.receivingStatus}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
