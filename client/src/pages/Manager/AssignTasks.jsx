import React, { useEffect, useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import api from '../../api';
import Card from '../../components/Card';
import { getAvatarUrl } from '../../utils/avatar';
import { 
  UserGroupIcon, 
  ClipboardDocumentListIcon, 
  ClockIcon, 
  CheckCircleIcon, 
  PlusIcon,
  TrashIcon,
  PencilSquareIcon,
  CalendarDaysIcon,
  FunnelIcon,
  MagnifyingGlassIcon,
  XMarkIcon,
  ChevronDownIcon,
  FireIcon
} from '@heroicons/react/24/outline';


const statuses = ['Urgent', 'Assigned', 'In Progress', 'Done'];

function AssignTaskModal({ isOpen, onClose, users, onCreated }) {
  const [submitting, setSubmitting] = useState(false);

  // Keyboard accessibility: Close on Esc
  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      window.addEventListener('keydown', handleEsc);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      window.removeEventListener('keydown', handleEsc);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    const form = new FormData(e.currentTarget);
    const userId = Number(form.get('userId'));
    const description = form.get('description');
    const dueDate = form.get('dueDate') || null;
    const name = form.get('name') || '';
    
    try {
      await api.post('/tasks', { userId, name, description, dueDate });
      onCreated();
      onClose();
    } catch (err) {
      alert('Failed to initiate task');
    } finally {
      setSubmitting(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-[100] flex items-center justify-center p-4 animate-in fade-in duration-300">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-xl overflow-hidden animate-in zoom-in-95 duration-200">
        <div className="px-8 py-6 bg-gradient-to-r from-blue-600 to-indigo-700 text-white flex justify-between items-center">
          <div>
            <h2 className="text-xl font-bold">Initiate New Task</h2>
            <p className="text-blue-100 text-[10px] uppercase font-bold tracking-widest mt-1">Assign duty to team member</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors">
            <XMarkIcon className="h-5 w-5" />
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="p-8 space-y-5">
          <div className="space-y-4">
            <div>
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                <UserGroupIcon className="h-3.5 w-3.5" />
                Target Employee
              </label>
              <select name="userId" required className="w-full bg-gray-50 border-gray-100 rounded-xl px-4 py-3 focus:ring-2 focus:ring-blue-600 focus:bg-white transition-all text-sm font-bold text-gray-700">
                {users.filter(u => u.role === 'Employee').map((u) => (
                  <option key={u.id} value={u.id}>{u.name} ({u.email})</option>
                ))}
              </select>
            </div>
            
            <div>
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                <ClipboardDocumentListIcon className="h-3.5 w-3.5" />
                Task Title
              </label>
              <input 
                name="name" 
                required 
                className="w-full bg-gray-50 border-gray-100 rounded-xl px-4 py-3 focus:ring-2 focus:ring-blue-600 focus:bg-white transition-all text-sm font-medium" 
                placeholder="Brief title for identifying the duty..." 
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                <PencilSquareIcon className="h-3.5 w-3.5" />
                Task Requirements
              </label>
              <textarea 
                name="description" 
                required 
                rows="4" 
                className="w-full bg-gray-50 border-gray-100 rounded-xl px-4 py-3 focus:ring-2 focus:ring-blue-600 focus:bg-white transition-all text-sm resize-none" 
                placeholder="Outline the specific steps or results expected..." 
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                <CalendarDaysIcon className="h-3.5 w-3.5" />
                Deadline
              </label>
              <input name="dueDate" type="date" className="w-full bg-gray-50 border-gray-100 rounded-xl px-4 py-3 focus:ring-2 focus:ring-blue-600 focus:bg-white transition-all text-sm" />
            </div>
          </div>

          <div className="flex gap-3 pt-6 border-t border-gray-50">
            <button 
              type="button" 
              onClick={onClose}
              className="flex-1 bg-gray-50 hover:bg-gray-100 text-gray-500 font-bold py-3.5 rounded-xl transition-all text-xs"
            >
              Cancel
            </button>
            <button 
              type="submit" 
              disabled={submitting}
              className="flex-[2] bg-blue-600 hover:bg-blue-700 text-white font-bold py-3.5 rounded-xl transition-all shadow-lg shadow-blue-100 flex items-center justify-center gap-2 disabled:opacity-50 text-xs"
            >
              <PlusIcon className="h-4 w-4" />
              {submitting ? 'Initiating...' : 'Initiate the Task'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}

export default function AssignTasks() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [isModalOpen, setIsModalOpen] = useState(false);

  const refresh = async (showLoading = true) => {
    try {
      if (showLoading) setLoading(true);
      const { data } = await api.get('/users');
      setUsers(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
    const id = setInterval(() => refresh(false), 8000);
    return () => clearInterval(id);
  }, []);

  const updateTask = async (taskId, fields) => {
    try {
      await api.put(`/tasks/${taskId}`, fields);
      await refresh(false);
    } catch (err) {
      console.error('Update failed', err);
    }
  };

  const deleteTask = async (taskId) => {
    if (!window.confirm('Clear this activity permanently?')) return;
    try {
      await api.delete(`/tasks/${taskId}`);
      await refresh(false);
    } catch (err) {
      console.error('Delete failed', err);
    }
  };

  const allTasks = useMemo(() => {
    const list = [];
    users.forEach(u => {
      if (u.tasks) {
        list.push(...u.tasks.map(t => ({
          ...t,
          id: t.id || t.task_id,
          effectiveDueDate: t.dueDate || t.due_date,
          assigneeName: u.name,
          assigneeEmail: u.email
        })));
      }
    });
    return list.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
  }, [users]);

  const metrics = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    return {
      total: allTasks.length,
      pending: allTasks.filter(t => t.status !== 'Done').length,
      done: allTasks.filter(t => t.status === 'Done').length,
      urgentCount: allTasks.filter(t => t.status === 'Urgent').length,
      dueToday: allTasks.filter(t => t.effectiveDueDate && t.effectiveDueDate.startsWith(today) && t.status !== 'Done').length
    };
  }, [allTasks]);

  const filteredTasks = useMemo(() => {
    return allTasks.filter(t => {
      const matchesSearch = t.assigneeName.toLowerCase().includes(searchQuery.toLowerCase()) || 
                           (t.name && t.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
                           (t.description && t.description.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchesFilter = filterStatus === 'all' || 
                           t.status.toLowerCase() === filterStatus.toLowerCase();
      return matchesSearch && matchesFilter;
    });
  }, [allTasks, searchQuery, filterStatus]);

  if (loading && !users.length) return (
    <div className="flex justify-center items-center h-64">
      <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600"></div>
    </div>
  );

  return (
    <div className="space-y-8 pb-10 max-w-full">
      {/* HUD Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="text-3xl font-black text-gray-900 tracking-tight">Manager Orchestration</h1>
          <p className="text-gray-500 mt-1 font-medium text-sm">Full-visibility distribution & accountability</p>
        </div>
        
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 w-full md:w-auto">
          {[
            { label: 'Inventory', value: metrics.total, color: 'text-gray-900', bg: 'bg-white' },
            { label: 'Priority', value: metrics.urgentCount, color: 'text-red-700', bg: 'bg-red-50', border: 'border-l-red-600' },
            { label: 'Active', value: metrics.pending, color: 'text-blue-700', bg: 'bg-blue-50', border: 'border-l-blue-600' },
            { label: 'Settled', value: metrics.done, color: 'text-green-700', bg: 'bg-green-50', border: 'border-l-green-600' }
          ].map((m, i) => (
            <div key={i} className={`${m.bg} px-5 py-4 rounded-2xl border border-gray-100 shadow-sm ${m.border || ''} border-l-4`}>
              <div className={`text-xl font-black ${m.color} leading-none`}>{m.value}</div>
              <div className="text-[9px] font-black text-gray-400 uppercase mt-1.5 tracking-widest">{m.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Control Bar */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-4">
        <button 
          onClick={() => setIsModalOpen(true)}
          className="flex-shrink-0 bg-blue-600 hover:bg-blue-700 text-white px-8 py-3.5 rounded-2xl font-black text-xs flex items-center justify-center gap-3 shadow-lg shadow-blue-100 transition-all hover:scale-[1.02] active:scale-95 group"
        >
          <PlusIcon className="h-5 w-5 group-hover:rotate-90 transition-transform duration-300" />
          Add New Task
        </button>

        <div className="flex-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-4 bg-white p-2 rounded-2xl shadow-sm border border-gray-100">
          <div className="relative flex-1">
            <MagnifyingGlassIcon className="h-3.5 w-3.5 absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
            <input 
              type="text" 
              placeholder="Search by name, status or task specifics..." 
              className="w-full pl-11 pr-4 py-2.5 bg-gray-50 border-transparent rounded-xl text-sm focus:ring-2 focus:ring-blue-600 transition-all"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-3 px-2">
            <FunnelIcon className="h-3.5 w-3.5 text-gray-400" />
              <select 
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="bg-transparent border-transparent rounded-xl text-xs focus:ring-0 py-2 pl-3 pr-8 font-black text-gray-500 tracking-wide cursor-pointer hover:text-blue-600 transition-colors"
              >
                <option value="all">Display: All Statuses</option>
                {statuses.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
          </div>
        </div>
      </div>

      {/* Activity List */}
      <div className="space-y-4">
        {filteredTasks.length > 0 ? (
          filteredTasks.map((task) => {
            const today = new Date().toISOString().split('T')[0];
            const isOverdue = task.effectiveDueDate && task.effectiveDueDate < today && task.status !== 'Done';
            
            return (
              <div 
                key={task.id} 
                className={`group bg-white p-6 rounded-2xl shadow-sm border ${
                  isOverdue ? 'border-red-100 bg-red-50/10' : 'border-gray-50'
                } transition-all hover:shadow-md hover:border-blue-200 flex flex-col lg:flex-row lg:items-center gap-6 animate-in fade-in slide-in-from-bottom-2 duration-500`}
              >
                {/* User Info */}
                <div className="flex items-center gap-4 min-w-[240px]">
                  <img 
                    src={getAvatarUrl(task.assigneeName)} 
                    alt="" 
                    className="w-10 h-10 rounded-xl shadow-sm border-2 border-white"
                  />
                  <div className="min-w-0">
                    <div className="font-black text-gray-900 truncate text-sm">{task.assigneeName}</div>
                    <div className="text-[9px] uppercase font-black text-blue-600 tracking-widest">{task.assigneeEmail.split('@')[0]}</div>
                  </div>
                </div>


                {/* Task Details */}
                <div className="flex-1 min-w-0 py-1">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-x-6 gap-y-2 mb-2">
                    <h3 className="font-black text-gray-900 text-lg leading-tight break-words flex-1 pr-4">{task.name || 'Task Details'}</h3>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className={`px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border shadow-sm flex items-center gap-1 ${
                        task.status === 'Urgent' ? 'bg-red-600 text-white border-red-700' :
                        task.status === 'Done' ? 'bg-green-100 text-green-700 border-green-200' : 
                        task.status === 'In Progress' ? 'bg-blue-100 text-blue-700 border-blue-200' : 
                        'bg-gray-100 text-gray-600 border-gray-200'
                      }`}>
                        {task.status === 'Urgent' && <FireIcon className="h-3 w-3" />}
                        {task.status}
                      </span>
                      {isOverdue && task.status !== 'Urgent' && <span className="text-[9px] font-black uppercase bg-red-100 text-red-700 px-2.5 py-1 rounded-full shadow-sm animate-pulse">Critical</span>}
                    </div>
                  </div>
                  <p className="text-gray-500 line-clamp-3 leading-relaxed text-sm lg:text-base group-hover:text-gray-800 transition-colors">{task.description}</p>
                </div>

                {/* Actions */}
                <div className="flex items-center justify-between lg:justify-end gap-6 lg:border-l border-gray-100 lg:pl-8 lg:min-w-[320px]">
                  <div className="text-right">
                    <div className={`text-xs font-black ${isOverdue ? 'text-red-600' : 'text-gray-900'} flex items-center gap-1.5 justify-end`}>
                      <ClockIcon className="h-3.5 w-3.5" />
                      {task.effectiveDueDate ? new Date(task.effectiveDueDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : 'Flexible'}
                    </div>
                    <div className="text-[9px] text-gray-400 uppercase font-black tracking-widest mt-1">Target Date</div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="relative group/status flex items-center">
                      <select 
                        value={task.status} 
                        onChange={(e) => updateTask(task.id, { status: e.target.value })}
                        className={`appearance-none border-0 rounded-xl text-[10px] font-black py-2 pl-3 pr-8 cursor-pointer transition-all shadow-sm ring-1 ring-inset ${
                          task.status === 'Urgent' ? 'bg-red-50 text-red-700 ring-red-200 hover:bg-red-100' :
                          task.status === 'Done' ? 'bg-green-50 text-green-700 ring-green-200 hover:bg-green-100' :
                          task.status === 'In Progress' ? 'bg-blue-50 text-blue-700 ring-blue-200 hover:bg-blue-100' :
                          'bg-gray-50 text-gray-600 ring-gray-200 hover:bg-gray-100'
                        }`}
                      >
                        {statuses.map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                      <ChevronDownIcon className={`h-3 w-3 absolute right-2.5 pointer-events-none transition-transform group-hover/status:translate-y-0.5 ${
                        task.status === 'Urgent' ? 'text-red-400' :
                        task.status === 'Done' ? 'text-green-400' :
                        task.status === 'In Progress' ? 'text-blue-400' :
                        'text-gray-400'
                      }`} />
                    </div>
                    <button 
                      onClick={() => deleteTask(task.id)}
                      className="p-2.5 text-gray-300 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all"
                    >
                      <TrashIcon className="h-4.5 w-4.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="py-24 bg-white rounded-3xl border border-gray-100 text-center space-y-4">
            <div className="bg-gray-50/50 w-20 h-20 rounded-full flex items-center justify-center mx-auto ring-8 ring-gray-50/50">
              <ClipboardDocumentListIcon className="h-10 w-10 text-gray-200" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-gray-900">Workspace Clear</h3>
              <p className="text-gray-400 text-sm max-w-sm mx-auto">No matching team duties found for the current view.</p>
            </div>
          </div>
        )}
      </div>

      <AssignTaskModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        users={users}
        onCreated={() => refresh(false)}
      />
    </div>
  );
}