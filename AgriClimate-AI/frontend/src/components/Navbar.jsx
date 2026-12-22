import React from 'react';
import {
  Sprout,
  LayoutDashboard,
  SlidersHorizontal,
  MapPin,
  Leaf,
  Cpu,
  MessageSquareText,
  LogOut,
  Languages,
  Sparkles,
} from 'lucide-react';

const TABS = [
  { id: 'dashboard', label: 'Dashboard', labelHi: 'Dashboard', icon: LayoutDashboard },
  { id: 'farms', label: 'Farms & Crops', labelHi: 'Khet & Fasal', icon: MapPin },
  { id: 'iot', label: 'IoT & Pump', labelHi: 'Sensor & Pump', icon: Cpu },
  { id: 'simulator', label: 'What-If Lab', labelHi: 'What-If Lab', icon: SlidersHorizontal },
  { id: 'climate', label: 'Climate Impact', labelHi: 'Bachat & CO2e', icon: Leaf },
  { id: 'assistant', label: 'Assistant & Audit', labelHi: 'AI Salahkar', icon: MessageSquareText },
];

export default function Navbar({
  user,
  farms,
  selectedFarmId,
  onSelectFarm,
  activeTab,
  onChangeTab,
  language,
  onToggleLanguage,
  aiInfo,
  onLogout,
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-forest-100/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-forest-900 text-emerald-300 shadow-sm">
            <Sprout className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-base font-extrabold tracking-tight text-forest-950 sm:text-lg">
                AgriClimate AI
              </span>
              {aiInfo && (
                <span
                  className={`hidden items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold sm:inline-flex ${
                    aiInfo.configured
                      ? 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200'
                      : 'bg-amber-50 text-amber-800 ring-1 ring-amber-200'
                  }`}
                  title={aiInfo.configured ? `Active LLM: ${aiInfo.provider} (${aiInfo.model})` : 'Configure API key in backend/.env'}
                >
                  <Sparkles className="h-3 w-3" />
                  {aiInfo.provider?.toUpperCase()} {aiInfo.configured ? 'Ready' : 'Key Needed'}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500">
              {user?.name || 'Farmer'} • Precision Irrigation &amp; Climate Platform
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {farms.length > 0 && (
            <select
              value={selectedFarmId || ''}
              onChange={(e) => onSelectFarm(e.target.value)}
              aria-label="Select farm plot"
              className="max-w-[210px] rounded-xl border border-slate-200 bg-[#F6F8F6] px-3 py-1.5 text-sm font-semibold text-forest-950 transition focus:border-emerald-600 focus:bg-white focus:outline-none"
            >
              {farms.map((farm) => (
                <option key={farm._id} value={farm._id}>
                  {farm.name} ({farm.areaHectares} ha)
                </option>
              ))}
            </select>
          )}

          <button
            onClick={onToggleLanguage}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50/50"
            title="Switch explanation language"
          >
            <Languages className="h-4 w-4 text-emerald-700" />
            {language === 'hi' ? 'Hinglish' : 'English'}
          </button>

          <button
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Sign out</span>
          </button>
        </div>
      </div>

      <nav className="mx-auto flex max-w-7xl gap-1.5 overflow-x-auto px-4 pb-2.5 sm:px-6 lg:px-8">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => onChangeTab(tab.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                active
                  ? 'bg-forest-900 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-forest-50 hover:text-forest-900'
              }`}
            >
              <Icon className={`h-4 w-4 ${active ? 'text-emerald-300' : 'text-slate-500'}`} />
              {language === 'hi' ? tab.labelHi : tab.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
