import { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Save,
  RotateCcw,
  Loader2,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../services/api';
import ConfirmModal from '../components/ConfirmModal';

const FIELD_TYPES = [
  { value: 'text', label: 'Short Text' },
  { value: 'textarea', label: 'Long Text / Paragraph' },
  { value: 'number', label: 'Number' },
  { value: 'date', label: 'Date' },
  { value: 'url', label: 'Website / Link' },
  { value: 'select', label: 'Dropdown' },
  { value: 'radio', label: 'Single Choice (Radio)' },
  { value: 'checkbox', label: 'Multiple Choice (Checkboxes)' },
  { value: 'file', label: 'File Upload Question' },
];

const OPTION_TYPES = new Set(['select', 'radio', 'checkbox']);

export default function AdminCategoryFormBuilderPage() {
  const { id } = useParams();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const [category, setCategory] = useState(null);
  const [hasBuiltInDefault, setHasBuiltInDefault] = useState(false);
  const [fields, setFields] = useState([]);
  const [allowSupportingDocuments, setAllowSupportingDocuments] = useState(true);
  const [documentLabel, setDocumentLabel] = useState('Supporting Document');
  const [newOptionInputs, setNewOptionInputs] = useState({});

  const loadCategory = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await adminApi.get(`/categories/${id}`);
      setCategory(data.category);
      setHasBuiltInDefault(Boolean(data.hasBuiltInDefault));
      setFields(data.category.formFields || []);
      setAllowSupportingDocuments(data.category.allowSupportingDocuments !== false);
      setDocumentLabel(data.category.documentLabel || 'Supporting Document');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to load category form.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadCategory();
  }, [loadCategory]);

  const handleAddField = (type = 'text') => {
    const typeLabel = FIELD_TYPES.find((t) => t.value === type)?.label || 'Question';
    const newField = {
      name: '',
      label: `New ${typeLabel}`,
      type,
      required: false,
      options: OPTION_TYPES.has(type) ? ['Option 1', 'Option 2'] : [],
      placeholder: '',
      fullWidth: ['textarea', 'radio', 'checkbox', 'file'].includes(type),
    };
    setFields((prev) => [...prev, newField]);
  };

  const updateField = (idx, patch) => {
    setFields((prev) =>
      prev.map((f, i) => {
        if (i !== idx) return f;
        const next = { ...f, ...patch };
        if (patch.type && OPTION_TYPES.has(patch.type) && (!next.options || next.options.length === 0)) {
          next.options = ['Option 1', 'Option 2'];
        }
        return next;
      })
    );
  };

  const moveField = (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= fields.length) return;
    setFields((prev) => {
      const copy = [...prev];
      [copy[idx], copy[target]] = [copy[target], copy[idx]];
      return copy;
    });
  };

  const removeField = (idx) => {
    if (fields.length <= 1) {
      toast.error('A category form must have at least one question/field.');
      return;
    }
    setFields((prev) => prev.filter((_, i) => i !== idx));
  };

  const addOptionToField = (idx) => {
    const val = (newOptionInputs[idx] || '').trim();
    if (!val) return;
    setFields((prev) =>
      prev.map((f, i) =>
        i === idx
          ? { ...f, options: [...(f.options || []), val] }
          : f
      )
    );
    setNewOptionInputs((prev) => ({ ...prev, [idx]: '' }));
  };

  const removeOptionFromField = (fieldIdx, optIdx) => {
    setFields((prev) =>
      prev.map((f, i) =>
        i === fieldIdx
          ? { ...f, options: (f.options || []).filter((_, oi) => oi !== optIdx) }
          : f
      )
    );
  };

  const updateOptionText = (fieldIdx, optIdx, text) => {
    setFields((prev) =>
      prev.map((f, i) =>
        i === fieldIdx
          ? {
              ...f,
              options: (f.options || []).map((o, oi) => (oi === optIdx ? text : o)),
            }
          : f
      )
    );
  };

  const handleSave = async () => {
    for (const f of fields) {
      if (!f.label.trim()) {
        toast.error('Every question/field must have a label.');
        return;
      }
      if (OPTION_TYPES.has(f.type) && (!f.options || f.options.filter((o) => o.trim()).length === 0)) {
        toast.error(`Please add at least one option for "${f.label}".`);
        return;
      }
    }

    setSaving(true);
    try {
      const { data } = await adminApi.put(`/categories/${id}/form`, {
        allowSupportingDocuments,
        documentLabel,
        formFields: fields,
      });
      setCategory(data.category);
      setFields(data.category.formFields || []);
      toast.success(data.message || 'Category form saved!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save form questions.');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmReset = async () => {
    setResetting(true);
    try {
      const { data } = await adminApi.post(`/categories/${id}/form/reset`);
      setCategory(data.category);
      setFields(data.category.formFields || []);
      setAllowSupportingDocuments(data.category.allowSupportingDocuments !== false);
      setDocumentLabel(data.category.documentLabel || 'Supporting Document');
      setResetConfirmOpen(false);
      toast.success(data.message || 'Reset to default questions.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Reset failed.');
    } finally {
      setResetting(false);
    }
  };

  if (loading) {
    return (
      <div className="py-16 flex justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-teal-600" />
      </div>
    );
  }

  if (!category) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            to="/admin/categories"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:text-teal-800 mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Categories
          </Link>
          <h1 className="text-2xl font-bold text-navy-900">
            Customize Form: {category.categoryName}
          </h1>
          <p className="text-sm text-slate-500">
            Edit, reorder, remove, or add new questions (text, dropdown, choice, multiple choice, and file upload)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {hasBuiltInDefault && (
            <button
              type="button"
              onClick={() => setResetConfirmOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs sm:text-sm font-medium text-slate-700"
            >
              <RotateCcw className="w-4 h-4" />
              Reset Default
            </button>
          )}
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs sm:text-sm font-semibold disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Form Questions'}
          </button>
        </div>
      </div>

      {/* Supporting Document Settings */}
      <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
        <div>
          <label className="inline-flex items-center gap-2.5 text-sm font-semibold text-navy-900 cursor-pointer">
            <input
              type="checkbox"
              checked={allowSupportingDocuments}
              onChange={(e) => setAllowSupportingDocuments(e.target.checked)}
              className="w-4 h-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
            />
            Show General Supporting Document Upload Section per Entry
          </label>
          <p className="text-xs text-slate-500 mt-1">
            You can also add dedicated File Upload questions anywhere in the form below.
          </p>
        </div>

        {allowSupportingDocuments && (
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Supporting Document Section Label
            </label>
            <input
              type="text"
              value={documentLabel}
              onChange={(e) => setDocumentLabel(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        )}
      </div>

      {/* Fields List */}
      <div className="space-y-4">
        {fields.map((field, idx) => {
          const hasOptions = OPTION_TYPES.has(field.type);
          return (
            <div
              key={`${field.name || 'new'}-${idx}`}
              className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <span className="text-xs font-bold uppercase tracking-wider text-teal-700">
                  Question #{idx + 1}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => moveField(idx, -1)}
                    disabled={idx === 0}
                    className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                    title="Move Up"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveField(idx, 1)}
                    disabled={idx === fields.length - 1}
                    className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                    title="Move Down"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeField(idx)}
                    className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50"
                    title="Delete Question"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Question / Field Label <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={field.label}
                    onChange={(e) => updateField(idx, { label: e.target.value })}
                    placeholder="Enter question or field title"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Input Type
                  </label>
                  <select
                    value={field.type}
                    onChange={(e) => updateField(idx, { type: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    {FIELD_TYPES.map((ft) => (
                      <option key={ft.value} value={ft.value}>
                        {ft.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {!hasOptions && field.type !== 'file' && field.type !== 'date' && (
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Placeholder / Helper Text (Optional)
                  </label>
                  <input
                    type="text"
                    value={field.placeholder || ''}
                    onChange={(e) => updateField(idx, { placeholder: e.target.value })}
                    placeholder="e.g., Enter value..."
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              )}

              {hasOptions && (
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-3">
                  <div className="text-xs font-semibold text-navy-900">
                    Choice Options ({field.type === 'checkbox' ? 'Faculty can select multiple' : 'Faculty selects one'})
                  </div>

                  <div className="space-y-2">
                    {(field.options || []).map((opt, optIdx) => (
                      <div key={optIdx} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={opt}
                          onChange={(e) => updateOptionText(idx, optIdx, e.target.value)}
                          className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => removeOptionFromField(idx, optIdx)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newOptionInputs[idx] || ''}
                      onChange={(e) =>
                        setNewOptionInputs((p) => ({ ...p, [idx]: e.target.value }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addOptionToField(idx);
                        }
                      }}
                      placeholder="Add another option..."
                      className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => addOptionToField(idx)}
                      className="px-3 py-1.5 rounded-lg bg-navy-700 text-white text-xs font-semibold hover:bg-navy-800"
                    >
                      + Add Option
                    </button>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-5 pt-1 text-xs font-medium text-slate-700">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(field.required)}
                    onChange={(e) => updateField(idx, { required: e.target.checked })}
                    className="w-4 h-4 rounded border-slate-300 text-teal-600"
                  />
                  Required Question
                </label>

                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(field.fullWidth)}
                    onChange={(e) => updateField(idx, { fullWidth: e.target.checked })}
                    className="w-4 h-4 rounded border-slate-300 text-teal-600"
                  />
                  Full Width Row
                </label>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Question Toolbar */}
      <div className="rounded-2xl bg-slate-100 border border-dashed border-slate-300 p-5 space-y-3">
        <div className="text-xs font-bold uppercase tracking-wider text-navy-800">
          Add Extra Question / Data Field
        </div>
        <div className="flex flex-wrap gap-2">
          {FIELD_TYPES.map((ft) => (
            <button
              key={ft.value}
              type="button"
              onClick={() => handleAddField(ft.value)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-300 hover:border-teal-500 hover:text-teal-700 text-xs font-semibold text-navy-900 transition"
            >
              <Plus className="w-3.5 h-3.5 text-teal-600" />
              {ft.label}
            </button>
          ))}
        </div>
      </div>

      <ConfirmModal
        open={resetConfirmOpen}
        title="Reset to Default Questions?"
        message={`This will restore the original default fields for ${category.categoryName} and replace your custom question edits.`}
        confirmLabel="Yes, Reset Questions"
        variant="danger"
        loading={resetting}
        onConfirm={handleConfirmReset}
        onCancel={() => setResetConfirmOpen(false)}
      />
    </div>
  );
}
