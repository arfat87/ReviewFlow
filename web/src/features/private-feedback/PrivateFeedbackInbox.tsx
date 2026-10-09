import React, { useState } from 'react';
import { useBusiness } from '../../context/BusinessContext';
import { useToast } from '../../context/NotificationContext';
import { PrivateFeedback } from '../../types';
import { 
  ShieldAlert, 
  CheckCircle2, 
  Phone, 
  Mail, 
  MessageSquare, 
  Clock, 
  Search, 
  Filter, 
  User
} from 'lucide-react';

export const PrivateFeedbackInbox: React.FC = () => {
  const { currentBusiness, privateFeedbacks, updateFeedbackStatus } = useBusiness();
  const { showToast } = useToast();
  const [filterStatus, setFilterStatus] = useState<'ALL' | 'UNRESOLVED' | 'CONTACTED' | 'RESOLVED'>('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  if (!currentBusiness) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center">
        <h2 className="text-xl font-bold text-slate-800">No Business Selected</h2>
      </div>
    );
  }

  const filtered = privateFeedbacks.filter(fb => {
    const matchStatus = filterStatus === 'ALL' || fb.status === filterStatus;
    const matchSearch = searchTerm === '' ||
      fb.feedbackText.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (fb.customerName && fb.customerName.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (fb.customerPhone && fb.customerPhone.includes(searchTerm));
    return matchStatus && matchSearch;
  });

  const handleUpdateStatus = async (fb: PrivateFeedback, newStatus: 'UNRESOLVED' | 'CONTACTED' | 'RESOLVED') => {
    await updateFeedbackStatus(fb.id, newStatus, fb.resolutionNotes);
    showToast(`Feedback marked as ${newStatus.toLowerCase()}`, 'success');
  };

  const unresolvedCount = privateFeedbacks.filter(f => f.status === 'UNRESOLVED').length;

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-5 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <div>
          <div className="inline-flex items-center space-x-1.5 bg-rose-50 border border-rose-200 px-3 py-1 rounded-full text-xs font-bold text-rose-700 mb-2">
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>Reputation Recovery Shield</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 flex items-center space-x-2">
            <span>Private Customer Complaints</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Intercepted critical customer experiences resolved privately before they turn into public 1-star reviews.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <span className={`text-xs font-bold px-3 py-1.5 rounded-xl border ${
            unresolvedCount > 0 
              ? 'bg-rose-50 text-rose-700 border-rose-200 animate-pulse' 
              : 'bg-emerald-50 text-emerald-700 border-emerald-200'
          }`}>
            {unresolvedCount} Action Required
          </span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-3.5 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shadow-xs">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Search by customer name, phone, or issue..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full text-xs border border-slate-300 rounded-lg pl-9 pr-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
          />
        </div>

        <div className="flex items-center space-x-2">
          <Filter className="w-3.5 h-3.5 text-slate-400" />
          <div className="flex bg-slate-100 p-0.5 rounded-lg text-xs font-medium">
            {(['ALL', 'UNRESOLVED', 'CONTACTED', 'RESOLVED'] as const).map(st => (
              <button
                key={st}
                onClick={() => setFilterStatus(st)}
                className={`px-3 py-1 rounded-md transition ${filterStatus === st ? 'bg-white text-slate-900 shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'}`}
              >
                {st === 'ALL' ? 'All' : st === 'UNRESOLVED' ? 'Unresolved' : st === 'CONTACTED' ? 'Contacted' : 'Resolved'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Feedback List */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-3">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-800">No Complaints In This View</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
            Your customers are having great experiences, or all past feedback tickets have been fully resolved!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5">
          {filtered.map(fb => (
            <div
              key={fb.id}
              className={`bg-white rounded-2xl border p-4 sm:p-5 transition hover:shadow-md ${
                fb.status === 'UNRESOLVED' ? 'border-rose-300 bg-rose-50/20' : 'border-slate-200'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-2 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-sm text-slate-900 flex items-center space-x-1.5">
                      <User className="w-4 h-4 text-slate-400" />
                      <span>{fb.customerName || 'Anonymous Guest'}</span>
                    </span>

                    <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider ${
                      fb.status === 'UNRESOLVED' ? 'bg-rose-100 text-rose-800' :
                      fb.status === 'CONTACTED' ? 'bg-amber-100 text-amber-800' :
                      'bg-emerald-100 text-emerald-800'
                    }`}>
                      {fb.status}
                    </span>

                    <span className="text-xs text-slate-400 flex items-center space-x-1">
                      <Clock className="w-3.5 h-3.5" />
                      <span>{new Date(fb.createdAt).toLocaleDateString()}</span>
                    </span>
                  </div>

                  <p className="text-xs sm:text-sm text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-100 font-medium leading-relaxed">
                    "{fb.feedbackText}"
                  </p>

                  {/* Customer Contact Chips */}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {fb.customerPhone && (
                      <a
                        href={`tel:${fb.customerPhone}`}
                        className="inline-flex items-center space-x-1 text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 px-2.5 py-1 rounded-lg transition"
                      >
                        <Phone className="w-3 h-3 text-indigo-600" />
                        <span>{fb.customerPhone}</span>
                      </a>
                    )}
                    {fb.customerPhone && (
                      <a
                        href={`https://wa.me/${fb.customerPhone.replace(/[^0-9]/g, '')}?text=Hello%20${encodeURIComponent(fb.customerName || '')},%20this%20is%20the%20manager%20from%20${encodeURIComponent(currentBusiness.name)}.%20We%20received%20your%20feedback%20and%20want%20to%20make%20things%20right.`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center space-x-1 text-xs bg-emerald-50 hover:bg-emerald-100 text-emerald-700 px-2.5 py-1 rounded-lg transition"
                      >
                        <MessageSquare className="w-3 h-3 text-emerald-600" />
                        <span>WhatsApp Customer</span>
                      </a>
                    )}
                    {fb.customerEmail && (
                      <a
                        href={`mailto:${fb.customerEmail}?subject=Regarding your visit to ${currentBusiness.name}`}
                        className="inline-flex items-center space-x-1 text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 px-2.5 py-1 rounded-lg transition"
                      >
                        <Mail className="w-3 h-3 text-indigo-600" />
                        <span>{fb.customerEmail}</span>
                      </a>
                    )}
                  </div>

                  {fb.resolutionNotes && (
                    <div className="text-xs text-slate-500 italic bg-amber-50/50 p-2 rounded-lg border border-amber-100">
                      <strong>Resolution Note:</strong> {fb.resolutionNotes}
                    </div>
                  )}
                </div>

                {/* Status action buttons */}
                <div className="flex flex-row sm:flex-col items-center sm:items-end gap-2 shrink-0">
                  {fb.status !== 'CONTACTED' && (
                    <button
                      onClick={() => handleUpdateStatus(fb, 'CONTACTED')}
                      className="text-xs font-semibold px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 rounded-lg border border-amber-200 transition"
                    >
                      Mark Contacted
                    </button>
                  )}
                  {fb.status !== 'RESOLVED' && (
                    <button
                      onClick={() => handleUpdateStatus(fb, 'RESOLVED')}
                      className="text-xs font-semibold px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg shadow-xs transition"
                    >
                      Mark Resolved
                    </button>
                  )}
                  {fb.status === 'RESOLVED' && (
                    <span className="text-xs text-emerald-600 font-bold flex items-center space-x-1">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Saved from 1-star!</span>
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
