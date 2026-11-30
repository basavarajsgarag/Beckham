import {
  AIInferenceDetail,
  AntennaId,
  AntennaStats,
  ASNRecord,
  ExceptionDisposition,
  IRGateEvent,
  PortalSettings,
  ReceivingException,
  ReceivingStatus,
  ReconciledASNState,
  StackLightState,
  UHFReadEvent,
} from '../types/receiving';

const ANTENNA_META: Record<AntennaId, string> = {
  'ANT-1': 'Top-Left Panel',
  'ANT-2': 'Top-Right Panel',
  'ANT-3': 'Bottom-Left Panel',
  'ANT-4': 'Bottom-Right Panel',
};

const ALL_ANTENNAS: AntennaId[] = ['ANT-1', 'ANT-2', 'ANT-3', 'ANT-4'];

export interface DispositionOverride {
  disposition: ExceptionDisposition;
  notes?: string;
  resolvedAt?: string;
  resolvedBy?: string;
}

export function reconcileASN(
  asn: ASNRecord,
  allReads: UHFReadEvent[],
  allIrEvents: IRGateEvent[],
  dispositions: Record<string, DispositionOverride>,
  committedAsnSet: Set<string>,
  settings: PortalSettings,
  isScanning: boolean = false
): ReconciledASNState {
  const asnReads = allReads.filter((r) => r.asnNumber === asn.asnNumber);
  const asnIr = allIrEvents.filter((e) => e.asnNumber === asn.asnNumber);

  const expectedMap = new Map(asn.expectedCartons.map((c) => [c.epc, c]));
  const readsByEpc = new Map<string, UHFReadEvent[]>();

  for (const read of asnReads) {
    const existing = readsByEpc.get(read.epc);
    if (existing) {
      existing.push(read);
    } else {
      readsByEpc.set(read.epc, [read]);
    }
  }

  // IR direction calculation
  const ir1 = asnIr.find((e) => e.sensorId === 'IR-1');
  const ir2 = asnIr.find((e) => e.sensorId === 'IR-2');
  const ir1Triggered = ir1?.state === 'Triggered';
  const ir2Triggered = ir2?.state === 'Triggered';

  let irDirection: ReconciledASNState['irDirection'] = 'Idle';
  if (ir1Triggered && ir2Triggered) {
    irDirection = ir1.tsUtc <= ir2.tsUtc ? 'Inbound' : 'Outbound';
  } else if (ir1Triggered || ir2Triggered) {
    irDirection = 'Ambiguous';
  }

  // Classify each observed EPC
  const uniqueTransitEpcs: string[] = [];
  const strayEpcs: string[] = [];
  const extraEpcs: string[] = [];

  for (const [epc, epcReads] of readsByEpc.entries()) {
    const avgRssi =
      epcReads.reduce((sum, r) => sum + r.rssiDbm, 0) / epcReads.length;
    const distinctAntennas = new Set(epcReads.map((r) => r.antennaId)).size;
    const avgDoppler =
      epcReads.reduce((sum, r) => sum + Math.abs(r.dopplerHz ?? 0), 0) /
      epcReads.length;

    const looksStationaryStray =
      !expectedMap.has(epc) &&
      (epcReads.some((r) => r.classification === 'Stray Candidate') ||
        (distinctAntennas === 1 && avgRssi <= -70 && avgDoppler < 2.0));

    if (looksStationaryStray) {
      strayEpcs.push(epc);
    } else {
      uniqueTransitEpcs.push(epc);
      if (!expectedMap.has(epc)) {
        extraEpcs.push(epc);
      }
    }
  }

  // Count matched expected EPCs (deduplicated!)
  const matchedExpectedSet = new Set(
    uniqueTransitEpcs.filter((epc) => expectedMap.has(epc))
  );

  // Also include cartons manually confirmed received via Handheld Rescan in Operator Inspection
  const missingEpcs: string[] = [];
  for (const carton of asn.expectedCartons) {
    if (!matchedExpectedSet.has(carton.epc)) {
      missingEpcs.push(carton.epc);
    }
  }

  // Build exceptions list strictly from data validation rules
  const exceptions: ReceivingException[] = [];

  // 1. Missing or unread expected EPCs
  missingEpcs.forEach((epc, idx) => {
    const carton = expectedMap.get(epc)!;
    const overrideKey = `${asn.asnNumber}::${epc}`;
    const override = dispositions[overrideKey];
    const disposition: ExceptionDisposition = override?.disposition ?? 'unresolved';

    // Determine AI Missing-vs-Unread inference
    const isLikelyUnread =
      carton.cartonType !== 'Standard Corrugated' ||
      (missingEpcs.length === 1 && idx === 0);

    const unreadProb = isLikelyUnread ? 0.78 : 0.24;
    const missingProb = Number((1 - unreadProb).toFixed(2));

    const aiInference: AIInferenceDetail = {
      epc,
      passageProbability: 0.08,
      missingProbability: missingProb,
      unreadProbability: unreadProb,
      strayProbability: 0.0,
      predictedClass: isLikelyUnread
        ? 'Likely Unread (RF Shadow)'
        : 'Likely Short Shipment',
      probableRootCause: isLikelyUnread
        ? `RF shadowing on ${carton.cartonType} packaging (historic read rate ${Math.round(
            carton.historicReadReliability * 100
          )}%)`
        : 'Absent from all 4 portal antennas during verified IR-1 → IR-2 transit',
      inspectionRecommendation: isLikelyUnread
        ? 'Targeted Handheld Rescan'
        : 'Full Pallet Audit',
      estimatedCheckMinutes: isLikelyUnread ? 1.5 : 4.0,
      topFeatures: [
        {
          feature: 'Carton Packaging Class',
          impact: `${carton.cartonType} (${Math.round(
            carton.historicReadReliability * 100
          )}% baseline)`,
        },
        {
          feature: 'Multi-Antenna Persistence',
          impact: '0 / 4 antennas observed EPC',
        },
        {
          feature: 'IR Gate Transit Speed',
          impact: `${ir1?.estimatedSpeedMps.toFixed(2) ?? '0.95'} m/s`,
        },
      ],
      modelVersion: 'demo3-rf-fusion-sim-v1.2',
    };

    const isCritical = !isLikelyUnread || missingEpcs.length > 1;

    exceptions.push({
      id: `EXC-${asn.asnNumber.slice(-4)}-M-${idx + 1}`,
      asnNumber: asn.asnNumber,
      epc,
      sku: carton.sku,
      description: carton.description,
      type: 'missing_unread',
      severity: isCritical ? 'critical' : 'warning',
      blocking: true,
      disposition,
      aiInference,
      readCount: 0,
      lastSeenTs: null,
      antennasSeen: [],
      peakRssiDbm: null,
      operatorNotes: override?.notes,
      resolvedAt: override?.resolvedAt,
      resolvedBy: override?.resolvedBy,
    });
  });

  // 2. Extra cartons (EPCs passing portal not in selected ASN manifest)
  extraEpcs.forEach((epc, idx) => {
    const epcReads = readsByEpc.get(epc) ?? [];
    const overrideKey = `${asn.asnNumber}::${epc}`;
    const override = dispositions[overrideKey];
    const disposition: ExceptionDisposition = override?.disposition ?? 'unresolved';
    const antennasSeen = Array.from(new Set(epcReads.map((r) => r.antennaId)));
    const peakRssi = Math.max(...epcReads.map((r) => r.rssiDbm));

    const aiInference: AIInferenceDetail = {
      epc,
      passageProbability: 0.96,
      missingProbability: 0.0,
      unreadProbability: 0.0,
      strayProbability: 0.04,
      predictedClass: 'Unexpected Extra Carton',
      probableRootCause:
        'High multi-antenna RSSI + IR sequence match; EPC absent from selected ASN manifest',
      inspectionRecommendation: 'Full Pallet Audit',
      estimatedCheckMinutes: 2.5,
      topFeatures: [
        {
          feature: 'Antenna Diversity',
          impact: `${antennasSeen.length} / 4 portal antennas`,
        },
        {
          feature: 'Peak RSSI',
          impact: `${peakRssi} dBm (in-portal signature)`,
        },
        {
          feature: 'ASN Manifest Lookup',
          impact: 'Not found in expected EPC list',
        },
      ],
      modelVersion: 'demo3-rf-fusion-sim-v1.2',
    };

    exceptions.push({
      id: `EXC-${asn.asnNumber.slice(-4)}-E-${idx + 1}`,
      asnNumber: asn.asnNumber,
      epc,
      sku: 'UNLISTED-SKU',
      description: 'Unmanifested Carton Detected on Pallet',
      type: 'extra_carton',
      severity: 'critical',
      blocking: true,
      disposition,
      aiInference,
      readCount: epcReads.length,
      lastSeenTs: epcReads[0]?.tsUtc ?? null,
      antennasSeen,
      peakRssiDbm: peakRssi,
      operatorNotes: override?.notes,
      resolvedAt: override?.resolvedAt,
      resolvedBy: override?.resolvedBy,
    });
  });

  // 3. Stray read candidates (adjacent stationary rack tags)
  strayEpcs.forEach((epc, idx) => {
    const epcReads = readsByEpc.get(epc) ?? [];
    const overrideKey = `${asn.asnNumber}::${epc}`;
    const override = dispositions[overrideKey];
    const disposition: ExceptionDisposition = override?.disposition ?? 'unresolved';
    const antennasSeen = Array.from(new Set(epcReads.map((r) => r.antennaId)));
    const peakRssi = Math.max(...epcReads.map((r) => r.rssiDbm));

    const aiInference: AIInferenceDetail = {
      epc,
      passageProbability: 0.09,
      missingProbability: 0.0,
      unreadProbability: 0.0,
      strayProbability: 0.91,
      predictedClass: 'Stationary Stray Read',
      probableRootCause:
        'Single-antenna weak signal (-74 dBm) with near-zero Doppler and no IR beam break',
      inspectionRecommendation: 'Confirm Stray Dismissal',
      estimatedCheckMinutes: 0.5,
      topFeatures: [
        {
          feature: 'Single-Antenna Lock',
          impact: `${antennasSeen.join(', ')} only`,
        },
        {
          feature: 'Signal Strength',
          impact: `${peakRssi} dBm (adjacent rack profile)`,
        },
        {
          feature: 'Doppler Shift',
          impact: '0.2 Hz (stationary)',
        },
      ],
      modelVersion: 'demo3-rf-fusion-sim-v1.2',
    };

    exceptions.push({
      id: `EXC-${asn.asnNumber.slice(-4)}-S-${idx + 1}`,
      asnNumber: asn.asnNumber,
      epc,
      sku: 'ADJ-RACK-TAG',
      description: 'Adjacent Staging Rack Stray Read Candidate',
      type: 'stray_read',
      severity: 'warning',
      blocking: false,
      disposition,
      aiInference,
      readCount: epcReads.length,
      lastSeenTs: epcReads[0]?.tsUtc ?? null,
      antennasSeen,
      peakRssiDbm: peakRssi,
      operatorNotes: override?.notes,
      resolvedAt: override?.resolvedAt,
      resolvedBy: override?.resolvedBy,
    });
  });

  // 4. IR sequence fault if strict IR correlation enabled and only 1 IR sensor triggered or outbound
  if (settings.strictIrCorrelation && (irDirection === 'Outbound' || irDirection === 'Ambiguous')) {
    const irEpc = 'IR-GATE-SEQ';
    const overrideKey = `${asn.asnNumber}::${irEpc}`;
    const override = dispositions[overrideKey];
    exceptions.push({
      id: `EXC-${asn.asnNumber.slice(-4)}-IR`,
      asnNumber: asn.asnNumber,
      epc: irEpc,
      sku: 'SENSOR-GATE',
      description:
        irDirection === 'Outbound'
          ? 'Reverse Passage Detected (IR-2 → IR-1)'
          : 'Incomplete IR Break-Beam Sequence',
      type: 'ir_sequence_fault',
      severity: 'critical',
      blocking: true,
      disposition: override?.disposition ?? 'unresolved',
      aiInference: {
        epc: irEpc,
        passageProbability: 0.35,
        missingProbability: 0.0,
        unreadProbability: 0.0,
        strayProbability: 0.0,
        predictedClass: 'Stationary Stray Read',
        probableRootCause: 'Optical passage gate sequence mismatch',
        inspectionRecommendation: 'Full Pallet Audit',
        estimatedCheckMinutes: 2.0,
        topFeatures: [
          { feature: 'IR Sequence', impact: irDirection },
          { feature: 'IR-1 / IR-2', impact: `${ir1Triggered} / ${ir2Triggered}` },
        ],
        modelVersion: 'demo3-rf-fusion-sim-v1.2',
      },
      readCount: 0,
      lastSeenTs: ir1?.tsUtc ?? null,
      antennasSeen: [],
      peakRssiDbm: null,
      operatorNotes: override?.notes,
      resolvedAt: override?.resolvedAt,
      resolvedBy: override?.resolvedBy,
    });
  }

  const unresolvedExceptions = exceptions.filter(
    (e) => e.disposition === 'unresolved'
  );
  const unresolvedBlockingCount = unresolvedExceptions.filter(
    (e) => e.blocking
  ).length;
  const cartonsRequiringVerification = unresolvedExceptions.length;

  // Manually confirmed received cartons count toward verified matched cartons
  const confirmedMissingAsReceived = exceptions.filter(
    (e) =>
      e.type === 'missing_unread' && e.disposition === 'confirmed_received'
  ).length;

  const expectedCount = asn.expectedCartons.length;
  const matchedDetectedCount = matchedExpectedSet.size + confirmedMissingAsReceived;
  const detectionPct =
    expectedCount > 0
      ? Math.min(100, Math.round((matchedDetectedCount / expectedCount) * 100))
      : 0;

  const isWmsCommitted = committedAsnSet.has(asn.asnNumber);

  // Strict completion status & Stack Light rules
  let receivingStatus: ReceivingStatus;
  let stackLight: StackLightState;
  let stackLightReason: string;

  if (isScanning) {
    receivingStatus = 'Scanning';
    stackLight = 'amber';
    stackLightReason = 'Active pallet transit through UHF portal; reconciling EPCs';
  } else if (isWmsCommitted && cartonsRequiringVerification === 0) {
    receivingStatus = 'WMS Committed';
    stackLight = 'green';
    stackLightReason = 'All cartons verified and committed to WMS Sandbox';
  } else if (unresolvedBlockingCount > 0) {
    const hasCritical = unresolvedExceptions.some(
      (e) => e.severity === 'critical'
    );
    receivingStatus = hasCritical ? 'Hold — Exceptions' : 'Verify Required';
    stackLight = hasCritical ? 'red' : 'amber';
    stackLightReason = hasCritical
      ? `${unresolvedBlockingCount} blocking exception${unresolvedBlockingCount > 1 ? 's' : ''} require operator resolution before WMS commit`
      : `${cartonsRequiringVerification} carton requires targeted verification / rescan`;
  } else if (cartonsRequiringVerification > 0) {
    receivingStatus = 'Verify Required';
    stackLight = 'amber';
    stackLightReason = `${cartonsRequiringVerification} non-blocking stray-read or verification alert pending`;
  } else {
    receivingStatus = 'Inbound Complete';
    stackLight = 'green';
    stackLightReason = '100% manifest match verified · Clear to commit to WMS Sandbox';
  }

  const wmsReadyToCommit =
    !isWmsCommitted &&
    !isScanning &&
    cartonsRequiringVerification === 0 &&
    unresolvedBlockingCount === 0;

  // Antenna Stats for Antenna Signal Profile
  const antennaStats: AntennaStats[] = ALL_ANTENNAS.map((antennaId) => {
    const antReads = asnReads.filter((r) => r.antennaId === antennaId);
    const uniqueEpcs = new Set(antReads.map((r) => r.epc)).size;
    const avgRssi =
      antReads.length > 0
        ? Math.round(
            antReads.reduce((sum, r) => sum + r.rssiDbm, 0) / antReads.length
          )
        : null;
    const peakRssi =
      antReads.length > 0
        ? Math.max(...antReads.map((r) => r.rssiDbm))
        : null;
    // Map RSSI (-85 dBm = 10%, -40 dBm = 100%)
    const signalStrengthPct =
      avgRssi !== null
        ? Math.max(8, Math.min(100, Math.round(((avgRssi + 85) / 45) * 100)))
        : 0;

    return {
      antennaId,
      positionLabel: ANTENNA_META[antennaId],
      readCount: antReads.length,
      uniqueEpcs,
      avgRssiDbm: avgRssi,
      peakRssiDbm: peakRssi,
      signalStrengthPct,
      status:
        antReads.length === 0
          ? 'Idle'
          : avgRssi !== null && avgRssi < -72
            ? 'Degraded'
            : 'Active',
    };
  });

  // Comparison banner message
  let comparisonMessage: ReconciledASNState['comparisonMessage'];
  if (stackLight === 'green') {
    comparisonMessage = {
      tone: 'success',
      headline: isWmsCommitted
        ? `ASN ${asn.asnNumber} Verified & Committed to WMS Sandbox`
        : `All ${expectedCount} Expected Cartons Verified`,
      detail: isWmsCommitted
        ? 'Immutable receipt logged in WMS Sandbox. Portal ready for next inbound pallet.'
        : 'Unique EPCs match ASN manifest with zero unresolved exceptions. Ready for operator WMS commit.',
    };
  } else if (stackLight === 'red') {
    comparisonMessage = {
      tone: 'critical',
      headline: `Receiving Hold: ${unresolvedBlockingCount} Blocking Discrepanc${
        unresolvedBlockingCount === 1 ? 'y' : 'ies'
      } Detected`,
      detail: `${missingEpcs.length} missing/unread expected EPC(s) and ${extraEpcs.length} unexpected extra EPC(s). WMS auto-commit blocked until verified.`,
    };
  } else {
    comparisonMessage = {
      tone: 'warning',
      headline: `Verification Required (${cartonsRequiringVerification} item${
        cartonsRequiringVerification === 1 ? '' : 's'
      })`,
      detail:
        strayEpcs.length > 0
          ? `${strayEpcs.length} stationary stray-read candidate flagged by AI filter. Confirm dismissal or inspect.`
          : `${missingEpcs.length} unread carton flagged for targeted handheld rescan due to RF occlusion.`,
    };
  }

  return {
    asn,
    expectedCount,
    matchedDetectedCount,
    uniqueTransitEpcs,
    missingEpcs,
    extraEpcs,
    strayEpcs,
    detectionPct,
    exceptions,
    unresolvedExceptions,
    unresolvedBlockingCount,
    cartonsRequiringVerification,
    extraCartonCount: extraEpcs.length,
    receivingStatus,
    stackLight,
    stackLightReason,
    antennaStats,
    irDirection,
    ir1Triggered,
    ir2Triggered,
    isWmsCommitted,
    wmsReadyToCommit,
    comparisonMessage,
  };
}
