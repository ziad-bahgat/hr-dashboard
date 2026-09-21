import React, { useEffect, useState } from 'react';
import api from '../../api';
import Card from '../../components/Card';

function DetailsModal({ request, onClose }) {
  const [user, setUser] = useState(null);
  useEffect(() => { 
    if (request?.user_id) api.get(`/users/${request.user_id}`).then((r) => setUser(r.data)); 
  }, [request]);

  if (!request) return null;

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
      <div className="bg-white rounded shadow-lg w-full max-w-xl max-h-[90vh] flex flex-col">
        <div className="px-4 py-3 border-b flex items-center justify-between">
          <div className="font-semibold">Review Request Details {user && `- ${user.name}`}</div>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-800">Close</button>
        </div>
        
        {user && (
          <div className="bg-gray-50 px-6 py-4 border-b flex gap-6">
            <div className="flex-1 bg-white p-3 rounded-lg shadow-sm border border-blue-100 flex flex-col justify-center items-center">
              <span className="text-xs text-blue-600 font-semibold uppercase tracking-wider mb-1">Annual Balance</span>
              <span className="text-2xl font-bold text-blue-900">{user.annual_balance ?? user.annualBalance ?? 0}</span>
            </div>
            <div className="flex-1 bg-white p-3 rounded-lg shadow-sm border border-amber-100 flex flex-col justify-center items-center">
              <span className="text-xs text-amber-600 font-semibold uppercase tracking-wider mb-1">Urgent Leave Balance</span>
              <span className="text-2xl font-bold text-amber-900">{user.casual_balance ?? user.casualBalance ?? 0}</span>
            </div>
          </div>
        )}

        <div className="p-4 border-b">
          <span className="font-semibold block mb-2 text-sm text-gray-700">Current Request Details</span>
          <div className="flex gap-4 mb-3 text-sm">
            <div className="flex-1 text-gray-600"><strong className="text-gray-800 block">Subject</strong> {request.subject}</div>
            <div className="flex-1 text-gray-600"><strong className="text-gray-800 block">Type</strong> {request.type}</div>
            <div className="flex-1 text-gray-600">
              <div className="flex flex-col gap-1">
                <div><strong className="text-gray-800">From Date:</strong> {request.start_date || 'N/A'}</div>
                <div><strong className="text-gray-800">To Date:</strong> {request.end_date || 'N/A'}</div>
                <div>
                  <strong className="text-gray-800">Total Requested Days:</strong> {(() => {
                    if (request.start_date && request.end_date) {
                      const s = new Date(request.start_date);
                      const e = new Date(request.end_date);
                      if (!isNaN(s) && !isNaN(e) && e >= s) {
                        return Math.floor((e - s) / 86400000) + 1;
                      }
                    }
                    return '-';
                  })()}
                </div>
              </div>
            </div>
          </div>
          <div className="text-sm">
            <strong className="text-gray-800 block mb-1">Description / Comment</strong>
            <div className="bg-gray-50 p-3 rounded h-24 overflow-y-auto whitespace-pre-wrap border border-gray-200 text-gray-700">
              {request.body || <span className="text-gray-400 italic">No details provided.</span>}
            </div>
          </div>
        </div>

        <div className="px-4 py-2 bg-gray-100 border-b">
          <span className="font-semibold text-xs uppercase tracking-wider text-gray-600">Employee Past Request History</span>
        </div>
        <div className="p-4 overflow-y-auto flex-1 h-48">
          <ul className="text-sm space-y-3">
            {(user?.requests || []).map((r) => (
              <li key={r.id} className="text-gray-700 flex items-center gap-2">
                <span className="font-medium flex-1">{r.subject || r.type}</span>
                <span className={`px-2 py-0.5 rounded text-xs font-semibold ${
                  r.status === 'Accepted' ? 'bg-green-100 text-green-800' :
                  r.status === 'Refused' ? 'bg-red-100 text-red-800' :
                  'bg-yellow-100 text-yellow-800'
                }`}>
                  {r.status}
                </span>
                <span className="text-gray-500 text-xs w-32 text-right">
                  {new Date(r.created_at).toLocaleDateString()}
                </span>
              </li>
            ))}
            {(!user?.requests || user.requests.length === 0) && (
              <li className="list-none text-gray-500 italic">No previous leave history</li>
            )}
          </ul>
        </div>
      </div>
    </div>
  );
}

