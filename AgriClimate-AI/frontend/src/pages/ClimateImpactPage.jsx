import React, { useState } from 'react';
import { Leaf, Download, PlusCircle } from 'lucide-react';
import { irrigationApi } from '../services/api';
import WaterBaselineChart from '../charts/WaterBaselineChart';

export default function ClimateImpactPage({ farm, impactSummary, logs, onRefreshImpact }) {
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [notes, setNotes] = useState('Scheduled morning drip cycle');
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);

  if (!farm) return null;

  async function handleLog(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await irrigationApi.logCycle(farm._id, {
        durationMinutes: Number(durationMinutes),
        mode: 'manual',
        notes,
      });
      await onRefreshImpact();
    } finally {
      setSaving(false);
    }
  }

  async function handleExportCsv() {
    setExporting(true);
    try {
      await irrigationApi.downloadCsv(farm._id, farm.name);
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-4 shadow-sm">
          <div className="text-xs font-semibold text-emerald-800">Water Saved vs Baseline</div>
          <div className="mt-1 text-2xl font-extrabold text-emerald-950">
            {Number(impactSummary?.waterSavedLiters || 0).toLocaleString()} L
          </div>
          <div className="text-xs font-medium text-emerald-700">{impactSummary?.waterSavedPct ?? 0}% reduction</div>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm">
          <div className="text-xs font-semibold text-slate-500">Total Applied Water</div>
          <div className="mt-1 text-2xl font-extrabold text-forest-950">
            {Number(impactSummary?.totalWaterLiters || 0).toLocaleString()} L
          </div>
          <div className="text-xs text-slate-500">Across {impactSummary?.cyclesCount ?? 0} cycles</div>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm">
          <div className="text-xs font-semibold text-slate-500">Pump Energy / Fuel</div>
          <div className="mt-1 text-2xl font-extrabold text-forest-950">
            {impactSummary?.pumpType === 'diesel'
              ? `${impactSummary?.totalFuelLiters ?? 0} L diesel`
              : `${impactSummary?.totalEnergyKwh ?? 0} kWh`}
          </div>
          <div className="text-xs text-slate-500">
            Emission factor: {impactSummary?.emissionFactor} kg CO2e/unit
          </div>
        </div>

        <div className="rounded-2xl border border-sky-200 bg-sky-50/70 p-4 shadow-sm">
          <div className="text-xs font-semibold text-sky-900">Estimated CO2e Avoided</div>
          <div className="mt-1 text-2xl font-extrabold text-sky-950">{impactSummary?.co2eSavedKg ?? 0} kg</div>
          <div className="text-xs text-sky-700">
            Emitted: {impactSummary?.totalCo2eKg ?? 0} kg vs Baseline {impactSummary?.baselineCo2eKg ?? 0} kg
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
          <h3 className="flex items-center gap-2 text-base font-bold text-forest-950">
            <PlusCircle className="h-4 w-4 text-emerald-700" />
            Log Irrigation Event
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Deterministically computes water volume, pump kWh/fuel, CO2e, and updates moisture simulation.
          </p>
          <form onSubmit={handleLog} className="mt-4 space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Pump Runtime (minutes)</label>
              <input
                type="number"
                min="5"
                max="360"
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F6F8F6] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Notes</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F6F8F6] px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-xl bg-forest-900 py-2.5 text-sm font-semibold text-white transition hover:bg-forest-800 disabled:opacity-50"
            >
              {saving ? 'Logging...' : 'Record Irrigation Cycle'}
            </button>
          </form>
        </div>

        <div className="lg:col-span-2">
          <WaterBaselineChart logs={logs} />
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-sm font-bold text-forest-950">
            <Leaf className="h-4 w-4 text-emerald-700" />
            Irrigation &amp; Emissions Ledger
          </h3>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={exporting}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-[#F6F8F6] px-3.5 py-1.5 text-xs font-semibold text-forest-900 transition hover:bg-emerald-50"
          >
            <Download className="h-3.5 w-3.5" />
            {exporting ? 'Exporting...' : 'Export CSV'}
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-2.5 pr-3">Date</th>
                <th className="py-2.5 pr-3">Mode</th>
                <th className="py-2.5 pr-3">Duration</th>
                <th className="py-2.5 pr-3">Water (L)</th>
                <th className="py-2.5 pr-3">Baseline (L)</th>
                <th className="py-2.5 pr-3">Energy / Fuel</th>
                <th className="py-2.5 pr-3">CO2e (kg)</th>
                <th className="py-2.5">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((l) => (
                <tr key={l._id} className="hover:bg-[#F6F8F6]/70">
                  <td className="py-2.5 pr-3 text-slate-600">{new Date(l.timestamp).toLocaleDateString()}</td>
                  <td className="py-2.5 pr-3 capitalize font-semibold text-forest-900">{l.mode}</td>
                  <td className="py-2.5 pr-3">{l.durationMinutes} min</td>
                  <td className="py-2.5 pr-3 font-semibold text-emerald-700">
                    {Number(l.waterVolumeLiters).toLocaleString()}
                  </td>
                  <td className="py-2.5 pr-3 text-slate-500">
                    {Number(l.baselineWaterLiters).toLocaleString()}
                  </td>
                  <td className="py-2.5 pr-3">
                    {l.fuelLiters > 0 ? `${l.fuelLiters} L` : `${l.energyKwh} kWh`}
                  </td>
                  <td className="py-2.5 pr-3">{l.estimatedCo2eKg}</td>
                  <td className="py-2.5 text-slate-500">{l.notes}</td>
                </tr>
              ))}
              {logs.length === 0 && (
                <tr>
                  <td colSpan="8" className="py-6 text-center text-slate-400">
                    No irrigation records yet for this farm.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
