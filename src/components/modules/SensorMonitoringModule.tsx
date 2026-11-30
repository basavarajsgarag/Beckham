import React from 'react';
import { Activity, ArrowRight, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { IRGateEvent, ReconciledASNState } from '../../types/receiving';

interface SensorMonitoringModuleProps {
  reconciled: ReconciledASNState;
  irEvents: IRGateEvent[];
  onSimulateIrFault: (mode: 'inbound' | 'outbound' | 'incomplete') => void;
}

export const SensorMonitoringModule: React.FC<SensorMonitoringModuleProps> = ({
  reconciled,
  irEvents,
  onSimulateIrFault,
}) => {
  const ir1 = irEvents.find((e) => e.sensorId === 'IR-1');
  const ir2 = irEvents.find((e) => e.sensorId === 'IR-2');

  return (
    <div className="space-y-5">
      <div className="rounded-xl bg-white border border-slate-200/90 p-5 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
            <Activity className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Optical IR Gate &amp; Portal Sensor Monitoring
            </h2>
            <p className="text-xs text-slate-500">
              Independent IR-1 / IR-2 photoelectric break-beam direction sequencing &amp; dwell diagnostics
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onSimulateIrFault('inbound')}
            className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 cursor-pointer"
          >
            Nominal Inbound (IR-1 → IR-2)
          </button>
          <button
            type="button"
            onClick={() => onSimulateIrFault('outbound')}
            className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
          >
            Simulate Reverse Passage
          </button>
          <button
            type="button"
            onClick={() => onSimulateIrFault('incomplete')}
            className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 cursor-pointer"
          >
            Simulate IR-2 Occluded
          </button>
        </div>
      </div>

      {/* Sensor Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="rounded-xl bg-white border border-slate-200/90 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="font-mono text-sm font-bold text-slate-900">
              IR-1 (Exterior Entry)
            </span>
            <span
              className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
                reconciled.ir1Triggered
                  ? 'bg-blue-50 text-blue-700 border border-blue-200'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {reconciled.ir1Triggered ? 'Triggered' : 'Clear'}
            </span>
          </div>
          <div className="mt-4 space-y-2 text-xs text-slate-600">
            <div className="flex justify-between">
              <span>Trigger Timestamp</span>
              <span className="font-mono tabular-nums text-slate-900">
                {ir1 ? ir1.tsUtc.slice(11, 23) : '—'}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Beam Alignment</span>
              <span className="font-semibold text-emerald-700">Nominal (Simulated)</span>
            </div>
          </div>
        </div>

        <div className="rounded-xl bg-white border border-slate-200/90 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="font-mono text-sm font-bold text-slate-900">
              IR-2 (Interior Staging)
            </span>
            <span
              className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
                reconciled.ir2Triggered
                  ? 'bg-blue-50 text-blue-700 border border-blue-200'
                  : 'bg-amber-50 text-amber-800 border border-amber-200'
              }`}
            >
              {reconciled.ir2Triggered ? 'Triggered' : 'No Beam Break'}
            </span>
          </div>
          <div className="mt-4 space-y-2 text-xs text-slate-600">
            <div className="flex justify-between">
              <span>Trigger Timestamp</span>
              <span className="font-mono tabular-nums text-slate-900">
                {ir2 ? ir2.tsUtc.slice(11, 23) : '—'}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Beam Alignment</span>
              <span className="font-semibold text-emerald-700">Nominal (Simulated)</span>
            </div>
          </div>
        </div>

        <div className="rounded-xl bg-white border border-slate-200/90 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-slate-900">
              Inferred Passage Vector
            </span>
            {reconciled.irDirection === 'Inbound' ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            ) : (
              <AlertTriangle className="h-5 w-5 text-red-600" />
            )}
          </div>
          <div className="mt-3 flex items-center gap-2 text-lg font-bold text-slate-900">
            <span>{reconciled.irDirection}</span>
            {reconciled.irDirection === 'Inbound' && (
              <ArrowRight className="h-4 w-4 text-blue-600" />
            )}
          </div>
          <div className="mt-3 space-y-1.5 text-xs text-slate-600 tabular-nums">
            <div className="flex justify-between">
              <span>Portal Dwell Window</span>
              <span className="font-mono font-semibold text-slate-900">
                {ir1?.dwellMs ?? 0} ms
              </span>
            </div>
            <div className="flex justify-between">
              <span>Estimated Pallet Speed</span>
              <span className="font-mono font-semibold text-slate-900">
                {ir1?.estimatedSpeedMps.toFixed(2) ?? '0.00'} m/s
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* IR Event Log */}
      <div className="rounded-xl bg-white border border-slate-200/90 shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100">
          <h3 className="text-sm font-bold text-slate-900">
            Optical Gate Sequence Log
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 bg-[#F8FAFC] text-[11px] font-semibold text-slate-500">
                <th className="py-2.5 px-4">Sensor</th>
                <th className="py-2.5 px-4">Transit ID</th>
                <th className="py-2.5 px-4">State</th>
                <th className="py-2.5 px-4">Direction</th>
                <th className="py-2.5 px-4 text-right">Speed</th>
                <th className="py-2.5 px-4 text-right">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {irEvents.map((ev) => (
                <tr key={ev.id} className="hover:bg-slate-50">
                  <td className="py-2.5 px-4 font-mono font-bold text-slate-900">
                    {ev.sensorId}
                  </td>
                  <td className="py-2.5 px-4 font-mono text-slate-600">
                    {ev.transitId}
                  </td>
                  <td className="py-2.5 px-4">{ev.state}</td>
                  <td className="py-2.5 px-4 font-semibold text-blue-700">
                    {ev.directionInferred}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                    {ev.estimatedSpeedMps.toFixed(2)} m/s
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-500">
                    {ev.tsUtc.slice(11, 23)}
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