export default function Requests() {
  const [pending, setPending] = useState([]);
  const [processed, setProcessed] = useState([]);
  const [showDetails, setShowDetails] = useState(null);
  const [filterName, setFilterName] = useState('');
  const [filterStatus, setFilterStatus] = useState('All');
  const [error, setError] = useState(null);

  const refresh = async () => {
    const pendingData = await api.get('/requests/pending');
    setPending(pendingData.data);
    const allData = await api.get('/requests/all-manager');
    setProcessed(allData.data.filter((r) => r.status !== 'Under Review'));
  };
  useEffect(() => { refresh(); }, []);

  const decide = async (id, status) => {
    try {
      setError(null);
      await api.put(`/requests/${id}/status`, { status });
      await refresh();
    } catch (err) {
      if (err.response?.data?.error) {
        setError(err.response.data.error);
        setTimeout(() => setError(null), 6000); // auto-hide
      } else {
        setError('Failed to process request. Please try again.');
      }
    }
  };

  return (
    <div className="space-y-4">
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start shadow-sm transition-all">
          <svg className="w-5 h-5 text-red-600 mt-0.5 mr-3 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
          <div className="flex-1 text-sm font-medium text-red-800">{error}</div>
          <button onClick={() => setError(null)} className="ml-3 text-red-500 hover:text-red-700">
            <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" /></svg>
          </button>
        </div>
      )}

      <Card title="Pending Requests">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left border-b">
                <th className="py-2">Employee</th>
                <th>Subject / Type</th>
                <th>Submitted</th>
                <th>Requested Days</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {pending.map((r) => {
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
                  <td className="py-2 font-medium">{r.user_name}</td>
                  <td>{r.subject || r.type}</td>
                  <td className="text-gray-600 text-sm">{new Date(r.created_at).toLocaleString()}</td>
                  <td className="font-semibold text-gray-700">{days}</td>
                  <td className="space-x-2 py-2">
                    <button 
                      className="px-3 py-1 bg-green-100 text-green-700 hover:bg-green-200 rounded-md font-medium transition text-xs"
                      onClick={() => decide(r.id, 'Accepted')}
                    >
                      Accept
                    </button>
                    <button 
                      className="px-3 py-1 bg-red-100 text-red-700 hover:bg-red-200 rounded-md font-medium transition text-xs"
                      onClick={() => decide(r.id, 'Refused')}
                    >
                      Refuse
                    </button>
                    <button 
                      className="px-2 py-1 text-blue-600 hover:text-blue-800"
                      title="View Details"
                      onClick={() => setShowDetails(r)}
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </button>
                  </td>
                </tr>
              )})}
              {pending.length === 0 && <tr><td colSpan="5" className="py-4 text-center text-gray-500">No pending requests</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>

      <Card title="Processed Requests History">
        <div className="flex gap-4 mb-4">
          <input 
            type="text" 
            placeholder="Search by Employee Name..." 
            className="border rounded px-3 py-2 text-sm flex-1"
            value={filterName}
            onChange={(e) => setFilterName(e.target.value)}
          />
          <select 
            className="border rounded px-3 py-2 text-sm w-48"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
          >
            <option value="All">All Statuses</option>
            <option value="Accepted">Accepted</option>
            <option value="Refused">Refused</option>
          </select>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left border-b bg-gray-50">
                <th className="py-3 px-3">Employee</th>
                <th className="py-3 px-3">Subject / Type</th>
                <th className="py-3 px-3">Requested Days</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3">Resolved Date</th>
              </tr>
            </thead>
            <tbody>
              {processed.filter(r => {
                const matchName = filterName === '' || r.user_name.toLowerCase().includes(filterName.toLowerCase());
                const matchStatus = filterStatus === 'All' || r.status === filterStatus;
                return matchName && matchStatus;
              }).map((r) => {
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
                  <td className="py-3 px-3 font-medium text-gray-800">{r.user_name}</td>
                  <td className="py-3 px-3">{r.subject || r.type}</td>
                  <td className="py-3 px-3 font-semibold text-gray-700">{days}</td>
                  <td className="py-3 px-3">
                    <span className={`px-2 py-0.5 rounded text-xs font-semibold ${
                      r.status === 'Accepted' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}>{r.status}</span>
                  </td>
                  <td className="py-3 px-3 text-gray-500">{new Date(r.updated_at).toLocaleString()}</td>
                </tr>
              )})}
              {processed.length === 0 && <tr><td colSpan="5" className="py-6 text-center text-gray-500">No processed history found</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>

      {showDetails && <DetailsModal request={showDetails} onClose={() => setShowDetails(null)} />}
    </div>
  );
}