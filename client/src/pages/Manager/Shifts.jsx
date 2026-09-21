import React, { useEffect, useState, useMemo } from 'react';
import api from '../../api';
import Card from '../../components/Card';
import { 
  CalendarIcon, 
  UserIcon, 
  MapPinIcon, 
  ClockIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  FunnelIcon,
  MagnifyingGlassIcon
} from '@heroicons/react/24/outline';

const formatTime12h = (timeStr) => {
  if (!timeStr) return '—';
  const [h, m] = timeStr.split(':').map(Number);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const hh = h % 12 || 12;
  return `${hh}:${String(m).padStart(2, '0')} ${ampm}`;
};

export default function ManagerShifts() {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // all, today, upcoming

  const loadShifts = async () => {
    try {
      setLoading(true);
      const { data } = await api.get('/users/tracking');
      setEmployees(data);
    } catch (err) {
      setError('Failed to load global shift data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadShifts();
  }, []);

  const allShifts = useMemo(() => {
    const flattened = [];
    employees.forEach(emp => {
      if (emp.assignedShifts) {
        emp.assignedShifts.forEach(shift => {
          flattened.push({
            ...shift,
            employeeName: emp.name,
            employeeEmail: emp.email,
            employeeId: emp.id,
            profileUrl: emp.profileUrl
          });
        });
      }
    });
    // Sort by date descending, then time
    return flattened.sort((a, b) => {
      const dateCompare = b.date.localeCompare(a.date);
      if (dateCompare !== 0) return dateCompare;
      return (b.start_time || '').localeCompare(a.start_time || '');
    });
  }, [employees]);

  const filteredShifts = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    return allShifts.filter(s => {
      const matchesSearch = s.employeeName.toLowerCase().includes(searchQuery.toLowerCase()) || 
                           (s.location_name && s.location_name.toLowerCase().includes(searchQuery.toLowerCase()));
      
      const matchesStatus = statusFilter === 'all' || 
                           (statusFilter === 'today' && s.date === today) ||
                           (statusFilter === 'upcoming' && s.date > today);
      
      return matchesSearch && matchesStatus;
    });
  }, [allShifts, searchQuery, statusFilter]);

  if (loading) return (
    <div className="flex justify-center items-center h-64">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Global Shift Log</h1>
          <p className="text-sm text-gray-500">Chronological overview of all assigned employee shifts</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <MagnifyingGlassIcon className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input 
              type="text" 
              placeholder="Search employee or location..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500 min-w-[240px]"
            />
          </div>
          <select 
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">All Shifts</option>
            <option value="today">Today Only</option>
            <option value="upcoming">Upcoming</option>
          </select>
        </div>
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="py-3 px-4 font-semibold text-gray-700">Employee</th>
                <th className="py-3 px-4 font-semibold text-gray-700">Date</th>
                <th className="py-3 px-4 font-semibold text-gray-700">Time Range</th>
                <th className="py-3 px-4 font-semibold text-gray-700">Location</th>
                <th className="py-3 px-4 font-semibold text-gray-700">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredShifts.length > 0 ? filteredShifts.map((shift) => {
                const today = new Date().toISOString().split('T')[0];
                const isToday = shift.date === today;
                const isUpcoming = shift.date > today;

                return (
                  <tr key={shift.id} className={`hover:bg-gray-50 transition-colors ${isToday ? 'bg-blue-50/50' : ''}`}>
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-3">
                        <img 
                          src={`https://ui-avatars.com/api/?name=${encodeURIComponent(shift.employeeName)}&background=0D8ABC&color=fff`} 
                          alt="" 
                          className="w-8 h-8 rounded-full border border-gray-200 shadow-sm"
                        />
                        <div>
                          <div className="font-medium text-gray-900">{shift.employeeName}</div>
                          <div className="text-xs text-gray-500">{shift.employeeEmail}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-2 text-gray-700">
                        <CalendarIcon className="h-4 w-4 text-gray-400" />
                        {new Date(shift.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' })}
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-2 text-gray-700 italic">
                        <ClockIcon className="h-4 w-4 text-gray-400" />
                        {formatTime12h(shift.start_time)} – {formatTime12h(shift.end_time)}
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-2">
                        <MapPinIcon className="h-4 w-4 text-gray-400" />
                        <span className="text-gray-700">{shift.location_name || 'Unassigned'}</span>
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      {isToday ? (
                        <span className="px-2 py-1 rounded-full bg-blue-100 text-blue-700 text-[10px] font-bold uppercase tracking-wider">Today</span>
                      ) : isUpcoming ? (
                        <span className="px-2 py-1 rounded-full bg-green-100 text-green-700 text-[10px] font-bold uppercase tracking-wider">Upcoming</span>
                      ) : (
                        <span className="px-2 py-1 rounded-full bg-gray-100 text-gray-600 text-[10px] font-bold uppercase tracking-wider">Past</span>
                      )}
                    </td>
                  </tr>
                );
              }) : (
                <tr>
                  <td colSpan="5" className="py-12 text-center text-gray-500 italic">
                    No matching shifts found in the global log.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}