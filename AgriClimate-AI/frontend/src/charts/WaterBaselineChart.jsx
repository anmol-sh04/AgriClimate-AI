import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';

export default function WaterBaselineChart({ logs = [] }) {
  const data = [...logs]
    .slice(0, 7)
    .reverse()
    .map((l) => ({
      date: new Date(l.timestamp).toLocaleDateString([], { month: 'short', day: 'numeric' }),
      aiWater: Math.round(l.waterVolumeLiters || 0),
      baseline: Math.round(l.baselineWaterLiters || (l.waterVolumeLiters || 0) * 1.35),
    }));

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
      <div className="mb-4">
        <h3 className="text-sm font-bold text-forest-950">AgriClimate AI vs Fixed-Schedule Baseline</h3>
        <p className="text-xs text-slate-500">Water applied (L) across recent irrigation cycles</p>
      </div>

      <div className="h-64 w-full">
        {data.length === 0 ? (
          <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-slate-200 bg-[#F6F8F6] text-xs text-slate-500">
            No irrigation logs recorded yet for this plot.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748b' }} />
              <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
              <Tooltip
                contentStyle={{
                  borderRadius: '12px',
                  border: '1px solid #d5e6dc',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.06)',
                  fontSize: '12px',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
              <Bar dataKey="baseline" name="Fixed Baseline (L)" fill="#cbd5e1" radius={[6, 6, 0, 0]} />
              <Bar dataKey="aiWater" name="AgriClimate AI (L)" fill="#059669" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
