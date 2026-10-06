import React, { useState } from 'react';
import { useBusiness } from '../context/BusinessContext';
import { QrCodeCard } from '../components/QrCodeCard';
import { Plus, QrCode, Sparkles, Filter } from 'lucide-react';

import { StandeeStudioModal } from '../features/qr-studio/StandeeStudioModal';

export const QrStudioPage: React.FC = () => {
  const { currentBusiness, campaigns, addCampaign, staff } = useBusiness();
  const [showAddModal, setShowAddModal] = useState(false);
  const [name, setName] = useState('');
  const [locationTag, setLocationTag] = useState('');
  const [staffId, setStaffId] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [standeeCampaign, setStandeeCampaign] = useState<any | null>(null);

  if (!currentBusiness) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center">
        <h2 className="text-xl font-bold text-slate-800">No Business Selected</h2>
      </div>
    );
  }

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await addCampaign(name.trim(), locationTag.trim() || undefined, staffId || undefined);
    setName('');
    setLocationTag('');
    setStaffId('');
    setShowAddModal(false);
  };

  const filteredCampaigns = campaigns.filter(c => 
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (c.locationTag && c.locationTag.toLowerCase().includes(searchTerm.toLowerCase())) ||
    c.code.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-5 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 flex items-center space-x-2">
            <QrCode className="w-5 h-5 sm:w-6 sm:h-6 text-indigo-600" />
            <span>QR Studio & Standee Generator</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Generate and print branded QR codes for tables, counters, receipt folios, and delivery packages.
          </p>
        </div>

        <div className="flex items-center space-x-3 w-full sm:w-auto">
          <button
            onClick={() => setShowAddModal(true)}
            className="w-full sm:w-auto flex items-center justify-center space-x-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs px-4 py-2.5 rounded-xl shadow-xs transition"
          >
            <Plus className="w-4 h-4" />
            <span>Create Campaign QR</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-3.5 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shadow-xs">
        <div className="w-full sm:w-72">
          <input
            type="text"
            placeholder="Search campaigns by name or code..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full text-xs border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
          />
        </div>
        <div className="text-xs text-slate-500 flex items-center space-x-2">
          <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="truncate">Showing {filteredCampaigns.length} campaigns for <strong>{currentBusiness.name}</strong></span>
        </div>
      </div>

      {/* QR Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        {filteredCampaigns.map((camp) => (
          <div key={camp.id} className="flex flex-col justify-between">
            <QrCodeCard
              campaign={camp}
              businessName={currentBusiness.name}
              category={currentBusiness.category}
            />
            <button
              onClick={() => setStandeeCampaign(camp)}
              className="mt-2 w-full py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs rounded-xl border border-indigo-200 transition flex items-center justify-center space-x-1.5 shadow-2xs"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Customize Standee & Print PDF</span>
            </button>
          </div>
        ))}
      </div>

      {/* New Campaign Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl animate-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-bold text-slate-900 mb-1">Create QR Campaign</h3>
            <p className="text-xs text-slate-500 mb-4">
              Give your campaign a clear name to accurately measure customer review conversion by touchpoint.
            </p>

            <form onSubmit={handleCreateCampaign} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Campaign Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Table Standees Section A, Front Cashier, Delivery Inserts"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Location Tag (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Counter 1, Outdoor Patio, Takeaway bags"
                  value={locationTag}
                  onChange={(e) => setLocationTag(e.target.value)}
                  className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              {staff && staff.length > 0 && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Assign to Team Member (Optional)</label>
                  <select
                    value={staffId}
                    onChange={(e) => setStaffId(e.target.value)}
                    className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  >
                    <option value="">No specific staff member</option>
                    {staff.map(s => (
                      <option key={s.id} value={s.id}>{s.name} ({s.roleTitle})</option>
                    ))}
                  </select>
                </div>
              )}

              <div className="p-3 bg-indigo-50 rounded-xl text-xs text-indigo-700 flex items-start space-x-2">
                <Sparkles className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  The QR code will automatically link to <strong>/review/{currentBusiness.slug}</strong> with this campaign tag attached for analytics.
                </span>
              </div>

              <div className="flex items-center justify-end space-x-3 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg shadow-sm"
                >
                  Generate QR
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Standee Studio Modal */}
      {standeeCampaign && currentBusiness && (
        <StandeeStudioModal
          campaign={standeeCampaign}
          business={currentBusiness}
          onClose={() => setStandeeCampaign(null)}
        />
      )}
    </div>
  );
};
