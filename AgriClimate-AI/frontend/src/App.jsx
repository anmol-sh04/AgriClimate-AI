import React, { useCallback, useEffect, useState } from 'react';
import {
  authApi,
  farmApi,
  sensorApi,
  weatherApi,
  aiApi,
  irrigationApi,
} from './services/api';
import Navbar from './components/Navbar';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import WhatIfSimulatorPage from './pages/WhatIfSimulatorPage';
import FarmsCropsPage from './pages/FarmsCropsPage';
import ClimateImpactPage from './pages/ClimateImpactPage';
import IotPumpPage from './pages/IotPumpPage';
import AssistantAuditPage from './pages/AssistantAuditPage';

export default function App() {
  const [user, setUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [farms, setFarms] = useState([]);
  const [selectedFarmId, setSelectedFarmId] = useState(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [language, setLanguage] = useState('en');

  const [readings, setReadings] = useState([]);
  const [weather, setWeather] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [fullAnalysis, setFullAnalysis] = useState(null);
  const [impactSummary, setImpactSummary] = useState(null);
  const [logs, setLogs] = useState([]);
  const [pumpState, setPumpState] = useState(null);
  const [aiInfo, setAiInfo] = useState(null);
  const [aiError, setAiError] = useState(null);
  const [loadingRec, setLoadingRec] = useState(false);

  const selectedFarm = farms.find((f) => f._id === selectedFarmId) || farms[0] || null;

  const loadFarms = useCallback(async () => {
    const data = await farmApi.list();
    setFarms(data.farms || []);
    if (data.farms?.length > 0) {
      setSelectedFarmId((prev) =>
        prev && data.farms.some((f) => f._id === prev) ? prev : data.farms[0]._id
      );
    } else {
      setSelectedFarmId(null);
    }
  }, []);

  const loadFarmDetails = useCallback(async (farmId) => {
    if (!farmId) return;
    setAiError(null);
    const [sensorRes, weatherRes, recRes, impactRes, pumpRes, infoRes] = await Promise.all([
      sensorApi.list(farmId),
      weatherApi.get(farmId),
      aiApi.list(farmId),
      irrigationApi.climateImpact(farmId),
      irrigationApi.pumpState(farmId),
      aiApi.info().catch(() => null),
    ]);

    setReadings(sensorRes.readings || []);
    setWeather(weatherRes.weather || null);
    setImpactSummary(impactRes.summary || null);
    setLogs(impactRes.logs || []);
    setPumpState(pumpRes.pump || null);
    if (infoRes) setAiInfo(infoRes);

    const existingRecs = recRes.recommendations || [];
    if (existingRecs.length === 0) {
      setLoadingRec(true);
      try {
        const gen = await aiApi.generate(farmId);
        setRecommendations([gen.recommendation]);
        setFullAnalysis(gen.fullAnalysis);
        setAiError(null);
      } catch (err) {
        setRecommendations([]);
        setFullAnalysis(null);
        setAiError({
          message: err.response?.data?.message || err.message || 'AI recommendation service is unavailable.',
          code: err.response?.data?.code || 'AI_UNAVAILABLE',
          provider: err.response?.data?.provider || infoRes?.provider,
        });
      } finally {
        setLoadingRec(false);
      }
    } else {
      setRecommendations(existingRecs);
      setFullAnalysis(null);
    }
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('agriclimate_token');
    if (!token) {
      setAuthChecked(true);
      return;
    }
    authApi
      .me()
      .then((res) => {
        setUser(res.user);
        setLanguage(res.user?.languagePreference || 'en');
        return loadFarms();
      })
      .catch(() => {
        localStorage.removeItem('agriclimate_token');
      })
      .finally(() => setAuthChecked(true));
  }, [loadFarms]);

  useEffect(() => {
    if (user && selectedFarm?._id) {
      loadFarmDetails(selectedFarm._id);
    }
  }, [user, selectedFarm?._id, loadFarmDetails]);

  async function handleAuthenticated({ token, user: loggedUser }) {
    localStorage.setItem('agriclimate_token', token);
    setUser(loggedUser);
    setLanguage(loggedUser?.languagePreference || 'en');
    await loadFarms();
  }

  function handleLogout() {
    localStorage.removeItem('agriclimate_token');
    setUser(null);
    setFarms([]);
    setSelectedFarmId(null);
    setAiError(null);
  }

  async function handleToggleLanguage() {
    const next = language === 'en' ? 'hi' : 'en';
    setLanguage(next);
    if (user) {
      await authApi.updatePrefs({ languagePreference: next }).catch(() => {});
    }
  }

  async function handleRunDecision() {
    if (!selectedFarm) return;
    setLoadingRec(true);
    setAiError(null);
    try {
      const gen = await aiApi.generate(selectedFarm._id);
      setRecommendations((prev) => [gen.recommendation, ...prev]);
      setFullAnalysis(gen.fullAnalysis);
    } catch (err) {
      setAiError({
        message: err.response?.data?.message || err.message || 'Failed to generate AI recommendation.',
        code: err.response?.data?.code || 'AI_ERROR',
        provider: err.response?.data?.provider || aiInfo?.provider,
      });
    } finally {
      setLoadingRec(false);
    }
  }

  async function handleSimulateSensor(scenario) {
    if (!selectedFarm) return;
    await sensorApi.simulate(selectedFarm._id, scenario);
    await loadFarmDetails(selectedFarm._id);
    await handleRunDecision();
  }

  async function handleRefreshWeather() {
    if (!selectedFarm) return;
    const res = await weatherApi.get(selectedFarm._id, true);
    setWeather(res.weather);
    await handleRunDecision();
  }

  async function handleApproveAndIrrigate(rec) {
    if (!selectedFarm || !rec) return;
    const flow = selectedFarm.pumpSpec?.flowRateLpm || 180;
    const duration = Math.max(10, Math.min(120, Math.round((rec.recommendedVolumeLiters || 9000) / flow)));
    await irrigationApi.controlPump(selectedFarm._id, {
      action: 'START',
      durationMinutes: duration,
      manualOverride: false,
    });
    if (rec._id) {
      await aiApi.setAction(rec._id, 'approved').catch(() => {});
    }
    await loadFarmDetails(selectedFarm._id);
  }

  if (!authChecked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F6F8F6]">
        <div className="flex items-center gap-3 rounded-2xl border border-forest-100 bg-white px-5 py-3.5 shadow-sm">
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent" />
          <span className="text-sm font-semibold text-forest-900">Loading AgriClimate AI...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginPage onAuthenticated={handleAuthenticated} />;
  }

  return (
    <div className="min-h-screen bg-[#F6F8F6] text-slate-900">
      <Navbar
        user={user}
        farms={farms}
        selectedFarmId={selectedFarm?._id}
        onSelectFarm={(id) => {
          setSelectedFarmId(id);
          setActiveTab('dashboard');
        }}
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        language={language}
        onToggleLanguage={handleToggleLanguage}
        aiInfo={aiInfo}
        onLogout={handleLogout}
      />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {activeTab === 'dashboard' && (
          <DashboardPage
            user={user}
            farm={selectedFarm}
            readings={readings}
            weather={weather}
            recommendation={recommendations[0] || null}
            fullAnalysis={fullAnalysis}
            impactSummary={impactSummary}
            logs={logs}
            pumpState={pumpState}
            aiError={aiError}
            language={language}
            loadingRec={loadingRec}
            onRunDecision={handleRunDecision}
            onSimulateSensor={handleSimulateSensor}
            onRefreshWeather={handleRefreshWeather}
            onApproveAndIrrigate={handleApproveAndIrrigate}
            onNavigateTab={setActiveTab}
          />
        )}

        {activeTab === 'simulator' && (
          <WhatIfSimulatorPage farm={selectedFarm} language={language} />
        )}

        {activeTab === 'farms' && (
          <FarmsCropsPage
            farms={farms}
            onRefreshFarms={loadFarms}
            onSelectFarm={(id) => {
              setSelectedFarmId(id);
              setActiveTab('dashboard');
            }}
          />
        )}

        {activeTab === 'climate' && (
          <ClimateImpactPage
            farm={selectedFarm}
            impactSummary={impactSummary}
            logs={logs}
            onRefreshImpact={() => loadFarmDetails(selectedFarm?._id)}
          />
        )}

        {activeTab === 'iot' && (
          <IotPumpPage
            farm={selectedFarm}
            readings={readings}
            pumpState={pumpState}
            onRefreshAll={() => loadFarmDetails(selectedFarm?._id)}
          />
        )}

        {activeTab === 'assistant' && (
          <AssistantAuditPage
            farm={selectedFarm}
            recommendations={recommendations}
            language={language}
          />
        )}
      </main>
    </div>
  );
}
