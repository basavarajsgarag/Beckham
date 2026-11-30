import {
  ASNRecord,
  DockDoorInfo,
  IRGateEvent,
  ManifestCarton,
  PortalSettings,
  ScenarioId,
  UHFReadEvent,
  WMSSandboxInventoryItem,
  WMSSandboxReceipt,
} from '../types/receiving';

export const DOCK_DOORS: DockDoorInfo[] = [
  {
    id: 'DOCK-01',
    label: 'Dock 01 · North Receiving Portal',
    readerId: 'GAO-UHF-4P-01',
    readerIp: '10.42.10.101 (Simulated)',
    portalDimensions: '2.0 m W × 2.4 m H',
    status: 'Simulated Online',
  },
  {
    id: 'DOCK-02',
    label: 'Dock 02 · Cold-Chain Staging Bay',
    readerId: 'GAO-UHF-4P-02',
    readerIp: '10.42.10.102 (Simulated)',
    portalDimensions: '2.0 m W × 2.4 m H',
    status: 'Simulated Online',
  },
  {
    id: 'DOCK-03',
    label: 'Dock 03 · Bulk Pallet Entrance',
    readerId: 'GAO-UHF-4P-03',
    readerIp: '10.42.10.103 (Simulated)',
    portalDimensions: '2.2 m W × 2.5 m H',
    status: 'Simulated Online',
  },
];

function buildManifest(
  prefix: string,
  count: number,
  skuBase: string,
  descBase: string,
  specialIndexTypes: Record<number, ManifestCarton['cartonType']> = {}
): ManifestCarton[] {
  return Array.from({ length: count }, (_, idx) => {
    const seq = String(idx + 1).padStart(4, '0');
    const cartonType = specialIndexTypes[idx] ?? 'Standard Corrugated';
    const reliability =
      cartonType === 'Foil-Lined'
        ? 0.74
        : cartonType === 'Liquid-Dense'
          ? 0.81
          : cartonType === 'Metallic Asset'
            ? 0.79
            : 0.97;
    return {
      epc: `E280-1170-${prefix}-${seq}`,
      sku: `${skuBase}-${String((idx % 4) + 1).padStart(2, '0')}`,
      description: `${descBase} — Lot ${(idx % 4) + 1}`,
      cartonType,
      historicReadReliability: reliability,
      unitsPerCarton: 12 + (idx % 3) * 6,
    };
  });
}

export const INITIAL_ASNS: ASNRecord[] = [
  {
    asnNumber: 'ASN-2026-0419',
    poNumber: 'PO-88419',
    supplier: 'NorthStar Precision Components',
    dockDoorId: 'DOCK-01',
    scheduledTime: '2026-11-20 03:05',
    carrier: 'Ontario Freight Line',
    palletId: 'PLT-9041',
    defaultScenario: 'missing-and-extra',
    expectedCartons: buildManifest('0419', 20, 'SKU-NPC', 'Precision Valve Assembly', {
      18: 'Standard Corrugated',
      19: 'Foil-Lined',
    }),
  },
  {
    asnNumber: 'ASN-2026-0418',
    poNumber: 'PO-88412',
    supplier: 'Vanguard Fasteners Ltd.',
    dockDoorId: 'DOCK-01',
    scheduledTime: '2026-11-20 02:18',
    carrier: 'Metro Dock Express',
    palletId: 'PLT-9038',
    defaultScenario: 'clean-inbound',
    expectedCartons: buildManifest('0418', 24, 'SKU-VFL', 'Hex Flange Bolt Kit'),
  },
  {
    asnNumber: 'ASN-2026-0420',
    poNumber: 'PO-88425',
    supplier: 'Pickering Medical Packaging',
    dockDoorId: 'DOCK-02',
    scheduledTime: '2026-11-20 03:40',
    carrier: 'ColdLink Transport',
    palletId: 'PLT-9045',
    defaultScenario: 'stray-carton',
    expectedCartons: buildManifest('0420', 16, 'SKU-PMP', 'Sterile Diagnostics Pack', {
      4: 'Liquid-Dense',
    }),
  },
  {
    asnNumber: 'ASN-2026-0421',
    poNumber: 'PO-88431',
    supplier: 'Apex Thermal Enclosures',
    dockDoorId: 'DOCK-03',
    scheduledTime: '2026-11-20 04:15',
    carrier: 'Great Lakes Logistics',
    palletId: 'PLT-9052',
    defaultScenario: 'rf-occlusion',
    expectedCartons: buildManifest('0421', 18, 'SKU-ATE', 'Shielded Sensor Housing', {
      11: 'Metallic Asset',
      14: 'Foil-Lined',
    }),
  },
];

