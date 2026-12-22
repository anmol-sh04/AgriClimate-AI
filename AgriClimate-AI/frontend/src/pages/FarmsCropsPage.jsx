import React, { useState } from 'react';
import { MapPin, Plus, Trash2, Sprout, Pencil, Check, X } from 'lucide-react';
import { farmApi } from '../services/api';

const CROPS = ['wheat', 'rice', 'maize', 'tomato', 'cotton', 'sugarcane', 'potato', 'soybean'];
const STAGES = ['initial', 'vegetative', 'flowering', 'maturity'];
const SOILS = ['sandy', 'sandy_loam', 'loamy', 'silty', 'clay'];
const METHODS = ['drip', 'sprinkler', 'furrow', 'flood'];

export default function FarmsCropsPage({ farms, onRefreshFarms, onSelectFarm }) {
  const [form, setForm] = useState({
    name: '',
    region: 'Punjab, India',
    lat: 30.901,
    lon: 75.8573,
    areaHectares: 1.5,
    soilType: 'loamy',
    irrigationMethod: 'drip',
    pumpType: 'electric',
    powerKw: 3.7,
    flowRateLpm: 180,
    cropType: 'wheat',
    growthStage: 'vegetative',
  });
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState({});

  async function handleCreateFarm(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const created = await farmApi.create({
        name: form.name,
        location: { region: form.region, lat: Number(form.lat), lon: Number(form.lon) },
        areaHectares: Number(form.areaHectares),
        soilType: form.soilType,
        irrigationMethod: form.irrigationMethod,
        pumpSpec: {
          type: form.pumpType,
          powerKw: Number(form.powerKw),
          flowRateLpm: Number(form.flowRateLpm),
          emissionFactor: form.pumpType === 'diesel' ? 2.68 : 0.71,
        },
        initialCrop: { cropType: form.cropType, growthStage: form.growthStage },
      });
      setForm({ ...form, name: '' });
      await onRefreshFarms();
      if (created?.farm?._id) onSelectFarm(created.farm._id);
    } finally {
      setSaving(false);
    }
  }

  function startEdit(farm) {
    setEditingId(farm._id);
    setEditDraft({
      name: farm.name,
      areaHectares: farm.areaHectares,
      soilType: farm.soilType,
      irrigationMethod: farm.irrigationMethod,
    });
  }

  async function saveEdit(farmId) {
    await farmApi.update(farmId, {
      name: editDraft.name,
      areaHectares: Number(editDraft.areaHectares),
      soilType: editDraft.soilType,
      irrigationMethod: editDraft.irrigationMethod,
    });
    setEditingId(null);
    await onRefreshFarms();
  }

  async function handleStageChange(farmId, crop, newStage) {
    await farmApi.upsertCrop(farmId, { cropId: crop._id, growthStage: newStage });
    await onRefreshFarms();
  }

  async function handleDelete(farmId) {
    await farmApi.remove(farmId);
    await onRefreshFarms();
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Register Form */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm lg:col-span-4">
        <h2 className="flex items-center gap-2 text-base font-bold text-forest-950">
          <Plus className="h-4 w-4 text-emerald-700" />
          Register New Farm Plot
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Add field dimensions, soil profile, pump specs, and active crop.
        </p>

        <form onSubmit={handleCreateFarm} className="mt-4 space-y-3 text-sm">
          <div>
            <label className="block text-xs font-semibold text-slate-700">Farm / Plot Name</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="East Block Maize Field"
              className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F6F8F6] px-3 py-2 text-sm focus:border-emerald-600 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Region</label>
              <input
                type="text"
                value={form.region}
                onChange={(e) => setForm({ ...form, region: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F6F8F6] px-3 py-2 text-sm focus:border-emerald-600 focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Area (ha)</label>
              <input
                type="number"
                step="0.1"
                min="0.1"
                value={form.areaHectares}
                onChange={(e) => setForm({ ...form, areaHectares: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F6F8F6] px-3 py-2 text-sm focus:border-emerald-600 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Latitude</label>
              <input
                type="number"
                step="0.001"
                value={form.lat}
                onChange={(e) => setForm({ ...form, lat: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F6F8F6] px-3 py-2 text-sm focus:border-emerald-600 focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Longitude</label>
              <input
                type="number"
                step="0.001"
                value={form.lon}
                onChange={(e) => setForm({ ...form, lon: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F6F8F6] px-3 py-2 text-sm focus:border-emerald-600 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Soil Type</label>
              <select
                value={form.soilType}
                onChange={(e) => setForm({ ...form, soilType: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F6F8F6] px-2.5 py-2 text-sm capitalize focus:border-emerald-600 focus:bg-white focus:outline-none"
              >
                {SOILS.map((s) => (
                  <option key={s} value={s}>{s.replace('_', ' ')}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Irrigation Method</label>
              <select
                value={form.irrigationMethod}
                onChange={(e) => setForm({ ...form, irrigationMethod: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F6F8F6] px-2.5 py-2 text-sm capitalize focus:border-emerald-600 focus:bg-white focus:outline-none"
              >
                {METHODS.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Initial Crop</label>
              <select
                value={form.cropType}
                onChange={(e) => setForm({ ...form, cropType: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F6F8F6] px-2.5 py-2 text-sm capitalize focus:border-emerald-600 focus:bg-white focus:outline-none"
              >
                {CROPS.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Growth Stage</label>
              <select
                value={form.growthStage}
                onChange={(e) => setForm({ ...form, growthStage: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F6F8F6] px-2.5 py-2 text-sm capitalize focus:border-emerald-600 focus:bg-white focus:outline-none"
              >
                {STAGES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Pump</label>
              <select
                value={form.pumpType}
                onChange={(e) => setForm({ ...form, pumpType: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F6F8F6] px-2 py-2 text-xs capitalize"
              >
                <option value="electric">Electric</option>
                <option value="diesel">Diesel</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Power (kW)</label>
              <input
                type="number"
                step="0.1"
                value={form.powerKw}
                onChange={(e) => setForm({ ...form, powerKw: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F6F8F6] px-2 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Flow (LPM)</label>
              <input
                type="number"
                value={form.flowRateLpm}
                onChange={(e) => setForm({ ...form, flowRateLpm: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F6F8F6] px-2 py-2 text-xs"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-xl bg-forest-900 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-forest-800 disabled:opacity-50"
          >
            {saving ? 'Saving Plot...' : 'Add Farm Plot'}
          </button>
        </form>
      </div>

      {/* Farm Cards */}
      <div className="space-y-4 lg:col-span-8">
        {farms.map((farm) => {
          const isEditing = editingId === farm._id;
          return (
            <div key={farm._id} className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  {isEditing ? (
                    <input
                      type="text"
                      value={editDraft.name}
                      onChange={(e) => setEditDraft({ ...editDraft, name: e.target.value })}
                      className="rounded-lg border border-emerald-400 px-2.5 py-1 text-base font-bold text-forest-950"
                    />
                  ) : (
                    <h3 className="flex items-center gap-2 text-base font-bold text-forest-950">
                      <MapPin className="h-4 w-4 text-emerald-700" />
                      {farm.name}
                    </h3>
                  )}

                  <p className="mt-1 text-xs text-slate-500">
                    {farm.location?.region} ({farm.location?.lat}, {farm.location?.lon}) • ESP32:{' '}
                    <span className="font-mono font-semibold text-slate-700">{farm.esp32DeviceId || 'Unassigned'}</span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => onSelectFarm(farm._id)}
                    className="rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100"
                  >
                    Open Dashboard
                  </button>
                  {isEditing ? (
                    <>
                      <button
                        onClick={() => saveEdit(farm._id)}
                        className="inline-flex items-center gap-1 rounded-xl bg-forest-900 px-2.5 py-1.5 text-xs font-semibold text-white"
                      >
                        <Check className="h-3.5 w-3.5" /> Save
                      </button>
                      <button
                        onClick={() => setEditingId(null)}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs text-slate-600"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={() => startEdit(farm)}
                      className="rounded-xl border border-slate-200 p-1.5 text-slate-500 transition hover:bg-slate-50 hover:text-forest-900"
                      title="Edit farm"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                  )}
                  <button
                    onClick={() => handleDelete(farm._id)}
                    className="rounded-xl border border-slate-200 p-1.5 text-slate-400 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                    title="Delete farm"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {isEditing ? (
                <div className="mt-4 grid gap-3 rounded-xl bg-[#F6F8F6] p-3 sm:grid-cols-3 text-xs">
                  <div>
                    <label className="font-semibold text-slate-700">Area (ha)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={editDraft.areaHectares}
                      onChange={(e) => setEditDraft({ ...editDraft, areaHectares: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700">Soil Type</label>
                    <select
                      value={editDraft.soilType}
                      onChange={(e) => setEditDraft({ ...editDraft, soilType: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 capitalize"
                    >
                      {SOILS.map((s) => (
                        <option key={s} value={s}>{s.replace('_', ' ')}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700">Method</label>
                    <select
                      value={editDraft.irrigationMethod}
                      onChange={(e) => setEditDraft({ ...editDraft, irrigationMethod: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 capitalize"
                    >
                      {METHODS.map((m) => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                    </select>
                  </div>
                </div>
              ) : (
                <div className="mt-4 grid gap-2.5 sm:grid-cols-4 text-xs">
                  <div className="rounded-xl bg-[#F6F8F6] px-3 py-2">
                    <span className="text-slate-500">Area</span>
                    <div className="mt-0.5 font-bold text-forest-950">{farm.areaHectares} ha</div>
                  </div>
                  <div className="rounded-xl bg-[#F6F8F6] px-3 py-2 capitalize">
                    <span className="text-slate-500">Soil Type</span>
                    <div className="mt-0.5 font-bold text-forest-950">{farm.soilType?.replace('_', ' ')}</div>
                  </div>
                  <div className="rounded-xl bg-[#F6F8F6] px-3 py-2 capitalize">
                    <span className="text-slate-500">Irrigation</span>
                    <div className="mt-0.5 font-bold text-forest-950">{farm.irrigationMethod}</div>
                  </div>
                  <div className="rounded-xl bg-[#F6F8F6] px-3 py-2 capitalize">
                    <span className="text-slate-500">Pump Spec</span>
                    <div className="mt-0.5 font-bold text-forest-950">
                      {farm.pumpSpec?.type} • {farm.pumpSpec?.powerKw} kW • {farm.pumpSpec?.flowRateLpm} LPM
                    </div>
                  </div>
                </div>
              )}

              <div className="mt-4 border-t border-slate-100 pt-3">
                <div className="text-xs font-semibold text-slate-600">Active Crop &amp; Growth Stage</div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {(farm.crops || []).map((crop) => (
                    <div
                      key={crop._id}
                      className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-1.5 text-xs"
                    >
                      <Sprout className="h-3.5 w-3.5 text-emerald-700" />
                      <span className="font-bold capitalize text-forest-950">{crop.cropType}</span>
                      <select
                        value={crop.growthStage}
                        onChange={(e) => handleStageChange(farm._id, crop, e.target.value)}
                        className="rounded-lg border border-emerald-200 bg-white px-2 py-0.5 text-xs font-medium capitalize text-forest-900"
                      >
                        {STAGES.map((st) => (
                          <option key={st} value={st}>{st}</option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
