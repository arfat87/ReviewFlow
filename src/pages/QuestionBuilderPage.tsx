import React, { useState } from 'react';
import { useBusiness } from '../context/BusinessContext';
import { ReviewQuestion } from '../types';
import { HelpCircle, Plus, Trash2 } from 'lucide-react';

export const QuestionBuilderPage: React.FC = () => {
  const { currentBusiness, questions, addQuestion, updateQuestion, deleteQuestion } = useBusiness();
  const [showAddModal, setShowAddModal] = useState(false);
  const [questionText, setQuestionText] = useState('');
  const [questionType, setQuestionType] = useState<'CHIPS' | 'TEXT'>('CHIPS');
  const [optionsStr, setOptionsStr] = useState('');
  const [isRequired, setIsRequired] = useState(false);

  if (!currentBusiness) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center">
        <h2 className="text-xl font-bold text-slate-800">No Business Selected</h2>
      </div>
    );
  }

  const handleAddQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!questionText.trim()) return;

    const options = questionType === 'CHIPS'
      ? optionsStr.split(',').map(s => s.trim()).filter(Boolean)
      : [];

    await addQuestion({
      businessId: currentBusiness.id,
      category: currentBusiness.category,
      questionText: questionText.trim(),
      questionType,
      options,
      displayOrder: questions.length + 1,
      isRequired,
      isActive: true,
    });

    setQuestionText('');
    setOptionsStr('');
    setShowAddModal(false);
  };

  const handleToggleActive = (q: ReviewQuestion) => {
    updateQuestion({ ...q, isActive: !q.isActive });
  };

  const handleToggleRequired = (q: ReviewQuestion) => {
    updateQuestion({ ...q, isRequired: !q.isRequired });
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-5 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 flex items-center space-x-2">
            <HelpCircle className="w-5 h-5 sm:w-6 sm:h-6 text-indigo-600" />
            <span>Question Builder & Presets</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Configure the 3-5 experience questions shown to customers when they scan your QR code.
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="w-full sm:w-auto flex items-center justify-center space-x-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs px-4 py-2.5 rounded-xl shadow-xs transition"
        >
          <Plus className="w-4 h-4" />
          <span>Add Custom Question</span>
        </button>
      </div>

      {/* Questions List */}
      <div className="space-y-3 sm:space-y-4">
        {questions.map((q, idx) => (
          <div
            key={q.id}
            className={`bg-white rounded-xl sm:rounded-2xl border p-4 sm:p-5 transition shadow-xs ${
              q.isActive ? 'border-slate-200' : 'border-slate-200/50 bg-slate-50 opacity-60'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start space-x-2.5 sm:space-x-3">
                <span className="w-6 h-6 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                  {idx + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                    <h3 className="text-xs sm:text-sm font-bold text-slate-900 break-words">{q.questionText}</h3>
                    <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700">
                      {q.questionType}
                    </span>
                    {q.isRequired && (
                      <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md bg-amber-50 text-amber-700">
                        Required
                      </span>
                    )}
                  </div>

                  {/* Options Chips */}
                  {q.questionType === 'CHIPS' && q.options && q.options.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {q.options.map((opt, oIdx) => (
                        <span
                          key={oIdx}
                          className="bg-slate-100 text-slate-700 text-[11px] sm:text-xs px-2.5 py-1 rounded-lg border border-slate-200 break-words"
                        >
                          {opt}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Controls */}
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 self-start sm:self-center">
                <button
                  onClick={() => handleToggleRequired(q)}
                  className={`text-xs px-2.5 py-1.5 rounded-lg border transition ${
                    q.isRequired
                      ? 'border-amber-300 bg-amber-50 text-amber-800'
                      : 'border-slate-200 text-slate-500 hover:bg-slate-100'
                  }`}
                >
                  {q.isRequired ? 'Mandatory' : 'Optional'}
                </button>

                <button
                  onClick={() => handleToggleActive(q)}
                  className={`text-xs px-2.5 py-1.5 rounded-lg font-medium transition ${
                    q.isActive
                      ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                      : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                  }`}
                >
                  {q.isActive ? 'Active' : 'Disabled'}
                </button>

                <button
                  onClick={() => deleteQuestion(q.id)}
                  className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                  title="Delete question"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Add Question Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl animate-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-bold text-slate-900 mb-1">Add Experience Question</h3>
            <p className="text-xs text-slate-500 mb-4">
              Frame questions in simple, conversational language. Chips help customers answer with 1 tap.
            </p>

            <form onSubmit={handleAddQuestion} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Question Text</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. How was the cleanliness and comfort?"
                  value={questionText}
                  onChange={(e) => setQuestionText(e.target.value)}
                  className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Response Type</label>
                <select
                  value={questionType}
                  onChange={(e) => setQuestionType(e.target.value as any)}
                  className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                >
                  <option value="CHIPS">Quick Tap Chips (Recommended)</option>
                  <option value="TEXT">Open Text Input</option>
                </select>
              </div>

              {questionType === 'CHIPS' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Chip Options (Comma-separated)
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Spotless, Very clean, Comfortable, Could be cleaner"
                    value={optionsStr}
                    onChange={(e) => setOptionsStr(e.target.value)}
                    className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                  <span className="text-[11px] text-slate-400">Include both positive and balanced options.</span>
                </div>
              )}

              <div className="flex items-center space-x-2 pt-2">
                <input
                  type="checkbox"
                  id="reqCheck"
                  checked={isRequired}
                  onChange={(e) => setIsRequired(e.target.checked)}
                  className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500"
                />
                <label htmlFor="reqCheck" className="text-xs text-slate-700 font-medium">
                  Require customer to answer this question
                </label>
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
                  Save Question
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
