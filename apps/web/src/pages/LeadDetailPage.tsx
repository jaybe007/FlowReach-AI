import React, { useState, useEffect } from 'react';
import {
  Building2,
  Phone,
  Mail,
  Globe,
  MapPin,
  Calendar,
  Clock,
  Sparkles,
  User,
  Plus,
  Send,
  FileText,
  CheckCircle,
  AlertCircle,
  Copy,
  Check,
  ArrowLeft,
  DollarSign,
  ShieldAlert,
  FolderOpen,
} from 'lucide-react';
import { apiClient } from '../api/client';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';

interface LeadDetailPageProps {
  leadId: string;
  onNavigate: (path: string) => void;
}

export const LeadDetailPage: React.FC<LeadDetailPageProps> = ({
  leadId,
  onNavigate,
}) => {
  const [lead, setLead] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'timeline' | 'ai_assistant' | 'qualification' | 'tasks' | 'documents'>('timeline');
  const [loading, setLoading] = useState(true);

  // AI Assistant State
  const [aiSummary, setAiSummary] = useState<any>(null);
  const [aiRecommendations, setAiRecommendations] = useState<any>(null);
  const [aiTone, setAiTone] = useState<string>('professional');
  const [aiMessageType, setAiMessageType] = useState<string>('intro_email');
  const [aiDraft, setAiDraft] = useState<any>(null);
  const [drafting, setDrafting] = useState(false);
  const [copiedDraft, setCopiedDraft] = useState(false);

  // Timeline State
  const [timelineItems, setTimelineItems] = useState<any[]>([]);
  const [newNote, setNewNote] = useState('');
  const [noteType, setNoteType] = useState('call');
  const [loggingInteraction, setLoggingInteraction] = useState(false);

  // Tasks State
  const [tasks, setTasks] = useState<any[]>([]);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDueDate, setNewTaskDueDate] = useState('');
  const [newTaskType, setNewTaskType] = useState('follow_up');

  // Documents State
  const [documents, setDocuments] = useState<any[]>([]);

  useEffect(() => {
    fetchLeadData();
  }, [leadId]);

  const fetchLeadData = async () => {
    try {
      setLoading(true);
      const [leadRes, timelineRes, tasksRes, docsRes]: [any, any, any, any] = await Promise.all([
        apiClient.request(`/crm/leads/${leadId}`),
        apiClient.request(`/crm/leads/${leadId}/timeline`),
        apiClient.request(`/crm/tasks?leadId=${leadId}`),
        apiClient.request(`/crm/leads/${leadId}/documents`),
      ]);
      setLead(leadRes);
      setTimelineItems(timelineRes || []);
      setTasks(tasksRes || []);
      setDocuments(docsRes || []);
    } catch (err) {
      console.error('Failed to load lead details', err);
    } finally {
      setLoading(false);
    }
  };

  const handleStageChange = async (toStageId: string) => {
    try {
      await apiClient.request(`/crm/leads/${leadId}/stage`, {
        method: 'PATCH',
        body: JSON.stringify({ toStageId }),
      });
      fetchLeadData();
    } catch (err) {
      console.error('Failed to change stage', err);
    }
  };

  const handleLogInteraction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNote.trim()) return;
    try {
      setLoggingInteraction(true);
      await apiClient.request(`/crm/leads/${leadId}/timeline`, {
        method: 'POST',
        body: JSON.stringify({
          interactionType: noteType,
          summary: newNote.slice(0, 80),
          details: { fullNote: newNote },
        }),
      });
      setNewNote('');
      const updatedTimeline: any = await apiClient.request(`/crm/leads/${leadId}/timeline`);
      setTimelineItems(updatedTimeline);
    } catch (err) {
      console.error('Failed to log interaction', err);
    } finally {
      setLoggingInteraction(false);
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    try {
      await apiClient.request('/crm/tasks', {
        method: 'POST',
        body: JSON.stringify({
          leadId,
          title: newTaskTitle,
          taskType: newTaskType,
          dueDate: newTaskDueDate ? new Date(newTaskDueDate).toISOString() : undefined,
          priority: 'medium',
        }),
      });
      setNewTaskTitle('');
      setNewTaskDueDate('');
      const updatedTasks: any = await apiClient.request(`/crm/tasks?leadId=${leadId}`);
      setTasks(updatedTasks);
    } catch (err) {
      console.error('Failed to create task', err);
    }
  };

  const handleToggleTaskStatus = async (taskId: string, currentStatus: string) => {
    const newStatus = currentStatus === 'completed' ? 'pending' : 'completed';
    try {
      await apiClient.request(`/crm/tasks/${taskId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: newStatus }),
      });
      setTasks((prev) =>
        prev.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t)),
      );
    } catch (err) {
      console.error('Failed to toggle task', err);
    }
  };

  const generateAiDraft = async () => {
    try {
      setDrafting(true);
      const res: any = await apiClient.request('/crm/ai/draft-message', {
        method: 'POST',
        body: JSON.stringify({
          leadId,
          messageType: aiMessageType,
          tone: aiTone,
        }),
      });
      setAiDraft(res);
    } catch (err) {
      console.error('Failed to draft sales copy', err);
    } finally {
      setDrafting(false);
    }
  };

  const loadAiSummary = async () => {
    try {
      const [sumRes, recRes]: [any, any] = await Promise.all([
        apiClient.request(`/crm/ai/summarize/${leadId}`),
        apiClient.request(`/crm/ai/recommendations/${leadId}`),
      ]);
      setAiSummary(sumRes);
      setAiRecommendations(recRes);
    } catch (err) {
      console.error('Failed to load AI intelligence', err);
    }
  };

  const evaluateQualification = async () => {
    try {
      await apiClient.request(`/crm/scoring/qualify/${leadId}`, {
        method: 'POST',
        body: JSON.stringify({ notes: 'Standard qualification evaluation.' }),
      });
      fetchLeadData();
    } catch (err) {
      console.error('Failed to run qualification evaluation', err);
    }
  };

  if (loading || !lead) {
    return (
      <div className="py-24 text-center text-slate-400">
        <Sparkles className="w-8 h-8 text-brand-500 animate-spin mx-auto mb-3" />
        Loading complete lead intelligence record...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Back and Breadcrumbs */}
      <div className="flex items-center gap-3">
        <Button
          variant="outline"
          size="sm"
          onClick={() => onNavigate('/crm/leads')}
          className="flex items-center gap-1.5"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Leads
        </Button>
        <span className="text-xs text-slate-500">/</span>
        <span className="text-xs text-slate-400">{lead.businessName}</span>
      </div>

      {/* Top Header Card */}
      <div className="bg-surface-900/60 border border-slate-800 rounded-xl p-5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-black text-white tracking-tight">
                {lead.businessName}
              </h1>
              <span
                className={`text-xs font-black px-2.5 py-0.5 rounded border ${
                  lead.leadScore >= 75
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                    : lead.leadScore >= 50
                    ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                    : 'bg-slate-800 text-slate-400 border-slate-700'
                }`}
              >
                AI Score: {lead.leadScore}/100 ({lead.scoreClassification.toUpperCase()})
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1 flex items-center gap-2">
              <span>{lead.industry || 'Commercial Enterprise'}</span>
              <span>&bull;</span>
              <span>{lead.city ? `${lead.city}, ${lead.countryCode}` : lead.countryCode}</span>
              <span>&bull;</span>
              <span className="capitalize">Source: {lead.source}</span>
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider block">
                Estimated Deal Value
              </span>
              <span className="text-xl font-black text-emerald-400">
                ${lead.estimatedValue.toLocaleString()} {lead.currency}
              </span>
            </div>

            <Button
              size="sm"
              onClick={() => {
                setActiveTab('ai_assistant');
                loadAiSummary();
              }}
              className="flex items-center gap-1.5 bg-gradient-to-r from-brand-600 to-purple-600 hover:from-brand-500 hover:to-purple-500"
            >
              <Sparkles className="w-3.5 h-3.5" />
              AI Assistant
            </Button>
          </div>
        </div>
      </div>

      {/* 2-Column Split View */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Company & Multi-Contact Details (1 Col) */}
        <div className="space-y-6">
          {/* Core Info */}
          <div className="bg-surface-900/40 border border-slate-800 rounded-xl p-4 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Lead Overview
            </h3>

            <div className="space-y-2.5 text-xs">
              {lead.businessPhone && (
                <div className="flex items-center gap-2 text-slate-300">
                  <Phone className="w-4 h-4 text-slate-500" />
                  <a href={`tel:${lead.businessPhone}`} className="hover:text-brand-400">
                    {lead.businessPhone}
                  </a>
                </div>
              )}

              {lead.businessEmail && (
                <div className="flex items-center gap-2 text-slate-300">
                  <Mail className="w-4 h-4 text-slate-500" />
                  <a href={`mailto:${lead.businessEmail}`} className="hover:text-brand-400">
                    {lead.businessEmail}
                  </a>
                </div>
              )}

              {lead.website && (
                <div className="flex items-center gap-2 text-slate-300">
                  <Globe className="w-4 h-4 text-slate-500" />
                  <a
                    href={lead.website.startsWith('http') ? lead.website : `https://${lead.website}`}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-brand-400 truncate max-w-[200px]"
                  >
                    {lead.website}
                  </a>
                </div>
              )}

              {lead.physicalAddress && (
                <div className="flex items-start gap-2 text-slate-300">
                  <MapPin className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                  <span>{lead.physicalAddress}</span>
                </div>
              )}
            </div>
          </div>

          {/* Contacts List */}
          <div className="bg-surface-900/40 border border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Contacts ({lead.contacts?.length || 0})
              </h3>
            </div>

            {lead.contacts && lead.contacts.length > 0 ? (
              <div className="space-y-2">
                {lead.contacts.map((c: any) => (
                  <div key={c.id} className="p-2.5 bg-surface-950 rounded-lg border border-slate-800/80 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-white">
                        {c.firstName} {c.lastName}
                      </span>
                      {c.isPrimary && (
                        <span className="text-[9px] bg-brand-500/20 text-brand-400 px-1.5 py-0.2 rounded font-semibold">
                          Primary
                        </span>
                      )}
                    </div>
                    {c.jobTitle && <p className="text-[11px] text-slate-400 mt-0.5">{c.jobTitle}</p>}
                    {c.email && <p className="text-[11px] text-slate-500 mt-0.5">{c.email}</p>}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500 italic">No individual contacts linked yet.</p>
            )}
          </div>

          {/* AI Scoring Breakdown Summary */}
          {lead.scoreReasoning && (
            <div className="bg-surface-900/40 border border-slate-800 rounded-xl p-4 space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-brand-400" />
                Scoring Intelligence
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">{lead.scoreReasoning}</p>
            </div>
          )}
        </div>

        {/* Right Column: Dynamic Tabs & Workspaces (2 Cols) */}
        <div className="lg:col-span-2 space-y-4">
          {/* Tabs Header */}
          <div className="flex border-b border-slate-800 gap-2">
            {[
              { id: 'timeline', label: 'Activity Timeline' },
              { id: 'ai_assistant', label: 'AI Sales Assistant' },
              { id: 'qualification', label: 'Qualification' },
              { id: 'tasks', label: 'Tasks & Follow-ups' },
              { id: 'documents', label: 'Documents' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id as any);
                  if (tab.id === 'ai_assistant' && !aiSummary) loadAiSummary();
                }}
                className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-all ${
                  activeTab === tab.id
                    ? 'border-brand-500 text-brand-400'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* TAB 1: Activity Timeline */}
          {activeTab === 'timeline' && (
            <div className="space-y-4">
              {/* Interaction Logger */}
              <form onSubmit={handleLogInteraction} className="bg-surface-900/50 border border-slate-800 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">Log Sales Interaction</span>
                  <div className="flex gap-1">
                    {['call', 'email', 'meeting', 'note'].map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setNoteType(t)}
                        className={`text-[10px] px-2 py-1 rounded capitalize font-medium ${
                          noteType === t
                            ? 'bg-brand-600 text-white'
                            : 'bg-surface-950 text-slate-400 hover:text-white'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>

                <textarea
                  rows={2}
                  placeholder={`Record summary of ${noteType}...`}
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  className="w-full bg-surface-950 border border-slate-800 rounded-lg p-2.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-brand-500"
                />

                <div className="flex justify-end">
                  <Button type="submit" size="sm" disabled={loggingInteraction || !newNote.trim()}>
                    Log {noteType}
                  </Button>
                </div>
              </form>

              {/* Timeline Feed */}
              <div className="space-y-3">
                {timelineItems.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-8">
                    No recorded interactions yet.
                  </p>
                ) : (
                  timelineItems.map((item) => (
                    <div
                      key={item.id}
                      className="p-3.5 bg-surface-900/30 border border-slate-800/80 rounded-xl space-y-1.5"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-brand-400 capitalize">
                          {item.interactionType}
                        </span>
                        <span className="text-[10px] text-slate-500">
                          {new Date(item.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <p className="text-xs text-slate-200">{item.summary}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB 2: AI Sales Assistant */}
          {activeTab === 'ai_assistant' && (
            <div className="space-y-6">
              {/* Executive Summary Card */}
              {aiSummary && (
                <div className="bg-surface-900/60 border border-brand-500/30 rounded-xl p-4 space-y-3">
                  <h4 className="text-xs font-bold text-brand-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-brand-400" />
                    AI Executive Lead Briefing
                  </h4>
                  <p className="text-xs text-slate-200 leading-relaxed">
                    {aiSummary.executiveSummary}
                  </p>

                  {aiSummary.keyStrengths && (
                    <div className="space-y-1 pt-2 border-t border-slate-800">
                      <span className="text-[10px] text-slate-400 uppercase font-semibold">Key Strengths</span>
                      <ul className="text-xs text-slate-300 list-disc list-inside space-y-0.5">
                        {aiSummary.keyStrengths.map((str: string, i: number) => (
                          <li key={i}>{str}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {/* Sales Copy Drafter */}
              <div className="bg-surface-900/40 border border-slate-800 rounded-xl p-4 space-y-3">
                <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                  Generate Personalized Sales Pitch Draft
                </h4>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] text-slate-400 uppercase font-semibold block mb-1">
                      Message Type
                    </label>
                    <select
                      value={aiMessageType}
                      onChange={(e) => setAiMessageType(e.target.value)}
                      className="w-full bg-surface-950 border border-slate-800 text-xs text-slate-200 rounded-lg p-2"
                    >
                      <option value="intro_email">Cold Introductory Email</option>
                      <option value="follow_up_email">Follow-up Message</option>
                      <option value="proposal_cover">Proposal Cover Note</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[10px] text-slate-400 uppercase font-semibold block mb-1">
                      Communication Tone
                    </label>
                    <select
                      value={aiTone}
                      onChange={(e) => setAiTone(e.target.value)}
                      className="w-full bg-surface-950 border border-slate-800 text-xs text-slate-200 rounded-lg p-2"
                    >
                      <option value="professional">Professional</option>
                      <option value="formal">Formal</option>
                      <option value="friendly">Friendly</option>
                      <option value="concise">Concise</option>
                      <option value="persuasive">Persuasive</option>
                    </select>
                  </div>
                </div>

                <Button
                  onClick={generateAiDraft}
                  disabled={drafting}
                  className="w-full flex items-center justify-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {drafting ? 'Generating AI Copy...' : 'Generate Sales Draft'}
                </Button>

                {aiDraft && (
                  <div className="p-3 bg-surface-950 rounded-lg border border-slate-800 space-y-2 mt-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] text-slate-400 font-bold uppercase">
                        Subject: {aiDraft.subject}
                      </span>
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(`${aiDraft.subject}\n\n${aiDraft.bodyText}`);
                          setCopiedDraft(true);
                          setTimeout(() => setCopiedDraft(false), 2000);
                        }}
                        className="text-[10px] text-brand-400 hover:text-brand-300 flex items-center gap-1"
                      >
                        {copiedDraft ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        {copiedDraft ? 'Copied' : 'Copy Text'}
                      </button>
                    </div>
                    <pre className="text-xs text-slate-300 whitespace-pre-wrap font-sans bg-surface-900/60 p-2.5 rounded">
                      {aiDraft.bodyText}
                    </pre>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: Qualification */}
          {activeTab === 'qualification' && (
            <div className="space-y-4">
              <div className="bg-surface-900/40 border border-slate-800 rounded-xl p-4 flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                    BANT Lead Qualification Evaluation
                  </h4>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Evaluate Budget, Authority, Need, and Timeline using AI heuristic scoring.
                  </p>
                </div>
                <Button size="sm" onClick={evaluateQualification}>
                  Run Assessment
                </Button>
              </div>

              {lead.assessments && lead.assessments.length > 0 ? (
                <div className="space-y-3">
                  {lead.assessments.map((ass: any) => (
                    <div key={ass.id} className="p-4 bg-surface-900/40 border border-slate-800 rounded-xl space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-emerald-400">
                          Qualification Score: {ass.score}/100
                        </span>
                        <span className="text-[10px] text-slate-500">
                          {new Date(ass.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300">{ass.reasoning}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500 text-center py-8">
                  No qualification assessments completed yet. Click "Run Assessment" above.
                </p>
              )}
            </div>
          )}

          {/* TAB 4: Tasks & Follow-ups */}
          {activeTab === 'tasks' && (
            <div className="space-y-4">
              <form onSubmit={handleCreateTask} className="bg-surface-900/40 border border-slate-800 rounded-xl p-4 space-y-3">
                <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                  Create Follow-Up Action
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    placeholder="Task title..."
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    className="sm:col-span-2 bg-surface-950 border border-slate-800 text-xs text-slate-200 rounded-lg p-2"
                  />
                  <input
                    type="date"
                    value={newTaskDueDate}
                    onChange={(e) => setNewTaskDueDate(e.target.value)}
                    className="bg-surface-950 border border-slate-800 text-xs text-slate-200 rounded-lg p-2"
                  />
                </div>
                <div className="flex justify-end">
                  <Button type="submit" size="sm" disabled={!newTaskTitle.trim()}>
                    Add Task
                  </Button>
                </div>
              </form>

              <div className="space-y-2">
                {tasks.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-8">
                    No scheduled tasks for this lead.
                  </p>
                ) : (
                  tasks.map((task) => (
                    <div
                      key={task.id}
                      className="p-3 bg-surface-900/40 border border-slate-800 rounded-lg flex items-center justify-between"
                    >
                      <div className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          checked={task.status === 'completed'}
                          onChange={() => handleToggleTaskStatus(task.id, task.status)}
                          className="rounded border-slate-700 bg-surface-950 text-brand-600 focus:ring-0"
                        />
                        <div>
                          <p
                            className={`text-xs font-medium ${
                              task.status === 'completed'
                                ? 'line-through text-slate-500'
                                : 'text-slate-200'
                            }`}
                          >
                            {task.title}
                          </p>
                          {task.dueDate && (
                            <p className="text-[10px] text-slate-500 mt-0.5">
                              Due: {new Date(task.dueDate).toLocaleDateString()}
                            </p>
                          )}
                        </div>
                      </div>
                      <span className="text-[10px] bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded capitalize">
                        {task.taskType}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB 5: Documents */}
          {activeTab === 'documents' && (
            <div className="space-y-4">
              <div className="bg-surface-900/40 border border-slate-800 rounded-xl p-4 flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                    Sales Documents Repository
                  </h4>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Proposals, quotations, contract drafts, and implementation roadmaps.
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                {documents.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-8">
                    No documents attached to this lead yet.
                  </p>
                ) : (
                  documents.map((doc) => (
                    <div
                      key={doc.id}
                      className="p-3 bg-surface-900/40 border border-slate-800 rounded-lg flex items-center justify-between"
                    >
                      <div className="flex items-center gap-3">
                        <FileText className="w-5 h-5 text-brand-400" />
                        <div>
                          <p className="text-xs font-medium text-white">{doc.fileName}</p>
                          <p className="text-[10px] text-slate-500">
                            {(doc.fileSize / 1024).toFixed(1)} KB &bull; {doc.documentType}
                          </p>
                        </div>
                      </div>
                      <a
                        href={doc.fileUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs text-brand-400 hover:text-brand-300"
                      >
                        Download &rarr;
                      </a>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
