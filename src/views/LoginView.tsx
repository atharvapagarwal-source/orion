import React, { useState } from 'react';
import { Box, Lock, Mail, ShieldCheck, ArrowRight } from 'lucide-react';
import type { UserRole } from '../types';

interface LoginViewProps {
  onLogin: (role: UserRole) => void;
}

export const LoginView: React.FC<LoginViewProps> = ({ onLogin }) => {
  const [email, setEmail] = useState('admin@orion.smartbuilding.edu');
  const [password, setPassword] = useState('••••••••••••');
  const [role, setRole] = useState<UserRole>('Administrator');
  const [rememberMe, setRememberMe] = useState(true);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onLogin(role);
  };

  return (
    <div className="min-h-screen bg-[#F4F7F6] text-slate-900 flex items-center justify-center p-4 relative overflow-hidden font-sans">
      {/* Fresh Architectural Backdrop Visualization */}
      <div className="absolute inset-0 z-0 opacity-60 pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-teal-200/50 rounded-full blur-[120px] animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-emerald-200/40 rounded-full blur-[140px]" />
        {/* Grid lines overlay */}
        <div
          className="w-full h-full"
          style={{
            backgroundImage: `radial-gradient(rgba(13, 148, 136, 0.14) 1px, transparent 1px)`,
            backgroundSize: '32px 32px',
          }}
        />
      </div>

      <div className="relative z-10 w-full max-w-md">
        {/* Branding header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-tr from-teal-600 to-emerald-500 shadow-xl shadow-teal-600/20 mb-4 border border-teal-400/30">
            <Box className="w-9 h-9 text-white" />
          </div>
          <h1 className="text-3xl font-extrabold font-display tracking-wider text-slate-900">
            ORION
          </h1>
          <p className="text-xs font-semibold text-teal-700 tracking-widest uppercase mt-1">
            AI-Driven Building Digital Twin
          </p>
          <p className="text-slate-500 text-xs mt-2">
            Intelligent Building Management & Predictive Maintenance Platform
          </p>
        </div>

        {/* Login Form Card */}
        <div className="glass-panel rounded-2xl p-8 border border-slate-200 shadow-xl">
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Role Selection Tabs */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                Select Portal Access Role
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(['Administrator', 'Facility Manager', 'Security', 'Resident'] as UserRole[]).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRole(r)}
                    className={`px-3 py-2 rounded-lg text-xs font-medium border transition-all text-center ${
                      role === r
                        ? 'bg-teal-50 border-teal-500 text-teal-800 font-bold shadow-sm'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-900'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            {/* Email Field */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-4 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-teal-600 focus:bg-white"
                  placeholder="name@building.edu"
                />
              </div>
            </div>

            {/* Password Field */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-4 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-teal-600 focus:bg-white"
                />
              </div>
            </div>

            {/* Options */}
            <div className="flex items-center justify-between text-xs">
              <label className="flex items-center space-x-2 text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-slate-300 bg-white text-teal-600 focus:ring-teal-500"
                />
                <span>Remember Session</span>
              </label>
              <a href="#forgot" onClick={(e) => e.preventDefault()} className="text-teal-700 hover:underline font-medium">
                Forgot Password?
              </a>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white font-bold text-sm shadow-lg shadow-teal-600/20 flex items-center justify-center space-x-2 transition-all duration-200 hover:scale-[1.01]"
            >
              <span>Authenticate & Access Digital Twin</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Secure badge footer */}
          <div className="mt-6 pt-4 border-t border-slate-200 text-center flex items-center justify-center space-x-1.5 text-[11px] text-slate-500">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Encrypted 256-Bit TLS Connection to Smart Hub</span>
          </div>
        </div>
      </div>
    </div>
  );
};
