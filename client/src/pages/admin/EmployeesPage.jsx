import React, { useEffect, useState, useCallback } from 'react';
import { api } from '../../lib/api.js';
import { Link } from 'react-router-dom';

const ROLE_BADGE = {
  admin:   'bg-purple-100 text-purple-700',
  manager: 'bg-blue-100 text-blue-700',
  cashier: 'bg-teal-100 text-teal-700',
};
const ROLE_ICON = { admin: '🔑', manager: '📊', cashier: '🖥️' };

const BLANK_FORM = { name: '', email: '', phone: '', password: '', role: 'cashier', storeId: '' };

export default function EmployeesPage() {
  const [employees, setEmployees] = useState([]);
  const [stores, setStores]       = useState([]);
  const [loading, setLoading]     = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editTarget, setEditTarget] = useState(null); // null = create, employee obj = edit
  const [form, setForm]           = useState(BLANK_FORM);
  const [saving, setSaving]       = useState(false);
  const [error, setError]         = useState('');
  const [search, setSearch]       = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [resetTarget, setResetTarget] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [resetSaving, setResetSaving] = useState(false);
  const [toast, setToast]         = useState('');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [empRes, storeRes] = await Promise.all([
        api.get('/admin/employees'),
        api.get('/stores'),
      ]);
      setEmployees(empRes.data.data.employees);
      setStores(storeRes.data.data.stores);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const openCreate = () => {
    setEditTarget(null);
    setForm(BLANK_FORM);
    setError('');
    setShowModal(true);
  };

  const openEdit = (emp) => {
    setEditTarget(emp);
    setForm({
      name:    emp.name,
      email:   emp.email,
      phone:   emp.phone ?? '',
      password: '',
      role:    emp.role,
      storeId: emp.storeId?._id ?? '',
    });
    setError('');
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (editTarget) {
        const patch = { name: form.name, phone: form.phone, role: form.role, storeId: form.storeId || null };
        await api.patch(`/admin/employees/${editTarget._id}`, patch);
        showToast('Employee updated.');
      } else {
        if (!form.password) { setError('Password is required for new accounts.'); setSaving(false); return; }
        await api.post('/admin/employees', { ...form, storeId: form.storeId || undefined });
        showToast('Employee account created.');
      }
      setShowModal(false);
      load();
    } catch (err) {
      setError(err.response?.data?.message ?? 'Something went wrong.');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (emp) => {
    await api.patch(`/admin/employees/${emp._id}`, { isActive: !emp.isActive });
    showToast(emp.isActive ? 'Account deactivated.' : 'Account reactivated.');
    load();
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setResetSaving(true);
    try {
      await api.post(`/admin/employees/${resetTarget._id}/reset-password`, { password: newPassword });
      showToast('Password reset. All sessions signed out.');
      setResetTarget(null);
      setNewPassword('');
    } catch (err) {
      setError(err.response?.data?.message ?? 'Reset failed.');
    } finally {
      setResetSaving(false);
    }
  };

  const filtered = employees.filter((e) => {
    const matchRole = roleFilter === 'all' || e.role === roleFilter;
    const q = search.toLowerCase();
    const matchSearch = !q || e.name.toLowerCase().includes(q) || e.email.toLowerCase().includes(q) || e.storeId?.city?.toLowerCase().includes(q);
    return matchRole && matchSearch;
  });

  const counts = {
    all:     employees.length,
    admin:   employees.filter((e) => e.role === 'admin').length,
    manager: employees.filter((e) => e.role === 'manager').length,
    cashier: employees.filter((e) => e.role === 'cashier').length,
  };

  const activeStores = stores.filter((s) => s.status === 'active');

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 rounded-xl bg-gray-900 px-5 py-3 text-sm text-white shadow-xl animate-fade-in">
          ✅ {toast}
        </div>
      )}

      {/* Header */}
      <div className="border-b bg-white px-6 py-4 shadow-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <div className="flex items-center gap-3">
            <Link to="/" className="text-brand-600 text-sm hover:underline">← Home</Link>
            <span className="text-gray-300">/</span>
            <h1 className="text-lg font-bold text-gray-800">Employee Management</h1>
          </div>
          <button
            onClick={openCreate}
            className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
          >
            + Add Employee
          </button>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-6 py-6">
        {/* Stat cards */}
        <div className="mb-6 grid grid-cols-4 gap-4">
          {[
            { label: 'Total Staff', value: counts.all, color: 'text-gray-700', bg: 'bg-white' },
            { label: 'Admins',      value: counts.admin,   color: 'text-purple-700', bg: 'bg-purple-50' },
            { label: 'Managers',    value: counts.manager, color: 'text-blue-700',   bg: 'bg-blue-50' },
            { label: 'Cashiers',    value: counts.cashier, color: 'text-teal-700',   bg: 'bg-teal-50' },
          ].map(({ label, value, color, bg }) => (
            <div key={label} className={`rounded-xl border ${bg} p-4 text-center shadow-sm`}>
              <div className={`text-2xl font-bold ${color}`}>{value}</div>
              <div className="text-xs text-gray-500 mt-0.5">{label}</div>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="mb-4 flex items-center gap-3">
          <div className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 flex-1 max-w-xs shadow-sm">
            <span className="text-gray-400">🔍</span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, city…"
              className="flex-1 bg-transparent text-sm outline-none placeholder:text-gray-400"
            />
            {search && <button onClick={() => setSearch('')} className="text-gray-400 hover:text-gray-600 text-xs">✕</button>}
          </div>
          <div className="flex rounded-lg border border-gray-200 bg-white shadow-sm overflow-hidden">
            {['all','admin','manager','cashier'].map((r) => (
              <button
                key={r}
                onClick={() => setRoleFilter(r)}
                className={`px-4 py-2 text-xs font-semibold capitalize transition-colors ${
                  roleFilter === r ? 'bg-brand-600 text-white' : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                {r} ({counts[r] ?? counts.all})
              </button>
            ))}
          </div>
        </div>

        {/* Table */}
        <div className="rounded-xl border bg-white shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-gray-400">Loading employees…</div>
          ) : filtered.length === 0 ? (
            <div className="p-12 text-center text-gray-400">No employees found.</div>
          ) : (
            <table className="w-full text-sm">
              <thead className="border-b bg-gray-50 text-xs font-semibold uppercase text-gray-500">
                <tr>
                  <th className="px-4 py-3 text-left">Employee</th>
                  <th className="px-4 py-3 text-left">Role</th>
                  <th className="px-4 py-3 text-left">Assigned Store</th>
                  <th className="px-4 py-3 text-left">Last Login</th>
                  <th className="px-4 py-3 text-left">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((emp) => (
                  <tr key={emp._id} className={`hover:bg-gray-50 transition-colors ${!emp.isActive ? 'opacity-50' : ''}`}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-100 text-sm font-bold text-brand-700 shrink-0">
                          {emp.name[0].toUpperCase()}
                        </div>
                        <div>
                          <div className="font-semibold text-gray-800">{emp.name}</div>
                          <div className="text-xs text-gray-400">{emp.email}</div>
                          {emp.phone && <div className="text-xs text-gray-400">{emp.phone}</div>}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${ROLE_BADGE[emp.role]}`}>
                        {ROLE_ICON[emp.role]} {emp.role}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {emp.storeId ? (
                        <div>
                          <div className="font-medium text-gray-700">{emp.storeId.name?.replace('Bhat-Bhateni ', '')}</div>
                          <div className="text-xs text-gray-400">{emp.storeId.city}</div>
                        </div>
                      ) : (
                        <span className="text-gray-400 text-xs">All stores</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-400">
                      {emp.lastLoginAt
                        ? new Date(emp.lastLoginAt).toLocaleDateString('en-NP', { day:'numeric', month:'short', year:'numeric' })
                        : 'Never'}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${emp.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>
                        {emp.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={() => openEdit(emp)} className="rounded px-2 py-1 text-xs text-blue-600 hover:bg-blue-50">Edit</button>
                        <button onClick={() => { setResetTarget(emp); setNewPassword(''); setError(''); }} className="rounded px-2 py-1 text-xs text-orange-600 hover:bg-orange-50">Reset PW</button>
                        <button onClick={() => toggleActive(emp)} className={`rounded px-2 py-1 text-xs ${emp.isActive ? 'text-red-600 hover:bg-red-50' : 'text-green-600 hover:bg-green-50'}`}>
                          {emp.isActive ? 'Deactivate' : 'Reactivate'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Create / Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b px-6 py-4">
              <h2 className="text-base font-bold text-gray-800">
                {editTarget ? 'Edit Employee' : 'Add New Employee'}
              </h2>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600 text-xl leading-none">×</button>
            </div>
            <form onSubmit={handleSave} className="px-6 py-5 space-y-4">
              {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</p>}

              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-gray-600">Full Name *</label>
                  <input value={form.name} onChange={(e) => setForm({...form, name: e.target.value})} required
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-200" />
                </div>
                <div className="col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-gray-600">Email *</label>
                  <input type="email" value={form.email} onChange={(e) => setForm({...form, email: e.target.value})}
                    required disabled={!!editTarget}
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-200 disabled:bg-gray-50 disabled:text-gray-400" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-gray-600">Phone</label>
                  <input value={form.phone} onChange={(e) => setForm({...form, phone: e.target.value})}
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-200" />
                </div>
                {!editTarget && (
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-gray-600">Temp Password *</label>
                    <input type="password" value={form.password} onChange={(e) => setForm({...form, password: e.target.value})}
                      className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-200" />
                  </div>
                )}
                <div>
                  <label className="mb-1 block text-xs font-semibold text-gray-600">Role *</label>
                  <select value={form.role} onChange={(e) => setForm({...form, role: e.target.value})}
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-200 bg-white">
                    <option value="cashier">🖥️ Cashier</option>
                    <option value="manager">📊 Manager</option>
                    <option value="admin">🔑 Admin</option>
                  </select>
                </div>
                {form.role !== 'admin' && (
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-gray-600">Assigned Store *</label>
                    <select value={form.storeId} onChange={(e) => setForm({...form, storeId: e.target.value})}
                      className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-200 bg-white">
                      <option value="">— Select store —</option>
                      {activeStores.map((s) => (
                        <option key={s._id} value={s._id}>
                          {s.name.replace('Bhat-Bhateni ', '')} ({s.city})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-3 border-t pt-4">
                <button type="button" onClick={() => setShowModal(false)} className="rounded-lg border px-4 py-2 text-sm text-gray-600 hover:bg-gray-50">Cancel</button>
                <button type="submit" disabled={saving} className="rounded-lg bg-brand-600 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60">
                  {saving ? 'Saving…' : editTarget ? 'Save Changes' : 'Create Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b px-6 py-4">
              <h2 className="text-base font-bold text-gray-800">Reset Password</h2>
              <button onClick={() => setResetTarget(null)} className="text-gray-400 hover:text-gray-600 text-xl leading-none">×</button>
            </div>
            <form onSubmit={handleResetPassword} className="px-6 py-5 space-y-4">
              {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</p>}
              <p className="text-sm text-gray-600">
                Setting a new password for <strong>{resetTarget.name}</strong>. All their active sessions will be signed out.
              </p>
              <div>
                <label className="mb-1 block text-xs font-semibold text-gray-600">New Password *</label>
                <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)}
                  minLength={6} required
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-200" />
              </div>
              <div className="flex justify-end gap-3 border-t pt-4">
                <button type="button" onClick={() => setResetTarget(null)} className="rounded-lg border px-4 py-2 text-sm text-gray-600 hover:bg-gray-50">Cancel</button>
                <button type="submit" disabled={resetSaving} className="rounded-lg bg-orange-500 px-5 py-2 text-sm font-semibold text-white hover:bg-orange-600 disabled:opacity-60">
                  {resetSaving ? 'Resetting…' : 'Reset Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
