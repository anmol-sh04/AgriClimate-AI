import React from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  Legend,
} from 'recharts';

export default function MoistureForecastChart({ readings = [], recommendation, triggerPct = 23.5 }) {
  const historical = readings.slice(-10).map((r) => ({
    label: new Date(r.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    moisture: Number(r.soilMoisturePct),
    predicted: null,
  }));

  const lastVal = historical.length > 0 ? historical[historical.length - 1].moisture : 24.0;
  const chartData = [
    ...historical,
    ...(recommendation
      ? [
          { label: 'Now', moisture: lastVal, predicted: lastVal },
          { label: '+24h (AI Est.)', moisture: null, predicted: Number(recommendation.predictedSoilMoisture24h) },
          { label: '+48h (AI Est.)', moisture: null, predicted: Number(recommendation.predictedSoilMoisture48h) },
        ]
      : []),
  ];

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-forest-950">Soil Moisture Trend &amp; 48h AI Estimate</h3>
          <p className="text-xs text-slate-500">
            Solid line: observed sensor readings • Dashed line: LLM-estimated projection (advisory)
          </p>
        </div>
        <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
          Trigger: {triggerPct}%
        </span>
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
            <defs>
              <linearGradient id="moistureGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#059669" stopOpacity={0.32} />
                <stop offset="95%" stopColor="#059669" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} />
            <YAxis domain={[5, 45]} tick={{ fontSize: 11, fill: '#64748b' }} unit="%" />
            <Tooltip
              contentStyle={{
                borderRadius: '12px',
                border: '1px solid #d5e6dc',
                boxShadow: '0 4px 12px rgba(0,0,0,0.06)',
                fontSize: '12px',
              }}
            />
            <Legend wrapperStyle={{ fontSize: '11px' }} />
            <ReferenceLine
              y={triggerPct}
              stroke="#d97706"
              strokeDasharray="4 4"
              label={{ value: 'Trigger', position: 'insideTopRight', fontSize: 10, fill: '#b45309' }}
            />
            <Area
              type="monotone"
              dataKey="moisture"
              name="Observed Sensor (%)"
              stroke="#059669"
              strokeWidth={2.5}
              fill="url(#moistureGrad)"
              connectNulls
            />
            <Area
              type="monotone"
              dataKey="predicted"
              name="AI Estimate (%)"
              stroke="#0284c7"
              strokeWidth={2.5}
              strokeDasharray="5 5"
              fillOpacity={0}
              connectNulls
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
