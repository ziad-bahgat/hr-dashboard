import React, { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import Card from '../../components/Card';
import { useAuth } from '../../context/AuthContext';
import api from '../../api';
import { getAvatarUrl } from '../../utils/avatar';
import { 
  ClipboardDocumentCheckIcon, 
  CalendarDaysIcon, 
  ChatBubbleBottomCenterTextIcon,
  ArrowRightIcon,
  ClockIcon,
  CheckCircleIcon,
  UserCircleIcon,
  PlusCircleIcon,
  MapPinIcon
} from '@heroicons/react/24/outline';

export default function Dashboard() {
  const { user } = useAuth();
  const [me, setMe] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api.get('/auth/me')
      .then((r) => setMe(r.data))
      .finally(() => setLoading(false));
  }, []);

  const stats = useMemo(() => {
    if (!me) return { tasks: 0, shifts: 0, balance: 0 };
    return {
      tasks: me.tasks?.filter(t => t.status !== 'Done').length || 0,
      shifts: me.shifts?.length || 0,
      balance: (me.annual_balance || 0) + (me.casual_balance || 0)
    };
  }, [me]);

  if (loading) return (
    <div className="flex justify-center items-center h-64">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
    </div>
  );

  const avatarUrl = getAvatarUrl(user?.name, user?.profileUrl || user?.profile_url);

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* Hero Header */}
      <div className="relative overflow-hidden bg-gradient-to-r from-blue-700 to-indigo-800 rounded-2xl p-8 text-white shadow-xl">
        <div className="relative z-10 flex flex-col md:flex-row items-center gap-6">
          <img 
            src={avatarUrl} 
            alt="profile" 
            className="w-24 h-24 rounded-2xl border-4 border-white/20 shadow-2xl"
          />
          <div className="text-center md:text-left">
            <h1 className="text-3xl font-bold tracking-tight">Welcome back, {user?.name}!</h1>
            <p className="text-blue-100 mt-1 opacity-90">{user?.role} • Based in {user?.homeLocation}</p>
            <div className="mt-4 flex flex-wrap justify-center md:justify-start gap-3">
              <Link 
                to="/employee/tasks" 
                className="bg-white/20 hover:bg-white/30 backdrop-blur-md px-4 py-2 rounded-lg text-sm font-semibold transition-all flex items-center gap-2 border border-white/10"
              >
                <PlusCircleIcon className="h-4 w-4" />
                New Task
              </Link>
              <Link 
                to="/employee/requests" 
                className="bg-white/20 hover:bg-white/30 backdrop-blur-md px-4 py-2 rounded-lg text-sm font-semibold transition-all flex items-center gap-2 border border-white/10"
              >
                <ChatBubbleBottomCenterTextIcon className="h-4 w-4" />
                Request Leave
              </Link>
            </div>
          </div>
        </div>
        {/* Decorative background element */}
        <div className="absolute -right-20 -top-20 w-64 h-64 bg-white/10 rounded-full blur-3xl"></div>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4 transition-transform hover:scale-[1.02]">
          <div className="bg-blue-50 p-3 rounded-xl text-blue-600">
            <ClipboardDocumentCheckIcon className="h-8 w-8" />
          </div>
          <div>
            <div className="text-2xl font-bold text-gray-900">{stats.tasks}</div>
            <div className="text-sm text-gray-500 uppercase font-bold tracking-wider">Active Tasks</div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4 transition-transform hover:scale-[1.02]">
          <div className="bg-green-50 p-3 rounded-xl text-green-600">
            <CalendarDaysIcon className="h-8 w-8" />
          </div>
          <div>
            <div className="text-2xl font-bold text-gray-900">{stats.shifts}</div>
            <div className="text-sm text-gray-500 uppercase font-bold tracking-wider">Recorded Shifts</div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4 transition-transform hover:scale-[1.02]">
          <div className="bg-purple-50 p-3 rounded-xl text-purple-600">
            <ClockIcon className="h-8 w-8" />
          </div>
          <div>
            <div className="text-2xl font-bold text-gray-900">{stats.balance}d</div>
            <div className="text-sm text-gray-500 uppercase font-bold tracking-wider">Leave Balance</div>
          </div>
        </div>
      </div>

      {/* Main Activity Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
        {/* Urgent Tasks */}
        <div className="space-y-4">
          <div className="flex items-center justify-between px-2">
            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <ClipboardDocumentCheckIcon className="h-5 w-5 text-blue-600" />
              Priority Tasks
            </h2>
            <Link to="/employee/tasks" className="text-sm font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1 group">
              View All <ArrowRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
          <div className="space-y-3">
            {me?.tasks?.filter(t => t.status !== 'Done').slice(0, 3).map((task, index) => (
              <div key={task.id || task.task_id || `task-${index}`} className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-all flex items-center justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="font-bold text-gray-900 truncate">{task.name || 'Task'}</div>
                  <div className="text-sm text-gray-500 line-clamp-1">{task.description}</div>
                </div>
                <div className={`shrink-0 px-2 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider ${
                  task.status === 'In Progress' ? 'bg-blue-50 text-blue-700' : 'bg-gray-100 text-gray-600'
                }`}>
                  {task.status}
                </div>
              </div>
            ))}
            {(!me?.tasks || stats.tasks === 0) && (
              <div className="bg-white/50 border-2 border-dashed border-gray-200 rounded-xl p-8 text-center text-gray-500">
                You're all caught up! No pending tasks.
              </div>
            )}
          </div>
        </div>

        {/* Recent Shifts */}
        <div className="space-y-4">
          <div className="flex items-center justify-between px-2">
            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <ClockIcon className="h-5 w-5 text-green-600" />
              Recent Attendance
            </h2>
            <Link to="/employee/shifts" className="text-sm font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1 group">
              View History <ArrowRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
          <div className="space-y-3">
            {me?.shifts?.slice(0, 3).map((shift, index) => (
              <div key={shift.id || `shift-${index}`} className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="bg-green-50 p-2 rounded-lg text-green-600">
                    <CheckCircleIcon className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-gray-900">
                      {new Date(shift.check_in_time).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
                    </div>
                    <div className="text-xs text-gray-500 flex items-center gap-1">
                      <MapPinIcon className="h-3 w-3" />
                      {shift.check_in_location_name || 'Main Office'}
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-bold text-gray-900">
                    {new Date(shift.check_in_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                  <div className="text-[10px] text-gray-400 font-bold uppercase">Check In</div>
                </div>
              </div>
            ))}
            {(!me?.shifts || me.shifts.length === 0) && (
              <div className="bg-white/50 border-2 border-dashed border-gray-200 rounded-xl p-8 text-center text-gray-500">
                No shift history found.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}