const ANTENNAS: ('ANT-1' | 'ANT-2' | 'ANT-3' | 'ANT-4')[] = [
  'ANT-1',
  'ANT-2',
  'ANT-3',
  'ANT-4',
];

function padMs(offsetSec: number): string {
  const base = new Date('2026-11-20T03:08:12.140Z').getTime() + offsetSec * 1000;
  return new Date(base).toISOString();
}

export function generateScenarioTelemetry(
  asn: ASNRecord,
  scenario: ScenarioId
): { reads: UHFReadEvent[]; irEvents: IRGateEvent[] } {
  const transitId = `TR-${asn.asnNumber.slice(-4)}-${scenario.slice(0, 3).toUpperCase()}`;
  const reads: UHFReadEvent[] = [];
  const readerId =
    DOCK_DOORS.find((d) => d.id === asn.dockDoorId)?.readerId ?? 'GAO-UHF-4P-01';

  const manifest = asn.expectedCartons;

  // Determine which expected cartons are read vs omitted based on scenario
  let omittedIndices = new Set<number>();
  if (scenario === 'missing-and-extra') {
    omittedIndices = new Set([manifest.length - 2, manifest.length - 1]);
  } else if (scenario === 'rf-occlusion') {
    // Omit 1 foil/metal carton to simulate RF shadowing
    const foilIdx = manifest.findIndex(
      (c) => c.cartonType === 'Foil-Lined' || c.cartonType === 'Metallic Asset'
    );
    omittedIndices = new Set([foilIdx >= 0 ? foilIdx : manifest.length - 1]);
  }

  let seqOffset = 0;
  manifest.forEach((carton, idx) => {
    if (omittedIndices.has(idx)) {
      return;
    }
    // 2 to 4 reads per carton across antennas (testing deduplication!)
    const hits = idx % 3 === 0 ? 3 : 2;
    for (let h = 0; h < hits; h++) {
      const ant = ANTENNAS[(idx + h) % 4];
      const baseRssi =
        ant === 'ANT-1'
          ? -47
          : ant === 'ANT-2'
            ? -50
            : ant === 'ANT-3'
              ? -53
              : -51;
      const jitter = ((idx * 7 + h * 3) % 7) - 3;
      reads.push({
        id: `RD-${transitId}-${idx}-${h}`,
        asnNumber: asn.asnNumber,
        transitId,
        epc: carton.epc,
        readerId,
        antennaId: ant,
        tsUtc: padMs(seqOffset * 0.18),
        rssiDbm: baseRssi + jitter,
        phaseDeg: Number((((idx * 41 + h * 73) % 360) + 0.4).toFixed(1)),
        dopplerHz: Number((14.2 + ((idx + h) % 5) * 1.6).toFixed(1)),
        classification: 'Transit',
      });
      seqOffset += 1;
    }
  });

  // Add an unexpected extra carton in 'missing-and-extra'
  if (scenario === 'missing-and-extra') {
    const extraEpc = `E280-1170-EXTR-9901`;
    ['ANT-1', 'ANT-2', 'ANT-3', 'ANT-4'].forEach((ant, h) => {
      reads.push({
        id: `RD-${transitId}-EXTRA-${h}`,
        asnNumber: asn.asnNumber,
        transitId,
        epc: extraEpc,
        readerId,
        antennaId: ant as 'ANT-1' | 'ANT-2' | 'ANT-3' | 'ANT-4',
        tsUtc: padMs(seqOffset * 0.18 + h * 0.14),
        rssiDbm: -46 - h * 2,
        phaseDeg: Number((88.5 + h * 31.2).toFixed(1)),
        dopplerHz: 18.4,
        classification: 'Extra EPC',
      });
    });
  }

  // Add stationary adjacent rack stray reads in 'stray-carton'
  if (scenario === 'stray-carton') {
    const strayEpc = `E280-1170-STRAY-0804`;
    [0, 1, 2].forEach((h) => {
      reads.push({
        id: `RD-${transitId}-STRAY-${h}`,
        asnNumber: asn.asnNumber,
        transitId,
        epc: strayEpc,
        readerId,
        antennaId: 'ANT-4',
        tsUtc: padMs(seqOffset * 0.18 + h * 1.4),
        rssiDbm: -74 - (h % 2),
        phaseDeg: 212.0 + (h % 2) * 0.6,
        dopplerHz: 0.2,
        classification: 'Stray Candidate',
      });
    });
  }

  // Sort most recent first for activity logs
  reads.sort((a, b) => b.tsUtc.localeCompare(a.tsUtc));

  const speed = scenario === 'rf-occlusion' ? 1.85 : 0.95;
  const irEvents: IRGateEvent[] = [
    {
      id: `IR-${transitId}-1`,
      asnNumber: asn.asnNumber,
      transitId,
      sensorId: 'IR-1',
      state: 'Triggered',
      directionInferred: 'Inbound',
      tsUtc: padMs(0),
      dwellMs: scenario === 'rf-occlusion' ? 1150 : 2250,
      estimatedSpeedMps: speed,
    },
    {
      id: `IR-${transitId}-2`,
      asnNumber: asn.asnNumber,
      transitId,
      sensorId: 'IR-2',
      state: 'Triggered',
      directionInferred: 'Inbound',
      tsUtc: padMs(scenario === 'rf-occlusion' ? 1.15 : 2.25),
      dwellMs: scenario === 'rf-occlusion' ? 1150 : 2250,
      estimatedSpeedMps: speed,
    },
  ];

  return { reads, irEvents };
}

