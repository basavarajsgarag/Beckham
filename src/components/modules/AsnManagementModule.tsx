import React, { useState } from 'react';
import {
  FileSpreadsheet,
  Plus,
  Search,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
} from 'lucide-react';
import {
  ASNRecord,
  ManifestCarton,
  NavigationModule,
  ReconciledASNState,
} from '../../types/receiving';

interface AsnManagementModuleProps {
  allAsnStates: ReconciledASNState[];
  selectedAsnNumber: string;
  onSelectAsn: (asnNumber: string) => void;
  onCreateAsn: (asn: ASNRecord) => void;
  onNavigate: (module: NavigationModule) => void;
}

export const AsnManagementModule: React.FC<AsnManagementModuleProps> = ({
  allAsnStates,
  selectedAsnNumber,
  onSelectAsn,
  onCreateAsn,
  onNavigate,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newSupplier, setNewSupplier] = useState('Ontario Precision Hardware');
  const [newDock, setNewDock] = useState('DOCK-01');
  const [newCartonCount, setNewCartonCount] = useState(12);
  const [newSkuPrefix, setNewSkuPrefix] = useState('SKU-OPH');

  const activeState =
    allAsnStates.find((s) => s.asn.asnNumber === selectedAsnNumber) ??
    allAsnStates[0];

  const filteredStates = allAsnStates.filter(
    (s) =>
      s.asn.asnNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.asn.supplier.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.asn.poNumber.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Math.floor(422 + Math.random() * 500);
    const asnNumber = `ASN-2026-0${num}`;
    const cartons: ManifestCarton[] = Array.from(
      { length: Math.max(4, Math.min(40, newCartonCount)) },
      (_, idx) => ({
        epc: `E280-1170-0${num}-${String(idx + 1).padStart(4, '0')}`,
        sku: `${newSkuPrefix}-${String((idx % 3) + 1).padStart(2, '0')}`,
        description: `${newSupplier.split(' ')[0]} Component Pack — Lot ${(idx % 3) + 1}`,
        cartonType: idx === 2 ? 'Foil-Lined' : 'Standard Corrugated',
        historicReadReliability: idx === 2 ? 0.76 : 0.97,
        unitsPerCarton: 12,
      })
    );
    const created: ASNRecord = {
      asnNumber,
      poNumber: `PO-88${num}`,
      supplier: newSupplier.trim() || 'Demo Supplier Corp.',
      dockDoorId: newDock,
      scheduledTime: '2026-11-20 04:45',
      carrier: 'Pickering Dedicated Freight',
      palletId: `PLT-9${num}`,
      defaultScenario: 'clean-inbound',
      expectedCartons: cartons,
    };
    onCreateAsn(created);
    setShowCreateForm(false);
  };

  return (
    <div className="space-y-5">
      {/* Header & Actions */}
      <div className="rounded-xl bg-white border border-slate-200/90 p-5 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
            <FileSpreadsheet className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              ASN Manifest Management
            </h2>
            <p className="text-xs text-slate-500">
              Expected carton EPC manifests used as the ground-truth source for portal reconciliation
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search ASN, PO, supplier..."
              className="rounded-lg border border-slate-200 bg-[#F8FAFC] pl-9 pr-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => setShowCreateForm((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>Create Simulated ASN</span>
          </button>
        </div>
      </div>

      {/* Create ASN Form */}
      {showCreateForm && (
        <form
          onSubmit={handleCreateSubmit}
          className="rounded-xl bg-white border border-blue-200 p-5 shadow-xs space-y-4"
        >
          <div className="text-sm font-bold text-slate-900">
            New Simulated Advance Shipping Notice (ASN)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Supplier Name
              </label>
              <input
                type="text"
                required
                value={newSupplier}
                onChange={(e) => setNewSupplier(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Dock Door
              </label>
              <select
                value={newDock}
                onChange={(e) => setNewDock(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900"
              >
                <option value="DOCK-01">DOCK-01</option>
                <option value="DOCK-02">DOCK-02</option>
                <option value="DOCK-03">DOCK-03</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Expected Cartons (4–40)
              </label>
              <input
                type="number"
                min={4}
                max={40}
                value={newCartonCount}
                onChange={(e) => setNewCartonCount(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900 tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                SKU Prefix
              </label>
              <input
                type="text"
                required
                value={newSkuPrefix}
                onChange={(e) => setNewSkuPrefix(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900 font-mono"
              />
            </div>
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
            >
              Generate Manifest &amp; Activate
            </button>
          </div>
        </form>
      )}

      {/* Split Layout: ASN List & Selected Manifest EPCs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* ASN Queue */}
        <div className="lg:col-span-5 rounded-xl bg-white border border-slate-200/90 shadow-xs overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100">
            <h3 className="text-sm font-bold text-slate-900">
              Scheduled &amp; Active ASNs ({filteredStates.length})
            </h3>
          </div>
          <div className="divide-y divide-slate-100">
            {filteredStates.map((state) => {
              const isSelected = state.asn.asnNumber === activeState.asn.asnNumber;
              return (
                <button
                  key={state.asn.asnNumber}
                  type="button"
                  onClick={() => onSelectAsn(state.asn.asnNumber)}
                  className={`w-full text-left p-4 transition-colors cursor-pointer ${
                    isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-slate-900">
                      {state.asn.asnNumber}
                    </span>
                    <span
                      className={`rounded-md px-2 py-0.5 text-[11px] font-semibold border ${
                        state.stackLight === 'green'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : state.stackLight === 'red'
                            ? 'bg-red-50 text-red-700 border-red-200'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                      }`}
                    >
                      {state.receivingStatus}
                    </span>
                  </div>
                  <div className="mt-1 text-xs font-medium text-slate-700">
                    {state.asn.supplier}
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500 tabular-nums">
                    <span>
                      {state.asn.dockDoorId} · {state.asn.poNumber}
                    </span>
                    <span className="font-mono font-semibold text-slate-800">
                      {state.matchedDetectedCount}/{state.expectedCount} Cartons
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected ASN Manifest Detail */}
        <div className="lg:col-span-7 rounded-xl bg-white border border-slate-200/90 shadow-xs overflow-hidden flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Manifest EPCs — {activeState.asn.asnNumber}
              </h3>
              <p className="text-xs text-slate-500">
                {activeState.asn.palletId} · {activeState.asn.carrier} ·{' '}
                {activeState.expectedCount} Expected Cartons
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('overview')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 cursor-pointer"
            >
              <span>View on Portal Overview</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="overflow-x-auto max-h-[480px] overflow-y-auto">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 bg-[#F8FAFC] z-10">
                <tr className="border-b border-slate-100 text-[11px] font-semibold text-slate-500">
                  <th className="py-2.5 px-4">Expected EPC</th>
                  <th className="py-2.5 px-4">SKU &amp; Packaging</th>
                  <th className="py-2.5 px-4 text-right">Units</th>
                  <th className="py-2.5 px-4 text-right">Portal Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {activeState.asn.expectedCartons.map((carton) => {
                  const isMissing = activeState.missingEpcs.includes(carton.epc);
                  const exc = activeState.exceptions.find(
                    (e) => e.epc === carton.epc
                  );
                  const manuallyConfirmed =
                    exc?.disposition === 'confirmed_received';

                  return (
                    <tr key={carton.epc} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-4 font-mono font-semibold text-slate-900 whitespace-nowrap">
                        {carton.epc}
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="font-semibold text-slate-800">
                          {carton.sku}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {carton.cartonType} ({Math.round(carton.historicReadReliability * 100)}% read reliability)
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700">
                        {carton.unitsPerCarton}
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        {!isMissing || manuallyConfirmed ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                            <CheckCircle2 className="h-3 w-3" />
                            {manuallyConfirmed ? 'Handheld Verified' : 'Detected'}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-md bg-red-50 border border-red-200 px-2 py-0.5 text-[11px] font-semibold text-red-700">
                            <AlertTriangle className="h-3 w-3" />
                            Missing / Unread
                          </span>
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
    </div>
  );
};
