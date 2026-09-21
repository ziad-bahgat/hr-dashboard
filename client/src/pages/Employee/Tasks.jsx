import React, { useEffect, useState, useMemo } from 'react';
import api from '../../api';
import Card from '../../components/Card';
import { 
  ClipboardDocumentListIcon,
  CalendarIcon,
  UserIcon,
  ClockIcon,
  CheckCircleIcon,
  ArrowPathIcon,
  ExclamationCircleIcon,
  PlusIcon
} from '@heroicons/react/24/outline';

const statuses = ['Assigned', 'In Progress', 'Done'];

export default function Tasks() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const refresh = async (showLoading = true) => {
    try {
      if (showLoading) setLoading(true);
      const { data } = await api.get('/auth/me');
      const list = Array.isArray(data?.tasks) ? data.tasks : [];
      setTasks(list);
    } catch (e) {
      setError('Failed to load tasks');
    } finally {
      if (showLoading) setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
  }, []);

  const updateStatus = async (taskId, status) => {
    try {
      // Optimistic update for instant visual feedback
      setTasks(prev => prev.map(t => (t.id === taskId || t.task_id === taskId) ? { ...t, status } : t));
      
      await api.patch(`/tasks/${taskId}/status`, { status });
      
      // Silent background refresh to sync all metrics and detail timestamps
      await refresh(false);
    } catch (err) {
      console.error('Failed to update status', err);
      // Revert if failed
      refresh(false);
    }
  };

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newTask, setNewTask] = useState({ name: '', description: '', dueDate: '' });
  const [submitting, setSubmitting] = useState(false);

  const createTask = async (e) => {
    e.preventDefault();
    if (!newTask.description) return;
    setSubmitting(true);
    try {
      await api.post('/tasks', newTask);
      setNewTask({ name: '', description: '', dueDate: '' });
      setIsModalOpen(false);
      await refresh();
    } catch (err) {
      console.error('Failed to create task', err);
      alert('Failed to create task');
    } finally {
      setSubmitting(false);
    }
  };

  const metrics = useMemo(() => {
    return {
      total: tasks.length,
      pending: tasks.filter(t => t.status === 'Assigned' || t.status === 'In Progress').length,
      done: tasks.filter(t => t.status === 'Done').length,
      inProgress: tasks.filter(t => t.status === 'In Progress').length
    };
  }, [tasks]);

  const getStatusInfo = (status) => {
    switch (status) {
      case 'Done':
        return { 
          color: 'bg-green-100 text-green-800 border-green-200', 
          icon: <CheckCircleIcon className="h-4 w-4 mr-1" />,
          dot: 'bg-green-500'
        };
      case 'In Progress':
        return { 
          color: 'bg-blue-100 text-blue-800 border-blue-200', 
          icon: <ArrowPathIcon className="h-4 w-4 mr-1" />,
          dot: 'bg-blue-500'
        };
      default:
        return { 
          color: 'bg-gray-100 text-gray-800 border-gray-200', 
          icon: <ExclamationCircleIcon className="h-4 w-4 mr-1" />,
          dot: 'bg-gray-400'
        };
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded relative">
        <strong className="font-bold">Error! </strong>
        <span className="block sm:inline">{error}</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center">
            <ClipboardDocumentListIcon className="h-8 w-8 mr-2 text-blue-600" />
            Task Management
          </h1>
          <button 
            onClick={() => setIsModalOpen(true)}
            className="mt-2 inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium shadow-sm font-bold uppercase tracking-wider"
          >
            <PlusIcon className="h-4 w-4 mr-2" />
            New Task
          </button>
        </div>
        
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-white p-3 rounded-lg border border-gray-200 shadow-sm flex flex-col items-center">
            <span className="text-xs text-gray-500 uppercase font-semibold">Total</span>
            <span className="text-xl font-bold text-gray-900">{metrics.total}</span>
          </div>
          <div className="bg-white p-3 rounded-lg border border-gray-200 shadow-sm flex flex-col items-center">
            <span className="text-xs text-gray-500 uppercase font-semibold">Ongoing</span>
            <span className="text-xl font-bold text-blue-600">{metrics.inProgress}</span>
          </div>
          <div className="bg-white p-3 rounded-lg border border-gray-200 shadow-sm flex flex-col items-center">
            <span className="text-xs text-gray-500 uppercase font-semibold">Done</span>
            <span className="text-xl font-bold text-green-600">{metrics.done}</span>
          </div>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
              <h3 className="text-lg font-bold text-gray-900">Create New Task</h3>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
                title="Close"
              >
                <ExclamationCircleIcon className="h-6 w-6" />
              </button>
            </div>
            <form onSubmit={createTask} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Task Title</label>
                <input 
                  type="text"
                  required
                  placeholder="What needs to be done?"
                  className="w-full border border-gray-200 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                  value={newTask.name}
                  onChange={(e) => setNewTask({ ...newTask, name: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Description</label>
                <textarea 
                  required
                  rows="3"
                  placeholder="Add more details about this task..."
                  className="w-full border border-gray-200 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all resize-none"
                  value={newTask.description}
                  onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Due Date (Optional)</label>
                <input 
                  type="date"
                  className="w-full border border-gray-200 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                  value={newTask.dueDate}
                  onChange={(e) => setNewTask({ ...newTask, dueDate: e.target.value })}
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button 
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 px-4 py-2.5 bg-gray-100 text-gray-700 rounded-lg font-bold hover:bg-gray-200 transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  disabled={submitting}
                  className="flex-1 px-4 py-2.5 bg-blue-600 text-white rounded-lg font-bold hover:bg-blue-700 transition-colors shadow-sm disabled:opacity-50"
                >
                  {submitting ? 'Creating...' : 'Create Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {!tasks.length ? (
        <Card className="flex flex-col items-center py-12 text-center">
          <div className="bg-gray-100 p-4 rounded-full mb-4">
            <ClipboardDocumentListIcon className="h-12 w-12 text-gray-400" />
          </div>
          <h3 className="text-lg font-medium text-gray-900">No tasks assigned yet</h3>
          <p className="text-gray-500 max-w-xs">You can add your own daily tasks using the button above.</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          {tasks.map((task) => {
            const statusInfo = getStatusInfo(task.status);
            const taskId = task.id || task.task_id;
            const isSelfAssigned = task.assignedByName === task.name || task.assignedBy === task.userId; // Heuristic
            
            return (
              <div 
                key={taskId} 
                className={`bg-white rounded-xl shadow-sm border-l-4 transition-all hover:shadow-md ${
                  task.status === 'Done' ? 'border-l-green-500' : 
                  task.status === 'In Progress' ? 'border-l-blue-500' : 
                  'border-l-gray-300'
                } border-t border-r border-b border-gray-200 flex flex-col overflow-hidden`}
              >
                <div className="p-5 flex-grow">
                  <div className="flex justify-between items-start mb-3">
                    <h3 className="text-lg font-bold text-gray-900 leading-tight">
                      {task.name || 'Untitled Task'}
                    </h3>
                    <div className={`px-2 py-1 rounded-full text-xs font-bold border flex items-center ${statusInfo.color}`}>
                      {statusInfo.icon}
                      {task.status}
                    </div>
                  </div>
                  
                  <p className="text-sm text-gray-600 line-clamp-3 mb-4 min-h-[3rem]">
                    {task.description || 'No detailed description provided for this assignment.'}
                  </p>
                  
                  <div className="space-y-2 mt-auto">
                    <div className="flex items-center text-xs text-gray-500">
                      <UserIcon className="h-4 w-4 mr-2 text-gray-400" />
                      <span className="font-medium mr-1 text-gray-700">From:</span>
                      {task.assignedBy === task.userId ? (
                        <span className="bg-blue-50 text-blue-600 px-2 rounded-full font-bold text-[10px] uppercase">Self</span>
                      ) : (
                        task.assignedByName || 'Manager'
                      )}
                    </div>
                    <div className="flex items-center text-xs text-gray-500">
                      <CalendarIcon className="h-4 w-4 mr-2 text-gray-400" />
                      <span className="font-medium mr-1 text-gray-700">Due:</span>
                      {task.dueDate ? new Date(task.dueDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : 'No deadline'}
                    </div>
                    <div className="flex items-center text-xs text-gray-500">
                      <ClockIcon className="h-4 w-4 mr-2 text-gray-400" />
                      <span className="font-medium mr-1 text-gray-700">Created:</span>
                      {task.createdAt ? new Date(task.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : 'Recently'}
                    </div>
                  </div>
                </div>
                
                <div className="bg-gray-50 px-5 py-3 border-t border-gray-100 mt-auto">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Update Status</span>
                    <select 
                      value={task.status} 
                      onChange={(e) => updateStatus(taskId, e.target.value)} 
                      className={`text-sm border-none bg-white rounded-lg px-3 py-1.5 focus:ring-2 focus:ring-blue-500 font-medium shadow-sm transition-colors cursor-pointer ${
                        task.status === 'Done' ? 'text-green-700' : 
                        task.status === 'In Progress' ? 'text-blue-700' : 
                        'text-gray-700'
                      }`}
                    >
                      {statuses.map((s) => (
                        <option 
                          key={s} 
                          value={s}
                          className="bg-white text-gray-900"
                        >
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}