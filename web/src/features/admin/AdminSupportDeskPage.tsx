import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  Headphones,
  Search,
  RefreshCw,
  Send,
  Lock,
  MessageSquare,
  CheckCircle2,
  AlertOctagon,
  Globe,
  Bell,
  UserCheck,
  Sparkles,
  Activity,
  ExternalLink,
  Clock,
} from 'lucide-react';
import {
  getSupportTickets,
  getSupportTicketMessages,
  addSupportTicketMessage,
  updateSupportTicket,
  getAdminCustomers,
  getSystemErrorLogs,
  sendReconnectAlert,
  resolveSystemError,
} from '../../lib/adminStore';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/NotificationContext';
import { emitAdminStatsRefresh } from './AdminLayout';
import type {
  AdminCustomerSummary,
  SupportTicket,
  SupportTicketCategory,
  SupportTicketMessage,
  SupportTicketPriority,
  SupportTicketStatus,
  SystemErrorLog,
} from '../../types';

const SUPPORT_AGENTS = [
  { id: '', name: 'Unassigned' },
  { id: 'agent_01', name: 'Priya Nair (Support)' },
  { id: 'agent_02', name: 'Arjun Mehta (Tier-2 Ops)' },
  { id: 'agent_03', name: 'Sara Khan (Billing & Growth)' },
];

const CANNED_REPLIES = [
  {
    label: 'Meta Token Reconnect',
    text: 'We checked your account diagnostics and noticed your Instagram/Facebook OAuth token expired. Please open Social Auto-Post → Click "Reconnect Meta Account" and we will immediately retry today’s post for you.',
  },
  {
    label: 'Google Sync Triggered',
    text: 'We have verified your Google Business Profile connection and manually triggered a fresh review & search-keyword sync. Your latest Google Maps data should now appear in your dashboard.',
  },
  {
    label: 'Schedule Updated',
    text: 'You can adjust your preferred Daily Auto-Post slot anytime under Social Auto-Post → Schedule Settings. We have confirmed your automation scheduler is healthy and active.',
  },
  {
    label: 'Resolved Confirmation',
    text: 'This issue has been fixed and verified on our end. Please reply here anytime if you need anything else!',
  },
];

function priorityClasses(p: SupportTicketPriority): string {
  switch (p) {
    case 'URGENT':
      return 'bg-rose-500/20 text-rose-300 border-rose-500/40';
    case 'HIGH':
      return 'bg-amber-500/20 text-amber-300 border-amber-500/40';
    case 'MEDIUM':
      return 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40';
    default:
      return 'bg-slate-800 text-slate-300 border-slate-700';
  }
}

function ticketStatusClasses(s: SupportTicketStatus): string {
  switch (s) {
    case 'OPEN':
      return 'bg-rose-500/15 text-rose-300 border-rose-500/30';
    case 'IN_PROGRESS':
      return 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30';
    case 'WAITING_ON_CUSTOMER':
      return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
    case 'RESOLVED':
      return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
    default:
      return 'bg-slate-800 text-slate-400 border-slate-700';
  }
}

function connStatusPill(status?: string): string {
  if (status === 'CONNECTED') return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
  if (status === 'EXPIRED' || status === 'REVOKED' || status === 'NEEDS_ATTENTION') {
    return 'bg-rose-500/15 text-rose-300 border-rose-500/30';
  }
  return 'bg-slate-800 text-slate-400 border-slate-700';
}

