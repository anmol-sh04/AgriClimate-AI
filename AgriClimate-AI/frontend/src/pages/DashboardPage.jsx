import React from 'react';
import {
  Droplets,
  Thermometer,
  CloudRain,
  Wind,
  Zap,
  Leaf,
  RefreshCw,
  SunMedium,
  Sprout,
  Power,
  SlidersHorizontal,
  MapPin,
  Cpu,
  Sparkles,
  Calendar,
} from 'lucide-react';
import DecisionBanner from '../components/DecisionBanner';
import MoistureForecastChart from '../charts/MoistureForecastChart';
import WaterBaselineChart from '../charts/WaterBaselineChart';

export default function DashboardPage({
  user,
  farm,
  readings,
  weather,
  recommendation,
  fullAnalysis,
  impactSummary,
  logs,
  pumpState,
  aiError,
  language,
  loadingRec,
  onRunDecision,
  onSimulateSensor,
  onRefreshWeather,
  onApproveAndIrrigate,
  onNavigateTab,
}) {
  if (!farm) {
    return (
      <div className="rounded-2xl border border-dashed border-forest-200 bg-white p-10 text-center shadow-sm">
        <Sprout className="mx-auto h-10 w-10 text-emerald-600" />
        <h3 className="mt-3 text-base font-bold text-forest-950">No Farm Plots Registered</h3>
        <p className="mt-1 text-sm text-slate-500">
          Create your first farm plot in the Farms &amp; Crops tab to start monitoring.
        </p>
        {onNavigateTab && (
          <button
            onClick={() => onNavigateTab('farms')}
            className="mt-4 rounded-xl bg-forest-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-forest-800"
          >
            Add Farm Plot
          </button>
        )}
      </div>
    );
  }

  const latest = readings[readings.length - 1];
  const activeCrop = farm.crops?.find((c) => c.status === 'active') || farm.crops?.[0];
  const wCur = weather?.current || {};
  const triggerPct =
    fullAnalysis?.agronomy?.soil_thresholds?.trigger_moisture_pct ||
    (farm.soilType === 'sandy_loam' ? 17.5 : 23.5);

  const todayFormatted = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const pumpStatus = pumpState?.status || 'IDLE';
  const pumpBadgeColor =
    pumpStatus === 'RUNNING'
      ? 'bg-amber-100 text-amber-900'
      : pumpStatus === 'STOPPED_SAFETY'
        ? 'bg-rose-100 text-rose-800'
        : 'bg-emerald-100 text-emerald-900';

  return (
    <div className="space-y-6">
      {/* A. Welcome & Farm Status Header */}
      <div className="rounded-2xl border border-forest-100 bg-gradient-to-r from-forest-900 via-forest-800 to-forest-900 p-5 text-white shadow-sm sm:p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-emerald-200">
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                {todayFormatted}
              </span>
              <span>•</span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" />
                {farm.location?.region || 'Registered Plot'}
              </span>
            </div>
            <h1 className="mt-1.5 text-xl font-extrabold tracking-tight sm:text-2xl">
              Welcome, {user?.name?.split(' ')[0] || 'Farmer'} — {farm.name}
            </h1>
            <p className="mt-1 text-xs text-forest-100/90 sm:text-sm">
              {activeCrop
                ? `${activeCrop.cropType} (${activeCrop.growthStage} stage)`
                : 'No active crop'}{' '}
              • {farm.soilType?.replace('_', ' ')} soil • {farm.irrigationMethod} ({farm.areaHectares} ha) • Weather:{' '}
              {wCur.conditionLabel || 'Synced'}
            </p>
          </div>

          {/* G. Quick Actions */}
          <div className="flex flex-wrap gap-2">
            <button
              onClick={onRunDecision}
              disabled={loadingRec}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-bold text-forest-950 transition hover:bg-emerald-400 disabled:opacity-50"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {loadingRec ? 'Analyzing...' : 'Generate Recommendation'}
            </button>
            {onNavigateTab && (
              <>
                <button
                  onClick={() => onNavigateTab('farms')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
                >
                  <MapPin className="h-3.5 w-3.5" />
                  View Farm
                </button>
                <button
                  onClick={() => onNavigateTab('iot')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
                >
                  <Cpu className="h-3.5 w-3.5" />
                  IoT Console
                </button>
                <button
                  onClick={() => onNavigateTab('simulator')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  What-If Lab
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* B. Key Metric Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Soil Moisture</span>
            <Droplets className="h-4 w-4 text-sky-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-forest-950">
              {latest ? `${latest.soilMoisturePct}%` : '--'}
            </span>
            <span className="text-[11px] text-slate-400">({latest?.source || 'sensor'})</span>
          </div>
          <div className="mt-2.5 flex gap-1.5">
            <button
              onClick={() => onSimulateSensor('dry_spell')}
              className="rounded-lg bg-amber-50 px-2 py-1 text-[11px] font-semibold text-amber-800 hover:bg-amber-100"
            >
              Sim Dry
            </button>
            <button
              onClick={() => onSimulateSensor('rain_pulse')}
              className="rounded-lg bg-sky-50 px-2 py-1 text-[11px] font-semibold text-sky-800 hover:bg-sky-100"
            >
              Sim Rain
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Air Temperature</span>
            <Thermometer className="h-4 w-4 text-amber-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-forest-950">{wCur.airTempC ?? '--'}°C</span>
            <span className="text-xs text-slate-500">RH {wCur.humidityPct ?? '--'}%</span>
          </div>
          <p className="mt-2 text-[11px] text-slate-500">
            Soil Temp: {latest?.soilTempC ?? '--'}°C • ET0: {wCur.et0MmDay ?? '--'} mm/d
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Rain Probability</span>
            <button
              onClick={onRefreshWeather}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:underline"
            >
              <RefreshCw className="h-3 w-3" /> Sync
            </button>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-forest-950">{wCur.rainProbabilityPct ?? 0}%</span>
            <span className="text-xs text-slate-500">{wCur.expectedRainfallMm ?? 0} mm</span>
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-[11px] text-slate-500">
            <CloudRain className="h-3.5 w-3.5 text-sky-600" />
            <span>Source: {weather?.provider || 'open-meteo'}</span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Irrigation Status</span>
            <Power className="h-4 w-4 text-emerald-700" />
          </div>
          <div className="mt-2">
            <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${pumpBadgeColor}`}>
              {pumpStatus}
            </span>
          </div>
          <p className="mt-2.5 text-[11px] text-slate-500">
            {pumpStatus === 'RUNNING'
              ? `Running (${pumpState?.targetDurationMinutes || 0} min target)`
              : 'Safety interlocks nominal (120m cap)'}
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-emerald-900">
            <span>Water Saved</span>
            <Leaf className="h-4 w-4 text-emerald-700" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-emerald-950">
            {Number(impactSummary?.waterSavedLiters || 0).toLocaleString()} L
          </div>
          <p className="mt-2 flex items-center gap-1.5 text-[11px] font-medium text-emerald-800">
            <Zap className="h-3.5 w-3.5" />
            {impactSummary?.co2eSavedKg ?? 0} kg CO2e avoided
          </p>
        </div>
      </div>

      {/* C. AI Irrigation Recommendation */}
      <DecisionBanner
        recommendation={recommendation}
        fullAnalysis={fullAnalysis}
        aiError={aiError}
        language={language}
        onRefreshDecision={onRunDecision}
        onApproveAndIrrigate={onApproveAndIrrigate}
        loading={loadingRec}
      />

      {/* D & F. Moisture Forecast & Climate Impact Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <MoistureForecastChart
          readings={readings}
          recommendation={recommendation}
          triggerPct={triggerPct}
        />
        <WaterBaselineChart logs={logs} />
      </div>

      {/* E. Weather 5-Day Forecast Section */}
      {weather?.dailySummary?.length > 0 && (
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-forest-950">
                5-Day Open-Meteo Climate &amp; ET0 Forecast ({weather.location?.region})
              </h3>
              <p className="text-xs text-slate-500">Daily temperature range, expected precipitation, and reference ET0</p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F6F8F6] px-3 py-1 text-xs font-medium text-slate-600">
              <Wind className="h-3.5 w-3.5 text-slate-500" />
              Wind {wCur.windSpeedKmh ?? '--'} km/h • Solar {wCur.solarRadiationMj ?? '--'} MJ/m²
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-5">
            {weather.dailySummary.map((d) => (
              <div
                key={d.date}
                className="rounded-xl border border-slate-200/80 bg-[#F6F8F6] p-3.5 text-xs transition hover:border-emerald-200"
              >
                <div className="font-bold text-forest-950">{d.date}</div>
                <div className="mt-1.5 flex items-center gap-1.5 text-slate-700">
                  <SunMedium className="h-4 w-4 text-amber-500" />
                  <span className="font-semibold">{d.tempMaxC}°</span> / {d.tempMinC}°C
                </div>
                <div className="mt-1.5 text-sky-800 font-medium">
                  Rain: {d.precipitationSumMm} mm ({d.precipitationProbabilityMaxPct}%)
                </div>
                <div className="mt-1 text-slate-500">ET0: {d.et0MmDay} mm/day</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
