import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ASNRecord,
  AntennaId,
  ExceptionDisposition,
  ExceptionType,
  IRGateEvent,
  NavigationModule,
  PortalSettings,
  ReceivingException,
  ReconciledASNState,
  ScenarioId,
  UHFReadEvent,
  WMSSandboxInventoryItem,
  WMSSandboxReceipt,
} from './types/receiving';
import {
  DEFAULT_SETTINGS,
  DOCK_DOORS,
  INITIAL_ASNS,
  INITIAL_WMS_INVENTORY,
  INITIAL_WMS_RECEIPTS,
  generateScenarioTelemetry,
} from './data/demoData';
import { DispositionOverride, reconcileASN } from './utils/reconcile';
import { Sidebar } from './components/Sidebar';
import { TopHeader } from './components/TopHeader';
import { OverviewDashboard } from './components/OverviewDashboard';
import { AsnManagementModule } from './components/modules/AsnManagementModule';
import { LiveRfidModule } from './components/modules/LiveRfidModule';
import { SensorMonitoringModule } from './components/modules/SensorMonitoringModule';
import { AiVerificationModule } from './components/modules/AiVerificationModule';
import { ReceivingExceptionsModule } from './components/modules/ReceivingExceptionsModule';
import { OperatorInspectionModule } from './components/modules/OperatorInspectionModule';
import { WmsSandboxModule } from './components/modules/WmsSandboxModule';
import { ReportsModule } from './components/modules/ReportsModule';
import { SettingsModule } from './components/modules/SettingsModule';

const ANTENNAS: AntennaId[] = ['ANT-1', 'ANT-2', 'ANT-3', 'ANT-4'];

function buildInitialTelemetry(asns: ASNRecord[]) {
  const reads: UHFReadEvent[] = [];
  const irEvents: IRGateEvent[] = [];
  const scenariosByAsn: Record<string, ScenarioId> = {};

  for (const asn of asns) {
    scenariosByAsn[asn.asnNumber] = asn.defaultScenario;
    const generated = generateScenarioTelemetry(asn, asn.defaultScenario);
    reads.push(...generated.reads);
    irEvents.push(...generated.irEvents);
  }
  return { reads, irEvents, scenariosByAsn };
}

