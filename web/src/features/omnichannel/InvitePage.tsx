import React, { useState } from 'react';
import { useBusiness } from '../../context/BusinessContext';
import { useToast } from '../../context/NotificationContext';
import { 
  Send, 
  MessageSquare, 
  Phone, 
  Mail, 
  Copy, 
  Check, 
  Sparkles, 
  FileSpreadsheet
} from 'lucide-react';

export const InvitePage: React.FC = () => {
  const { currentBusiness, staff } = useBusiness();
  const { showToast } = useToast();

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [selectedStaffId, setSelectedStaffId] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);

  if (!currentBusiness) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center">
        <h2 className="text-xl font-bold text-slate-800">No Business Selected</h2>
      </div>
    );
  }

  const staffParam = selectedStaffId ? `&staff=${selectedStaffId}` : '';
  const inviteUrl = `${typeof window !== 'undefined' ? window.location.origin : 'https://reviewflow.app'}/review/${currentBusiness.slug}?channel=invite${staffParam}`;

  const messageText = `Hi ${customerName.trim() || 'there'}! Thank you for choosing ${currentBusiness.name}. Could you please take 30 seconds to share your experience? We prepared a quick draft assistant for you: ${inviteUrl}`;

  const cleanPhone = customerPhone.replace(/[^0-9]/g, '');
  const whatsappUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(messageText)}`;
  const smsUrl = `sms:${customerPhone}?body=${encodeURIComponent(messageText)}`;
  const mailUrl = `mailto:${customerEmail}?subject=Your visit to ${encodeURIComponent(currentBusiness.name)}&body=${encodeURIComponent(messageText)}`;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopiedLink(true);
      showToast('Invite link copied!', 'success');
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      showToast('Failed to copy link', 'error');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-6 sm:space-y-8">
      {/* Header */}
      <div>
        <div className="inline-flex items-center space-x-1.5 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full text-xs font-bold text-emerald-700 mb-2">
          <Send className="w-3.5 h-3.5" />
          <span>Omnichannel Outreach</span>
        </div>
        <h1 className="text-xl sm:text-2xl font-black text-slate-900 flex items-center space-x-2">
          <span>WhatsApp, SMS & Email Review Invites</span>
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Send personalized review links directly to recent customers via WhatsApp, SMS, or post-visit emails.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Form */}
        <div className="lg:col-span-6 bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <h3 className="font-bold text-sm text-slate-900 flex items-center space-x-2">
            <Sparkles className="w-4 h-4 text-indigo-600" />
            <span>Generate Customer Review Invitation</span>
          </h3>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Customer Name (Optional)</label>
              <input
                type="text"
                placeholder="e.g. Rahul Verma"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full text-xs border border-slate-300 rounded-lg px-3 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Customer WhatsApp / Mobile Phone</label>
              <input
                type="tel"
                placeholder="e.g. +91 98765 43210"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="w-full text-xs border border-slate-300 rounded-lg px-3 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Customer Email (Optional)</label>
              <input
                type="email"
                placeholder="customer@example.com"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                className="w-full text-xs border border-slate-300 rounded-lg px-3 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>

            {staff.length > 0 && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Attributed Staff Member</label>
                <select
                  value={selectedStaffId}
                  onChange={(e) => setSelectedStaffId(e.target.value)}
                  className="w-full text-xs border border-slate-300 rounded-lg px-3 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                >
                  <option value="">No specific staff member</option>
                  {staff.map(s => (
                    <option key={s.id} value={s.id}>{s.name} ({s.roleTitle})</option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Quick Action Buttons */}
          <div className="pt-4 border-t border-slate-100 flex flex-wrap gap-2.5">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className={`flex-1 flex items-center justify-center space-x-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold py-2.5 px-3 rounded-xl shadow-xs transition ${
                !customerPhone ? 'opacity-50 pointer-events-none' : ''
              }`}
            >
              <MessageSquare className="w-4 h-4" />
              <span>Send WhatsApp</span>
            </a>

            <a
              href={smsUrl}
              className={`flex-1 flex items-center justify-center space-x-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold py-2.5 px-3 rounded-xl transition ${
                !customerPhone ? 'opacity-50 pointer-events-none' : ''
              }`}
            >
              <Phone className="w-4 h-4" />
              <span>Send SMS</span>
            </a>

            {customerEmail && (
              <a
                href={mailUrl}
                className="flex items-center justify-center space-x-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold py-2.5 px-3 rounded-xl border border-indigo-200 transition"
              >
                <Mail className="w-4 h-4" />
                <span>Send Email</span>
              </a>
            )}
          </div>
        </div>

        {/* Message Preview */}
        <div className="lg:col-span-6 space-y-4">
          <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Preview Outbound Message</span>
              <button
                onClick={handleCopyLink}
                className="text-xs text-indigo-600 font-bold flex items-center space-x-1 hover:text-indigo-800"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedLink ? 'Copied' : 'Copy Direct Link'}</span>
              </button>
            </div>

            {/* WhatsApp Chat Bubble */}
            <div className="bg-emerald-50/50 p-4 rounded-2xl border border-emerald-200 text-xs text-slate-800 leading-relaxed font-medium">
              <div className="text-[10px] font-bold text-emerald-800 mb-1">WhatsApp Preview:</div>
              {messageText}
            </div>

            <div className="text-[11px] text-slate-400">
              When the customer taps the link, ReviewFlow opens instantly without asking for sign in or app download.
            </div>
          </div>

          {/* Bulk CSV Upload Card */}
          <div className="bg-white p-5 rounded-2xl border border-dashed border-slate-300 text-center space-y-2">
            <div className="w-10 h-10 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <h4 className="font-bold text-xs text-slate-800">Bulk Customer CSV Upload</h4>
            <p className="text-[11px] text-slate-500 max-w-sm mx-auto">
              Upload past guest phone numbers or checkout export to automatically schedule WhatsApp review invites.
            </p>
            <button
              onClick={() => showToast('CSV upload will be available in the upcoming Pro batch update.', 'info')}
              className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs px-3 py-1.5 rounded-lg transition"
            >
              Upload Customer List (.CSV)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
