// In-memory ESP32 relay pump safety state with max watering duration & dry-run protection

const MAX_SAFE_DURATION_MIN = 120;
const pumpStates = new Map();

export function getPumpStatus(farmId) {
  const key = String(farmId);
  if (!pumpStates.has(key)) {
    pumpStates.set(key, {
      farmId: key,
      status: 'IDLE', // IDLE | RUNNING | STOPPED_SAFETY | OFFLINE
      manualOverride: false,
      targetDurationMinutes: 0,
      maxDurationCapMinutes: MAX_SAFE_DURATION_MIN,
      dryRunProtection: true,
      lastCommandAt: null,
      lastSafetyEvent: 'All safety interlocks nominal',
      pendingDeviceCommand: null,
    });
  }
  const state = pumpStates.get(key);
  if (state.status === 'RUNNING' && state.lastCommandAt) {
    const elapsedMin = (Date.now() - new Date(state.lastCommandAt).getTime()) / 60000;
    if (elapsedMin >= state.targetDurationMinutes) {
      state.status = 'IDLE';
      state.pendingDeviceCommand = 'PUMP_OFF';
      state.lastSafetyEvent = 'Auto-shutoff completed scheduled watering duration';
    }
  }
  return state;
}

export function triggerPumpCommand(farmId, { action, durationMinutes = 30, latestMoisturePct = 25, manualOverride = false }) {
  const state = getPumpStatus(farmId);

  if (action === 'STOP') {
    state.status = 'IDLE';
    state.targetDurationMinutes = 0;
    state.manualOverride = false;
    state.pendingDeviceCommand = 'PUMP_OFF';
    state.lastCommandAt = new Date().toISOString();
    state.lastSafetyEvent = 'Manual emergency stop executed';
    return state;
  }

  // Safety checks from Section 8: max duration, dry-run/sensor sanity check
  if (latestMoisturePct <= 1 || latestMoisturePct >= 95) {
    state.status = 'STOPPED_SAFETY';
    state.lastSafetyEvent = `Sensor fault / dry-run protection triggered (moisture=${latestMoisturePct}%). Inspect probe before pumping.`;
    state.pendingDeviceCommand = 'PUMP_OFF';
    return state;
  }

  const safeMinutes = Math.max(1, Math.min(MAX_SAFE_DURATION_MIN, Number(durationMinutes) || 30));
  state.status = 'RUNNING';
  state.manualOverride = Boolean(manualOverride);
  state.targetDurationMinutes = safeMinutes;
  state.lastCommandAt = new Date().toISOString();
  state.pendingDeviceCommand = `PUMP_ON:${safeMinutes}`;
  state.lastSafetyEvent = `Valve/Pump active for ${safeMinutes} min (capped at ${MAX_SAFE_DURATION_MIN} min safety limit)`;
  return state;
}

export function consumeDeviceCommand(farmId) {
  const state = getPumpStatus(farmId);
  const cmd = state.pendingDeviceCommand || 'NOOP';
  state.pendingDeviceCommand = null;
  return { command: cmd, status: state.status, maxDurationCapMinutes: state.maxDurationCapMinutes };
}
