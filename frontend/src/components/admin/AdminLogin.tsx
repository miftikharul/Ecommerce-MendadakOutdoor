
'use client';

import Link from 'next/link';
import type { FormEvent } from 'react';

interface AdminLoginProps {
  email: string;
  password: string;
  loginError: string;
  loginLoading: boolean;
  onEmailChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
}

export default function AdminLogin({
  email,
  password,
  loginError,
  loginLoading,
  onEmailChange,
  onPasswordChange,
  onSubmit,
}: AdminLoginProps) {
  return (
    <main className="min-h-screen bg-white text-slate-100 flex items-center justify-center p-6">
      <div className="w-full max-w-sm bg-white p-6 rounded-xl border border-gray-200 space-y-5 shadow-xl">
        <div className="text-center space-y-1">
          <h1 className="text-lg font-bold text-slate-900">
            🔒 Login Admin
          </h1>
          <p className="text-xs text-slate-500">
            Mendadak Outdoor Store
          </p>
        </div>

        {loginError && (
          <div className="bg-red-500/10 border border-red-500/40 text-red-400 text-xs p-3 rounded-lg text-center">
            {loginError}
          </div>
        )}

        <form onSubmit={onSubmit} className="space-y-3 text-xs">
          <div>
            <label className="block text-slate-500 mb-1">
              Email Admin
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => onEmailChange(e.target.value)}
              placeholder="email"
              required
              className="w-full bg-blue-50 p-2.5 rounded-lg border border-blue-200 text-slate-900 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-slate-500 mb-1">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => onPasswordChange(e.target.value)}
              placeholder="Masukkan password admin"
              required
              className="w-full bg-blue-50 p-2.5 rounded-lg border border-blue-200 text-slate-900 focus:outline-none focus:border-blue-500"
            />
          </div>

          <button
            type="submit"
            disabled={loginLoading}
            className="w-full bg-orange-600 hover:bg-orange-500 py-2.5 rounded-lg font-bold text-white transition mt-2 cursor-pointer disabled:opacity-50"
          >
            {loginLoading ? 'Memverifikasi...' : 'Masuk Panel Admin'}
          </button>
        </form>

        <div className="text-center pt-2 border-t border-gray-200">
          <Link
            href="/"
            className="text-xs text-slate-500 hover:text-slate-900"
          >
            ← Kembali ke Toko
          </Link>
        </div>
      </div>
    </main>
  );
}