export const INITIAL_WMS_RECEIPTS: WMSSandboxReceipt[] = [
  {
    receiptId: 'RCPT-SBX-1091',
    asnNumber: 'ASN-2026-0415',
    poNumber: 'PO-88390',
    supplier: 'Halton Industrial Bearings',
    dockDoorId: 'DOCK-01',
    expectedCartons: 18,
    verifiedCartons: 18,
    extraHandled: 0,
    shortConfirmed: 0,
    committedAt: '2026-11-20 01:42:10',
    committedBy: 'M. Vance',
    auditHash: 'sha256:8e41f0c2...91b4',
  },
];

export const INITIAL_WMS_INVENTORY: WMSSandboxInventoryItem[] = [
  {
    sku: 'SKU-HIB-01',
    description: 'Sealed Roller Bearing Pack',
    zone: 'Bay A · Rack 02',
    onHandCartons: 42,
    lastUpdated: '2026-11-20 01:42:10',
    lastAsn: 'ASN-2026-0415',
  },
  {
    sku: 'SKU-VFL-01',
    description: 'Hex Flange Bolt Kit — Lot 1',
    zone: 'Bay B · Rack 05',
    onHandCartons: 16,
    lastUpdated: '2026-11-19 17:15:00',
    lastAsn: 'ASN-2026-0402',
  },
  {
    sku: 'SKU-NPC-01',
    description: 'Precision Valve Assembly — Lot 1',
    zone: 'Bay A · Rack 08',
    onHandCartons: 11,
    lastUpdated: '2026-11-19 14:20:00',
    lastAsn: 'ASN-2026-0398',
  },
];

export const DEFAULT_SETTINGS: PortalSettings = {
  readerTxPowerDbm: 30.0,
  regionBand: 'FCC / ISED Canada (902–928 MHz)',
  verifyThreshold: 0.72,
  strayThreshold: 0.65,
  simulationIntervalMs: 2500,
  exposePhaseDoppler: true,
  strictIrCorrelation: true,
};

export const SCENARIO_META: Record<
  ScenarioId,
  { label: string; shortLabel: string; description: string }
> = {
  'clean-inbound': {
    label: 'Clean Inbound Pallet (Exact Match)',
    shortLabel: 'Clean Pass',
    description:
      'All expected ASN cartons pass IR-1 → IR-2 cleanly with multi-antenna coverage.',
  },
  'missing-and-extra': {
    label: 'Missing & Extra Cartons (2 Short + 1 Extra)',
    shortLabel: 'Missing + Extra',
    description:
      'Two manifest EPCs absent on pallet plus one unexpected EPC detected passing portal.',
  },
  'stray-carton': {
    label: 'Stationary Stray Carton Beside Portal',
    shortLabel: 'Stray Read',
    description:
      'Expected pallet passes cleanly while an adjacent stationary rack tag triggers weak ANT-4 stray reads.',
  },
  'rf-occlusion': {
    label: 'Rapid Pallet / RF Occlusion (Unread Tag)',
    shortLabel: 'RF Occlusion',
    description:
      'Foil-lined carton missed during high-speed pass; AI flags Likely Unread for handheld rescan.',
  },
};
