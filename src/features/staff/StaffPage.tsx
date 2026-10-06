import React, { useState } from 'react';
import { useBusiness } from '../../context/BusinessContext';
import { useToast } from '../../context/NotificationContext';
import { 
  Users, 
  Plus, 
  Award, 
  Star, 
  Trash2, 
  TrendingUp 
} from 'lucide-react';

export const StaffPage: React.FC = () => {
  const { currentBusiness, staff, addStaff, deleteStaff } = useBusiness();
  const { showToast } = useToast();
  const [showAddModal, setShowAddModal] = useState(false);
  const [name, setName] = useState('');
  const [roleTitle, setRoleTitle] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');

  if (!currentBusiness) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center">
        <h2 className="text-xl font-bold text-slate-800">No Business Selected</h2>
      </div>
    );
  }

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await addStaff(name.trim(), roleTitle.trim() || 'Staff Member', email.trim() || undefined, phone.trim() || undefined);
    showToast(`Staff member ${name.trim()} added!`, 'success');
    setName('');
    setRoleTitle('');
    setEmail('');
    setPhone('');
    setShowAddModal(false);
  };

  const handleDeleteStaff = async (id: string, staffName: string) => {
    if (confirm(`Are you sure you want to delete ${staffName}?`)) {
      await deleteStaff(id);
      showToast(`${staffName} removed from staff list`, 'info');
    }
  };

  // Sort staff by reviews generated (descending)
  const sortedStaff = [...staff].sort((a, b) => b.reviewsCount - a.reviewsCount);
  const totalStaffReviews = staff.reduce((acc, s) => acc + s.reviewsCount, 0);

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-5 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <div>
          <div className="inline-flex items-center space-x-1.5 bg-indigo-50 border border-indigo-200 px-3 py-1 rounded-full text-xs font-bold text-indigo-700 mb-2">
            <Award className="w-3.5 h-3.5" />
            <span>Employee Performance & Incentives</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 flex items-center space-x-2">
            <span>Staff Review Attribution</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Motivate your front-line team with transparent review attribution and top-performer bonus tracking.
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center justify-center space-x-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs px-4 py-2.5 rounded-xl shadow-xs transition"
        >
          <Plus className="w-4 h-4" />
          <span>Add Staff Member</span>
        </button>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-400 uppercase">Active Staff</div>
            <div className="text-xl font-black text-slate-900">{staff.length}</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <Star className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-400 uppercase">Total Staff Reviews</div>
            <div className="text-xl font-black text-slate-900">{totalStaffReviews}</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-400 uppercase">Top Performer</div>
            <div className="text-sm font-bold text-slate-900 truncate">
              {sortedStaff.length > 0 ? `${sortedStaff[0].name} (${sortedStaff[0].reviewsCount} revs)` : 'None'}
            </div>
          </div>
        </div>
      </div>

      {/* Staff Leaderboard Grid */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-bold text-sm text-slate-800 flex items-center space-x-2">
            <TrendingUp className="w-4 h-4 text-indigo-600" />
            <span>Staff Review Leaderboard</span>
          </h3>
          <span className="text-xs text-slate-400">Ranked by verified customer reviews</span>
        </div>

        {sortedStaff.length === 0 ? (
          <div className="p-12 text-center text-slate-500 text-xs">
            No staff members added yet. Click "Add Staff Member" to begin tracking employee review performance.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {sortedStaff.map((member, index) => (
              <div key={member.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 transition">
                <div className="flex items-center space-x-3.5 min-w-0">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center font-black text-xs shrink-0 ${
                    index === 0 ? 'bg-amber-100 text-amber-700 ring-2 ring-amber-300' :
                    index === 1 ? 'bg-slate-200 text-slate-700' :
                    index === 2 ? 'bg-amber-50 text-amber-800' :
                    'bg-slate-100 text-slate-500'
                  }`}>
                    {index + 1}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-sm text-slate-900 truncate">{member.name}</span>
                      {index === 0 && (
                        <span className="text-[10px] bg-amber-100 text-amber-800 font-bold px-2 py-0.5 rounded-full">
                          ⭐ Top Earner
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-500 truncate">{member.roleTitle}</div>
                  </div>
                </div>

                <div className="flex items-center space-x-4 self-end sm:self-auto">
                  <div className="text-right">
                    <div className="text-sm font-black text-slate-900">{member.reviewsCount} Reviews</div>
                    <div className="text-[11px] text-emerald-600 font-semibold">{member.positiveReviewsCount} Positive (★ 4-5)</div>
                  </div>

                  <button
                    onClick={() => handleDeleteStaff(member.id, member.name)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                    title="Remove staff"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl animate-in zoom-in-95">
            <h3 className="text-lg font-bold text-slate-900 mb-1">Add Team Member</h3>
            <p className="text-xs text-slate-500 mb-4">
              Add servers, stylists, or front-desk staff to assign them personalized QR standees.
            </p>

            <form onSubmit={handleAddStaff} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Rahul Sharma"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full text-xs border border-slate-300 rounded-lg px-3 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Role / Job Title</label>
                <input
                  type="text"
                  placeholder="e.g. Captain, Senior Stylist, Cashier"
                  value={roleTitle}
                  onChange={(e) => setRoleTitle(e.target.value)}
                  className="w-full text-xs border border-slate-300 rounded-lg px-3 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Email (Optional)</label>
                  <input
                    type="email"
                    placeholder="rahul@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full text-xs border border-slate-300 rounded-lg px-3 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Phone (Optional)</label>
                  <input
                    type="tel"
                    placeholder="+91 98765 43210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full text-xs border border-slate-300 rounded-lg px-3 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="text-xs font-semibold text-slate-600 hover:text-slate-800 px-3 py-2"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs px-4 py-2 rounded-xl shadow-xs transition"
                >
                  Save Staff Member
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
