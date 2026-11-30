import React, { useState } from 'react';
import { ClipboardCheck, ScanLine, CheckCircle2, AlertTriangle } from 'lucide-react';
import {
  ExceptionDisposition,
  NavigationModule,
  ReconciledASNState,
} from '../../types/receiving';

interface OperatorInspectionModuleProps {
  reconciled: ReconciledASNState;
  onResolveException: (
    asnNumber: string,
    epc: string,
    disposition: ExceptionDisposition,
    notes?: string
  ) => void;
  onNavigate: (module: NavigationModule) => void;
}

export const OperatorInspectionModule: React.FC<OperatorInspectionModuleProps> = ({
  reconciled,
  onResolveException,
  onNavigate,
}) => {
  const [scanResultMsg, setScanResultMsg] = useState<string | null>(null);

  const handleSimulatedHandheldSweep = () => {
    const unreadMissing = reconciled.exceptions.filter(
      (e) =>
        e.type === 'missing_unread' &&
        e.disposition === 'unresolved' &&
        e.aiInference.predictedClass === 'Likely Unread (RF Shadow)'
    );

    if (unreadMissing.length > 0) {
      unreadMissing.forEach((exc) => {
        onResolveException(
          reconciled.asn.asnNumber,
          exc.epc,
          'confirmed_received',
          'Recovered during simulated handheld UHF sweep'
        );
      });
      setScanResultMsg(
        `Simulated handheld sweep recovered ${unreadMissing.length} RF-occluded tag(s).`
      );
    } else {
      setScanResultMsg(
        'Handheld UHF sweep completed: no additional occluded manifest tags detected on pallet.'
      );
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-xl bg-white border border-slate-200/90 p-5 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
            <ClipboardCheck className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Operator Handheld Inspection — {reconciled.asn.asnNumber}
            </h2>
            <p className="text-xs text-slate-500">
              Ground-truth handheld UHF verification checklist for occluded or discrepant cartons
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleSimulatedHandheldSweep}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
          >
            <ScanLine className="h-4 w-4" />
            <span>Run Handheld UHF Sweep</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('wms-sandbox')}
            className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            WMS Sandbox →
          </button>
        </div>
      </div>

      {scanResultMsg && (
        <div className="rounded-xl bg-blue-50 border border-blue-200 px-4 py-3 text-xs font-semibold text-blue-800">
          {scanResultMsg}
        </div>
      )}

      {/* Checklist Table */}
      <div className="rounded-xl bg-white border border-slate-200/90 shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">
            Pallet Ground-Truth Audit Checklist ({reconciled.expectedCount} Expected Cartons)
          </h3>
          <span className="font-mono text-xs font-semibold text-slate-600 tabular-nums">
            {reconciled.matchedDetectedCount} / {reconciled.expectedCount} Accounted
          </span>
        </div>

        <div className="overflow-x-auto max-h-[460px] overflow-y-auto">
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 bg-[#F8FAFC] z-10">
              <tr className="border-b border-slate-100 text-[11px] font-semibold text-slate-500">
                <th className="py-2.5 px-4">EPC</th>
                <th className="py-2.5 px-4">SKU &amp; Type</th>
                <th className="py-2.5 px-4">Portal Status</th>
                <th className="py-2.5 px-4 text-right">Operator Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {reconciled.asn.expectedCartons.map((carton) => {
                const isMissing = reconciled.missingEpcs.includes(carton.epc);
                const exc = reconciled.exceptions.find(
                  (e) => e.epc === carton.epc
                );
                const confirmed = exc?.disposition === 'confirmed_received';
                const shortConfirmed = exc?.disposition === 'short_shipped';

                return (
                  <tr key={carton.epc} className="hover:bg-slate-50">
                    <td className="py-2.5 px-4 font-mono font-semibold text-slate-900 whitespace-nowrap">
                      {carton.epc}
                    </td>
                    <td className="py-2.5 px-4">
                      <span className="font-semibold text-slate-800">{carton.sku}</span>
                      <span className="ml-2 text-slate-500">{carton.cartonType}</span>
                    </td>
                    <td className="py-2.5 px-4">
                      {!isMissing || confirmed ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {confirmed ? 'Handheld Verified' : 'Portal Read OK'}
                        </span>
                      ) : shortConfirmed ? (
                        <span className="text-amber-700 font-semibold">
                          Confirmed Short Shipped
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-red-700 font-semibold">
                          <AlertTriangle className="h-3.5 w-3.5" />
                          Unverified / Missing
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      {isMissing && exc?.disposition === 'unresolved' ? (
                        <button
                          type="button"
                          onClick={() =>
                            onResolveException(
                              reconciled.asn.asnNumber,
                              carton.epc,
                              'confirmed_received',
                              'Verified via Operator Inspection checklist'
                            )
                          }
                          className="rounded-md bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                        >
                          Verify Scan
                        </button>
                      ) : (
                        <span className="text-[11px] text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
