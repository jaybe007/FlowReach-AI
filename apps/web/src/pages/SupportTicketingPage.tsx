import React, { useState, useEffect } from 'react';
import {
  LifeBuoy,
  Search,
  Filter,
  Plus,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Sparkles,
  MessageSquare,
  Lock,
  Send,
  User,
  ArrowRight,
  X,
} from 'lucide-react';
import { apiClient } from '../api/client';
import { Badge } from '../components/common/Badge';

interface SupportTicket {
  id: string;
  ticketNumber: string;
  subject: string;
  description: string;
  category: string;
  priority: string;
  status: string;
  channel: string;
  isSlaBreached: boolean;
  slaDueAt?: string;
  createdAt: string;
  customer: { id: string; companyName: string; customerNumber: string };
  contact?: { firstName: string; lastName: string; email: string };
  assignedAgent?: { firstName: string; lastName: string; email: string };
  comments?: TicketComment[];
  aiSuggestedResponse?: string;
}

interface TicketComment {
  id: string;
  authorType: string;
  authorName: string;
  content: string;
  isInternal: boolean;
  createdAt: string;
}

export const SupportTicketingPage: React.FC<{ onNavigate: (path: string) => void }> = ({ onNavigate }) => {
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [priorityFilter, setPriorityFilter] = useState<string>('');
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);
  const [newComment, setNewComment] = useState<string>('');
  const [isInternalComment, setIsInternalComment] = useState<boolean>(false);
  const [aiTriageLoading, setAiTriageLoading] = useState<boolean>(false);
  const [aiTriageResult, setAiTriageResult] = useState<any | null>(null);

  const fetchTickets = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get<any>('/customer-success/tickets', {
        params: {
          status: statusFilter || undefined,
          priority: priorityFilter || undefined,
        },
      });
      setTickets(res.items || []);
    } catch (err) {
      console.error('Failed to load tickets', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, [statusFilter, priorityFilter]);

  const handleSelectTicket = async (ticket: SupportTicket) => {
    setSelectedTicket(ticket);
    setAiTriageResult(null);
    try {
      const fullTicket = await apiClient.get<SupportTicket>(`/customer-success/tickets/${ticket.id}`);
      setSelectedTicket(fullTicket);
    } catch (err) {
      console.error('Failed to fetch full ticket', err);
    }
  };

  const handleRunAiTriage = async (ticketId: string) => {
    try {
      setAiTriageLoading(true);
      const res = await apiClient.post<any>(`/customer-success/tickets/${ticketId}/ai/triage`);
      setAiTriageResult(res);
      // Pre-fill comment box with draft reply if user wants
      if (res.suggestedDraftReply) {
        setNewComment(res.suggestedDraftReply);
      }
    } catch (err: any) {
      alert(`AI Triage failed: ${err.message}`);
    } finally {
      setAiTriageLoading(false);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !newComment.trim()) return;

    try {
      await apiClient.post(`/customer-success/tickets/${selectedTicket.id}/comments`, {
        content: newComment,
        isInternal: isInternalComment,
      });
      setNewComment('');
      handleSelectTicket(selectedTicket);
      fetchTickets();
    } catch (err: any) {
      alert(`Failed to add comment: ${err.message}`);
    }
  };

  const handleUpdateStatus = async (newStatus: string) => {
    if (!selectedTicket) return;
    try {
      await apiClient.patch(`/customer-success/tickets/${selectedTicket.id}`, {
        status: newStatus,
      });
      handleSelectTicket(selectedTicket);
      fetchTickets();
    } catch (err: any) {
      alert(`Status update failed: ${err.message}`);
    }
  };

  const getPriorityBadge = (p: string) => {
    if (p === 'urgent') return <Badge variant="danger">Urgent</Badge>;
    if (p === 'high') return <Badge variant="warning">High</Badge>;
    if (p === 'medium') return <Badge variant="info">Medium</Badge>;
    return <Badge variant="neutral">Low</Badge>;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Support & SLA Ticket Management</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Omnichannel customer support ticketing with automated SLA deadlines, AI triage, and knowledge base integration.
          </p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <div className="flex space-x-2">
          {['', 'new', 'open', 'in_progress', 'waiting_customer', 'resolved'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                statusFilter === st
                  ? 'bg-indigo-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300'
              }`}
            >
              {st === '' ? 'All Tickets' : st.replace('_', ' ').toUpperCase()}
            </button>
          ))}
        </div>
        <div className="flex items-center space-x-3">
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="rounded-lg border border-gray-300 bg-transparent p-1.5 text-xs text-gray-700 dark:border-gray-700 dark:text-gray-300"
          >
            <option value="">All Priorities</option>
            <option value="urgent">Urgent</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>
      </div>

      {/* Main Grid: Ticket List + Conversation Thread */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Tickets List */}
        <div className="rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900 divide-y divide-gray-200 dark:divide-gray-800">
          {loading ? (
            <div className="py-12 text-center text-sm text-gray-500">Loading tickets...</div>
          ) : tickets.length === 0 ? (
            <div className="py-12 text-center text-sm text-gray-500">No tickets matching filter.</div>
          ) : (
            tickets.map((t) => (
              <div
                key={t.id}
                onClick={() => handleSelectTicket(t)}
                className={`p-4 cursor-pointer transition hover:bg-gray-50 dark:hover:bg-gray-800/60 ${
                  selectedTicket?.id === t.id ? 'bg-indigo-50/50 dark:bg-indigo-950/20' : ''
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-medium text-indigo-600 dark:text-indigo-400">
                    {t.ticketNumber}
                  </span>
                  <div className="flex space-x-1.5">
                    {getPriorityBadge(t.priority)}
                    {t.isSlaBreached && <Badge variant="danger">SLA Breached</Badge>}
                  </div>
                </div>
                <h3 className="mt-1 text-sm font-semibold text-gray-900 dark:text-white line-clamp-1">{t.subject}</h3>
                <p className="mt-1 text-xs text-gray-500 line-clamp-2">{t.description}</p>
                <div className="mt-2 flex items-center justify-between text-xs text-gray-400">
                  <span>{t.customer.companyName}</span>
                  <span className="capitalize">{t.status.replace('_', ' ')}</span>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Selected Ticket Conversation & AI Assistant */}
        <div className="lg:col-span-2 space-y-6">
          {selectedTicket ? (
            <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900 space-y-6">
              {/* Ticket Details Header */}
              <div className="flex items-start justify-between border-b pb-4 dark:border-gray-800">
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="font-mono text-sm font-bold text-indigo-600">{selectedTicket.ticketNumber}</span>
                    <span className="text-xs text-gray-400">• {selectedTicket.customer.companyName}</span>
                  </div>
                  <h2 className="mt-1 text-lg font-bold text-gray-900 dark:text-white">{selectedTicket.subject}</h2>
                  <p className="mt-2 text-xs text-gray-600 dark:text-gray-300 bg-gray-50 dark:bg-gray-800/50 p-3 rounded-lg">
                    {selectedTicket.description}
                  </p>
                </div>
                <div className="flex flex-col items-end space-y-2">
                  <select
                    value={selectedTicket.status}
                    onChange={(e) => handleUpdateStatus(e.target.value)}
                    className="rounded-lg border border-gray-300 bg-transparent p-1.5 text-xs font-medium dark:border-gray-700 dark:text-white capitalize"
                  >
                    <option value="new">New</option>
                    <option value="open">Open</option>
                    <option value="in_progress">In Progress</option>
                    <option value="waiting_customer">Waiting on Customer</option>
                    <option value="resolved">Resolved</option>
                    <option value="closed">Closed</option>
                  </select>
                  <button
                    onClick={() => handleRunAiTriage(selectedTicket.id)}
                    disabled={aiTriageLoading}
                    className="flex items-center space-x-1.5 rounded-md bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 shadow-sm"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>{aiTriageLoading ? 'Triaging...' : 'AI Triage & Draft'}</span>
                  </button>
                </div>
              </div>

              {/* AI Triage Suggestions Card */}
              {aiTriageResult && (
                <div className="rounded-lg border border-indigo-200 bg-indigo-50/60 p-4 dark:border-indigo-900 dark:bg-indigo-950/30 text-xs space-y-2">
                  <div className="flex items-center justify-between text-indigo-800 dark:text-indigo-300 font-semibold">
                    <span className="flex items-center space-x-1">
                      <Sparkles className="h-4 w-4" />
                      <span>AI Triage Analysis & Troubleshooting</span>
                    </span>
                    <span>Confidence: {aiTriageResult.confidenceScore}%</span>
                  </div>
                  <div>
                    <span className="font-semibold text-gray-900 dark:text-white">Troubleshooting Steps:</span>
                    <ul className="list-disc pl-4 mt-1 space-y-0.5 text-gray-700 dark:text-gray-300">
                      {aiTriageResult.troubleshootingSteps.map((st: string, idx: number) => (
                        <li key={idx}>{st}</li>
                      ))}
                    </ul>
                  </div>
                  {aiTriageResult.matchedArticles?.length > 0 && (
                    <div className="pt-1">
                      <span className="font-semibold text-gray-900 dark:text-white">Matched Knowledge Base Articles:</span>
                      <div className="flex flex-wrap gap-1.5 mt-1">
                        {aiTriageResult.matchedArticles.map((art: any) => (
                          <span key={art.id} className="rounded bg-white px-2 py-0.5 text-indigo-600 font-medium border border-indigo-200 dark:bg-gray-800 dark:border-gray-700 dark:text-indigo-300">
                            {art.title}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Comments Timeline */}
              <div className="space-y-4">
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider dark:text-gray-400">
                  Activity & Responses
                </h3>
                <div className="space-y-3">
                  {selectedTicket.comments?.length === 0 ? (
                    <div className="text-xs text-gray-400 italic">No responses posted yet.</div>
                  ) : (
                    selectedTicket.comments?.map((c) => (
                      <div
                        key={c.id}
                        className={`rounded-lg p-3 text-xs ${
                          c.isInternal
                            ? 'bg-amber-50 border border-amber-200 dark:bg-amber-950/20 dark:border-amber-900/50'
                            : 'bg-gray-50 border border-gray-100 dark:bg-gray-800 dark:border-gray-700'
                        }`}
                      >
                        <div className="flex items-center justify-between font-medium">
                          <span className="flex items-center space-x-1.5 text-gray-900 dark:text-white">
                            {c.isInternal && <Lock className="h-3 w-3 text-amber-600" />}
                            <span>{c.authorName}</span>
                            <span className="text-gray-400 font-normal">({c.authorType})</span>
                          </span>
                          <span className="text-gray-400">{new Date(c.createdAt).toLocaleTimeString()}</span>
                        </div>
                        <p className="mt-1.5 text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{c.content}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Add Comment Box */}
              <form onSubmit={handleAddComment} className="border-t pt-4 dark:border-gray-800 space-y-3">
                <textarea
                  rows={4}
                  required
                  placeholder={
                    isInternalComment
                      ? 'Add private internal team note (client will NOT see this)...'
                      : 'Draft response to client representative...'
                  }
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 p-3 text-xs dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                />
                <div className="flex items-center justify-between">
                  <label className="flex items-center space-x-2 text-xs text-gray-600 dark:text-gray-400 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isInternalComment}
                      onChange={(e) => setIsInternalComment(e.target.checked)}
                      className="rounded text-indigo-600"
                    />
                    <span>Post as Internal Note (Staff only)</span>
                  </label>
                  <button
                    type="submit"
                    className="flex items-center space-x-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-700"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>Send Response</span>
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <div className="flex h-96 items-center justify-center rounded-xl border border-dashed border-gray-300 p-12 text-center text-sm text-gray-500 dark:border-gray-700">
              Select a ticket from the left to view details, triage with AI, and collaborate.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
