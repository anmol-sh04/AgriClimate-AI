import React, { useState } from 'react';
import { MessageSquareText, Send, History, Sparkles } from 'lucide-react';
import { aiApi } from '../services/api';

const QUICK_PROMPTS = [
  'Why is this the current recommendation?',
  'How much water and pump time is needed?',
  'How does expected rainfall affect today’s decision?',
  'How can I conserve more water on this plot?',
];

export default function AssistantAuditPage({ farm, recommendations, language }) {
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text:
        language === 'hi'
          ? 'Namaste! Main aapka AgriClimate AI sahayak hoon. Apne khet ki sinchai salah, barish asar, ya paani bachat ke baare mein poochhein.'
          : 'Hello! I am your AgriClimate AI Assistant. Ask me about your current soil moisture, weather impact, or irrigation recommendations.',
    },
  ]);
  const [loading, setLoading] = useState(false);

  if (!farm) return null;

  async function askQuestion(text) {
    const q = text.trim();
    if (!q) return;
    setMessages((prev) => [...prev, { role: 'user', text: q }]);
    setQuestion('');
    setLoading(true);
    try {
      const data = await aiApi.chat(farm._id, { question: q, language });
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: data.response.reply,
          tips: data.response.water_conservation_tips || [],
          meta: `${data.response.model_version}${
            data.response.grounded_decision ? ` • Grounded: ${data.response.grounded_decision}` : ''
          }`,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: err.response?.data?.message || 'Unable to reach AI assistant. Check API key configuration.',
          isError: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Grounded Farmer Assistant */}
      <div className="flex h-[580px] flex-col rounded-2xl border border-slate-200/90 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-4">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold text-forest-950">
              <MessageSquareText className="h-5 w-5 text-emerald-700" />
              Farmer Assistant
            </h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-forest-50 px-2.5 py-0.5 text-[11px] font-semibold text-forest-800">
              <Sparkles className="h-3 w-3" />
              {language === 'hi' ? 'Hinglish' : 'English'}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Grounded in {farm.name} sensor readings, Open-Meteo weather, and deterministic agronomy.
          </p>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`max-w-[88%] rounded-2xl px-4 py-2.5 text-sm ${
                m.role === 'user'
                  ? 'ml-auto bg-forest-900 text-white'
                  : m.isError
                    ? 'border border-amber-200 bg-amber-50 text-amber-950'
                    : 'bg-[#F6F8F6] text-slate-800 border border-slate-200/70'
              }`}
            >
              <p className="leading-relaxed">{m.text}</p>
              {m.tips?.length > 0 && (
                <ul className="mt-2 list-disc space-y-0.5 pl-4 text-xs text-emerald-800">
                  {m.tips.map((t, i) => (
                    <li key={i}>{t}</li>
                  ))}
                </ul>
              )}
              {m.meta && <p className="mt-1.5 text-[10px] font-medium text-slate-500">{m.meta}</p>}
            </div>
          ))}
          {loading && <div className="text-xs text-slate-400">Consulting farm context &amp; LLM advisor...</div>}
        </div>

        <div className="space-y-2.5 border-t border-slate-100 p-3.5">
          <div className="flex flex-wrap gap-1.5">
            {QUICK_PROMPTS.map((p) => (
              <button
                key={p}
                onClick={() => askQuestion(p)}
                className="rounded-full border border-emerald-200 bg-emerald-50/70 px-2.5 py-1 text-[11px] font-medium text-emerald-900 transition hover:bg-emerald-100"
              >
                {p}
              </button>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              askQuestion(question);
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask about soil moisture, rainfall, or water depth..."
              className="flex-1 rounded-xl border border-slate-200 bg-[#F6F8F6] px-3.5 py-2 text-sm focus:border-emerald-600 focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-1 rounded-xl bg-forest-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-forest-800 disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>

      {/* Auditable Recommendation Snapshot History */}
      <div className="max-h-[580px] overflow-y-auto rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
        <h3 className="flex items-center gap-2 text-base font-bold text-forest-950">
          <History className="h-5 w-5 text-emerald-700" />
          Auditable AI Decision History
        </h3>
        <p className="mt-0.5 text-xs text-slate-500">
          Stored in MongoDB with exact input snapshots, confidence, and model identifiers.
        </p>

        <div className="mt-4 space-y-3">
          {recommendations.map((rec) => (
            <div key={rec._id} className="rounded-xl border border-slate-200/80 bg-[#F6F8F6] p-3.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-forest-950">{rec.decision}</span>
                  {rec.confidence && (
                    <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold capitalize text-slate-600 ring-1 ring-slate-200">
                      {rec.confidence}
                    </span>
                  )}
                </div>
                <span className="rounded-md bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-600 ring-1 ring-slate-200">
                  {rec.modelVersion}
                </span>
              </div>
              <p className="mt-1.5 text-slate-700 leading-relaxed">
                {language === 'hi' && rec.explanationHi ? rec.explanationHi : rec.explanation}
              </p>
              <div className="mt-2 grid grid-cols-2 gap-2 rounded-lg bg-white p-2 text-[11px] text-slate-600 sm:grid-cols-4">
                <div>Moisture: <strong>{rec.inputSnapshot?.soil_moisture_pct}%</strong></div>
                <div>24h Est: <strong>{rec.predictedSoilMoisture24h}%</strong></div>
                <div>Rain: <strong>{rec.inputSnapshot?.expected_rainfall_mm} mm</strong></div>
                <div>Depth: <strong>{rec.recommendedDepthMm} mm</strong></div>
              </div>
              <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-400">
                <span>{new Date(rec.createdAt).toLocaleString()}</span>
                <span className="capitalize">Action: {rec.actionTaken || 'pending'}</span>
              </div>
            </div>
          ))}
          {recommendations.length === 0 && (
            <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-400">
              No recommendation snapshots saved yet for this farm.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
