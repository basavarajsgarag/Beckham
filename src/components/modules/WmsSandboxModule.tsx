import React from 'react';
import {
  Database,
  Lock,
  CheckCircle2,
  ShieldAlert,
  ArrowRight,
} from 'lucide-react';
import {
  NavigationModule,
  ReconciledASNState,
  WMSSandboxInventoryItem,
  WMSSandboxReceipt,
} from '../../types/receiving';

interface WmsSandboxModuleProps {
  reconciled: ReconciledASNState;
  receipts: WMSSandboxReceipt[];
  inventory: WMSSandboxInventoryItem[];
  onCommitReceipt: (state: ReconciledASNState) => void;
  onNavigate: (module: NavigationModule) => void;
}

export const WmsSandboxModule: React.FC<WmsSandboxModuleProps> = ({
  reconciled,
  receipts,
  inventory,
  onCommitReceipt,
  onNavigate,
}) => {
  const {
    asn,
    wmsReadyToCommit,
    isWmsCommitted,
    cartonsRequiringVerification,
    unresolvedBlockingCount,
  } = reconciled;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="rounded-xl bg-white border border-slate-200/90 p-5 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
            <Database className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              WMS Sandbox — Isolated Test Ledger
            </h2>
            <p className="text-xs text-slate-500">
              Protected sandbox environment (never writes to live production ERP/WMS; requires manual verified commit)
            </p>
          </div>
        </div>

        <span className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-800">
          Sandbox Mode · Auto-Commit Disabled
        </span>
      </div>

      {/* Verification Gate Panel */}
      <div className="rounded-xl bg-white border border-slate-200/90 p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-semibold text-slate-500">
              Active Receipt Gate · {asn.asnNumber}
            </div>
            {isWmsCommitted ? (
              <div className="flex items-center gap-2 text-sm font-bold text-emerald-700">
                <CheckCircle2 className="h-5 w-5" />
                <span>Receipt Committed to WMS Sandbox</span>
              </div>
            ) : wmsReadyToCommit ? (
              <div className="flex items-center gap-2 text-sm font-bold text-emerald-700">
                <CheckCircle2 className="h-5 w-5" />
                <span>
                  All Exceptions Resolved — Ready for Manual Operator WMS Commit
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-sm font-bold text-red-700">
                <Lock className="h-5 w-5" />
                <span>
                  WMS Commit Blocked: {cartonsRequiringVerification} Unverified Item(s) Remaining
                </span>
              </div>
            )}
            <p className="text-xs text-slate-600">
              {isWmsCommitted
                ? 'Immutable receipt recorded below and sandbox stock balances updated.'
                : wmsReadyToCommit
                  ? `${reconciled.matchedDetectedCount} of ${reconciled.expectedCount} expected cartons accounted for. Review and commit manually.`
                  : `Data validation rule: ${unresolvedBlockingCount} blocking / ${cartonsRequiringVerification} pending verification exceptions must be resolved before committing.`}
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            {!wmsReadyToCommit && !isWmsCommitted && (
              <button
                type="button"
                onClick={() => onNavigate('receiving-exceptions')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100 cursor-pointer"
              >
                <ShieldAlert className="h-4 w-4" />
                <span>Resolve Exceptions</span>
              </button>
            )}
            <button
              type="button"
              disabled={!wmsReadyToCommit || isWmsCommitted}
              onClick={() => onCommitReceipt(reconciled)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
                wmsReadyToCommit && !isWmsCommitted
                  ? 'bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer'
                  : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
              }`}
            >
              <span>
                {isWmsCommitted
                  ? 'Committed to Sandbox'
                  : 'Commit Verified Receipt to WMS'}
              </span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Sandbox Receipts & Inventory */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-xl bg-white border border-slate-200/90 shadow-xs overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100">
            <h3 className="text-sm font-bold text-slate-900">
              Committed Sandbox Receipts ({receipts.length})
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-[#F8FAFC] text-[11px] font-semibold text-slate-500">
                  <th className="py-2.5 px-4">Receipt ID</th>
                  <th className="py-2.5 px-4">ASN</th>
                  <th className="py-2.5 px-4 text-right">Verified</th>
                  <th className="py-2.5 px-4 text-right">Committed By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {receipts.map((r) => (
                  <tr key={r.receiptId} className="hover:bg-slate-50">
                    <td className="py-2.5 px-4 font-mono font-semibold text-slate-900">
                      {r.receiptId}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-blue-700">
                      {r.asnNumber}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                      {r.verifiedCartons}/{r.expectedCartons}
                    </td>
                    <td className="py-2.5 px-4 text-right text-slate-600">
                      {r.committedBy}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-xl bg-white border border-slate-200/90 shadow-xs overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100">
            <h3 className="text-sm font-bold text-slate-900">
              Sandbox Inventory Balances
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-[#F8FAFC] text-[11px] font-semibold text-slate-500">
                  <th className="py-2.5 px-4">SKU</th>
                  <th className="py-2.5 px-4">Zone</th>
                  <th className="py-2.5 px-4 text-right">On-Hand</th>
                  <th className="py-2.5 px-4 text-right">Last ASN</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {inventory.map((item) => (
                  <tr key={item.sku} className="hover:bg-slate-50">
                    <td className="py-2.5 px-4 font-mono font-semibold text-slate-900">
                      {item.sku}
                    </td>
                    <td className="py-2.5 px-4 text-slate-600">{item.zone}</td>
                    <td className="py-2.5 px-4 text-right font-mono font-bold text-slate-900 tabular-nums">
                      {item.onHandCartons} ctns
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono text-slate-500">
                      {item.lastAsn}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
