import React, { useState } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { api } from '../lib/api.js';

export default function ResetPasswordPage() {
  const [searchParams]          = useSearchParams();
  const navigate                = useNavigate();
  const token                   = searchParams.get('token') ?? '';

  const [password, setPassword] = useState('');
  const [confirm, setConfirm]   = useState('');
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState('');
  const [done, setDone]         = useState(false);
  const [show, setShow]         = useState(false);

  if (!token) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
        <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg text-center">
          <div className="text-4xl mb-4">❌</div>
          <h1 className="text-xl font-black text-gray-900">Invalid Reset Link</h1>
          <p className="mt-2 text-sm text-gray-500">This link is missing a token. Please request a new one.</p>
          <Link to="/forgot-password"
            className="mt-6 block rounded-xl bg-brand-600 py-3 text-sm font-bold text-white hover:bg-brand-700">
            Request New Link
          </Link>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (password.length < 6) { setError('Password must be at least 6 characters.'); return; }
    if (password !== confirm) { setError('Passwords do not match.'); return; }

    setLoading(true);
    try {
      await api.post('/auth/reset-password', { token, password });
      setDone(true);
      setTimeout(() => navigate('/login'), 3000);
    } catch (err) {
      setError(err.response?.data?.message ?? 'Reset failed. The link may have expired.');
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
        <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-3xl">🎉</div>
          <h1 className="text-xl font-black text-gray-900">Password Reset!</h1>
          <p className="mt-2 text-sm text-gray-500">
            Your password has been updated. Redirecting to login…
          </p>
          <Link to="/login"
            className="mt-6 block rounded-xl bg-brand-600 py-3 text-sm font-bold text-white hover:bg-brand-700">
            Sign In Now
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg">
        <div className="mb-6 text-center">
          <span className="text-4xl">🔑</span>
          <h1 className="mt-2 text-2xl font-black text-gray-900">Set New Password</h1>
          <p className="mt-1 text-sm text-gray-500">Choose a strong password for your account.</p>
        </div>

        {error && (
          <div className="mb-4 flex items-start gap-2 rounded-xl bg-red-50 border border-red-100 px-4 py-3 text-sm text-red-600">
            <span className="mt-0.5 shrink-0">⚠️</span>
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">New Password</label>
            <div className="relative">
              <input
                type={show ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full rounded-xl border border-gray-200 px-4 py-3 pr-10 text-sm text-gray-800 outline-none transition-colors focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
              />
              <button type="button" onClick={() => setShow((s) => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-xs font-semibold">
                {show ? 'Hide' : 'Show'}
              </button>
            </div>
            {/* Strength bar */}
            {password.length > 0 && (
              <div className="mt-1.5 flex gap-1">
                {[1,2,3,4].map((i) => {
                  const strength = Math.min(4, Math.floor(password.length / 3));
                  const colors = ['bg-red-400','bg-orange-400','bg-yellow-400','bg-green-500'];
                  return (
                    <div key={i}
                      className={`h-1 flex-1 rounded-full transition-colors ${i <= strength ? colors[strength - 1] : 'bg-gray-200'}`} />
                  );
                })}
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">Confirm Password</label>
            <input
              type={show ? 'text' : 'password'}
              required
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="Re-enter your password"
              className={`w-full rounded-xl border px-4 py-3 text-sm text-gray-800 outline-none transition-colors focus:ring-2 focus:ring-brand-100
                ${confirm && password !== confirm
                  ? 'border-red-300 focus:border-red-400'
                  : 'border-gray-200 focus:border-brand-500'}`}
            />
            {confirm && password !== confirm && (
              <p className="mt-1 text-xs text-red-500">Passwords don't match</p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading || (!!confirm && password !== confirm)}
            className="w-full rounded-xl bg-brand-600 py-3.5 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-60 transition-colors"
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                Resetting…
              </span>
            ) : 'Reset Password'}
          </button>
        </form>
      </div>
    </div>
  );
}
