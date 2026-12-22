import React, { useState } from 'react';
import {
  Droplets,
  Clock,
  CheckCircle2,
  PauseCircle,
  AlertTriangle,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Play,
  ShieldCheck,
  Info,
  RefreshCw,
} from 'lucide-react';

const DECISION_STYLE = {
  IRRIGATE_NOW: {
    badge: 'bg-amber-100 text-amber-900 border-amber-300',
    card: 'border-amber-200/90 bg-white',
    accentBar: 'bg-amber-500',
    icon: AlertTriangle,
    title: 'Irrigate Now',
    titleHi: 'Abhi Sinchai Karein',
  },
  DELAY_AND_REASSESS: {
    badge: 'bg-sky-100 text-sky-900 border-sky-300',
    card: 'border-sky-200/90 bg-white',
    accentBar: 'bg-sky-500',
    icon: PauseCircle,
    title: 'Delay & Reassess',
    titleHi: 'Abhi Rokein (Barish ke baad check)',
  },
  CONTINUE_MONITORING: {
    badge: 'bg-emerald-100 text-emerald-900 border-emerald-300',
    card: 'border-forest-200 bg-white',
    accentBar: 'bg-emerald-600',
    icon: CheckCircle2,
    title: 'Continue Monitoring',
    titleHi: 'Nami Sahi Hai — Monitoring Jaari Rakhein',
  },
};

const CONFIDENCE_STYLE = {
  high: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  medium: 'bg-amber-50 text-amber-800 border-amber-200',
  low: 'bg-rose-50 text-rose-800 border-rose-200',
};

