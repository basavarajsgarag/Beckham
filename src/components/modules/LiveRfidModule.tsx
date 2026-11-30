import React, { useState } from 'react';
import { Radio, Zap, Download, Filter } from 'lucide-react';
import {
  AntennaId,
  ReconciledASNState,
  UHFReadEvent,
} from '../../types/receiving';

interface LiveRfidModuleProps {
  reconciled: ReconciledASNState;
  reads: UHFReadEvent[];
  onInjectReadBurst: () => void;
}

export const LiveRfidModule: React.FC<LiveRfidModuleProps> = ({
  reconciled,
  reads,
  onInjectReadBurst,
}) => {
  const [antennaFilter, setAntennaFilter] = useState<'ALL' | AntennaId>('ALL');
  const [classFilter, setClassFilter] = useState<
    'ALL' | 'Transit' | 'Extra EPC' | 'Stray Candidate'
  >('ALL');

  const filteredReads = reads.filter((r) => {
    if (antennaFilter !== 'ALL' && r.antennaId !== antennaFilter) return false;
    if (classFilter !== 'ALL' && r.classification !== classFilter) return false;
    return true;
  });

  // Deduplication summary
  const epcMap = new Map<
    string,
    { count: number; peakRssi: number; antennas: Set<AntennaId>; classification: string }
  >();
  for (const r of reads) {
    const existing = epcMap.get(r.epc);
    if (existing) {
      existing.count += 1;
      existing.peakRssi = Math.max(existing.peakRssi, r.rssiDbm);
      existing.antennas.add(r.antennaId);
    } else {
      epcMap.set(r.epc, {
        count: 1,
        peakRssi: r.rssiDbm,
        antennas: new Set([r.antennaId]),
        classification: r.classification,
      });
    }
  }

  const handleExportCsv = () => {
    const header = 'id,asnNumber,epc,readerId,antennaId,rssiDbm,phaseDeg,dopplerHz,classification,tsUtc\n';
    const rows = filteredReads
      .map(
        (r) =>
          `${r.id},${r.asnNumber},${r.epc},${r.readerId},${r.antennaId},${r.rssiDbm},${r.phaseDeg ?? ''},${r.dopplerHz ?? ''},${r.classification},${r.tsUtc}`
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `uhf_reads_${reconciled.asn.asnNumber}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="rounded-xl bg-white border border-slate-200/90 p-5 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
            <Radio className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Live RFID Monitoring — {reconciled.asn.asnNumber}
            </h2>
            <p className="text-xs text-slate-500">
              Raw simulated LLRP UHFRead events ({reads.length} raw reads → {epcMap.size} unique EPCs observed)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onInjectReadBurst}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
          >
            <Zap className="h-3.5 w-3.5" />
            <span>Inject Simulated Read Burst</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Antenna Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {reconciled.antennaStats.map((ant) => (
          <div
            key={ant.antennaId}
            className="rounded-xl bg-white border border-slate-200/90 p-4 shadow-xs"
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-sm font-bold text-slate-900">
                {ant.antennaId}
              </span>
              <span className="text-xs font-semibold text-blue-600">
                {ant.positionLabel}
              </span>
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="text-2xl font-bold text-slate-900 tabular-nums">
                {ant.readCount}
              </span>
              <span className="font-mono text-xs font-semibold text-slate-600 tabular-nums">
                Peak {ant.peakRssiDbm ?? '—'} dBm
              </span>
            </div>
            <div className="mt-2 h-2 w-full rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-blue-600 transition-all"
                style={{ width: `${ant.signalStrengthPct}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Filters + Raw Telemetry Table */}
      <div className="rounded-xl bg-white border border-slate-200/90 shadow-xs overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-100">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
            <Filter className="h-3.5 w-3.5 text-slate-400" />
            <span>Raw UHFRead Stream ({filteredReads.length} events)</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={antennaFilter}
              onChange={(e) =>
                setAntennaFilter(e.target.value as 'ALL' | AntennaId)
              }
              className="rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5 text-xs font-semibold text-slate-700"
            >
              <option value="ALL">All Antennas</option>
              <option value="ANT-1">ANT-1</option>
              <option value="ANT-2">ANT-2</option>
              <option value="ANT-3">ANT-3</option>
              <option value="ANT-4">ANT-4</option>
            </select>
            <select
              value={classFilter}
              onChange={(e) =>
                setClassFilter(
                  e.target.value as
                    | 'ALL'
                    | 'Transit'
                    | 'Extra EPC'
                    | 'Stray Candidate'
                )
              }
              className="rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5 text-xs font-semibold text-slate-700"
            >
              <option value="ALL">All Classifications</option>
              <option value="Transit">Transit</option>
              <option value="Extra EPC">Extra EPC</option>
              <option value="Stray Candidate">Stray Candidate</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto max-h-[440px] overflow-y-auto">
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 bg-[#F8FAFC] z-10">
              <tr className="border-b border-slate-100 text-[11px] font-semibold text-slate-500">
                <th className="py-2.5 px-4">EPC</th>
                <th className="py-2.5 px-4">Antenna</th>
                <th className="py-2.5 px-4 text-right">RSSI</th>
                <th className="py-2.5 px-4 text-right">Phase</th>
                <th className="py-2.5 px-4 text-right">Doppler</th>
                <th className="py-2.5 px-4">Classification</th>
                <th className="py-2.5 px-4 text-right">Timestamp (UTC)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredReads.map((rd) => (
                <tr key={rd.id} className="hover:bg-slate-50">
                  <td className="py-2 px-4 font-mono font-semibold text-slate-900 whitespace-nowrap">
                    {rd.epc}
                  </td>
                  <td className="py-2 px-4 font-mono text-slate-700">
                    {rd.antennaId}
                  </td>
                  <td className="py-2 px-4 text-right font-mono tabular-nums text-slate-800">
                    {rd.rssiDbm} dBm
                  </td>
                  <td className="py-2 px-4 text-right font-mono tabular-nums text-slate-500">
                    {rd.phaseDeg !== null ? `${rd.phaseDeg}°` : 'N/A'}
                  </td>
                  <td className="py-2 px-4 text-right font-mono tabular-nums text-slate-500">
                    {rd.dopplerHz !== null ? `${rd.dopplerHz} Hz` : 'N/A'}
                  </td>
                  <td className="py-2 px-4">
                    <span
                      className={`inline-block rounded-md px-2 py-0.5 text-[11px] font-semibold border ${
                        rd.classification === 'Extra EPC'
                          ? 'bg-purple-50 text-purple-700 border-purple-200'
                          : rd.classification === 'Stray Candidate'
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : 'bg-blue-50 text-blue-700 border-blue-200'
                      }`}
                    >
                      {rd.classification}
                    </span>
                  </td>
                  <td className="py-2 px-4 text-right font-mono tabular-nums text-slate-500 whitespace-nowrap">
                    {rd.tsUtc.slice(11, 23)}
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
