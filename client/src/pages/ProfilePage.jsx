import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../lib/api.js';

function Field({ label, value, onChange, type = 'text', disabled, required }) {
  return (
    <div>
      <label className="block text-xs font-semibold text-gray-500 mb-1">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange?.(e.target.value)}
        disabled={disabled}
        required={required}
        className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm text-gray-800 outline-none
                   focus:border-brand-500 focus:ring-1 focus:ring-brand-300
                   disabled:bg-gray-50 disabled:text-gray-400 disabled:cursor-not-allowed"
      />
    </div>
  );
}

export default function ProfilePage() {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();

  // Profile form
  const [name, setName]     = useState(user?.name ?? '');
  const [phone, setPhone]   = useState(user?.phone ?? '');
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState('');
  const [saveErr, setSaveErr] = useState('');

  // Password form
  const [curPw, setCurPw]   = useState('');
  const [newPw, setNewPw]   = useState('');
  const [confPw, setConfPw] = useState('');
  const [pwSaving, setPwSaving] = useState(false);
  const [pwMsg, setPwMsg]   = useState('');
  const [pwErr, setPwErr]   = useState('');

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true); setSaveErr(''); setSaveMsg('');
    try {
      const { data } = await api.patch('/auth/profile', { name, phone });
      setUser?.(data.data.user);
      setSaveMsg('Profile updated ✓');
    } catch (err) {
      setSaveErr(err.response?.data?.message ?? 'Failed to save');
    } finally { setSaving(false); }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (newPw !== confPw) { setPwErr('Passwords do not match'); return; }
    if (newPw.length < 6) { setPwErr('Password must be at least 6 characters'); return; }
    setPwSaving(true); setPwErr(''); setPwMsg('');
    try {
      await api.patch('/auth/change-password', { currentPassword: curPw, newPassword: newPw });
      setPwMsg('Password changed. Please sign in again.');
      setCurPw(''); setNewPw(''); setConfPw('');
      setTimeout(() => navigate('/login'), 2000);
    } catch (err) {
      setPwErr(err.response?.data?.message ?? 'Failed to change password');
    } finally { setPwSaving(false); }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="sticky top-0 z-10 border-b bg-white px-4 py-3 shadow-sm">
        <div className="mx-auto flex max-w-2xl items-center gap-3">
          <Link to="/" className="text-brand-600 hover:underline text-sm">← Home</Link>
          <h1 className="text-lg font-bold text-gray-800">My Profile</h1>
        </div>
      </div>

      <div className="mx-auto max-w-2xl px-4 py-6 space-y-5">

        {/* Account info card */}
        <div className="rounded-2xl border bg-white shadow-sm p-5">
          <div className="flex items-center gap-4 mb-5">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-100 text-2xl font-black text-brand-600">
              {user?.name?.charAt(0)?.toUpperCase() ?? '?'}
            </div>
            <div>
              <div className="font-bold text-gray-800">{user?.name}</div>
              <div className="text-sm text-gray-500">{user?.email}</div>
              <span className="mt-0.5 inline-block rounded-full bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-600 capitalize">
                {user?.role}
              </span>
            </div>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <h2 className="text-sm font-bold text-gray-700">Personal Information</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Full Name" value={name} onChange={setName} required />
              <Field label="Phone Number" value={phone} onChange={setPhone} />
              <Field label="Email Address" value={user?.email ?? ''} disabled />
              <Field label="Member Since" value={user?.createdAt ? new Date(user.createdAt).toLocaleDateString('en-NP', { year:'numeric', month:'long', day:'numeric' }) : '—'} disabled />
            </div>
            {saveErr && <p className="text-sm text-red-500">{saveErr}</p>}
            {saveMsg && <p className="text-sm text-green-600">{saveMsg}</p>}
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-brand-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-60"
            >
              {saving ? 'Saving…' : 'Save Changes'}
            </button>
          </form>
        </div>

        {/* Change password card */}
        <div className="rounded-2xl border bg-white shadow-sm p-5">
          <h2 className="text-sm font-bold text-gray-700 mb-4">Change Password</h2>
          <form onSubmit={handleChangePassword} className="space-y-4">
            <Field label="Current Password"  value={curPw}  onChange={setCurPw}  type="password" required />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="New Password"     value={newPw}  onChange={setNewPw}  type="password" required />
              <Field label="Confirm Password" value={confPw} onChange={setConfPw} type="password" required />
            </div>
            {pwErr && <p className="text-sm text-red-500">{pwErr}</p>}
            {pwMsg && <p className="text-sm text-green-600">{pwMsg}</p>}
            <button
              type="submit"
              disabled={pwSaving}
              className="rounded-xl border-2 border-brand-600 px-6 py-2.5 text-sm font-bold text-brand-600 hover:bg-brand-50 disabled:opacity-60"
            >
              {pwSaving ? 'Updating…' : 'Update Password'}
            </button>
          </form>
        </div>

        {/* Quick links */}
        <div className="rounded-2xl border bg-white shadow-sm p-5">
          <h2 className="text-sm font-bold text-gray-700 mb-3">Quick Links</h2>
          <div className="space-y-2">
            <Link to="/orders" className="flex items-center justify-between rounded-xl border p-3 hover:bg-gray-50 text-sm">
              <span>📦 My Orders</span><span className="text-gray-400">→</span>
            </Link>
            {user?.role !== 'customer' && (
              <Link to={user?.role === 'cashier' ? '/pos' : '/manager'} className="flex items-center justify-between rounded-xl border p-3 hover:bg-gray-50 text-sm">
                <span>{user?.role === 'cashier' ? '🖥️ POS Terminal' : '📊 Dashboard'}</span><span className="text-gray-400">→</span>
              </Link>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
