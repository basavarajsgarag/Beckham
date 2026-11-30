export type NavigationModule =
  | 'overview'
  | 'asn-management'
  | 'live-rfid'
  | 'sensor-monitoring'
  | 'ai-verification'
  | 'receiving-exceptions'
  | 'operator-inspection'
  | 'wms-sandbox'
  | 'reports'
  | 'settings';

export type AntennaId = 'ANT-1' | 'ANT-2' | 'ANT-3' | 'ANT-4';

export type StackLightState = 'green' | 'amber' | 'red';

export type ScenarioId =
  | 'clean-inbound'
  | 'missing-and-extra'
  | 'stray-carton'
  | 'rf-occlusion';

export type ExceptionType =
  | 'missing_unread'
  | 'extra_carton'
  | 'stray_read'
  | 'ir_sequence_fault';

export type ExceptionDisposition =
  | 'unresolved'
  | 'confirmed_received'
  | 'short_shipped'
  | 'accepted_extra'
  | 'quarantined_extra'
  | 'dismissed_stray';

export type ReceivingStatus =
  | 'Scheduled'
  | 'Scanning'
  | 'Hold — Exceptions'
  | 'Verify Required'
  | 'Inbound Complete'
  | 'WMS Committed';

export interface ManifestCarton {
  epc: string;
  sku: string;
  description: string;
  cartonType: 'Standard Corrugated' | 'Foil-Lined' | 'Liquid-Dense' | 'Metallic Asset';
  historicReadReliability: number; // 0-1
  unitsPerCarton: number;
}

export interface ASNRecord {
  asnNumber: string;
  poNumber: string;
  supplier: string;
  dockDoorId: string;
  scheduledTime: string;
  carrier: string;
  palletId: string;
  expectedCartons: ManifestCarton[];
  defaultScenario: ScenarioId;
}

export interface UHFReadEvent {
  id: string;
  asnNumber: string;
  transitId: string;
  epc: string;
  readerId: string;
  antennaId: AntennaId;
  tsUtc: string;
  rssiDbm: number;
  phaseDeg: number | null;
  dopplerHz: number | null;
  classification: 'Transit' | 'Extra EPC' | 'Stray Candidate';
}

export interface IRGateEvent {
  id: string;
  asnNumber: string;
  transitId: string;
  sensorId: 'IR-1' | 'IR-2';
  state: 'Triggered' | 'Clear';
  directionInferred: 'Inbound' | 'Outbound' | 'Ambiguous' | 'None';
  tsUtc: string;
  dwellMs: number;
  estimatedSpeedMps: number;
}

export interface AIInferenceDetail {
  epc: string;
  passageProbability: number; // 0-1
  missingProbability: number; // 0-1
  unreadProbability: number; // 0-1
  strayProbability: number; // 0-1
  predictedClass: 'Verified Transit' | 'Likely Unread (RF Shadow)' | 'Likely Short Shipment' | 'Unexpected Extra Carton' | 'Stationary Stray Read';
  probableRootCause: string;
  inspectionRecommendation: 'Auto-Accept' | 'Targeted Handheld Rescan' | 'Full Pallet Audit' | 'Confirm Stray Dismissal';
  estimatedCheckMinutes: number;
  topFeatures: { feature: string; impact: string }[];
  modelVersion: string;
}

export interface ReceivingException {
  id: string;
  asnNumber: string;
  epc: string;
  sku: string;
  description: string;
  type: ExceptionType;
  severity: 'critical' | 'warning';
  blocking: boolean;
  disposition: ExceptionDisposition;
  aiInference: AIInferenceDetail;
  readCount: number;
  lastSeenTs: string | null;
  antennasSeen: AntennaId[];
  peakRssiDbm: number | null;
  operatorNotes?: string;
  resolvedAt?: string;
  resolvedBy?: string;
}

export interface AntennaStats {
  antennaId: AntennaId;
  positionLabel: string;
  readCount: number;
  uniqueEpcs: number;
  avgRssiDbm: number | null;
  peakRssiDbm: number | null;
  signalStrengthPct: number; // 0-100
  status: 'Active' | 'Idle' | 'Degraded';
}

export interface ReconciledASNState {
  asn: ASNRecord;
  expectedCount: number;
  matchedDetectedCount: number;
  uniqueTransitEpcs: string[];
  missingEpcs: string[];
  extraEpcs: string[];
  strayEpcs: string[];
  detectionPct: number;
  exceptions: ReceivingException[];
  unresolvedExceptions: ReceivingException[];
  unresolvedBlockingCount: number;
  cartonsRequiringVerification: number;
  extraCartonCount: number;
  receivingStatus: ReceivingStatus;
  stackLight: StackLightState;
  stackLightReason: string;
  antennaStats: AntennaStats[];
  irDirection: 'Inbound' | 'Outbound' | 'Ambiguous' | 'Idle';
  ir1Triggered: boolean;
  ir2Triggered: boolean;
  isWmsCommitted: boolean;
  wmsReadyToCommit: boolean;
  comparisonMessage: {
    tone: 'success' | 'warning' | 'critical';
    headline: string;
    detail: string;
  };
}

export interface WMSSandboxReceipt {
  receiptId: string;
  asnNumber: string;
  poNumber: string;
  supplier: string;
  dockDoorId: string;
  expectedCartons: number;
  verifiedCartons: number;
  extraHandled: number;
  shortConfirmed: number;
  committedAt: string;
  committedBy: string;
  auditHash: string;
}

export interface WMSSandboxInventoryItem {
  sku: string;
  description: string;
  zone: string;
  onHandCartons: number;
  lastUpdated: string;
  lastAsn: string;
}

export interface DockDoorInfo {
  id: string;
  label: string;
  readerId: string;
  readerIp: string;
  portalDimensions: string;
  status: 'Simulated Online' | 'Maintenance';
}

export interface PortalSettings {
  readerTxPowerDbm: number;
  regionBand: string;
  verifyThreshold: number;
  strayThreshold: number;
  simulationIntervalMs: number;
  exposePhaseDoppler: boolean;
  strictIrCorrelation: boolean;
}