export const AdminSupportDeskPage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [customers, setCustomers] = useState<AdminCustomerSummary[]>([]);
  const [allErrors, setAllErrors] = useState<SystemErrorLog[]>([]);
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(
    searchParams.get('ticket')
  );
  const [messages, setMessages] = useState<SupportTicketMessage[]>([]);

  const [loading, setLoading] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);

  // Queue Filters
  const [statusFilter, setStatusFilter] = useState<'ALL' | SupportTicketStatus>('ALL');
  const [priorityFilter, setPriorityFilter] = useState<'ALL' | SupportTicketPriority>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | SupportTicketCategory>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Composer State
  const [replyText, setReplyText] = useState('');
  const [isInternalNote, setIsInternalNote] = useState(false);
  const [sending, setSending] = useState(false);
  const [updatingMeta, setUpdatingMeta] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [tktList, custList, errList] = await Promise.all([
        getSupportTickets(),
        getAdminCustomers(),
        getSystemErrorLogs(),
      ]);
      setTickets(tktList);
      setCustomers(custList);
      setAllErrors(errList);

      const paramTicket = searchParams.get('ticket');
      setSelectedTicketId(prev => {
        if (paramTicket && tktList.some(t => t.id === paramTicket)) return paramTicket;
        if (prev && tktList.some(t => t.id === prev)) return prev;
        return tktList[0]?.id || null;
      });
    } catch (err: any) {
      showToast(err?.message || 'Failed to load support desk data', 'error');
    } finally {
      setLoading(false);
    }
  }, [searchParams, showToast]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const loadMessages = useCallback(async (ticketId: string) => {
    setLoadingMessages(true);
    try {
      const list = await getSupportTicketMessages(ticketId, true);
      setMessages(list);
    } catch {
      setMessages([]);
    } finally {
      setLoadingMessages(false);
    }
  }, []);

  useEffect(() => {
    if (selectedTicketId) {
      void loadMessages(selectedTicketId);
    } else {
      setMessages([]);
    }
  }, [selectedTicketId, loadMessages]);

  const filteredTickets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tickets.filter(t => {
      if (statusFilter !== 'ALL' && t.status !== statusFilter) return false;
      if (priorityFilter !== 'ALL' && t.priority !== priorityFilter) return false;
      if (categoryFilter !== 'ALL' && t.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        t.subject.toLowerCase().includes(q) ||
        (t.businessName || '').toLowerCase().includes(q) ||
        (t.ownerName || '').toLowerCase().includes(q) ||
        (t.ownerEmail || '').toLowerCase().includes(q) ||
        t.id.toLowerCase().includes(q)
      );
    });
  }, [tickets, statusFilter, priorityFilter, categoryFilter, searchQuery]);

  const selectedTicket = useMemo(
    () => tickets.find(t => t.id === selectedTicketId) || null,
    [tickets, selectedTicketId]
  );

  const selectedCustomer = useMemo(() => {
    if (!selectedTicket) return null;
    return customers.find(c => c.businessId === selectedTicket.businessId) || null;
  }, [customers, selectedTicket]);

  const customerErrors = useMemo(() => {
    if (!selectedTicket) return [];
    return allErrors.filter(e => e.businessId === selectedTicket.businessId);
  }, [allErrors, selectedTicket]);

  const selectTicket = (id: string) => {
    setSelectedTicketId(id);
    setSearchParams({ ticket: id }, { replace: true });
  };

  const handleUpdateTicket = async (
    updates: Partial<Pick<SupportTicket, 'status' | 'priority' | 'assignedAgentId' | 'assignedAgentName'>>
  ) => {
    if (!selectedTicket) return;
    setUpdatingMeta(true);
    try {
      const updated = await updateSupportTicket(selectedTicket.id, updates);
      setTickets(prev => prev.map(t => (t.id === updated.id ? updated : t)));
      emitAdminStatsRefresh();
      showToast('Ticket updated.', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Failed to update ticket', 'error');
    } finally {
      setUpdatingMeta(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !replyText.trim()) return;
    setSending(true);
    try {
      const sent = await addSupportTicketMessage({
        ticketId: selectedTicket.id,
        senderId: user?.id || 'admin_agent',
        senderName: user?.fullName || user?.email || 'Support Team',
        senderRole: user?.role || 'SUPPORT_AGENT',
        message: replyText.trim(),
        isInternalNote,
      });
      setMessages(prev => [...prev, sent]);
      setReplyText('');

      if (!isInternalNote && selectedTicket.status === 'OPEN') {
        const updated = await updateSupportTicket(selectedTicket.id, { status: 'IN_PROGRESS' });
        setTickets(prev => prev.map(t => (t.id === updated.id ? updated : t)));
        emitAdminStatsRefresh();
      }
      showToast(
        isInternalNote ? 'Internal team note added.' : 'Reply sent to customer.',
        isInternalNote ? 'warning' : 'success'
      );
    } catch (err: any) {
      showToast(err?.message || 'Failed to send message', 'error');
    } finally {
      setSending(false);
    }
  };

  const handleDiagReconnect = async (platform: 'GOOGLE' | 'INSTAGRAM' | 'FACEBOOK') => {
    if (!selectedTicket) return;
    const res = await sendReconnectAlert(selectedTicket.businessId, platform);
    showToast(res.message, 'info');
  };

  const handleResolveLinkedError = async (errId: string) => {
    try {
      await resolveSystemError(
        errId,
        user?.fullName || user?.email || 'Support Agent',
        `Resolved via Support Ticket ${selectedTicket?.id || ''}`
      );
      showToast('Error log marked resolved.', 'success');
      emitAdminStatsRefresh();
      const refreshed = await getSystemErrorLogs();
      setAllErrors(refreshed);
    } catch (err: any) {
      showToast(err?.message || 'Failed to resolve error', 'error');
    }
  };

  const agentOptions = useMemo(() => {
    if (!user) return SUPPORT_AGENTS;
    if (SUPPORT_AGENTS.some(a => a.id === user.id)) return SUPPORT_AGENTS;
    return [
      ...SUPPORT_AGENTS,
      { id: user.id, name: `${user.fullName || user.email} (Me)` },
    ];
  }, [user]);

  return (
    <div className="space-y-4">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
            Company Support Team Helpdesk
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            Live multi-tenant ticket queue with internal team notes and real-time customer integration diagnostics.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadAll()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 transition self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-indigo-400 ${loading ? 'animate-spin' : ''}`} />
          <span>Sync Queue</span>
        </button>
      </div>

      {/* 3-Pane Split Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* LEFT PANE: Ticket Queue */}
        <div className="xl:col-span-3 bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden flex flex-col max-h-[78vh]">
          <div className="p-3.5 border-b border-slate-800 space-y-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search tickets..."
                className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              <select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value as 'ALL' | SupportTicketStatus)}
                className="bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-[11px] font-semibold text-slate-300 focus:outline-none"
              >
                <option value="ALL">Status</option>
                <option value="OPEN">OPEN</option>
                <option value="IN_PROGRESS">IN_PROGRESS</option>
                <option value="WAITING_ON_CUSTOMER">WAITING</option>
                <option value="RESOLVED">RESOLVED</option>
                <option value="CLOSED">CLOSED</option>
              </select>

              <select
                value={priorityFilter}
                onChange={e => setPriorityFilter(e.target.value as 'ALL' | SupportTicketPriority)}
                className="bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-[11px] font-semibold text-slate-300 focus:outline-none"
              >
                <option value="ALL">Priority</option>
                <option value="URGENT">URGENT</option>
                <option value="HIGH">HIGH</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="LOW">LOW</option>
              </select>

              <select
                value={categoryFilter}
                onChange={e => setCategoryFilter(e.target.value as 'ALL' | SupportTicketCategory)}
                className="bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-[11px] font-semibold text-slate-300 focus:outline-none"
              >
                <option value="ALL">Category</option>
                <option value="SOCIAL_AUTOPOST">Social</option>
                <option value="GOOGLE_MAPS">Google</option>
                <option value="BILLING">Billing</option>
                <option value="QR_STANDEE">QR</option>
                <option value="MOBILE_APP">Mobile</option>
                <option value="BUG_REPORT">Bug</option>
                <option value="OTHER">Other</option>
              </select>
            </div>
          </div>

          <div className="overflow-y-auto divide-y divide-slate-800/80 flex-1">
            {filteredTickets.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                No tickets match these filters.
              </div>
            ) : (
              filteredTickets.map(tkt => {
                const active = tkt.id === selectedTicketId;
                return (
                  <button
                    key={tkt.id}
                    type="button"
                    onClick={() => selectTicket(tkt.id)}
                    className={`w-full text-left p-3.5 transition space-y-1.5 ${
                      active
                        ? 'bg-indigo-600/15 border-l-2 border-l-indigo-500'
                        : 'hover:bg-slate-800/50 border-l-2 border-l-transparent'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span
                        className={`px-1.5 py-0.5 rounded border text-[9px] font-bold uppercase ${priorityClasses(
                          tkt.priority
                        )}`}
                      >
                        {tkt.priority}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded border text-[9px] font-bold ${ticketStatusClasses(
                          tkt.status
                        )}`}
                      >
                        {tkt.status.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <div className="text-xs font-bold text-slate-100 line-clamp-2 leading-snug">
                      {tkt.subject}
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span className="truncate max-w-[140px]">
                        {tkt.businessName || tkt.ownerName || 'Customer'}
                      </span>
                      <span className="text-[10px] text-slate-500 shrink-0">
                        {tkt.category.replace('_', ' ')}
                      </span>
                    </div>
                    {tkt.errorLogId && (
                      <div className="inline-flex items-center gap-1 text-[10px] font-semibold text-rose-400">
                        <AlertOctagon className="w-3 h-3" />
                        <span>Linked Error Attached</span>
                      </div>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* CENTER PANE: Live Conversation Thread & Controls */}
        <div className="xl:col-span-6 bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden flex flex-col min-h-[560px] max-h-[78vh]">
          {!selectedTicket ? (
            <div className="flex-1 flex flex-col items-center justify-center p-10 text-center">
              <Headphones className="w-10 h-10 text-slate-600 mb-3" />
              <p className="text-sm font-bold text-slate-300">Select a ticket from the queue</p>
              <p className="text-xs text-slate-500 mt-1">
                Inspect live customer diagnostics and respond directly from this console.
              </p>
            </div>
          ) : (
            <>
              {/* Ticket Control Header */}
              <div className="p-4 border-b border-slate-800 bg-slate-950/60 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] text-indigo-400 font-bold">
                        #{selectedTicket.id}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px] font-semibold">
                        {selectedTicket.category.replace('_', ' ')}
                      </span>
                    </div>
                    <h3 className="text-sm sm:text-base font-bold text-white mt-1 leading-snug">
                      {selectedTicket.subject}
                    </h3>
                  </div>

                  {selectedTicket.status !== 'RESOLVED' && (
                    <button
                      type="button"
                      disabled={updatingMeta}
                      onClick={() => void handleUpdateTicket({ status: 'RESOLVED' })}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-500/40 text-emerald-300 text-xs font-bold transition shrink-0"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Resolve</span>
                    </button>
                  )}
                </div>

                {/* Status / Priority / Agent Assignment Controls */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                      Status
                    </label>
                    <select
                      value={selectedTicket.status}
                      disabled={updatingMeta}
                      onChange={e =>
                        void handleUpdateTicket({ status: e.target.value as SupportTicketStatus })
                      }
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-200 focus:outline-none focus:border-indigo-500"
                    >
                      <option value="OPEN">OPEN</option>
                      <option value="IN_PROGRESS">IN_PROGRESS</option>
                      <option value="WAITING_ON_CUSTOMER">WAITING_ON_CUSTOMER</option>
                      <option value="RESOLVED">RESOLVED</option>
                      <option value="CLOSED">CLOSED</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                      Priority
                    </label>
                    <select
                      value={selectedTicket.priority}
                      disabled={updatingMeta}
                      onChange={e =>
                        void handleUpdateTicket({ priority: e.target.value as SupportTicketPriority })
                      }
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-200 focus:outline-none focus:border-indigo-500"
                    >
                      <option value="LOW">LOW</option>
                      <option value="MEDIUM">MEDIUM</option>
                      <option value="HIGH">HIGH</option>
                      <option value="URGENT">URGENT</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                      Assigned Agent
                    </label>
                    <select
                      value={selectedTicket.assignedAgentId || ''}
                      disabled={updatingMeta}
                      onChange={e => {
                        const chosen = agentOptions.find(a => a.id === e.target.value);
                        void handleUpdateTicket({
                          assignedAgentId: chosen?.id || undefined,
                          assignedAgentName: chosen?.id ? chosen.name : undefined,
                        });
                      }}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-200 focus:outline-none focus:border-indigo-500"
                    >
                      {agentOptions.map(agent => (
                        <option key={agent.id || 'unassigned'} value={agent.id}>
                          {agent.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Conversation Thread */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-950/35">
                {loadingMessages ? (
                  <p className="text-xs text-slate-500 text-center py-6">Loading conversation...</p>
                ) : messages.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-6">No messages yet.</p>
                ) : (
                  messages.map(msg => {
                    const isCustomer = msg.senderRole === 'CUSTOMER';
                    if (msg.isInternalNote) {
                      return (
                        <div
                          key={msg.id}
                          className="rounded-xl bg-amber-400/10 border border-amber-400/40 p-3.5 space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="inline-flex items-center gap-1.5 font-bold text-amber-300">
                              <Lock className="w-3 h-3" />
                              INTERNAL TEAM NOTE • {msg.senderName || 'Company Staff'}
                            </span>
                            <span className="text-amber-300/60 flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {new Date(msg.createdAt).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>
                          <p className="text-xs text-amber-100 leading-relaxed whitespace-pre-wrap">
                            {msg.message}
                          </p>
                        </div>
                      );
                    }

                    return (
                      <div
                        key={msg.id}
                        className={`flex ${isCustomer ? 'justify-start' : 'justify-end'}`}
                      >
                        <div
                          className={`max-w-[85%] rounded-2xl p-3.5 space-y-1.5 border ${
                            isCustomer
                              ? 'bg-slate-900 border-slate-800 text-slate-200 rounded-tl-sm'
                              : 'bg-indigo-600/20 border-indigo-500/40 text-indigo-50 rounded-tr-sm'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-3 text-[10px]">
                            <span
                              className={`font-bold ${
                                isCustomer ? 'text-slate-300' : 'text-indigo-300'
                              }`}
                            >
                              {msg.senderName || (isCustomer ? 'Customer' : 'Support Team')}
                            </span>
                            <span className="text-slate-500">
                              {new Date(msg.createdAt).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>
                          <p className="text-xs leading-relaxed whitespace-pre-wrap">
                            {msg.message}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Reply & Internal Team Notes Composer */}
              <form
                onSubmit={e => void handleSendMessage(e)}
                className={`p-3.5 border-t transition ${
                  isInternalNote
                    ? 'bg-amber-500/10 border-amber-500/40'
                    : 'bg-slate-900 border-slate-800'
                }`}
              >
                {/* Mode Toggle + Quick Templates */}
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                  <div className="inline-flex rounded-lg bg-slate-950 p-0.5 border border-slate-800">
                    <button
                      type="button"
                      onClick={() => setIsInternalNote(false)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold transition ${
                        !isInternalNote
                          ? 'bg-indigo-600 text-white'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <MessageSquare className="w-3 h-3" />
                      <span>Public Reply</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsInternalNote(true)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold transition ${
                        isInternalNote
                          ? 'bg-amber-500 text-slate-950'
                          : 'text-amber-300/80 hover:text-amber-200'
                      }`}
                    >
                      <Lock className="w-3 h-3" />
                      <span>Internal Note</span>
                    </button>
                  </div>

                  {!isInternalNote && (
                    <div className="flex items-center gap-1 overflow-x-auto max-w-full">
                      <Sparkles className="w-3 h-3 text-indigo-400 shrink-0" />
                      {CANNED_REPLIES.map(tpl => (
                        <button
                          key={tpl.label}
                          type="button"
                          onClick={() => setReplyText(tpl.text)}
                          className="px-2 py-0.5 rounded-md bg-slate-800 hover:bg-slate-700 text-[10px] font-semibold text-slate-300 shrink-0 transition"
                        >
                          {tpl.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex gap-2">
                  <textarea
                    rows={2}
                    value={replyText}
                    onChange={e => setReplyText(e.target.value)}
                    placeholder={
                      isInternalNote
                        ? 'Write an internal note visible ONLY to company staff...'
                        : 'Type your reply to the business owner...'
                    }
                    className={`flex-1 rounded-xl px-3 py-2 text-xs focus:outline-none resize-none border ${
                      isInternalNote
                        ? 'bg-slate-950/90 border-amber-500/50 text-amber-100 placeholder:text-amber-300/40'
                        : 'bg-slate-950 border-slate-700 focus:border-indigo-500 text-slate-100 placeholder:text-slate-500'
                    }`}
                  />
                  <button
                    type="submit"
                    disabled={sending || !replyText.trim()}
                    className={`px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition shrink-0 disabled:opacity-40 ${
                      isInternalNote
                        ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                        : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                    }`}
                  >
                    {isInternalNote ? <Lock className="w-3.5 h-3.5" /> : <Send className="w-3.5 h-3.5" />}
                    <span>{sending ? '...' : isInternalNote ? 'Save Note' : 'Send'}</span>
                  </button>
                </div>
              </form>
            </>
          )}
        </div>

        {/* RIGHT PANE: Customer Live Diagnostics */}
        <div className="xl:col-span-3 bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden flex flex-col max-h-[78vh]">
          <div className="px-4 py-3.5 border-b border-slate-800 bg-slate-950/60 flex items-center gap-2">
            <Activity className="w-4 h-4 text-emerald-400" />
            <div>
              <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                Customer Live Diagnostics
              </h4>
              <p className="text-[10px] text-slate-400">Auto-attached integration &amp; error health</p>
            </div>
          </div>

          <div className="p-4 overflow-y-auto space-y-4 text-xs">
            {!selectedTicket ? (
              <p className="text-slate-500 text-center py-8">
                Select a ticket to load customer telemetry.
              </p>
            ) : (
              <>
                {/* Account Summary */}
                <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-3 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-bold text-white truncate">
                        {selectedCustomer?.businessName || selectedTicket.businessName || 'Business'}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        {selectedCustomer?.ownerName || selectedTicket.ownerName}
                      </div>
                      <div className="text-[10px] text-slate-500 truncate">
                        {selectedCustomer?.ownerEmail || selectedTicket.ownerEmail}
                      </div>
                    </div>
                    {selectedCustomer && (
                      <span className="px-2 py-0.5 rounded bg-indigo-500/20 border border-indigo-500/40 text-indigo-300 text-[10px] font-bold shrink-0">
                        {selectedCustomer.planTier}
                      </span>
                    )}
                  </div>

                  {selectedCustomer && (
                    <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px]">
                      <span className="text-slate-400">Monthly Quota</span>
                      <span className="font-mono text-slate-200">
                        {selectedCustomer.monthlyReviewsUsed} /{' '}
                        {selectedCustomer.monthlyReviewLimit >= 999999
                          ? '∞'
                          : selectedCustomer.monthlyReviewLimit}
                      </span>
                    </div>
                  )}

                  {selectedTicket.assignedAgentName && (
                    <div className="flex items-center gap-1.5 text-[11px] text-indigo-300 pt-1">
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>Agent: {selectedTicket.assignedAgentName}</span>
                    </div>
                  )}
                </div>

                {/* Integration Health */}
                <div className="space-y-2">
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Integration Health
                  </div>
                  <div className="space-y-1.5">
                    {(
                      [
                        {
                          label: 'Google Maps',
                          status:
                            selectedCustomer?.googleStatus ||
                            selectedTicket.diagnosticsSnapshot?.googleStatus ||
                            'UNKNOWN',
                          platform: 'GOOGLE' as const,
                        },
                        {
                          label: 'Instagram Business',
                          status:
                            selectedCustomer?.instagramStatus ||
                            selectedTicket.diagnosticsSnapshot?.igStatus ||
                            'UNKNOWN',
                          platform: 'INSTAGRAM' as const,
                        },
                        {
                          label: 'Facebook Page',
                          status: selectedCustomer?.facebookStatus || 'UNKNOWN',
                          platform: 'FACEBOOK' as const,
                        },
                      ]
                    ).map(conn => (
                      <div
                        key={conn.platform}
                        className="flex items-center justify-between gap-2 rounded-lg bg-slate-950/70 border border-slate-800 px-2.5 py-2"
                      >
                        <span className="text-[11px] font-semibold text-slate-300 flex items-center gap-1.5">
                          <Globe className="w-3 h-3 text-slate-500" />
                          {conn.label}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`px-1.5 py-0.5 rounded border text-[9px] font-bold ${connStatusPill(
                              String(conn.status)
                            )}`}
                          >
                            {String(conn.status)}
                          </span>
                          {conn.status !== 'CONNECTED' && conn.status !== 'UNKNOWN' && (
                            <button
                              type="button"
                              onClick={() => void handleDiagReconnect(conn.platform)}
                              className="p-1 rounded bg-amber-500/15 hover:bg-amber-500/30 text-amber-300 transition"
                              title={`Send ${conn.label} reconnect alert`}
                            >
                              <Bell className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Recent Customer Error Logs */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      Recent Errors ({customerErrors.length})
                    </span>
                    <Link
                      to="/admin/errors"
                      className="text-[10px] font-semibold text-indigo-400 hover:text-indigo-300 flex items-center gap-0.5"
                    >
                      <span>Console</span>
                      <ExternalLink className="w-2.5 h-2.5" />
                    </Link>
                  </div>

                  {customerErrors.length === 0 ? (
                    <div className="rounded-xl bg-slate-950/60 border border-slate-800 p-3 text-[11px] text-emerald-400">
                      Zero recent errors for this business.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {customerErrors.slice(0, 4).map(err => {
                        const isLinked = selectedTicket.errorLogId === err.id;
                        return (
                          <div
                            key={err.id}
                            className={`rounded-xl p-2.5 border space-y-1.5 ${
                              isLinked
                                ? 'bg-rose-500/10 border-rose-500/40'
                                : 'bg-slate-950/70 border-slate-800'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-[10px] font-bold text-rose-300">
                                {err.severity} • {err.errorCode || err.source}
                              </span>
                              <span className="text-[9px] font-mono text-slate-400">{err.status}</span>
                            </div>
                            <p className="text-[11px] text-slate-300 leading-snug line-clamp-3">
                              {err.message}
                            </p>
                            {err.status !== 'RESOLVED' && (
                              <button
                                type="button"
                                onClick={() => void handleResolveLinkedError(err.id)}
                                className="text-[10px] font-bold text-emerald-400 hover:text-emerald-300"
                              >
                                ✓ Mark Error Resolved
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Diagnostics Snapshot Payload */}
                {selectedTicket.diagnosticsSnapshot && (
                  <div className="space-y-1.5">
                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      Ticket Snapshot
                    </div>
                    <pre className="rounded-xl bg-slate-950 border border-slate-800 p-2.5 text-[10px] font-mono text-indigo-200/90 overflow-x-auto">
                      {JSON.stringify(selectedTicket.diagnosticsSnapshot, null, 2)}
                    </pre>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
