import React, { useState, useEffect } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Plus,
  RefreshCw,
  AlertCircle,
  Building,
  User,
  Filter,
} from 'lucide-react';
import { apiClient } from '../api/client';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';

interface SalesTask {
  id: string;
  leadId: string;
  title: string;
  description?: string;
  taskType: string;
  priority: string;
  status: string;
  dueDate?: string;
  lead?: { id: string; businessName: string; contactName?: string };
  assignedTo?: { firstName: string; lastName: string };
  createdAt: string;
}

interface TasksPageProps {
  onNavigate: (path: string) => void;
  onSelectLead: (leadId: string) => void;
}

export const TasksPage: React.FC<TasksPageProps> = ({
  onNavigate,
  onSelectLead,
}) => {
  const [tasks, setTasks] = useState<SalesTask[]>([]);
  const [filterStatus, setFilterStatus] = useState<string>('pending');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTasks();
  }, [filterStatus]);

  const fetchTasks = async () => {
    try {
      setLoading(true);
      const params: any = {};
      if (filterStatus) params.status = filterStatus;
      const res: any = await apiClient.request('/crm/tasks', { params });
      setTasks(res || []);
    } catch (err) {
      console.error('Failed to load tasks', err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleStatus = async (taskId: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'completed' ? 'pending' : 'completed';
    try {
      await apiClient.request(`/crm/tasks/${taskId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      setTasks((prev) =>
        prev.map((t) => (t.id === taskId ? { ...t, status: nextStatus } : t)),
      );
    } catch (err) {
      console.error('Failed to update task status', err);
    }
  };

  const isOverdue = (dueDate?: string) => {
    if (!dueDate) return false;
    return new Date(dueDate).getTime() < Date.now();
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-2">
              <Calendar className="w-6 h-6 text-brand-500" />
              Follow-ups & Tasks
            </h1>
            <span className="text-[10px] bg-brand-500/10 text-brand-400 font-bold px-2 py-0.5 rounded border border-brand-500/20">
              Activity Roster
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Track impending meetings, calls, email follow-ups, and commercial proposal deadlines.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button variant="outline" size="sm" onClick={fetchTasks}>
            <RefreshCw className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 border-b border-slate-800 pb-2">
        {[
          { id: '', label: 'All Tasks' },
          { id: 'pending', label: 'Pending & In Progress' },
          { id: 'completed', label: 'Completed' },
        ].map((f) => (
          <button
            key={f.id}
            onClick={() => setFilterStatus(f.id)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              filterStatus === f.id
                ? 'bg-brand-600 text-white'
                : 'text-slate-400 hover:text-white hover:bg-surface-900'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Tasks List Container */}
      <div className="space-y-3">
        {loading ? (
          <div className="py-16 text-center text-slate-500">
            <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-brand-500" />
            Loading scheduled sales activities...
          </div>
        ) : tasks.length === 0 ? (
          <div className="py-16 text-center text-slate-500 bg-surface-900/20 border border-slate-800 rounded-xl">
            No tasks found in this view.
          </div>
        ) : (
          tasks.map((task) => {
            const overdue = task.status !== 'completed' && isOverdue(task.dueDate);

            return (
              <div
                key={task.id}
                className={`p-4 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  overdue
                    ? 'bg-red-500/5 border-red-500/30'
                    : 'bg-surface-900/40 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <input
                    type="checkbox"
                    checked={task.status === 'completed'}
                    onChange={() => handleToggleStatus(task.id, task.status)}
                    className="mt-1 rounded border-slate-700 bg-surface-950 text-brand-600 focus:ring-0"
                  />
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-xs font-bold ${
                          task.status === 'completed'
                            ? 'line-through text-slate-500'
                            : 'text-white'
                        }`}
                      >
                        {task.title}
                      </span>
                      {overdue && (
                        <span className="text-[9px] bg-red-500/20 text-red-400 px-1.5 py-0.2 rounded font-bold flex items-center gap-1">
                          <AlertCircle className="w-2.5 h-2.5" /> Overdue
                        </span>
                      )}
                    </div>

                    {task.lead && (
                      <div
                        onClick={() => onSelectLead(task.leadId)}
                        className="text-[11px] text-brand-400 hover:underline cursor-pointer flex items-center gap-1 mt-1"
                      >
                        <Building className="w-3 h-3" />
                        {task.lead.businessName}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-4 text-xs text-slate-400 shrink-0">
                  <span className="text-[10px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded capitalize font-medium">
                    {task.taskType}
                  </span>

                  {task.dueDate && (
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-slate-500" />
                      <span>{new Date(task.dueDate).toLocaleDateString()}</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
