import React, { useState, useEffect } from 'react';
import {
  Mail,
  MessageSquare,
  Send,
  Sparkles,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  User,
  Building,
  Tag,
  ArrowRight,
  RefreshCw,
  AlertCircle,
  Phone,
  Paperclip,
} from 'lucide-react';

interface UnifiedInboxPageProps {
  onNavigate?: (path: string) => void;
}

export const UnifiedInboxPage: React.FC<UnifiedInboxPageProps> = ({ onNavigate }) => {
  const [conversations, setConversations] = useState<any[]>([]);
  const [activeConversation, setActiveConversation] = useState<any | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedChannel, setSelectedChannel] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [replyText, setReplyText] = useState<string>('');
  const [isInternalNote, setIsInternalNote] = useState<boolean>(false);
  const [sending, setSending] = useState<boolean>(false);
  const [aiGenerating, setAiGenerating] = useState<boolean>(false);

  useEffect(() => {
    fetchConversations();
  }, [selectedChannel, selectedStatus]);

  const fetchConversations = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const activeOrg = localStorage.getItem('activeOrganisationId') || '';

      let url = `/api/communication/inbox?limit=50`;
      if (selectedChannel !== 'all') url += `&channel=${selectedChannel}`;
      if (selectedStatus !== 'all') url += `&status=${selectedStatus}`;

      const res = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
          'X-Tenant-Id': activeOrg,
        },
      });

      if (res.ok) {
        const json = await res.json();
        const convList = json.data || [];
        setConversations(convList);
        if (convList.length > 0 && !activeConversation) {
          fetchConversationDetail(convList[0].id);
        }
      } else {
        // Fallback demo conversations for preview
        setDemoConversations();
      }
    } catch {
      setDemoConversations();
    } finally {
      setLoading(false);
    }
  };

  const setDemoConversations = () => {
    const demo = [
      {
        id: 'conv-1',
        primaryChannel: 'whatsapp',
        channelSessionId: '+2348012345678',
        status: 'waiting_team',
        unreadCount: 1,
        lastMessageAt: new Date().toISOString(),
        lastMessagePreview: 'Sounds great! Can you share pricing for your automation engine?',
        lastReplyClassification: 'requesting_quotation',
        lead: {
          id: 'lead-1',
          businessName: 'Apex Health Systems',
          industry: 'Healthcare',
          city: 'Lagos',
          countryCode: 'NG',
          leadScore: 88,
        },
        latestMessage: {
          direction: 'inbound',
          contentText: 'Sounds great! Can you share pricing for your automation engine?',
          sentAt: new Date().toISOString(),
        },
      },
      {
        id: 'conv-2',
        primaryChannel: 'email',
        channelSessionId: 'emmanuel.k@fintechcorp.co',
        status: 'open',
        unreadCount: 0,
        lastMessageAt: new Date(Date.now() - 3600000).toISOString(),
        lastMessagePreview: 'We would be open to a 15-minute call next Tuesday.',
        lastReplyClassification: 'requesting_meeting',
        lead: {
          id: 'lead-2',
          businessName: 'PayGlobal Africa',
          industry: 'Financial Services',
          city: 'Nairobi',
          countryCode: 'KE',
          leadScore: 92,
        },
        latestMessage: {
          direction: 'inbound',
          contentText: 'We would be open to a 15-minute call next Tuesday.',
          sentAt: new Date(Date.now() - 3600000).toISOString(),
        },
      },
    ];
    setConversations(demo);
    setActiveConversation({
      ...demo[0],
      messages: [
        {
          id: 'm-1',
          direction: 'outbound',
          channel: 'whatsapp',
          contentText: 'Hello Apex Health team, following up on how FlowReach AI streamlines hospital patient communications.',
          sentAt: new Date(Date.now() - 7200000).toISOString(),
          status: 'read',
        },
        {
          id: 'm-2',
          direction: 'inbound',
          channel: 'whatsapp',
          contentText: 'Sounds great! Can you share pricing for your automation engine?',
          sentAt: new Date().toISOString(),
          status: 'delivered',
          replyClassification: 'requesting_quotation',
          suggestedReply: 'Hi! Our automation engine plans start with a modular tier based on verified records. We can share a tailored proposal after a quick 10-minute diagnostic.',
        },
      ],
    });
  };

  const fetchConversationDetail = async (id: string) => {
    try {
      const token = localStorage.getItem('token');
      const activeOrg = localStorage.getItem('activeOrganisationId') || '';
      const res = await fetch(`/api/communication/inbox/${id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'X-Tenant-Id': activeOrg,
        },
      });
      if (res.ok) {
        const data = await res.json();
        setActiveConversation(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSendMessage = async () => {
    if (!replyText.trim() || !activeConversation) return;

    try {
      setSending(true);
      const token = localStorage.getItem('token');
      const activeOrg = localStorage.getItem('activeOrganisationId') || '';

      if (isInternalNote) {
        await fetch(`/api/communication/inbox/${activeConversation.id}/notes`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
            'X-Tenant-Id': activeOrg,
          },
          body: JSON.stringify({ noteText: replyText }),
        });
      } else {
        await fetch(`/api/communication/send`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
            'X-Tenant-Id': activeOrg,
          },
          body: JSON.stringify({
            conversationId: activeConversation.id,
            channel: activeConversation.primaryChannel,
            recipientAddress: activeConversation.channelSessionId,
            bodyText: replyText,
            leadId: activeConversation.leadId,
          }),
        });
      }

      setReplyText('');
      fetchConversationDetail(activeConversation.id);
    } catch (err) {
      console.error(err);
    } finally {
      setSending(false);
    }
  };

  const handleUseAiSuggestion = (suggestion: string) => {
    setReplyText(suggestion);
    setIsInternalNote(false);
  };

  const getChannelBadge = (ch: string) => {
    switch (ch) {
      case 'whatsapp':
        return <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">WhatsApp</span>;
      case 'telegram':
        return <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-sky-500/20 text-sky-400 border border-sky-500/30">Telegram</span>;
      default:
        return <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-500/20 text-blue-400 border border-blue-500/30">Email</span>;
    }
  };

  return (
    <div className="h-[calc(100vh-4rem)] flex flex-col bg-surface-950 text-slate-100">
      {/* Top Header */}
      <div className="px-6 py-4 border-b border-slate-800 bg-surface-900/50 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-brand-400" />
            Unified Multichannel Inbox
          </h1>
          <p className="text-xs text-slate-400">
            Real-time conversations across Email, Meta WhatsApp Business Cloud API & Telegram
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={fetchConversations}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 hover:bg-slate-800 text-xs text-slate-300 transition"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
        </div>
      </div>

      {/* Main 3-Column Layout */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Column: Conversation Directory */}
        <div className="w-80 border-r border-slate-800 flex flex-col bg-surface-900/30">
          {/* Filters */}
          <div className="p-3 border-b border-slate-800 space-y-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-2.5" />
              <input
                type="text"
                placeholder="Search conversations..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-brand-500"
              />
            </div>
            <div className="flex gap-1.5 text-[11px]">
              {['all', 'whatsapp', 'email', 'telegram'].map((ch) => (
                <button
                  key={ch}
                  onClick={() => setSelectedChannel(ch)}
                  className={`px-2.5 py-1 rounded capitalize font-medium transition ${
                    selectedChannel === ch
                      ? 'bg-brand-600 text-white'
                      : 'bg-slate-800/80 text-slate-400 hover:bg-slate-800'
                  }`}
                >
                  {ch}
                </button>
              ))}
            </div>
          </div>

          {/* Conversation List */}
          <div className="flex-1 overflow-y-auto divide-y divide-slate-800/60">
            {conversations.map((conv) => {
              const isSelected = activeConversation?.id === conv.id;
              return (
                <div
                  key={conv.id}
                  onClick={() => {
                    setActiveConversation(conv);
                    fetchConversationDetail(conv.id);
                  }}
                  className={`p-3.5 cursor-pointer transition flex flex-col gap-1.5 ${
                    isSelected
                      ? 'bg-brand-950/40 border-l-2 border-brand-500'
                      : 'hover:bg-slate-800/30'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-xs text-white truncate max-w-[170px]">
                      {conv.lead?.businessName || conv.channelSessionId}
                    </span>
                    {getChannelBadge(conv.primaryChannel)}
                  </div>
                  <p className="text-[11px] text-slate-400 line-clamp-2">
                    {conv.lastMessagePreview || 'No messages yet'}
                  </p>
                  <div className="flex items-center justify-between pt-1 text-[10px] text-slate-500">
                    <span>
                      {conv.lastReplyClassification ? (
                        <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono">
                          {conv.lastReplyClassification}
                        </span>
                      ) : (
                        'Active'
                      )}
                    </span>
                    <span>{new Date(conv.lastMessageAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Center Column: Active Conversation & Messages */}
        <div className="flex-1 flex flex-col bg-surface-950">
          {activeConversation ? (
            <>
              {/* Conversation Header */}
              <div className="px-6 py-3 border-b border-slate-800 bg-surface-900/40 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-white flex items-center gap-2">
                    {activeConversation.lead?.businessName || activeConversation.channelSessionId}
                    {getChannelBadge(activeConversation.primaryChannel)}
                  </h2>
                  <p className="text-[11px] text-slate-400 font-mono">
                    Participant: {activeConversation.channelSessionId}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs px-2.5 py-1 rounded-full bg-slate-800 text-slate-300 font-medium">
                    Status: {activeConversation.status}
                  </span>
                </div>
              </div>

              {/* Message History Feed */}
              <div className="flex-1 overflow-y-auto p-6 space-y-4">
                {(activeConversation.messages || []).map((msg: any) => {
                  const isOutbound = msg.direction === 'outbound';
                  const isNote = msg.direction === 'internal_note';

                  if (isNote) {
                    return (
                      <div key={msg.id} className="flex justify-center my-2">
                        <div className="max-w-md bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs rounded-lg px-4 py-2 font-mono flex items-center gap-2">
                          <Tag className="w-3.5 h-3.5" />
                          <span>Internal Note: {msg.contentText}</span>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isOutbound ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-lg rounded-2xl px-4 py-2.5 text-xs shadow-sm ${
                          isOutbound
                            ? 'bg-brand-600 text-white rounded-br-none'
                            : 'bg-slate-800/90 text-slate-100 rounded-bl-none border border-slate-700/50'
                        }`}
                      >
                        <p className="whitespace-pre-line leading-relaxed">{msg.contentText}</p>
                        <div
                          className={`flex items-center justify-end gap-1.5 mt-1.5 text-[9px] ${
                            isOutbound ? 'text-brand-200' : 'text-slate-400'
                          }`}
                        >
                          <span>{new Date(msg.sentAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                          {isOutbound && (
                            <span className="uppercase font-mono">{msg.status}</span>
                          )}
                        </div>
                      </div>

                      {/* AI Suggested Response Box for Inbound */}
                      {!isOutbound && msg.suggestedReply && (
                        <div className="mt-2 max-w-lg bg-brand-950/30 border border-brand-500/20 rounded-xl p-3">
                          <div className="flex items-center justify-between text-[11px] font-semibold text-brand-300 mb-1">
                            <span className="flex items-center gap-1.5">
                              <Sparkles className="w-3.5 h-3.5 text-brand-400" />
                              AI Outreach Agent Suggested Reply
                            </span>
                            <button
                              onClick={() => handleUseAiSuggestion(msg.suggestedReply)}
                              className="text-brand-400 hover:text-brand-300 underline font-medium"
                            >
                              Insert Draft
                            </button>
                          </div>
                          <p className="text-[11px] text-slate-300 italic">
                            "{msg.suggestedReply}"
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Message Composer */}
              <div className="p-4 border-t border-slate-800 bg-surface-900/60 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setIsInternalNote(false)}
                      className={`px-3 py-1 rounded text-xs font-medium transition ${
                        !isInternalNote
                          ? 'bg-brand-600 text-white'
                          : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                      }`}
                    >
                      Customer Message ({activeConversation.primaryChannel})
                    </button>
                    <button
                      onClick={() => setIsInternalNote(true)}
                      className={`px-3 py-1 rounded text-xs font-medium transition ${
                        isInternalNote
                          ? 'bg-amber-600 text-white'
                          : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                      }`}
                    >
                      Internal Note
                    </button>
                  </div>
                  <span className="text-[11px] text-slate-400">
                    Compliant Unsubscribe headers active
                  </span>
                </div>

                <div className="relative">
                  <textarea
                    rows={3}
                    placeholder={
                      isInternalNote
                        ? 'Type an internal team note...'
                        : `Write ${activeConversation.primaryChannel} message to prospect...`
                    }
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl p-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-brand-500"
                  />
                  <div className="flex items-center justify-between pt-2">
                    <div className="text-[11px] text-slate-500">
                      Press Send to route message through gateway
                    </div>
                    <button
                      onClick={handleSendMessage}
                      disabled={sending || !replyText.trim()}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white font-semibold text-xs transition"
                    >
                      <Send className="w-3.5 h-3.5" />
                      {sending ? 'Sending...' : isInternalNote ? 'Save Note' : 'Send'}
                    </button>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-slate-500">
              <MessageSquare className="w-10 h-10 mb-2 opacity-50" />
              <p className="text-sm">Select a conversation from the sidebar to view thread</p>
            </div>
          )}
        </div>

        {/* Right Column: Lead 360 Context Card */}
        {activeConversation?.lead && (
          <div className="w-72 border-l border-slate-800 p-5 bg-surface-900/30 overflow-y-auto space-y-5">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                Verified Prospect
              </div>
              <h3 className="text-base font-bold text-white">
                {activeConversation.lead.businessName}
              </h3>
              <p className="text-xs text-slate-400">{activeConversation.lead.industry}</p>
            </div>

            <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Viability Score:</span>
                <span className="font-bold text-brand-400">
                  {activeConversation.lead.leadScore}/100
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Location:</span>
                <span className="text-slate-200">
                  {activeConversation.lead.city}, {activeConversation.lead.countryCode}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Channel:</span>
                <span className="capitalize text-slate-200">
                  {activeConversation.primaryChannel}
                </span>
              </div>
            </div>

            {onNavigate && (
              <button
                onClick={() => onNavigate(`/crm/leads/${activeConversation.lead.id}`)}
                className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 font-medium transition"
              >
                View Full Lead Profile
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
