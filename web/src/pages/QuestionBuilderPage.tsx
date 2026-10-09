import React, { useState } from 'react';
import { useBusiness } from '../context/BusinessContext';
import { ReviewQuestion } from '../types';
import { 
  HelpCircle, 
  Plus, 
  Trash2, 
  AlertTriangle, 
  CheckCircle2, 
  Utensils, 
  Building, 
  Scissors, 
  Dumbbell, 
  Stethoscope, 
  ShoppingBag, 
  Car, 
  Sparkles,
  Edit2,
  Info
} from 'lucide-react';
import { INDUSTRY_QUESTION_PRESETS } from '../data/questionPresets';

export const QuestionBuilderPage: React.FC = () => {
  const { currentBusiness, questions, addQuestion, updateQuestion, deleteQuestion } = useBusiness();
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<ReviewQuestion | null>(null);
  const [questionText, setQuestionText] = useState('');
  const [questionType, setQuestionType] = useState<'CHIPS' | 'TEXT'>('CHIPS');
  const [optionsStr, setOptionsStr] = useState('');
  const [isRequired, setIsRequired] = useState(false);

  // Preset loading state
  const [showPresetModal, setShowPresetModal] = useState(false);
  const [selectedPresetId, setSelectedPresetId] = useState<string>('preset_restaurants');
  const [isApplyingPreset, setIsApplyingPreset] = useState(false);

  if (!currentBusiness) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center">
        <h2 className="text-xl font-bold text-slate-800">No Business Selected</h2>
      </div>
    );
  }

  const activeQuestionsCount = questions.filter(q => q.isActive).length;

  const handleOpenAdd = () => {
    setEditingQuestion(null);
    setQuestionText('');
    setQuestionType('CHIPS');
    setOptionsStr('');
    setIsRequired(false);
    setShowAddModal(true);
  };

  const handleOpenEdit = (q: ReviewQuestion) => {
    setEditingQuestion(q);
    setQuestionText(q.questionText);
    setQuestionType(q.questionType === 'TEXT' ? 'TEXT' : 'CHIPS');
    setOptionsStr(q.options.join(', '));
    setIsRequired(q.isRequired);
    setShowAddModal(true);
  };

  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!questionText.trim()) return;

    const options = questionType === 'CHIPS'
      ? optionsStr.split(',').map(s => s.trim()).filter(Boolean)
      : [];

    if (editingQuestion) {
      await updateQuestion({
        ...editingQuestion,
        questionText: questionText.trim(),
        questionType,
        options,
        isRequired,
      });
    } else {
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
    }

    setQuestionText('');
    setOptionsStr('');
    setEditingQuestion(null);
    setShowAddModal(false);
  };

  const handleToggleActive = (q: ReviewQuestion) => {
    updateQuestion({ ...q, isActive: !q.isActive });
  };

  const handleToggleRequired = (q: ReviewQuestion) => {
    updateQuestion({ ...q, isRequired: !q.isRequired });
  };

  const handleApplyPreset = async () => {
    const preset = INDUSTRY_QUESTION_PRESETS.find(p => p.id === selectedPresetId);
    if (!preset) return;

    setIsApplyingPreset(true);
    try {
      // 1. Delete existing questions sequentially
      for (const q of questions) {
        await deleteQuestion(q.id);
      }

      // 2. Add preset questions
      for (let i = 0; i < preset.questions.length; i++) {
        const item = preset.questions[i];
        await addQuestion({
          businessId: currentBusiness.id,
          category: preset.category,
          questionText: item.questionText,
          questionType: item.questionType,
          options: item.options,
          placeholderText: item.placeholderText,
          displayOrder: i + 1,
          isRequired: item.isRequired,
          isActive: true,
        });
      }

      setShowPresetModal(false);
    } finally {
      setIsApplyingPreset(false);
    }
  };

  const getPresetIcon = (iconName: string) => {
    switch (iconName) {
      case 'Utensils': return <Utensils className="w-4 h-4" />;
      case 'Building': return <Building className="w-4 h-4" />;
      case 'Scissors': return <Scissors className="w-4 h-4" />;
      case 'Dumbbell': return <Dumbbell className="w-4 h-4" />;
      case 'Stethoscope': return <Stethoscope className="w-4 h-4" />;
      case 'ShoppingBag': return <ShoppingBag className="w-4 h-4" />;
      case 'Car': return <Car className="w-4 h-4" />;
      default: return <Sparkles className="w-4 h-4" />;
    }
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
            Configure the 3–5 neutral experience questions presented to customers when they scan your QR code.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setShowPresetModal(true)}
            className="flex items-center space-x-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold text-xs px-3.5 py-2.5 rounded-xl border border-indigo-200/80 transition"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Apply Industry Preset</span>
          </button>
          <button
            onClick={handleOpenAdd}
            className="flex items-center space-x-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs px-4 py-2.5 rounded-xl shadow-xs transition"
          >
            <Plus className="w-4 h-4" />
            <span>Add Custom Question</span>
          </button>
        </div>
      </div>

      {/* Questionnaire Length Optimization Warnings & Recommendations */}
      {activeQuestionsCount > 5 ? (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start space-x-3 text-amber-900">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-xs space-y-1">
            <div className="font-bold">
              High Question Count Notice ({activeQuestionsCount} Active Questions)
            </div>
            <p className="text-amber-800 leading-relaxed">
              We recommend keeping <strong>3 to 5 questions</strong> active to prevent customer drop-off.
              Longer questionnaires significantly reduce scan-to-review completion rates.
            </p>
          </div>
        </div>
      ) : activeQuestionsCount < 2 ? (
        <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 flex items-start space-x-3 text-blue-900">
          <Info className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
          <div className="text-xs space-y-1">
            <div className="font-bold">Recommendation: Add 2–3 Experience Questions</div>
            <p className="text-blue-800 leading-relaxed">
              We recommend having at least 2–3 active questions (e.g. what they ordered, quality, and staff service)
              so the assistant has enough genuine details to draft an authentic review.
            </p>
          </div>
        </div>
      ) : (
        <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-2xl p-3.5 flex items-center justify-between text-xs text-emerald-900">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span><strong>Optimal Questionnaire Length:</strong> {activeQuestionsCount} active questions ensures high completion rate under 45 seconds.</span>
          </div>
        </div>
      )}

      {/* Questions List */}
      <div className="space-y-3 sm:space-y-4">
        {questions.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-8 text-center space-y-3">
            <HelpCircle className="w-10 h-10 text-slate-300 mx-auto" />
            <div className="text-sm font-bold text-slate-700">No Questions Configured Yet</div>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              Choose an industry preset below to immediately populate balanced, neutral questions for your business category.
            </p>
            <div className="pt-2">
              <button
                onClick={() => setShowPresetModal(true)}
                className="inline-flex items-center space-x-2 bg-indigo-600 text-white text-xs font-semibold px-4 py-2 rounded-xl shadow-xs"
              >
                <Sparkles className="w-4 h-4" />
                <span>Browse Industry Presets</span>
              </button>
            </div>
          </div>
        ) : (
          questions.map((q, idx) => (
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
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 self-start sm:self-center shrink-0">
                  <button
                    onClick={() => handleToggleRequired(q)}
                    className={`text-xs px-2.5 py-1.5 rounded-lg border transition ${
                      q.isRequired
                        ? 'border-amber-300 bg-amber-50 text-amber-800 font-medium'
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
                    onClick={() => handleOpenEdit(q)}
                    className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
                    title="Edit question"
                  >
                    <Edit2 className="w-4 h-4" />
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
          ))
        )}
      </div>

      {/* Preset Selector Modal */}
      {showPresetModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 z-50">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-5 sm:p-6 shadow-2xl animate-in zoom-in-95 max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base sm:text-lg font-black text-slate-900 flex items-center space-x-2">
                  <Sparkles className="w-5 h-5 text-indigo-600" />
                  <span>Choose Industry Question Preset</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  1-click apply neutral, conversion-optimized question templates for your category.
                </p>
              </div>
              <button
                onClick={() => setShowPresetModal(false)}
                className="text-slate-400 hover:text-slate-600 text-sm font-semibold p-1"
              >
                ✕
              </button>
            </div>

            {/* Presets List */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
              {INDUSTRY_QUESTION_PRESETS.map((preset) => {
                const isSelected = selectedPresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setSelectedPresetId(preset.id)}
                    className={`p-3.5 rounded-xl border text-left transition flex flex-col justify-between ${
                      isSelected
                        ? 'border-indigo-600 bg-indigo-50/70 ring-2 ring-indigo-500/20'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className="flex items-start space-x-3">
                      <div className={`p-2 rounded-lg shrink-0 ${isSelected ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'}`}>
                        {getPresetIcon(preset.iconName)}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 truncate">{preset.categoryLabel}</div>
                        <div className="text-[11px] text-slate-500 line-clamp-2 mt-0.5">{preset.description}</div>
                      </div>
                    </div>
                    <div className="mt-2 text-[10px] text-indigo-600 font-semibold">
                      {preset.questions.length} Neutral Questions Included
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Selected Preset Preview */}
            {selectedPresetId && (
              <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-200/80 space-y-2 text-xs">
                <span className="font-bold text-slate-700 uppercase tracking-wider text-[10px]">
                  Preset Question Preview:
                </span>
                <ul className="space-y-1.5 text-slate-600 list-disc list-inside">
                  {INDUSTRY_QUESTION_PRESETS.find(p => p.id === selectedPresetId)?.questions.map((q, idx) => (
                    <li key={idx} className="truncate">
                      <strong>Q{idx + 1}:</strong> {q.questionText}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Actions */}
            <div className="pt-2 flex flex-col-reverse xs:flex-row items-center justify-end gap-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowPresetModal(false)}
                className="w-full xs:w-auto px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleApplyPreset}
                disabled={isApplyingPreset}
                className="w-full xs:w-auto px-5 py-2.5 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-xs transition flex items-center justify-center space-x-1.5"
              >
                {isApplyingPreset ? (
                  <span>Applying Questions...</span>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Apply This Preset</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Question Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl animate-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-bold text-slate-900 mb-1">
              {editingQuestion ? 'Edit Question' : 'Add Experience Question'}
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Frame questions in simple, conversational language. Chips help customers answer with 1 tap.
            </p>

            <form onSubmit={handleSaveQuestion} className="space-y-4">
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
                  className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-white"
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
                  {editingQuestion ? 'Update Question' : 'Save Question'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
