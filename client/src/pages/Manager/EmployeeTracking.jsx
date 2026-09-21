import React, { useEffect, useState, useMemo } from 'react';
import api from '../../api';
import Card from '../../components/Card';
import { useAuth } from '../../context/AuthContext';

// ─── helpers ──────────────────────────────────────────────────────────────────

const fmtTime = (iso) => {
  if (!iso) return '—';
  return new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
};

const fmtDateTime = (iso) => {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-GB', {
    day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit',
  });
};

const elapsed = (iso) => {
  if (!iso) return '';
  const ms = Date.now() - new Date(iso).getTime();
  const h  = Math.floor(ms / 3_600_000);
  const m  = Math.floor((ms % 3_600_000) / 60_000);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
};

const fmt12h = (t) => {
  if (!t) return '—';
  const [h, m] = t.split(':').map(Number);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const hh = h > 12 ? h - 12 : h === 0 ? 12 : h;
  return `${hh}:${String(m).padStart(2, '0')} ${ampm}`;
};

const shiftHours = (s) => {
  if (!s.start_time || !s.end_time) return 0;
  const st = new Date(`1970-01-01T${s.start_time}`);
  const en = new Date(`1970-01-01T${s.end_time}`);
  return Math.max(0, (en - st) / 3_600_000);
};

// ─── status badge ─────────────────────────────────────────────────────────────
const StatusBadge = ({ isCheckedIn }) =>
  isCheckedIn ? (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-green-100 text-green-800 text-xs font-semibold">
      <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
      Checked In
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-gray-100 text-gray-600 text-xs font-semibold">
      <span className="w-1.5 h-1.5 rounded-full bg-gray-400" />
      Out
    </span>
  );

