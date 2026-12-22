import React, { useState } from 'react';
import { Cpu, Power, ShieldAlert, Radio, Droplets, Thermometer, Wifi } from 'lucide-react';
import { irrigationApi, sensorApi } from '../services/api';

export default function IotPumpPage({ farm, readings = [], pumpState, onRefreshAll }) {
  const [moistureInput, setMoistureInput] = useState(22.5);
  const [rawAdcInput, setRawAdcInput] = useState(2350);
  const [soilTempInput, setSoilTempInput] = useState(26.0);
  const [phInput, setPhInput] = useState(6.7);
  const [ecInput, setEcInput] = useState(0.48);
  const [pumpDuration, setPumpDuration] = useState(30);
  const [manualOverride, setManualOverride] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  if (!farm) return null;

  const latest = readings[readings.length - 1];
  const pumpStatus = pumpState?.status || 'IDLE';

  async function handleLogCalibrated(e) {
    e.preventDefault();
    await sensorApi.create(farm._id, {
      soilMoisturePct: Number(moistureInput),
      soilTempC: Number(soilTempInput),
      ph: Number(phInput),
      ecDsM: Number(ecInput),
      source: 'manual',
    });
    setStatusMsg('Logged calibrated soil reading.');
    await onRefreshAll();
  }

  async function handleRawAdcTest() {
    await sensorApi.create(farm._id, {
      rawAdcValue: Number(rawAdcInput),
      soilTempC: Number(soilTempInput),
      source: 'esp32',
    });
    setStatusMsg(`Converted raw ADC ${rawAdcInput} via calibration curve and saved reading.`);
    await onRefreshAll();
  }

  async function handlePump(action) {
    const res = await irrigationApi.controlPump(farm._id, {
      action,
      durationMinutes: Number(pumpDuration),
      manualOverride,
    });
    setStatusMsg(res.pump?.lastSafetyEvent || `Pump command: ${action}`);
    await onRefreshAll();
  }

  return (
    <div className="space-y-6">
      {/* Live Telemetry Summary Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Latest Soil Moisture</span>
            <Droplets className="h-4 w-4 text-sky-600" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-forest-950">
            {latest ? `${latest.soilMoisturePct}%` : '--'}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">Source: {latest?.source || 'none'}</div>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Soil Temperature</span>
            <Thermometer className="h-4 w-4 text-amber-600" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-forest-950">
            {latest ? `${latest.soilTempC}°C` : '--'}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            pH {latest?.ph ?? 6.8} • EC {latest?.ecDsM ?? 0.45} dS/m
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>ESP32 Connectivity</span>
            <Wifi className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 font-mono text-base font-bold text-forest-950">
            {farm.esp32DeviceId || 'ESP32-AGRI-01'}
          </div>
          <div className="mt-1 text-[11px] text-emerald-700 font-medium">
            Relay polling active • Dry-run guard ON
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Pump &amp; Relay Status</span>
            <Power className="h-4 w-4 text-forest-800" />
          </div>
          <div className="mt-2 flex items-center gap-2">
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                pumpStatus === 'RUNNING'
                  ? 'bg-amber-100 text-amber-900'
                  : pumpStatus === 'STOPPED_SAFETY'
                    ? 'bg-rose-100 text-rose-800'
                    : 'bg-emerald-100 text-emerald-900'
              }`}
            >
              {pumpStatus}
            </span>
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            Target runtime: {pumpState?.targetDurationMinutes ?? 0} / 120 min max
          </div>
        </div>
      </div>

      {statusMsg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900">
          {statusMsg}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Sensor Input & ADC Calibration */}
        <div className="space-y-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
          <h2 className="flex items-center gap-2 text-base font-bold text-forest-950">
            <Radio className="h-5 w-5 text-sky-600" />
            Soil Sensor Input &amp; ADC Calibration
          </h2>
          <p className="text-xs text-slate-500">
            Capacitive sensor raw ADC values are calibrated to volumetric moisture bounds for your soil and depth.
          </p>

          <form onSubmit={handleLogCalibrated} className="space-y-3 border-b border-slate-100 pb-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Soil Moisture (%)</label>
                <input
                  type="number"
                  step="0.5"
                  value={moistureInput}
                  onChange={(e) => setMoistureInput(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F6F8F6] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Soil Temp (°C)</label>
                <input
                  type="number"
                  step="0.5"
                  value={soilTempInput}
                  onChange={(e) => setSoilTempInput(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F6F8F6] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Soil pH</label>
                <input
                  type="number"
                  step="0.1"
                  value={phInput}
                  onChange={(e) => setPhInput(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F6F8F6] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">EC Salinity (dS/m)</label>
                <input
                  type="number"
                  step="0.05"
                  value={ecInput}
                  onChange={(e) => setEcInput(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F6F8F6] px-3 py-2 text-sm"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full rounded-xl bg-forest-900 py-2.5 text-sm font-semibold text-white transition hover:bg-forest-800"
            >
              Submit Sensor Reading
            </button>
          </form>

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-700">
              Test ESP32 Raw ADC Telemetry (1300 wet – 3200 dry)
            </label>
            <div className="flex gap-2">
              <input
                type="number"
                value={rawAdcInput}
                onChange={(e) => setRawAdcInput(e.target.value)}
                className="flex-1 rounded-xl border border-slate-200 bg-[#F6F8F6] px-3 py-2 text-sm"
              />
              <button
                type="button"
                onClick={handleRawAdcTest}
                className="rounded-xl border border-sky-200 bg-sky-50 px-4 py-2 text-xs font-bold text-sky-900 transition hover:bg-sky-100"
              >
                Calibrate &amp; Save
              </button>
            </div>
          </div>
        </div>

        {/* ESP32 Relay & Pump Safety Console */}
        <div className="space-y-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold text-forest-950">
              <Cpu className="h-5 w-5 text-emerald-700" />
              ESP32 Relay &amp; Pump Safety Console
            </h2>
            <span className="rounded-full bg-forest-50 px-2.5 py-0.5 text-[11px] font-bold text-forest-800">
              {farm.esp32DeviceId || 'ESP32-AGRI-01'}
            </span>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-950">
            <div className="flex items-center gap-1.5 font-bold">
              <ShieldAlert className="h-4 w-4 text-amber-700" />
              Hardware Safety Interlocks Active
            </div>
            <p className="mt-1 leading-relaxed text-amber-900">
              AI recommendations never activate the pump automatically. All commands require farmer approval and pass
              backend dry-run/sensor fault checks (&le;1% or &ge;95%) plus a hard 120-minute runtime cap.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-[#F6F8F6] p-4 text-xs space-y-1.5">
            <div className="flex justify-between">
              <span className="text-slate-500">Relay State:</span>
              <span className="font-bold text-forest-950">{pumpStatus}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Safety Cap:</span>
              <span className="font-semibold text-slate-800">{pumpState?.maxDurationCapMinutes ?? 120} minutes max</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Dry-Run Protection:</span>
              <span className="font-semibold text-emerald-700">Enabled</span>
            </div>
            <div className="pt-1 text-slate-600 border-t border-slate-200/70">
              {pumpState?.lastSafetyEvent || 'All safety interlocks nominal'}
            </div>
          </div>

          <div className="space-y-3 border-t border-slate-100 pt-3">
            <div className="grid grid-cols-2 gap-3 items-end">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Duration (min, max 120)</label>
                <input
                  type="number"
                  min="1"
                  max="120"
                  value={pumpDuration}
                  onChange={(e) => setPumpDuration(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F6F8F6] px-3 py-2 text-sm"
                />
              </div>
              <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-[#F6F8F6] px-3 py-2.5 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={manualOverride}
                  onChange={(e) => setManualOverride(e.target.checked)}
                  className="rounded text-emerald-700"
                />
                Manual Override Mode
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => handlePump('START')}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700"
              >
                <Power className="h-4 w-4" />
                Start Pump Relay
              </button>
              <button
                type="button"
                onClick={() => handlePump('STOP')}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-rose-600 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-rose-700"
              >
                <ShieldAlert className="h-4 w-4" />
                Emergency Stop
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
