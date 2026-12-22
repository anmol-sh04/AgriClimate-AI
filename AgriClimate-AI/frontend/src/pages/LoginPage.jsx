import React, { useState } from 'react';
import {
  Sprout,
  CloudRain,
  Droplets,
  Leaf,
  ArrowRight,
  Eye,
  EyeOff,
  ShieldCheck,
} from 'lucide-react';
import { authApi } from '../services/api';

export default function LoginPage({ onAuthenticated }) {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('farmer@agriclimate.ai');
  const [password, setPassword] = useState('farmer123');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (mode === 'register' && name.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      const data =
        mode === 'register'
          ? await authApi.register({ name: name.trim(), email: email.trim(), password })
          : await authApi.login({ email: email.trim(), password });
      onAuthenticated(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to connect to backend server');
    } finally {
      setLoading(false);
    }
  }

  async function handleDemoLogin() {
    setError('');
    setLoading(true);
    try {
      const data = await authApi.demoLogin();
      onAuthenticated(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Demo login failed. Make sure backend is running on port 5000.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-forest-950 via-forest-900 to-forest-800 p-4 sm:p-6">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl bg-white shadow-2xl ring-1 ring-white/10 lg:grid-cols-12">
        {/* Left Brand Panel */}
        <div className="flex flex-col justify-between bg-forest-900 p-8 text-white sm:p-10 lg:col-span-6">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-forest-800/90 px-3.5 py-1.5 text-xs font-semibold text-emerald-200">
              <Sprout className="h-4 w-4 text-emerald-300" />
              AgriClimate AI • Smart Agriculture Platform
            </div>

            <h1 className="mt-6 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
              Climate-Aware Irrigation, Powered by LLMs
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-forest-100/90">
              Combine live soil sensor telemetry, Open-Meteo forecasts, deterministic FAO crop water balance, and
              OpenAI / xAI Grok decision support—with hardware-safe ESP32 pump interlocks.
            </p>
          </div>

          <div className="mt-8 space-y-3 text-xs">
            <div className="flex items-start gap-3 rounded-2xl border border-white/10 bg-forest-800/70 p-3.5">
              <Droplets className="mt-0.5 h-5 w-5 shrink-0 text-sky-300" />
              <div>
                <div className="font-bold text-white">Actionable Bilingual Decisions</div>
                <div className="mt-0.5 text-forest-100/80">
                  Answers When, How much, and Why in plain English &amp; Hinglish with confidence scores.
                </div>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-2xl border border-white/10 bg-forest-800/70 p-3.5">
              <CloudRain className="mt-0.5 h-5 w-5 shrink-0 text-emerald-300" />
              <div>
                <div className="font-bold text-white">Deterministic Agronomy &amp; Weather</div>
                <div className="mt-0.5 text-forest-100/80">
                  Node.js calculates exact water volume, pump runtime, energy, and CO2e—never trusting LLM math.
                </div>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-2xl border border-white/10 bg-forest-800/70 p-3.5">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-lime-300" />
              <div>
                <div className="font-bold text-white">Farmer-Approved Pump Safety</div>
                <div className="mt-0.5 text-forest-100/80">
                  120-minute runtime cap, dry-run fault protection, and manual emergency stop on every relay command.
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="flex flex-col justify-center bg-white p-8 sm:p-10 lg:col-span-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight text-forest-950">
                {mode === 'login' ? 'Welcome back' : 'Create farmer account'}
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                {mode === 'login'
                  ? 'Sign in to monitor your plots and irrigation schedules'
                  : 'Register to manage farms, sensors, and AI recommendations'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setMode(mode === 'login' ? 'register' : 'login');
                setError('');
              }}
              className="rounded-lg bg-forest-50 px-3 py-1.5 text-xs font-bold text-forest-800 transition hover:bg-forest-100"
            >
              {mode === 'login' ? 'Create account' : 'Sign in'}
            </button>
          </div>

          {error && (
            <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ramesh Patel"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F6F8F6] px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-emerald-600 focus:bg-white focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="farmer@agriclimate.ai"
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F6F8F6] px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-emerald-600 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Password</label>
              <div className="relative mt-1.5">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-[#F6F8F6] px-3.5 py-2.5 pr-10 text-sm text-slate-900 transition focus:border-emerald-600 focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-slate-700"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-forest-900 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-forest-800 disabled:opacity-50"
            >
              {loading ? 'Authenticating...' : mode === 'login' ? 'Sign In to Dashboard' : 'Create Account'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-6 border-t border-slate-100 pt-5">
            <button
              type="button"
              onClick={handleDemoLogin}
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-900 transition hover:bg-emerald-100 disabled:opacity-50"
            >
              <Leaf className="h-4 w-4 text-emerald-700" />
              One-Click Demo Farmer Login (Pre-seeded Plots)
            </button>
            <p className="mt-2.5 text-center text-[11px] text-slate-400">
              Demo account: farmer@agriclimate.ai / farmer123
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
