import React, { useEffect, useState } from 'react';
import Card from '../../components/Card';
import { useAuth } from '../../context/AuthContext';
import api from '../../api';

const subjects = ['Leave', 'Special Shift', 'Other'];
const types = ['Annual', 'Urgent Leave', 'Special Shift Request', 'Other'];

function DetailsModal({ request, onClose }) {
  if (!request) return null;
  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
      <div className="bg-white rounded shadow-lg w-full max-w-lg">
        <div className="px-4 py-3 border-b flex items-center justify-between">
          <div className="font-semibold text-lg">Request Details</div>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-800">Close</button>
        </div>
        <div className="p-4 space-y-4">
          <div className="flex gap-4 border-b pb-4">
            <div className="flex-1 text-sm"><span className="font-semibold block text-gray-500">Subject</span> {request.subject}</div>
            <div className="flex-1 text-sm"><span className="font-semibold block text-gray-500">Type</span> {request.type}</div>
            <div className="flex-1 text-sm">
              <span className="font-semibold block text-gray-500">Status</span> 
              <span className={`px-2 py-0.5 rounded text-xs font-semibold ${
                request.status === 'Accepted' ? 'bg-green-100 text-green-800' :
                request.status === 'Refused' ? 'bg-red-100 text-red-800' : 'bg-yellow-100 text-yellow-800'
              }`}>{request.status}</span>
            </div>
          </div>
          {(request.start_date || request.end_date) && (
            <div className="flex flex-col gap-2 border-b pb-4 text-sm bg-gray-50 p-3 rounded border border-gray-100">
              <div><span className="font-semibold text-gray-500 mr-2">From Date:</span>{request.start_date || 'N/A'}</div>
              <div><span className="font-semibold text-gray-500 mr-2">To Date:</span>{request.end_date || 'N/A'}</div>
              <div>
                <span className="font-semibold text-gray-500 mr-2">Total Requested Days:</span>
                <span className="font-bold text-gray-700">{(() => {
                  if (request.start_date && request.end_date) {
                    const s = new Date(request.start_date);
                    const e = new Date(request.end_date);
                    if (!isNaN(s) && !isNaN(e) && e >= s) {
                      return Math.floor((e - s) / 86400000) + 1;
                    }
                  }
                  return '-';
                })()}</span>
              </div>
            </div>
          )}
          <div>
            <span className="font-semibold block text-gray-500 text-sm mb-1">Description / Body</span>
            <div className="text-gray-800 text-sm bg-gray-50 p-3 rounded h-32 overflow-y-auto whitespace-pre-wrap border border-gray-100">
              {request.body || <span className="text-gray-400 italic">No details provided.</span>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function WarningModal({ requestDays, userBalance, onConfirm, onCancel }) {
  const deficit = requestDays - userBalance;
  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
      <div className="bg-white rounded shadow-lg w-full max-w-md p-6">
        <h2 className="text-xl font-bold text-red-600 mb-4 flex items-center gap-2">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
          Loss of Pay Warning
        </h2>
        <p className="text-gray-700 mb-4">
          This request requires <strong>{requestDays} days</strong>, but your available balance is only <strong>{userBalance} days</strong>.
        </p>
        <p className="text-gray-700 font-medium mb-6">
          The remaining <strong className="text-red-600">{deficit} day(s)</strong> will be processed as a loss of pay. Do you wish to continue?
        </p>
        <div className="flex justify-end gap-3">
          <button onClick={onCancel} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-md font-medium transition">Cancel</button>
          <button onClick={onConfirm} className="px-4 py-2 bg-red-600 text-white hover:bg-red-700 rounded-md font-medium transition">I Understand, Proceed</button>
        </div>
      </div>
    </div>
  );
}

export default function Requests() {
  const { user, refreshUser } = useAuth();
  const [history, setHistory] = useState([]);
  const [managers, setManagers] = useState([]);
  const [form, setForm] = useState({ managerId: '', subject: '', type: '', body: '', startDate: '', endDate: '' });
  const [selectedRequest, setSelectedRequest] = useState(null);

  // Compute total requested days dynamically
  const formDays = (() => {
    if (!form.startDate || !form.endDate) return 0;
    const start = new Date(form.startDate);
    const end = new Date(form.endDate);
    if (isNaN(start) || isNaN(end) || end < start) return 0;
    return Math.floor((end - start) / 86400000) + 1;
  })();

  const [error, setError] = useState('');
  const [showWarning, setShowWarning] = useState(false);

  // Generate dynamic date boundaries
  const todayDateStr = new Date().toISOString().split('T')[0];
  const minEndDateStr = form.startDate || todayDateStr;

  const refresh = async () => {
    const [h, users] = await Promise.all([api.get('/requests/me'), api.get('/users')]);
    setHistory(h.data);
    setManagers(users.data.filter((u) => u.role === 'Manager'));
  };
  useEffect(() => { refresh(); }, []);

  const handleAttemptSend = () => {
    setError('');
    if (!form.managerId) return setError('Please select a manager to send this request to.');
    if (!form.subject) return setError('Please select a subject.');
    if (!form.type) return setError('Please select a request type.');
    if (!form.body || form.body.trim().length === 0) return setError('Please provide details for your request.');

    if (formDays > 0 && (form.type === 'Annual' || form.type === 'Urgent Leave')) {
      const balance = form.type === 'Annual' 
        ? (user?.annual_balance ?? user?.annualBalance ?? 0) 
        : (user?.casual_balance ?? user?.casualBalance ?? 0);
        
      if (formDays > balance) {
        setShowWarning(true);
        return; // Intercept sending
      }
    }
    
    // Pass immediately if valid
    submitConfirmedSend();
  };

  const submitConfirmedSend = async () => {
    setShowWarning(false);
    try {
      await api.post('/requests', form);
      setForm({ managerId: '', subject: '', type: '', body: '', startDate: '', endDate: '' });
      await refresh();
      if (refreshUser) await refreshUser(); // Update balance states
    } catch (err) {
      if (err.response?.data?.error) {
        setError(err.response.data.error);
        setTimeout(() => setError(''), 6000);
      } else {
        setError('Failed to send request. Please try again.');
      }
    }
  };

  return (
    <div className="space-y-6">
      <Card title="Leave Balances">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-blue-50 border border-blue-100 rounded-lg p-5 flex items-center justify-between">
            <div>
              <div className="text-sm font-medium text-blue-900 mb-1">Annual Balance</div>
              <div className="text-blue-700 text-xs">Total available days</div>
            </div>
            <div className="text-4xl font-bold text-blue-900">{user?.annual_balance ?? user?.annualBalance ?? 0}</div>
          </div>
          <div className="bg-amber-50 border border-amber-100 rounded-lg p-5 flex items-center justify-between">
            <div>
              <div className="text-sm font-medium text-amber-900 mb-1">Urgent Leave Balance</div>
              <div className="text-amber-700 text-xs">For emergencies & casual absences</div>
            </div>
            <div className="text-4xl font-bold text-amber-900">{user?.casual_balance ?? user?.casualBalance ?? 0}</div>
          </div>
        </div>
      </Card>

      <Card title="Send Request">
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-md p-3 mb-4">
            <div className="flex">
              <div className="ml-3">
                <p className="text-sm font-medium text-red-800">{error}</p>
              </div>
            </div>
          </div>
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm mb-1">Manager</label>
            <select className="w-full border rounded px-3 py-2" value={form.managerId} onChange={(e) => setForm({ ...form, managerId: e.target.value })}>
              <option value="">Select a manager</option>
              {managers.map((m) => <option key={m.id} value={m.id}>{m.name} ({m.email})</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm mb-1">Subject</label>
            <select className="w-full border rounded px-3 py-2" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })}>
              <option value="">Select</option>
              {subjects.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm mb-1">Type</label>
            <select className="w-full border rounded px-3 py-2" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              <option value="">Select</option>
              {types.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm mb-1">Start Date (Optional)</label>
              <input type="date" min={todayDateStr} className="w-full border rounded px-3 py-2 focus:ring-blue-500 focus:border-blue-500" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
            </div>
            <div>
              <label className="block text-sm mb-1">End Date (Optional)</label>
              <input type="date" min={minEndDateStr} className="w-full border rounded px-3 py-2 focus:ring-blue-500 focus:border-blue-500" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
            </div>
          </div>
          <div className="md:col-span-2">
            <div className="flex justify-between items-end mb-1">
              <label className="block text-sm">Details</label>
              {formDays > 0 && <span className="text-xs font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-100">Total Requested Days: {formDays}</span>}
            </div>
            <textarea className="w-full border rounded px-3 py-2 focus:ring-blue-500 focus:border-blue-500" rows="2" value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} />
          </div>
        </div>
        <div className="mt-4 border-t pt-4">
          <button onClick={handleAttemptSend} className="bg-blue-600 text-white px-6 py-2 rounded-md font-medium hover:bg-blue-700 transition w-full md:w-auto">Send Form</button>
        </div>
      </Card>

      <Card title="My Requests">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left border-b bg-gray-50">
                <th className="py-3 px-3">Subject / Type</th>
                <th className="py-3 px-3">Days</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3">Requested Snapshot</th>
                <th className="py-3 px-3">Resolved Date</th>
                <th className="py-3 px-3 text-right">Info</th>
              </tr>
            </thead>
            <tbody>
              {history.map((r) => {
                let days = '-';
                if (r.start_date && r.end_date) {
                  const s = new Date(r.start_date);
                  const e = new Date(r.end_date);
                  if (!isNaN(s) && !isNaN(e) && e >= s) {
                    days = Math.floor((e - s) / 86400000) + 1;
                  }
                }
                return (
                <tr key={r.id} className="border-b last:border-0 hover:bg-gray-50">
                  <td className="py-3 px-3 font-medium text-gray-800">{r.subject || r.type}</td>
                  <td className="py-3 px-3 font-semibold text-gray-600 space-x-1">{days}</td>
                  <td className="py-3 px-3">
                    <span className={`px-2 py-0.5 rounded text-xs font-semibold ${
                      r.status === 'Accepted' ? 'bg-green-100 text-green-800' :
                      r.status === 'Refused' ? 'bg-red-100 text-red-800' : 'bg-yellow-100 text-yellow-800'
                    }`}>{r.status}</span>
                  </td>
                  <td className="py-3 px-3 text-gray-600 text-xs">{new Date(r.created_at).toLocaleString()}</td>
                  <td className="py-3 px-3 text-gray-600 text-xs">{r.status !== 'Under Review' ? new Date(r.updated_at).toLocaleString() : 'Pending'}</td>
                  <td className="py-3 px-3 text-right">
                    <button onClick={() => setSelectedRequest(r)} className="text-blue-600 hover:text-blue-800" title="View Details">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 ml-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </button>
                  </td>
                </tr>
              )})}
              {history.length === 0 && <tr><td colSpan="5" className="py-6 text-center text-gray-500">No requests filed.</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>
      {selectedRequest && <DetailsModal request={selectedRequest} onClose={() => setSelectedRequest(null)} />}
      {showWarning && (
        <WarningModal 
          requestDays={formDays} 
          userBalance={form.type === 'Annual' ? (user?.annual_balance ?? user?.annualBalance ?? 0) : (user?.casual_balance ?? user?.casualBalance ?? 0)} 
          onConfirm={submitConfirmedSend} 
          onCancel={() => setShowWarning(false)} 
        />
      )}
    </div>
  );
}