// ─── main component ───────────────────────────────────────────────────────────
export default function EmployeeTracking() {
  const { socket } = useAuth();
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState('');
  const [search, setSearch]       = useState('');
  const [filter, setFilter]       = useState('all'); // all | in | out
  const [tick, setTick]           = useState(0);     // drives elapsed-time re-renders
  const [expandedId, setExpandedId] = useState(null);

  // Real-time elapsed-time ticker (every 30 s)
  useEffect(() => {
    const id = setInterval(() => setTick(t => t + 1), 30_000);
    return () => clearInterval(id);
  }, []);

  const load = async () => {
    try {
      setLoading(true);
      setError('');
      const { data } = await api.get('/users/tracking');
      setEmployees(data);
    } catch (e) {
      setError('Failed to load tracking data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  // Socket: refresh on any shift event
  useEffect(() => {
    if (!socket) return;
    const refresh = () => load();
    socket.on('shift-created', refresh);
    socket.on('shift-updated', refresh);
    socket.on('shift-deleted', refresh);
    return () => {
      socket.off('shift-created', refresh);
      socket.off('shift-updated', refresh);
      socket.off('shift-deleted', refresh);
    };
  }, [socket]);

  // ── derived data ─────────────────────────────────────────────────────────────
  const { checkedIn, checkedOut } = useMemo(() => ({
    checkedIn:  employees.filter(e => e.isCheckedIn),
    checkedOut: employees.filter(e => !e.isCheckedIn),
  }), [employees]);

  const filtered = useMemo(() => {
    let list = filter === 'in' ? checkedIn : filter === 'out' ? checkedOut : employees;
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(e => e.name.toLowerCase().includes(q) || e.email.toLowerCase().includes(q));
    }
    return list;
  }, [employees, filter, search, checkedIn, checkedOut]);

  // Today's ISO date string
  const todayIso = new Date().toISOString().slice(0, 10);

  if (loading) return (
    <div className="flex justify-center items-center h-64">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
    </div>
  );

  if (error) return (
    <div className="bg-red-50 border border-red-200 rounded-md p-4 text-red-800 text-sm">{error}
      <button onClick={load} className="ml-4 underline text-red-600 hover:text-red-500">Retry</button>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* ── Page header ──────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Employee Tracking</h1>
          <p className="text-sm text-gray-500 mt-1">Live attendance status and weekly schedules</p>
        </div>
        <button
          onClick={load}
          className="inline-flex items-center gap-2 px-3 py-2 text-sm border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
          title="Refresh"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          Refresh
        </button>
      </div>

      {/* ── Summary cards ─────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-gray-200 rounded-lg p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center">
            <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0" />
            </svg>
          </div>
          <div>
            <div className="text-2xl font-bold text-gray-900">{employees.length}</div>
            <div className="text-sm text-gray-500">Total Employees</div>
          </div>
        </div>
        <div className="bg-white border border-green-200 rounded-lg p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center">
            <span className="w-3 h-3 rounded-full bg-green-500 animate-pulse" />
          </div>
          <div>
            <div className="text-2xl font-bold text-green-700">{checkedIn.length}</div>
            <div className="text-sm text-gray-500">Currently Checked In</div>
          </div>
        </div>
        <div className="bg-white border border-gray-200 rounded-lg p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center">
            <span className="w-3 h-3 rounded-full bg-gray-400" />
          </div>
          <div>
            <div className="text-2xl font-bold text-gray-700">{checkedOut.length}</div>
            <div className="text-sm text-gray-500">Currently Out</div>
          </div>
        </div>
      </div>

      {/* ── Search / filter bar ───────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row gap-3">
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search employee by name or email…"
          className="flex-1 border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
        />
        <div className="flex gap-2">
          {[['all', 'All'], ['in', '✅ Checked In'], ['out', '❌ Out']].map(([val, label]) => (
            <button
              key={val}
              onClick={() => setFilter(val)}
              className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                filter === val
                  ? 'bg-blue-600 text-white'
                  : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Live Attendance Board ─────────────────────────────────────────────── */}
      <Card title="Live Attendance">
        {filtered.length === 0 ? (
          <p className="text-sm text-gray-500 text-center py-6">No employees match your filter.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Employee</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Status</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Check-In Time</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Location</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Duration</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Last Checkout</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Sched. Hrs (Month)</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Schedule</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((emp, idx) => {
                  const isExpanded = expandedId === emp.id;
                  const todayShifts = (emp.assignedShifts || []).filter(s => s.date === todayIso);
                  return (
                    <React.Fragment key={emp.id}>
                      <tr className={`border-b border-gray-100 ${idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'} ${emp.isCheckedIn ? 'border-l-4 border-l-green-400' : ''}`}>
                        {/* Employee */}
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <img
                              src={`https://ui-avatars.com/api/?name=${encodeURIComponent(emp.name)}&background=0D8ABC&color=fff`}
                              alt={emp.name}
                              className="w-8 h-8 rounded-full border border-gray-200 shadow-sm object-cover"
                            />
                            <div>
                              <div className="font-medium text-gray-900">{emp.name}</div>
                              <div className="text-xs text-gray-500">{emp.email}</div>
                            </div>
                          </div>
                        </td>
                        {/* Status */}
                        <td className="py-3 px-4"><StatusBadge isCheckedIn={emp.isCheckedIn} /></td>
                        {/* Check-in time */}
                        <td className="py-3 px-4 text-gray-700">{fmtDateTime(emp.checkInTime)}</td>
                        {/* Location */}
                        <td className="py-3 px-4">
                          {emp.isCheckedIn && emp.checkInLat && emp.checkInLng ? (
                            <a
                              href={`https://www.google.com/maps?q=${emp.checkInLat},${emp.checkInLng}`}
                              target="_blank" rel="noreferrer"
                              className="text-blue-600 hover:underline text-sm"
                            >
                              {emp.checkInLocation || 'Open in Maps'}
                            </a>
                          ) : (
                            <span className="text-gray-400">{emp.checkInLocation || '—'}</span>
                          )}
                        </td>
                        {/* Duration */}
                        <td className="py-3 px-4">
                          {emp.isCheckedIn && emp.checkInTime ? (
                            <span className="text-green-700 font-medium">{elapsed(emp.checkInTime)}</span>
                          ) : '—'}
                        </td>
                        {/* Last checkout */}
                        <td className="py-3 px-4 text-gray-500 text-xs">{fmtDateTime(emp.lastCheckOutTime)}</td>
                        {/* Scheduled hours this month */}
                        <td className="py-3 px-4">
                          <span className="font-semibold text-blue-700">
                            {emp.scheduledHoursThisMonth > 0 ? `${emp.scheduledHoursThisMonth}h` : '—'}
                          </span>
                        </td>
                        {/* Expand schedule */}
                        <td className="py-3 px-4">
                          <button
                            onClick={() => setExpandedId(isExpanded ? null : emp.id)}
                            className="text-xs text-blue-600 hover:underline"
                          >
                            {isExpanded ? 'Hide' : 'View Schedule'}
                          </button>
                        </td>
                      </tr>

                      {/* ── Expanded schedule row ─────────────────────────────── */}
                      {isExpanded && (
                        <tr className="bg-blue-50 border-b border-blue-100">
                          <td colSpan="8" className="px-6 py-4">
                            <div className="text-sm font-semibold text-blue-900 mb-3">
                              {emp.name}'s Assigned Shifts
                            </div>

                            {/* Today's shifts highlight */}
                            {todayShifts.length > 0 && (
                              <div className="mb-3">
                                <div className="text-xs font-medium text-blue-700 uppercase tracking-wide mb-1">Today</div>
                                <div className="flex flex-wrap gap-2">
                                  {todayShifts.map(s => (
                                    <span key={s.id} className="inline-flex items-center gap-1 bg-blue-100 border border-blue-200 text-blue-800 text-xs px-2 py-1 rounded">
                                      🕒 {fmt12h(s.start_time)} – {fmt12h(s.end_time)}
                                      {s.location_name && <> · 📍{s.location_name}</>}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            )}

                            {emp.assignedShifts && emp.assignedShifts.length > 0 ? (
                              <div className="overflow-x-auto">
                                <table className="w-full text-xs bg-white rounded border border-blue-100">
                                  <thead>
                                    <tr className="bg-blue-100 text-blue-800">
                                      <th className="text-left py-2 px-3 font-medium">Date</th>
                                      <th className="text-left py-2 px-3 font-medium">Day</th>
                                      <th className="text-left py-2 px-3 font-medium">Start</th>
                                      <th className="text-left py-2 px-3 font-medium">End</th>
                                      <th className="text-left py-2 px-3 font-medium">Hours</th>
                                      <th className="text-left py-2 px-3 font-medium">Location</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {emp.assignedShifts.map((s, i) => {
                                      const isToday = s.date === todayIso;
                                      const dayName = new Date(s.date).toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' });
                                      const hrs = shiftHours(s);
                                      return (
                                        <tr key={s.id} className={`border-t border-gray-100 ${isToday ? 'bg-yellow-50 font-semibold' : i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}>
                                          <td className="py-2 px-3">
                                            {new Date(s.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' })}
                                            {isToday && <span className="ml-1 text-yellow-600 text-[10px] font-bold">(Today)</span>}
                                          </td>
                                          <td className="py-2 px-3 text-gray-600">{dayName}</td>
                                          <td className="py-2 px-3">{fmt12h(s.start_time)}</td>
                                          <td className="py-2 px-3">{fmt12h(s.end_time)}</td>
                                          <td className="py-2 px-3 text-blue-700 font-medium">{hrs.toFixed(1)}h</td>
                                          <td className="py-2 px-3 text-gray-600">{s.location_name || '—'}</td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>
                            ) : (
                              <p className="text-xs text-gray-500 italic">No shifts assigned to this employee yet.</p>
                            )}
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
