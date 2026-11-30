import React from 'react';
import { Settings, Cpu, FlaskConical } from 'lucide-react';
import { PortalSettings } from '../../types/receiving';

interface SettingsModuleProps {
  settings: PortalSettings;
  onUpdateSettings: (next: PortalSettings) => void;
  onResetSettings: () => void;
}

export const SettingsModule: React.FC<SettingsModuleProps> = ({
  settings,
  onUpdateSettings,
  onResetSettings,
}) => {
  return (
    <div className="space-y-5">
      <div className="rounded-xl bg-white border border-slate-200/90 p-5 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
            <Settings className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Portal Hardware &amp; AI Threshold Settings
            </h2>
            <p className="text-xs text-slate-500">
              Simulated UHF LLRP profile, AI inference thresholds, and future hardware adapter bridge
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onResetSettings}
          className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          Restore Defaults
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* RF & AI Parameters */}
        <div className="rounded-xl bg-white border border-slate-200/90 p-5 shadow-xs space-y-4">
          <h3 className="text-sm font-bold text-slate-900">
            UHF Portal &amp; Classifier Configuration
          </h3>

          <div className="space-y-3 text-xs">
            <div>
              <div className="flex justify-between font-semibold text-slate-700 mb-1">
                <span>Simulated Reader TX Power</span>
                <span className="font-mono tabular-nums text-blue-700">
                  {settings.readerTxPowerDbm.toFixed(1)} dBm
                </span>
              </div>
              <input
                type="range"
                min={20}
                max={32.5}
                step={0.5}
                value={settings.readerTxPowerDbm}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    readerTxPowerDbm: Number(e.target.value),
                  })
                }
                className="w-full accent-blue-600"
              />
            </div>

            <div>
              <div className="flex justify-between font-semibold text-slate-700 mb-1">
                <span>AI Verification Confidence Threshold</span>
                <span className="font-mono tabular-nums text-blue-700">
                  {Math.round(settings.verifyThreshold * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.5}
                max={0.95}
                step={0.01}
                value={settings.verifyThreshold}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    verifyThreshold: Number(e.target.value),
                  })
                }
                className="w-full accent-blue-600"
              />
            </div>

            <div className="pt-2 space-y-2.5">
              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <span className="font-medium text-slate-700">
                  Enforce Strict IR-1 → IR-2 Direction Correlation
                </span>
                <input
                  type="checkbox"
                  checked={settings.strictIrCorrelation}
                  onChange={(e) =>
                    onUpdateSettings({
                      ...settings,
                      strictIrCorrelation: e.target.checked,
                    })
                  }
                  className="h-4 w-4 accent-blue-600"
                />
              </label>

              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <span className="font-medium text-slate-700">
                  Include Phase &amp; Doppler Metadata (When SDK Exposes)
                </span>
                <input
                  type="checkbox"
                  checked={settings.exposePhaseDoppler}
                  onChange={(e) =>
                    onUpdateSettings({
                      ...settings,
                      exposePhaseDoppler: e.target.checked,
                    })
                  }
                  className="h-4 w-4 accent-blue-600"
                />
              </label>
            </div>
          </div>
        </div>

        {/* Future Hardware Integration Readiness */}
        <div className="rounded-xl bg-white border border-slate-200/90 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Cpu className="h-4 w-4 text-blue-600" />
              <span>Hardware Integration Adapter</span>
            </h3>
            <span className="inline-flex items-center gap-1.5 rounded-md bg-amber-50 border border-amber-200 px-2.5 py-1 text-[11px] font-semibold text-amber-800">
              <FlaskConical className="h-3.5 w-3.5" />
              Simulated Demo Mode
            </span>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            No physical UHF reader, IR photoelectric relay, or stack light hardware is connected in this environment. Telemetry is generated by the local Demo 3 simulator using canonical event contracts for seamless future LLRP/MQTT integration.
          </p>

          <div className="rounded-lg bg-[#F8FAFC] border border-slate-200/80 p-3.5 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">UHF Reader Contract</span>
              <span className="font-mono text-slate-800">UHFRead(epc, antenna_id, rssi_dbm)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">IR Optical Gate Contract</span>
              <span className="font-mono text-slate-800">IRGateEvent(IR-1, IR-2, dwell_ms)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Regional RF Band</span>
              <span className="font-mono text-slate-800">{settings.regionBand}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
