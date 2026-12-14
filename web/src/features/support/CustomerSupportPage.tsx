import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useBusiness } from '../../context/BusinessContext';
import { useToast } from '../../context/NotificationContext';
import type {
  SupportTicket,
  SupportTicketCategory,
  SupportTicketMessage,
  SupportTicketPriority,
  SupportTicketStatus,
} from '../../types';
import {
  addSupportTicketMessage,
  createSupportTicket,
  getSupportTicketMessages,
  getSupportTickets,
} from '../../lib/adminStore';
import {
  CheckCircle2,
  Clock,
  Cpu,
  Headphones,
  LifeBuoy,
  Loader2,
  MessageSquare,
  Plus,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

const CATEGORY_OPTIONS: Array<{ value: SupportTicketCategory; label: string }> = [
  { value: 'SOCIAL_AUTOPOST', label: 'Instagram / Facebook Auto-Post' },
  { value: 'GOOGLE_MAPS', label: 'Google Maps Sync & Keywords' },
  { value: 'QR_STANDEE', label: 'QR Standee & Review Funnel' },
  { value: 'BILLING', label: 'Billing & Subscription Plan' },
  { value: 'MOBILE_APP', label: 'Android Mobile App' },
  { value: 'BUG_REPORT', label: 'Bug Report / Error' },
  { value: 'OTHER', label: 'General Question / Other' },
];

const PRIORITY_OPTIONS: Array<{ value: SupportTicketPriority; label: string }> = [
  { value: 'LOW', label: 'Low — General inquiry' },
  { value: 'MEDIUM', label: 'Medium — Standard support' },
  { value: 'HIGH', label: 'High — Feature impacted' },
  { value: 'URGENT', label: 'Urgent — Publishing/Sync blocked' },
];

const STATUS_BADGE: Record<SupportTicketStatus, string> = {
  OPEN: 'bg-amber-100 text-amber-800 border-amber-200',
  IN_PROGRESS: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  WAITING_ON_CUSTOMER: 'bg-purple-100 text-purple-800 border-purple-200',
  RESOLVED: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  CLOSED: 'bg-slate-100 text-slate-600 border-slate-200',
};

const PRIORITY_BADGE: Record<SupportTicketPriority, string> = {
  LOW: 'bg-slate-100 text-slate-600',
  MEDIUM: 'bg-blue-50 text-blue-700',
  HIGH: 'bg-orange-100 text-orange-800',
  URGENT: 'bg-rose-100 text-rose-800',
};

export const CustomerSupportPage: React.FC = () => {
  const { user } = useAuth();
  const { currentBusiness, subscription } = useBusiness();
  const { showToast } = useToast();

  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [messages, setMessages] = useState<SupportTicketMessage[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);

  // New Ticket Form State
  const [showNewForm, setShowNewForm] = useState(false);
  const [category, setCategory] = useState<SupportTicketCategory>('SOCIAL_AUTOPOST');
  const [priority, setPriority] = useState<SupportTicketPriority>('MEDIUM');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [submittingTicket, setSubmittingTicket] = useState(false);

  // Chat reply state
  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);

  const loadTickets = async () => {
    if (!currentBusiness) {
      setLoadingTickets(false);
      return;
    }
    setLoadingTickets(true);
    try {
      const list = await getSupportTickets({ businessId: currentBusiness.id });
      setTickets(list);
      if (list.length > 0 && !selectedTicketId) {
        setSelectedTicketId(list[0].id);
      }
    } finally {
      setLoadingTickets(false);
    }
  };

  useEffect(() => {
    setSelectedTicketId(null);
    loadTickets();
  }, [currentBusiness?.id]);

  useEffect(() => {
    if (!selectedTicketId) {
      setMessages([]);
      return;
    }
    let active = true;
    setLoadingMessages(true);
    getSupportTicketMessages(selectedTicketId, false)
      .then(list => {
        if (active) setMessages(list);
      })
      .finally(() => {
        if (active) setLoadingMessages(false);
      });
    return () => {
      active = false;
    };
  }, [selectedTicketId]);

  const diagnosticsSnapshot = {
    businessId: currentBusiness?.id || 'none',
    businessName: currentBusiness?.name || 'Unknown',
    category: currentBusiness?.category || 'OTHER',
    planTier: subscription?.planTier || 'FREE',
    googleStatus: currentBusiness?.googleConnectionStatus || 'DISCONNECTED',
    browser: typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 90) : 'Web',
    viewport: typeof window !== 'undefined' ? `${window.innerWidth}x${window.innerHeight}` : 'unknown',
    capturedAt: new Date().toISOString(),
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentBusiness || !user) {
      showToast('Please select a business to raise a ticket.', 'error');
      return;
    }
    if (!subject.trim() || !description.trim()) {
      showToast('Please enter both a subject and description.', 'warning');
      return;
    }

    setSubmittingTicket(true);
    try {
      const { ticket, initialMessage } = await createSupportTicket({
        businessId: currentBusiness.id,
        businessName: currentBusiness.name,
        ownerId: user.id,
        ownerName: user.fullName || 'Business Owner',
        ownerEmail: user.email || '',
        subject: subject.trim(),
        category,
        priority,
        message: description.trim(),
        diagnosticsSnapshot,
      });

      setTickets(prev => [ticket, ...prev]);
      setSelectedTicketId(ticket.id);
      setMessages([initialMessage]);
      setSubject('');
      setDescription('');
      setShowNewForm(false);
      showToast('Support ticket created! Our team has received your diagnostics.', 'success');
    } catch {
      showToast('Failed to submit ticket. Please retry.', 'error');
    } finally {
      setSubmittingTicket(false);
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicketId || !replyText.trim() || !user) return;
    setSendingReply(true);
    try {
      const sent = await addSupportTicketMessage({
        ticketId: selectedTicketId,
        senderId: user.id,
        senderName: user.fullName || 'Business Owner',
        senderRole: 'CUSTOMER',
        message: replyText.trim(),
        isInternalNote: false,
      });
      setMessages(prev => [...prev, sent]);
      setTickets(prev =>
        prev.map(t => (t.id === selectedTicketId ? { ...t, updatedAt: sent.createdAt } : t))
      );
      setReplyText('');
    } catch {
      showToast('Could not send reply.', 'error');
    } finally {
      setSendingReply(false);
    }
  };

  const selectedTicket = tickets.find(t => t.id === selectedTicketId) || null;
  const openCount = tickets.filter(
    t => t.status === 'OPEN' || t.status === 'IN_PROGRESS' || t.status === 'WAITING_ON_CUSTOMER'
  ).length;

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-2xl sm:rounded-3xl p-5 sm:p-8 text-white shadow-xl shadow-indigo-100/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center space-x-1.5 bg-emerald-500/20 border border-emerald-400/40 px-3 py-1 rounded-full text-xs font-bold text-emerald-200">
            <Headphones className="w-3.5 h-3.5" />
            <span>ReviewFlow Priority Customer Support</span>
          </div>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-black">Help & Support Center</h1>
          <p className="text-indigo-200 text-xs sm:text-sm max-w-2xl">
            Need help with Google Maps sync, Instagram/Facebook auto-posting, or QR standees? Chat directly with our support engineers.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowNewForm(prev => !prev)}
          className="bg-white text-indigo-950 hover:bg-indigo-50 font-black text-xs sm:text-sm px-4 py-2.5 rounded-xl shadow-md transition flex items-center justify-center space-x-2 shrink-0"
        >
          <Plus className="w-4 h-4 text-indigo-600" />
          <span>{showNewForm ? 'Close Ticket Form' : 'Raise New Support Ticket'}</span>
        </button>
      </div>

      {/* Raise New Support Ticket Form */}
      {showNewForm && (
        <form
          onSubmit={handleCreateTicket}
          className="bg-white rounded-2xl border border-indigo-200 p-5 sm:p-6 shadow-md space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 flex items-center space-x-2">
              <LifeBuoy className="w-4 h-4 text-indigo-600" />
              <span>Raise New Support Ticket</span>
            </h2>
            <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full flex items-center space-x-1">
              <ShieldCheck className="w-3 h-3" />
              <span>Diagnostics Auto-Attached</span>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Issue Category</label>
              <select
                value={category}
                onChange={e => setCategory(e.target.value as SupportTicketCategory)}
                className="w-full text-xs border border-slate-300 rounded-xl px-3 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none font-semibold"
              >
                {CATEGORY_OPTIONS.map(opt => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Priority Level</label>
              <select
                value={priority}
                onChange={e => setPriority(e.target.value as SupportTicketPriority)}
                className="w-full text-xs border border-slate-300 rounded-xl px-3 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none font-semibold"
              >
                {PRIORITY_OPTIONS.map(opt => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Subject</label>
            <input
              type="text"
              required
              value={subject}
              onChange={e => setSubject(e.target.value)}
              placeholder="e.g. Daily Instagram post did not publish at 11:30 AM"
              className="w-full text-xs sm:text-sm border border-slate-300 rounded-xl px-3 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none font-medium"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Describe What Happened</label>
            <textarea
              rows={4}
              required
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Share details, steps, or any error message you saw so our engineers can resolve it right away..."
              className="w-full text-xs sm:text-sm border border-slate-300 rounded-xl p-3 focus:ring-2 focus:ring-indigo-500 focus:outline-none font-medium"
            />
          </div>

          {/* Auto-attached diagnostics preview */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-1.5">
            <div className="flex items-center space-x-1.5 text-[11px] font-bold text-slate-700">
              <Cpu className="w-3.5 h-3.5 text-indigo-600" />
              <span>Auto-Attached Business & System Diagnostic Snapshot</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] text-slate-600">
              <div>
                <span className="text-slate-400">Business:</span>{' '}
                <strong className="text-slate-800">{diagnosticsSnapshot.businessName}</strong>
              </div>
              <div>
                <span className="text-slate-400">Plan:</span>{' '}
                <strong className="text-slate-800">{diagnosticsSnapshot.planTier}</strong>
              </div>
              <div>
                <span className="text-slate-400">Google Maps:</span>{' '}
                <strong className="text-slate-800">{diagnosticsSnapshot.googleStatus}</strong>
              </div>
              <div>
                <span className="text-slate-400">Category:</span>{' '}
                <strong className="text-slate-800">{diagnosticsSnapshot.category}</strong>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end space-x-2 pt-1">
            <button
              type="button"
              onClick={() => setShowNewForm(false)}
              className="text-xs font-semibold text-slate-600 hover:text-slate-900 px-3 py-2"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submittingTicket}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs sm:text-sm px-5 py-2.5 rounded-xl shadow-xs transition flex items-center space-x-1.5 disabled:opacity-60"
            >
              {submittingTicket ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              <span>Submit Support Ticket</span>
            </button>
          </div>
        </form>
      )}

      {/* Split-Pane Tickets List + Interactive Support Team Chat Thread */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: My Tickets List */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden flex flex-col">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">My Support Tickets ({tickets.length})</h2>
            <span className="text-[11px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full">
              {openCount} Active
            </span>
          </div>

          {loadingTickets ? (
            <div className="p-10 flex justify-center">
              <Loader2 className="w-5 h-5 text-indigo-600 animate-spin" />
            </div>
          ) : tickets.length === 0 ? (
            <div className="p-8 text-center space-y-2.5">
              <MessageSquare className="w-8 h-8 text-slate-300 mx-auto" />
              <h3 className="text-xs font-bold text-slate-700">No Support Tickets Yet</h3>
              <p className="text-[11px] text-slate-400">
                Everything running smoothly? If you ever need help, raise a ticket anytime.
              </p>
              <button
                type="button"
                onClick={() => setShowNewForm(true)}
                className="text-xs font-bold text-indigo-600 hover:text-indigo-800"
              >
                + Raise Your First Ticket
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 max-h-[560px] overflow-y-auto">
              {tickets.map(tkt => (
                <button
                  key={tkt.id}
                  type="button"
                  onClick={() => setSelectedTicketId(tkt.id)}
                  className={`w-full text-left p-4 transition space-y-1.5 ${
                    selectedTicketId === tkt.id
                      ? 'bg-indigo-50/70 border-l-4 border-indigo-600'
                      : 'hover:bg-slate-50 border-l-4 border-transparent'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full border ${
                        STATUS_BADGE[tkt.status]
                      }`}
                    >
                      {tkt.status.replace(/_/g, ' ')}
                    </span>
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${PRIORITY_BADGE[tkt.priority]}`}>
                      {tkt.priority}
                    </span>
                  </div>
                  <div className="text-xs font-bold text-slate-900 line-clamp-2">{tkt.subject}</div>
                  <div className="flex items-center justify-between text-[10px] text-slate-400">
                    <span>{tkt.category.replace(/_/g, ' ')}</span>
                    <span className="flex items-center space-x-1">
                      <Clock className="w-3 h-3" />
                      <span>{new Date(tkt.updatedAt).toLocaleDateString()}</span>
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Interactive Support Team Chat Thread */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 shadow-xs flex flex-col min-h-[480px]">
          {!selectedTicket ? (
            <div className="flex-1 flex flex-col items-center justify-center p-10 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <Headphones className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-slate-800">Select a Ticket or Raise a New One</h3>
              <p className="text-xs text-slate-500 max-w-sm">
                View real-time updates, support engineer responses, and send follow-up messages right here.
              </p>
            </div>
          ) : (
            <>
              {/* Ticket Header */}
              <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full border ${
                        STATUS_BADGE[selectedTicket.status]
                      }`}
                    >
                      {selectedTicket.status.replace(/_/g, ' ')}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-400">#{selectedTicket.id.slice(-8)}</span>
                    <span className="text-[11px] font-semibold text-slate-500">
                      • {selectedTicket.category.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <h3 className="text-sm sm:text-base font-bold text-slate-900">{selectedTicket.subject}</h3>
                </div>

                {selectedTicket.assignedAgentName && (
                  <div className="text-[11px] bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-slate-600 self-start sm:self-auto">
                    Assigned to <strong className="text-slate-900">{selectedTicket.assignedAgentName}</strong>
                  </div>
                )}
              </div>

              {/* Conversation Thread */}
              <div className="flex-1 p-4 sm:p-5 space-y-3.5 overflow-y-auto max-h-[400px] bg-slate-50/40">
                {loadingMessages ? (
                  <div className="py-10 flex justify-center">
                    <Loader2 className="w-5 h-5 text-indigo-600 animate-spin" />
                  </div>
                ) : messages.length === 0 ? (
                  <div className="text-center py-8 text-xs text-slate-400">No messages in this thread yet.</div>
                ) : (
                  messages.map(msg => {
                    const isCustomer = msg.senderRole === 'CUSTOMER';
                    return (
                      <div key={msg.id} className={`flex ${isCustomer ? 'justify-end' : 'justify-start'}`}>
                        <div
                          className={`max-w-[85%] rounded-2xl px-4 py-3 text-xs space-y-1 shadow-xs ${
                            isCustomer
                              ? 'bg-indigo-600 text-white rounded-br-sm'
                              : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-3 text-[10px]">
                            <span className={`font-bold flex items-center space-x-1 ${isCustomer ? 'text-indigo-100' : 'text-indigo-700'}`}>
                              {!isCustomer && <Sparkles className="w-3 h-3" />}
                              <span>{msg.senderName || (isCustomer ? 'You' : 'Support Team')}</span>
                            </span>
                            <span className={isCustomer ? 'text-indigo-200' : 'text-slate-400'}>
                              {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                          <p className="whitespace-pre-line leading-relaxed">{msg.message}</p>
                        </div>
                      </div>
                    );
                  })
                )}

                {selectedTicket.status === 'RESOLVED' && (
                  <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 flex items-center justify-center space-x-2 text-xs font-semibold text-emerald-800">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>This ticket was marked Resolved. Reply below if you still need help.</span>
                  </div>
                )}
              </div>

              {/* Reply Input */}
              <form onSubmit={handleSendReply} className="p-3.5 sm:p-4 border-t border-slate-200 flex items-center gap-2">
                <input
                  type="text"
                  value={replyText}
                  onChange={e => setReplyText(e.target.value)}
                  placeholder="Write a message to our Support Team..."
                  className="flex-1 text-xs sm:text-sm border border-slate-300 rounded-xl px-3.5 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={sendingReply || !replyText.trim()}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-xs transition flex items-center space-x-1.5 disabled:opacity-50"
                >
                  {sendingReply ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  <span>Send</span>
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