export default function DecisionBanner({
  recommendation,
  fullAnalysis,
  aiError,
  language,
  onApproveAndIrrigate,
  onRefreshDecision,
  loading,
}) {
  const [showDetails, setShowDetails] = useState(false);

  if (aiError && !recommendation) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3 max-w-2xl">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-amber-950">
                LLM Irrigation Advisor Unavailable ({aiError.provider || 'AI Provider'})
              </h3>
              <p className="mt-1 text-sm text-amber-900">{aiError.message}</p>
              <p className="mt-2 text-xs text-amber-800">
                AgriClimate AI does not fabricate AI predictions when the LLM provider is unconfigured or unreachable. Add{' '}
                <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono">GROQ_API_KEY</code> (or{' '}
                <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono">OPENAI_API_KEY</code> /{' '}
                <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono">XAI_API_KEY</code>) to{' '}
                <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono">backend/.env</code> and retry.
              </p>
            </div>
          </div>
          <button
            onClick={onRefreshDecision}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl bg-forest-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-forest-800 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            {loading ? 'Retrying...' : 'Retry Analysis'}
          </button>
        </div>
      </div>
    );
  }

  if (!recommendation) {
    return (
      <div className="rounded-2xl border border-dashed border-forest-200 bg-white p-8 text-center shadow-sm">
        <Sparkles className="mx-auto h-8 w-8 text-emerald-600" />
        <h3 className="mt-3 text-base font-bold text-forest-950">Ready for AI Irrigation Analysis</h3>
        <p className="mt-1 text-sm text-slate-500">
          Analyze current soil moisture, crop stage, and Open-Meteo weather with your configured LLM.
        </p>
        <button
          onClick={onRefreshDecision}
          disabled={loading}
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-forest-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-forest-800 disabled:opacity-50"
        >
          <Sparkles className="h-4 w-4 text-emerald-300" />
          {loading ? 'Analyzing...' : 'Generate AI Recommendation'}
        </button>
      </div>
    );
  }

  const style = DECISION_STYLE[recommendation.decision] || DECISION_STYLE.CONTINUE_MONITORING;
  const Icon = style.icon;
  const explanationText =
    language === 'hi' && recommendation.explanationHi
      ? recommendation.explanationHi
      : recommendation.explanation;

  const confidence = fullAnalysis?.confidence || recommendation.confidence || 'medium';
  const uncertainties = fullAnalysis?.uncertainties || recommendation.uncertainties || [];
  const tips = fullAnalysis?.water_conservation_tips || recommendation.waterConservationTips || [];
  const weatherSummary = fullAnalysis?.weather_analysis?.summary || recommendation.weatherAnalysis?.summary;
  const agents = fullAnalysis?.agent_breakdown || recommendation.agentBreakdown || [];
  const climate = fullAnalysis?.climate_impact || recommendation.climateImpact || {};

  return (
    <div className={`relative overflow-hidden rounded-2xl border shadow-sm ${style.card}`}>
      <div className={`h-1.5 w-full ${style.accentBar}`} />

      {aiError && (
        <div className="border-b border-amber-200 bg-amber-50 px-5 py-2 text-xs font-medium text-amber-900">
          Latest refresh failed ({aiError.message}). Showing last saved recommendation below.
        </div>
      )}

      <div className="p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-start">
          <div className="max-w-3xl space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${style.badge}`}>
                <Icon className="h-3.5 w-3.5" />
                {language === 'hi' ? style.titleHi : style.title}
              </span>
              <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${CONFIDENCE_STYLE[confidence] || CONFIDENCE_STYLE.medium}`}>
                Confidence: {confidence}
              </span>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                {recommendation.modelVersion}
              </span>
            </div>

            <h2 className="text-xl font-extrabold tracking-tight text-forest-950 sm:text-2xl">
              {recommendation.decision === 'IRRIGATE_NOW'
                ? `Apply ${recommendation.recommendedDepthMm} mm (${Number(recommendation.recommendedVolumeLiters).toLocaleString()} L)`
                : language === 'hi'
                  ? 'Abhi 0 L sinchai ki zaroorat hai'
                  : '0 L irrigation needed right now'}
            </h2>

            <p className="text-sm leading-relaxed text-slate-700">{explanationText}</p>

            {weatherSummary && (
              <p className="rounded-xl bg-[#F6F8F6] px-3.5 py-2 text-xs text-slate-600 border border-slate-200/70">
                <span className="font-semibold text-forest-900">Weather Reasoning: </span>
                {weatherSummary}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-4 pt-1 text-xs font-medium text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-emerald-700" />
                Timing: <strong className="text-slate-800">{recommendation.suggestedTiming}</strong>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Droplets className="h-4 w-4 text-sky-600" />
                ETc: {recommendation.etcMmDay} mm/day • Effective Rain: {recommendation.effectiveRainfallMm} mm
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 sm:min-w-[230px]">
            <button
              onClick={onRefreshDecision}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-forest-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-forest-800 disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              {loading ? 'Analyzing...' : 'Refresh AI Decision'}
            </button>

            {recommendation.decision === 'IRRIGATE_NOW' && onApproveAndIrrigate && (
              <button
                onClick={() => onApproveAndIrrigate(recommendation)}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-600"
              >
                <Play className="h-4 w-4" />
                Approve &amp; Start Safe Pump
              </button>
            )}

            {climate?.water_saved_liters !== undefined && (
              <div className="rounded-xl border border-forest-100 bg-forest-50/70 px-3.5 py-2.5 text-xs">
                <div className="font-bold text-forest-900">
                  Saves {Number(climate.water_saved_liters || 0).toLocaleString()} L ({climate.water_saved_pct || 0}%)
                </div>
                <div className="mt-0.5 text-forest-700">
                  vs fixed schedule • {climate.co2e_saved_kg || 0} kg CO2e avoided
                </div>
              </div>
            )}

            <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
              Advisory only — requires farmer approval &amp; pump safety check.
            </div>
          </div>
        </div>

        {(uncertainties.length > 0 || tips.length > 0 || agents.length > 0) && (
          <div className="mt-4 border-t border-slate-100 pt-3">
            <button
              onClick={() => setShowDetails((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest-800 hover:text-emerald-700"
            >
              <Info className="h-4 w-4" />
              {showDetails ? 'Hide AI Reasoning, Conservation Tips & Uncertainties' : 'View AI Reasoning, Conservation Tips & Uncertainties'}
              {showDetails ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>

            {showDetails && (
              <div className="mt-3 space-y-3">
                {uncertainties.length > 0 && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3 text-xs text-amber-950">
                    <div className="font-bold">Disclosed Uncertainties &amp; Limitations</div>
                    <ul className="mt-1 list-disc space-y-0.5 pl-4">
                      {uncertainties.map((u, i) => (
                        <li key={i}>{u}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {tips.length > 0 && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3 text-xs text-emerald-950">
                    <div className="font-bold">Water Conservation Recommendations</div>
                    <ul className="mt-1 list-disc space-y-0.5 pl-4">
                      {tips.map((t, i) => (
                        <li key={i}>{t}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {agents.length > 0 && (
                  <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                    {agents.map((ag) => (
                      <div key={ag.agent} className="rounded-xl border border-slate-200 bg-[#F6F8F6] p-3 text-xs">
                        <div className="flex items-center justify-between gap-1 font-bold text-forest-950">
                          <span>{ag.agent}</span>
                          <span className="rounded-md bg-white px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
                            {ag.status}
                          </span>
                        </div>
                        <p className="mt-1.5 leading-relaxed text-slate-600">{ag.summary}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