export default function App() {
  const [activeModule, setActiveModule] = useState<NavigationModule>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [asns, setAsns] = useState<ASNRecord[]>(INITIAL_ASNS);
  const initialData = useMemo(() => buildInitialTelemetry(INITIAL_ASNS), []);

  const [selectedDockDoorId, setSelectedDockDoorId] = useState<string>('DOCK-01');
  const [selectedAsnNumber, setSelectedAsnNumber] = useState<string>(
    INITIAL_ASNS[0].asnNumber
  );

  const [uhfReads, setUhfReads] = useState<UHFReadEvent[]>(initialData.reads);
  const [irEvents, setIrEvents] = useState<IRGateEvent[]>(initialData.irEvents);
  const [scenariosByAsn, setScenariosByAsn] = useState<Record<string, ScenarioId>>(
    initialData.scenariosByAsn
  );

  const [dispositions, setDispositions] = useState<
    Record<string, DispositionOverride>
  >({});
  const [committedAsns, setCommittedAsns] = useState<Set<string>>(
    () => new Set(['ASN-2026-0415'])
  );
  const [wmsReceipts, setWmsReceipts] =
    useState<WMSSandboxReceipt[]>(INITIAL_WMS_RECEIPTS);
  const [wmsInventory, setWmsInventory] = useState<WMSSandboxInventoryItem[]>(
    INITIAL_WMS_INVENTORY
  );

  const [settings, setSettings] = useState<PortalSettings>(DEFAULT_SETTINGS);
  const [isStreaming, setIsStreaming] = useState<boolean>(true);
  const [isScanning, setIsScanning] = useState<boolean>(false);

  const [selectedExceptionId, setSelectedExceptionId] = useState<string | null>(
    null
  );
  const [exceptionTypeFilter, setExceptionTypeFilter] = useState<
    'ALL' | ExceptionType
  >('ALL');

  // Reconcile all ASNs dynamically from current reads, IR events, and operator dispositions
  const allAsnStates = useMemo<ReconciledASNState[]>(() => {
    return asns.map((asn) =>
      reconcileASN(
        asn,
        uhfReads,
        irEvents,
        dispositions,
        committedAsns,
        settings,
        isScanning && asn.asnNumber === selectedAsnNumber
      )
    );
  }, [
    asns,
    uhfReads,
    irEvents,
    dispositions,
    committedAsns,
    settings,
    isScanning,
    selectedAsnNumber,
  ]);

  const activeReconciled = useMemo(
    () =>
      allAsnStates.find((s) => s.asn.asnNumber === selectedAsnNumber) ??
      allAsnStates[0],
    [allAsnStates, selectedAsnNumber]
  );

  const activeScenario: ScenarioId =
    scenariosByAsn[activeReconciled.asn.asnNumber] ??
    activeReconciled.asn.defaultScenario;

  const activeAsnReads = useMemo(
    () =>
      uhfReads
        .filter((r) => r.asnNumber === activeReconciled.asn.asnNumber)
        .sort((a, b) => b.tsUtc.localeCompare(a.tsUtc)),
    [uhfReads, activeReconciled.asn.asnNumber]
  );

  const activeAsnIrEvents = useMemo(
    () =>
      irEvents.filter((e) => e.asnNumber === activeReconciled.asn.asnNumber),
    [irEvents, activeReconciled.asn.asnNumber]
  );

  // Inject realistic simulated UHF read event for an already-observed transit EPC (or stray tag in stray-carton scenario)
  const injectSimulatedReads = useCallback(
    (burstCount: number = 1) => {
      const currentAsn = activeReconciled.asn;
      const observedEpcs = activeReconciled.uniqueTransitEpcs;
      if (observedEpcs.length === 0) return;

      const readerId =
        DOCK_DOORS.find((d) => d.id === currentAsn.dockDoorId)?.readerId ??
        'GAO-UHF-4P-01';

      const newEvents: UHFReadEvent[] = [];
      for (let i = 0; i < burstCount; i++) {
        const epc =
          observedEpcs[Math.floor(Math.random() * observedEpcs.length)];
        const ant = ANTENNAS[Math.floor(Math.random() * ANTENNAS.length)];
        const isExtra = !currentAsn.expectedCartons.some((c) => c.epc === epc);
        const rssi = -44 - Math.floor(Math.random() * 14);
        newEvents.push({
          id: `RD-LIVE-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          asnNumber: currentAsn.asnNumber,
          transitId: `TR-LIVE-${currentAsn.asnNumber.slice(-4)}`,
          epc,
          readerId,
          antennaId: ant,
          tsUtc: new Date(Date.now() + i * 45).toISOString(),
          rssiDbm: rssi,
          phaseDeg: settings.exposePhaseDoppler
            ? Number((Math.random() * 359).toFixed(1))
            : null,
          dopplerHz: settings.exposePhaseDoppler
            ? Number((10 + Math.random() * 12).toFixed(1))
            : null,
          classification: isExtra ? 'Extra EPC' : 'Transit',
        });
      }

      setUhfReads((prev) => [...newEvents, ...prev].slice(0, 600));
    },
    [activeReconciled, settings.exposePhaseDoppler]
  );

  // Periodic live simulated read stream
  useEffect(() => {
    if (!isStreaming) return;
    const interval = window.setInterval(() => {
      injectSimulatedReads(1);
    }, settings.simulationIntervalMs);
    return () => window.clearInterval(interval);
  }, [isStreaming, settings.simulationIntervalMs, injectSimulatedReads]);

  const handleSelectDockDoor = (doorId: string) => {
    setSelectedDockDoorId(doorId);
    const matchingAsn = asns.find((a) => a.dockDoorId === doorId);
    if (matchingAsn) {
      setSelectedAsnNumber(matchingAsn.asnNumber);
    }
  };

  const handleSelectAsn = (asnNumber: string) => {
    setSelectedAsnNumber(asnNumber);
    const found = asns.find((a) => a.asnNumber === asnNumber);
    if (found) {
      setSelectedDockDoorId(found.dockDoorId);
    }
  };

  const handleRunScenario = (scenario: ScenarioId) => {
    const targetAsn = activeReconciled.asn;
    setIsScanning(true);

    // Clear dispositions and WMS commit status for this ASN so scenario runs cleanly
    setDispositions((prev) => {
      const next = { ...prev };
      Object.keys(next).forEach((key) => {
        if (key.startsWith(`${targetAsn.asnNumber}::`)) {
          delete next[key];
        }
      });
      return next;
    });

    setCommittedAsns((prev) => {
      const next = new Set(prev);
      next.delete(targetAsn.asnNumber);
      return next;
    });

    const generated = generateScenarioTelemetry(targetAsn, scenario);
    setUhfReads((prev) => [
      ...generated.reads,
      ...prev.filter((r) => r.asnNumber !== targetAsn.asnNumber),
    ]);
    setIrEvents((prev) => [
      ...generated.irEvents,
      ...prev.filter((e) => e.asnNumber !== targetAsn.asnNumber),
    ]);
    setScenariosByAsn((prev) => ({
      ...prev,
      [targetAsn.asnNumber]: scenario,
    }));

    window.setTimeout(() => {
      setIsScanning(false);
    }, 550);
  };

  const handleResetDemo = () => {
    const resetData = buildInitialTelemetry(INITIAL_ASNS);
    setAsns(INITIAL_ASNS);
    setSelectedDockDoorId('DOCK-01');
    setSelectedAsnNumber(INITIAL_ASNS[0].asnNumber);
    setUhfReads(resetData.reads);
    setIrEvents(resetData.irEvents);
    setScenariosByAsn(resetData.scenariosByAsn);
    setDispositions({});
    setCommittedAsns(new Set(['ASN-2026-0415']));
    setWmsReceipts(INITIAL_WMS_RECEIPTS);
    setWmsInventory(INITIAL_WMS_INVENTORY);
    setExceptionTypeFilter('ALL');
    setSelectedExceptionId(null);
    setIsScanning(false);
  };

  const handleResolveException = (
    asnNumber: string,
    epc: string,
    disposition: ExceptionDisposition,
    notes?: string
  ) => {
    const key = `${asnNumber}::${epc}`;
    setDispositions((prev) => ({
      ...prev,
      [key]: {
        disposition,
        notes,
        resolvedAt: new Date().toISOString(),
        resolvedBy: 'M. Vance',
      },
    }));
  };

  const handleOpenException = (exception: ReceivingException) => {
    setSelectedExceptionId(exception.id);
    setExceptionTypeFilter('ALL');
    setActiveModule('receiving-exceptions');
  };

  const handleFilterExceptionsExtra = () => {
    setExceptionTypeFilter('extra_carton');
    setSelectedExceptionId(null);
    setActiveModule('receiving-exceptions');
  };

  const handleSimulateIrFault = (
    mode: 'inbound' | 'outbound' | 'incomplete'
  ) => {
    const targetAsn = activeReconciled.asn;
    const now = Date.now();
    const transitId = `TR-IR-${now.toString().slice(-4)}`;
    let nextIr: IRGateEvent[];

    if (mode === 'inbound') {
      nextIr = [
        {
          id: `IR-${now}-1`,
          asnNumber: targetAsn.asnNumber,
          transitId,
          sensorId: 'IR-1',
          state: 'Triggered',
          directionInferred: 'Inbound',
          tsUtc: new Date(now).toISOString(),
          dwellMs: 2100,
          estimatedSpeedMps: 0.95,
        },
        {
          id: `IR-${now}-2`,
          asnNumber: targetAsn.asnNumber,
          transitId,
          sensorId: 'IR-2',
          state: 'Triggered',
          directionInferred: 'Inbound',
          tsUtc: new Date(now + 2100).toISOString(),
          dwellMs: 2100,
          estimatedSpeedMps: 0.95,
        },
      ];
    } else if (mode === 'outbound') {
      // IR-2 triggers BEFORE IR-1 -> Outbound reverse passage
      nextIr = [
        {
          id: `IR-${now}-1`,
          asnNumber: targetAsn.asnNumber,
          transitId,
          sensorId: 'IR-1',
          state: 'Triggered',
          directionInferred: 'Outbound',
          tsUtc: new Date(now + 2000).toISOString(),
          dwellMs: 2000,
          estimatedSpeedMps: 1.05,
        },
        {
          id: `IR-${now}-2`,
          asnNumber: targetAsn.asnNumber,
          transitId,
          sensorId: 'IR-2',
          state: 'Triggered',
          directionInferred: 'Outbound',
          tsUtc: new Date(now).toISOString(),
          dwellMs: 2000,
          estimatedSpeedMps: 1.05,
        },
      ];
    } else {
      nextIr = [
        {
          id: `IR-${now}-1`,
          asnNumber: targetAsn.asnNumber,
          transitId,
          sensorId: 'IR-1',
          state: 'Triggered',
          directionInferred: 'Ambiguous',
          tsUtc: new Date(now).toISOString(),
          dwellMs: 900,
          estimatedSpeedMps: 0.4,
        },
        {
          id: `IR-${now}-2`,
          asnNumber: targetAsn.asnNumber,
          transitId,
          sensorId: 'IR-2',
          state: 'Clear',
          directionInferred: 'Ambiguous',
          tsUtc: new Date(now + 900).toISOString(),
          dwellMs: 900,
          estimatedSpeedMps: 0.4,
        },
      ];
    }

    setIrEvents((prev) => [
      ...nextIr,
      ...prev.filter((e) => e.asnNumber !== targetAsn.asnNumber),
    ]);
  };

  const handleCreateAsn = (newAsn: ASNRecord) => {
    const generated = generateScenarioTelemetry(newAsn, newAsn.defaultScenario);
    setAsns((prev) => [newAsn, ...prev]);
    setUhfReads((prev) => [...generated.reads, ...prev]);
    setIrEvents((prev) => [...generated.irEvents, ...prev]);
    setScenariosByAsn((prev) => ({
      ...prev,
      [newAsn.asnNumber]: newAsn.defaultScenario,
    }));
    setSelectedAsnNumber(newAsn.asnNumber);
    setSelectedDockDoorId(newAsn.dockDoorId);
  };

  const handleCommitReceipt = (state: ReconciledASNState) => {
    if (!state.wmsReadyToCommit || state.isWmsCommitted) return;

    const nowStr = new Date().toISOString().replace('T', ' ').slice(0, 19);
    const shortConfirmed = state.exceptions.filter(
      (e) => e.disposition === 'short_shipped'
    ).length;
    const extraHandled = state.exceptions.filter(
      (e) =>
        e.disposition === 'accepted_extra' ||
        e.disposition === 'quarantined_extra'
    ).length;

    const receipt: WMSSandboxReceipt = {
      receiptId: `RCPT-SBX-${Math.floor(1100 + Math.random() * 8900)}`,
      asnNumber: state.asn.asnNumber,
      poNumber: state.asn.poNumber,
      supplier: state.asn.supplier,
      dockDoorId: state.asn.dockDoorId,
      expectedCartons: state.expectedCount,
      verifiedCartons: state.matchedDetectedCount,
      extraHandled,
      shortConfirmed,
      committedAt: nowStr,
      committedBy: 'M. Vance',
      auditHash: `sha256:${Math.random().toString(16).slice(2, 10)}...${Math.random()
        .toString(16)
        .slice(2, 6)}`,
    };

    setCommittedAsns((prev) => new Set([...prev, state.asn.asnNumber]));
    setWmsReceipts((prev) => [receipt, ...prev]);

    // Update sandbox inventory ledger by SKU
    setWmsInventory((prev) => {
      const map = new Map(prev.map((item) => [item.sku, { ...item }]));
      for (const carton of state.asn.expectedCartons) {
        const exc = state.exceptions.find((e) => e.epc === carton.epc);
        if (exc?.disposition === 'short_shipped') continue;
        const existing = map.get(carton.sku);
        if (existing) {
          existing.onHandCartons += 1;
          existing.lastUpdated = nowStr;
          existing.lastAsn = state.asn.asnNumber;
        } else {
          map.set(carton.sku, {
            sku: carton.sku,
            description: carton.description,
            zone: 'Receiving Staging · Bay A',
            onHandCartons: 1,
            lastUpdated: nowStr,
            lastAsn: state.asn.asnNumber,
          });
        }
      }
      return Array.from(map.values());
    });
  };

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#F4F7FB] text-slate-900">
      {/* Sidebar */}
      <Sidebar
        activeModule={activeModule}
        onSelectModule={setActiveModule}
        unresolvedExceptionCount={activeReconciled.cartonsRequiringVerification}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
      />

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col min-w-0 overflow-hidden">
        <TopHeader
          dockDoors={DOCK_DOORS}
          selectedDockDoorId={selectedDockDoorId}
          onSelectDockDoor={handleSelectDockDoor}
          onOpenMobileNav={() => setMobileNavOpen(true)}
        />

        <main className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="mx-auto max-w-[1600px]">
            {activeModule === 'overview' && (
              <OverviewDashboard
                reconciled={activeReconciled}
                allAsnStates={allAsnStates}
                activeScenario={activeScenario}
                onRunScenario={handleRunScenario}
                onSelectAsn={handleSelectAsn}
                onNavigate={setActiveModule}
                onOpenException={handleOpenException}
                onFilterExceptionsExtra={handleFilterExceptionsExtra}
                recentReads={activeAsnReads}
                isStreaming={isStreaming}
                onToggleStreaming={() => setIsStreaming((v) => !v)}
                onInjectReadBurst={() => injectSimulatedReads(4)}
                onResetDemo={handleResetDemo}
                isScanning={isScanning}
              />
            )}

            {activeModule === 'asn-management' && (
              <AsnManagementModule
                allAsnStates={allAsnStates}
                selectedAsnNumber={activeReconciled.asn.asnNumber}
                onSelectAsn={handleSelectAsn}
                onCreateAsn={handleCreateAsn}
                onNavigate={setActiveModule}
              />
            )}

            {activeModule === 'live-rfid' && (
              <LiveRfidModule
                reconciled={activeReconciled}
                reads={activeAsnReads}
                onInjectReadBurst={() => injectSimulatedReads(5)}
              />
            )}

            {activeModule === 'sensor-monitoring' && (
              <SensorMonitoringModule
                reconciled={activeReconciled}
                irEvents={activeAsnIrEvents}
                onSimulateIrFault={handleSimulateIrFault}
              />
            )}

            {activeModule === 'ai-verification' && (
              <AiVerificationModule
                reconciled={activeReconciled}
                onNavigate={setActiveModule}
              />
            )}

            {activeModule === 'receiving-exceptions' && (
              <ReceivingExceptionsModule
                reconciled={activeReconciled}
                selectedExceptionId={selectedExceptionId}
                typeFilter={exceptionTypeFilter}
                onChangeTypeFilter={setExceptionTypeFilter}
                onSelectException={setSelectedExceptionId}
                onResolveException={handleResolveException}
                onNavigate={setActiveModule}
              />
            )}

            {activeModule === 'operator-inspection' && (
              <OperatorInspectionModule
                reconciled={activeReconciled}
                onResolveException={handleResolveException}
                onNavigate={setActiveModule}
              />
            )}

            {activeModule === 'wms-sandbox' && (
              <WmsSandboxModule
                reconciled={activeReconciled}
                receipts={wmsReceipts}
                inventory={wmsInventory}
                onCommitReceipt={handleCommitReceipt}
                onNavigate={setActiveModule}
              />
            )}

            {activeModule === 'reports' && (
              <ReportsModule
                reconciled={activeReconciled}
                allAsnStates={allAsnStates}
              />
            )}

            {activeModule === 'settings' && (
              <SettingsModule
                settings={settings}
                onUpdateSettings={setSettings}
                onResetSettings={() => setSettings(DEFAULT_SETTINGS)}
              />
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
