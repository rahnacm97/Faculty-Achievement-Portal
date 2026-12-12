import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Plus,
  Trash2,
  Save,
  Send,
  Upload,
  FileText,
  Eye,
  X,
  AlertTriangle,
  Loader2,
  Lock,
  RotateCcw,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { facultyApi } from '../services/api';
import { useFaculty } from '../context/FacultyContext';
import {
  CATEGORY_FORM_CONFIG,
  createEmptyEntry,
  getCategoryIcon,
  getEntryDisplayTitle,
} from '../utils/categoryConfig';
import StatusBadge from '../components/StatusBadge';
import ConfirmModal from '../components/ConfirmModal';
import FilePreviewModal from '../components/FilePreviewModal';

const ACCEPTED_TYPES = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
const MAX_FILE_BYTES = 10 * 1024 * 1024;

export default function CategoryFormPage() {
  const { categoryId } = useParams();
  const navigate = useNavigate();
  const { refreshDashboard } = useFaculty();

  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState(null);
  const [achievement, setAchievement] = useState(null);
  const [entries, setEntries] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [reviewHistory, setReviewHistory] = useState([]);
  const [canEdit, setCanEdit] = useState(true);
  const [canReopenToEdit, setCanReopenToEdit] = useState(false);

  const [savingDraft, setSavingDraft] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [reopening, setReopening] = useState(false);
  const [uploadingEntryId, setUploadingEntryId] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [reopenConfirmOpen, setReopenConfirmOpen] = useState(false);
  const [previewDoc, setPreviewDoc] = useState(null);
  const [validationErrors, setValidationErrors] = useState({});

  const loadDetails = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await facultyApi.get(`/categories/${categoryId}`);
      setCategory(data.category);
      setAchievement(data.achievement);
      setDocuments(data.documents || []);
      setReviewHistory(data.reviewHistory || []);
      setCanEdit(Boolean(data.canEdit));
      setCanReopenToEdit(Boolean(data.canReopenToEdit));

      const existingEntries = data.achievement?.entries || [];
      if (existingEntries.length > 0) {
        setEntries(existingEntries);
      } else {
        setEntries([createEmptyEntry(data.category.slug, data.category.formFields)]);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to load category details.');
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  }, [categoryId, navigate]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  const formConfig = category ? CATEGORY_FORM_CONFIG[category.slug] : null;
  const fields =
    category?.formFields?.length > 0
      ? category.formFields
      : formConfig?.fields || [
          { name: 'achievementTitle', label: 'Title', type: 'text', required: true },
          { name: 'date', label: 'Date', type: 'date', required: true },
          { name: 'description', label: 'Description', type: 'textarea', required: true, fullWidth: true },
        ];
  const allowGeneralDocuments = category?.allowSupportingDocuments !== false;
  const generalDocumentLabel =
    category?.documentLabel || formConfig?.documentLabel || 'Supporting Document';

  const handleFieldChange = (entryIdx, fieldName, value) => {
    setEntries((prev) =>
      prev.map((entry, idx) => (idx === entryIdx ? { ...entry, [fieldName]: value } : entry))
    );
    setValidationErrors((prev) => {
      const key = `${entryIdx}.${fieldName}`;
      if (!prev[key]) return prev;
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
  };

  const handleAddEntry = () => {
    setEntries((prev) => [...prev, createEmptyEntry(category.slug, fields)]);
  };

  const handleRemoveEntry = (entryIdx) => {
    if (entries.length === 1) {
      toast('At least one entry block is shown. Clear fields or go back to dashboard.');
      return;
    }
    setEntries((prev) => prev.filter((_, idx) => idx !== entryIdx));
  };

  const handleFileUpload = async (entryId, fileList, fieldName = '') => {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;

    for (const file of files) {
      if (!ACCEPTED_TYPES.includes(file.type)) {
        toast.error(`"${file.name}" is unsupported. Allowed: PDF, JPG, JPEG, PNG.`);
        return;
      }
      if (file.size > MAX_FILE_BYTES) {
        toast.error(`"${file.name}" exceeds the 10 MB size limit.`);
        return;
      }
    }

    const formData = new FormData();
    formData.append('entryId', entryId);
    if (fieldName) formData.append('fieldName', fieldName);
    files.forEach((f) => formData.append('files', f));

    setUploadingEntryId(fieldName ? `${entryId}:${fieldName}` : entryId);
    try {
      const { data } = await facultyApi.post(`/categories/${categoryId}/upload`, formData);
      const newDocs = data.documents || [];
      setDocuments((prev) => [...prev, ...newDocs]);
      setEntries((prev) =>
        prev.map((entry) => {
          if (entry.entryId !== entryId) return entry;
          const newIds = newDocs.map((d) => d._id);
          if (fieldName) {
            return {
              ...entry,
              [fieldName]: [...(Array.isArray(entry[fieldName]) ? entry[fieldName] : []), ...newIds],
            };
          }
          return {
            ...entry,
            attachments: [...(entry.attachments || []), ...newIds],
          };
        })
      );
      toast.success(data.message || 'Document uploaded.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'File upload failed.');
    } finally {
      setUploadingEntryId('');
    }
  };

  const handleRemoveDocument = async (doc) => {
    try {
      await facultyApi.delete(`/documents/${doc._id}`);
      setDocuments((prev) => prev.filter((d) => d._id !== doc._id));
      setEntries((prev) =>
        prev.map((entry) => {
          if (entry.entryId !== doc.entryId) return entry;
          const updated = {
            ...entry,
            attachments: (entry.attachments || []).filter((id) => id !== doc._id),
          };
          if (doc.fieldName && Array.isArray(updated[doc.fieldName])) {
            updated[doc.fieldName] = updated[doc.fieldName].filter((id) => id !== doc._id);
          }
          return updated;
        })
      );
      toast.success('Document removed.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not remove document.');
    }
  };

  const fetchDocumentBlob = useCallback(async (doc) => {
    const res = await facultyApi.get(`/documents/${doc._id}/download`, {
      responseType: 'blob',
    });
    return res.data;
  }, []);

  const validateEntriesClient = () => {
    const errs = {};
    entries.forEach((entry, idx) => {
      fields.forEach((field) => {
        if (field.type === 'checkbox') {
          const arr = Array.isArray(entry[field.name]) ? entry[field.name] : [];
          if (field.required && arr.length === 0) {
            errs[`${idx}.${field.name}`] = `Select at least one option for ${field.label}`;
          }
        } else if (field.type === 'file') {
          const arr = Array.isArray(entry[field.name]) ? entry[field.name] : [];
          const matchingDocs = documents.filter(
            (d) => d.entryId === entry.entryId && d.fieldName === field.name
          );
          if (field.required && arr.length === 0 && matchingDocs.length === 0) {
            errs[`${idx}.${field.name}`] = `Please upload a file for ${field.label}`;
          }
        } else {
          if (field.required && !String(entry[field.name] ?? '').trim()) {
            errs[`${idx}.${field.name}`] = `${field.label} is required`;
          }
          if (field.type === 'url' && entry[field.name]?.trim()) {
            try {
              new URL(entry[field.name].trim());
            } catch {
              errs[`${idx}.${field.name}`] = 'Enter a valid URL starting with http:// or https://';
            }
          }
        }
      });
    });
    setValidationErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSaveDraft = async () => {
    setSavingDraft(true);
    try {
      const { data } = await facultyApi.put(`/categories/${categoryId}/draft`, { entries });
      setAchievement(data.achievement);
      await refreshDashboard();
      toast.success(`${category.categoryName} saved as draft.`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save draft.');
    } finally {
      setSavingDraft(false);
    }
  };

  const handleRequestSubmit = () => {
    if (!validateEntriesClient()) {
      toast.error('Please fill all required fields before submitting.');
      return;
    }
    setConfirmOpen(true);
  };

  const handleConfirmSubmit = async () => {
    setSubmitting(true);
    try {
      await facultyApi.post(`/categories/${categoryId}/submit`, { entries });
      await refreshDashboard();
      toast.success(`${category.categoryName} submitted successfully!`);
      setConfirmOpen(false);
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmReopen = async () => {
    setReopening(true);
    try {
      const { data } = await facultyApi.post(`/categories/${categoryId}/reopen`);
      toast.success(data.message || 'Category reopened for editing.');
      setReopenConfirmOpen(false);
      await loadDetails();
      await refreshDashboard();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to reopen category.');
    } finally {
      setReopening(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-teal-600" />
      </div>
    );
  }

  if (!category || !achievement) return null;

  const Icon = getCategoryIcon(category.categoryIcon);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-navy-700 text-teal-300 flex items-center justify-center shrink-0">
            <Icon className="w-6 h-6" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl sm:text-2xl font-bold text-navy-900">
                {category.categoryName}
              </h1>
              <StatusBadge status={achievement.submissionStatus} />
            </div>
            <p className="mt-1 text-sm text-slate-500">{category.categoryDescription}</p>
          </div>
        </div>

        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 self-start"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </Link>
      </div>

      {/* Lock Notice or Rejection Remarks */}
      {!canEdit && (
        <div className="rounded-2xl bg-slate-100 border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-slate-700">
          <div className="flex items-center gap-3">
            <Lock className="w-5 h-5 text-slate-500 shrink-0" />
            <span>
              {canReopenToEdit
                ? 'This category is currently Submitted. Want to edit or add more entries before review?'
                : `This category has status "${achievement.submissionStatus}" and is locked from editing unless reopened by an administrator.`}
            </span>
          </div>
          {canReopenToEdit && (
            <button
              type="button"
              onClick={() => setReopenConfirmOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold shrink-0 self-start sm:self-auto"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Edit / Add More Entries
            </button>
          )}
        </div>
      )}

      {achievement.rejectionRemarks && (
        <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 flex items-start gap-3 text-sm text-rose-900">
          <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <div className="font-semibold">Administrator Review Remarks</div>
            <p className="mt-0.5">{achievement.rejectionRemarks}</p>
          </div>
        </div>
      )}

      {/* Entries List */}
      <div className="space-y-6">
        {entries.map((entry, entryIdx) => {
          const entryDocs = documents.filter((d) => d.entryId === entry.entryId && !d.fieldName);
          return (
            <div
              key={entry.entryId || entryIdx}
              className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs space-y-5"
            >
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-teal-700">
                    Entry #{entryIdx + 1}
                  </span>
                  <h2 className="text-base font-semibold text-navy-900">
                    {getEntryDisplayTitle(entry, fields)}
                  </h2>
                </div>
                {canEdit && entries.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveEntry(entryIdx)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Remove Entry
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {fields.map((field) => {
                  const errMsg = validationErrors[`${entryIdx}.${field.name}`];
                  const val = entry[field.name] ?? (field.type === 'checkbox' || field.type === 'file' ? [] : '');
                  const fieldDocs =
                    field.type === 'file'
                      ? documents.filter(
                          (d) => d.entryId === entry.entryId && d.fieldName === field.name
                        )
                      : [];

                  return (
                    <div
                      key={field.name}
                      className={
                        field.fullWidth || ['textarea', 'radio', 'checkbox', 'file'].includes(field.type)
                          ? 'sm:col-span-2'
                          : ''
                      }
                    >
                      <label className="block text-xs sm:text-sm font-medium text-slate-700 mb-1.5">
                        {field.label}{' '}
                        {field.required && <span className="text-rose-500">*</span>}
                      </label>

                      {field.type === 'select' ? (
                        <select
                          value={val}
                          disabled={!canEdit}
                          onChange={(e) => handleFieldChange(entryIdx, field.name, e.target.value)}
                          className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20 disabled:bg-slate-100"
                        >
                          <option value="">Select {field.label}</option>
                          {(field.options || []).map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      ) : field.type === 'radio' ? (
                        <div className="flex flex-wrap gap-2.5">
                          {(field.options || []).map((opt) => {
                            const checked = val === opt;
                            return (
                              <label
                                key={opt}
                                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs sm:text-sm cursor-pointer transition ${
                                  checked
                                    ? 'border-teal-600 bg-teal-50 text-teal-900 font-medium'
                                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                                } ${!canEdit ? 'opacity-70 cursor-not-allowed' : ''}`}
                              >
                                <input
                                  type="radio"
                                  name={`${entry.entryId}-${field.name}`}
                                  value={opt}
                                  checked={checked}
                                  disabled={!canEdit}
                                  onChange={() => handleFieldChange(entryIdx, field.name, opt)}
                                  className="text-teal-600 focus:ring-teal-500"
                                />
                                <span>{opt}</span>
                              </label>
                            );
                          })}
                        </div>
                      ) : field.type === 'checkbox' ? (
                        <div className="flex flex-wrap gap-2.5">
                          {(field.options || []).map((opt) => {
                            const selectedArr = Array.isArray(val) ? val : [];
                            const checked = selectedArr.includes(opt);
                            return (
                              <label
                                key={opt}
                                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs sm:text-sm cursor-pointer transition ${
                                  checked
                                    ? 'border-teal-600 bg-teal-50 text-teal-900 font-medium'
                                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                                } ${!canEdit ? 'opacity-70 cursor-not-allowed' : ''}`}
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  disabled={!canEdit}
                                  onChange={() => {
                                    const next = checked
                                      ? selectedArr.filter((item) => item !== opt)
                                      : [...selectedArr, opt];
                                    handleFieldChange(entryIdx, field.name, next);
                                  }}
                                  className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                                />
                                <span>{opt}</span>
                              </label>
                            );
                          })}
                        </div>
                      ) : field.type === 'file' ? (
                        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5">
                          {canEdit && (
                            <label className="cursor-pointer inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-dashed border-teal-500 bg-white hover:bg-teal-50 text-xs sm:text-sm font-medium text-teal-800 transition">
                              <Upload className="w-4 h-4" />
                              {uploadingEntryId === `${entry.entryId}:${field.name}`
                                ? 'Uploading...'
                                : 'Upload File(s) (PDF, JPG, PNG)'}
                              <input
                                type="file"
                                multiple
                                accept=".pdf,.jpg,.jpeg,.png"
                                disabled={uploadingEntryId === `${entry.entryId}:${field.name}`}
                                onChange={(e) => {
                                  handleFileUpload(entry.entryId, e.target.files, field.name);
                                  e.target.value = '';
                                }}
                                className="hidden"
                              />
                            </label>
                          )}
                          {fieldDocs.length > 0 ? (
                            <div className="space-y-1.5">
                              {fieldDocs.map((doc) => (
                                <div
                                  key={doc._id}
                                  className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg bg-white border border-slate-200 text-xs"
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    <FileText className="w-4 h-4 text-teal-600 shrink-0" />
                                    <span className="truncate font-medium text-slate-700">
                                      {doc.originalFileName}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-2 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => setPreviewDoc(doc)}
                                      className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-100 text-navy-700 hover:bg-slate-200 font-medium"
                                    >
                                      <Eye className="w-3.5 h-3.5" />
                                      Preview
                                    </button>
                                    {canEdit && (
                                      <button
                                        type="button"
                                        onClick={() => handleRemoveDocument(doc)}
                                        className="p-1 text-slate-400 hover:text-rose-600"
                                      >
                                        <X className="w-4 h-4" />
                                      </button>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className="text-xs text-slate-400">No file uploaded for this question.</div>
                          )}
                        </div>
                      ) : field.type === 'textarea' ? (
                        <textarea
                          rows={3}
                          value={val}
                          disabled={!canEdit}
                          placeholder={field.placeholder || ''}
                          onChange={(e) => handleFieldChange(entryIdx, field.name, e.target.value)}
                          className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20 disabled:bg-slate-100"
                        />
                      ) : (
                        <input
                          type={field.type || 'text'}
                          value={val}
                          disabled={!canEdit}
                          placeholder={field.placeholder || ''}
                          onChange={(e) => handleFieldChange(entryIdx, field.name, e.target.value)}
                          className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20 disabled:bg-slate-100"
                        />
                      )}

                      {errMsg && <p className="mt-1 text-xs text-rose-600">{errMsg}</p>}
                    </div>
                  );
                })}
              </div>

              {/* Supporting Document Upload */}
              {allowGeneralDocuments && (
                <div className="pt-4 border-t border-slate-100">
                  <label className="block text-xs sm:text-sm font-semibold text-navy-900 mb-2">
                    {generalDocumentLabel}
                    <span className="ml-2 text-xs font-normal text-slate-500">
                      (PDF, JPG, JPEG, PNG • Max 10 MB)
                    </span>
                  </label>

                {canEdit && (
                  <div className="flex items-center gap-3 mb-3">
                    <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-dashed border-teal-500 bg-teal-50/50 hover:bg-teal-50 text-xs sm:text-sm font-medium text-teal-800 transition">
                      <Upload className="w-4 h-4" />
                      {uploadingEntryId === entry.entryId ? 'Uploading...' : 'Attach File(s)'}
                      <input
                        type="file"
                        multiple
                        accept=".pdf,.jpg,.jpeg,.png"
                        disabled={uploadingEntryId === entry.entryId}
                        onChange={(e) => {
                          handleFileUpload(entry.entryId, e.target.files);
                          e.target.value = '';
                        }}
                        className="hidden"
                      />
                    </label>
                  </div>
                )}

                {entryDocs.length > 0 ? (
                  <div className="space-y-2">
                    {entryDocs.map((doc) => (
                      <div
                        key={doc._id}
                        className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <FileText className="w-4 h-4 text-teal-600 shrink-0" />
                          <span className="truncate font-medium text-slate-700">
                            {doc.originalFileName}
                          </span>
                          <span className="text-xs text-slate-400 shrink-0">
                            ({Math.round((doc.fileSize || 0) / 1024)} KB)
                          </span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => setPreviewDoc(doc)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-medium text-navy-700 hover:bg-slate-100"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            Preview
                          </button>
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => handleRemoveDocument(doc)}
                              className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                              title="Remove file"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                  ) : (
                    <p className="text-xs text-slate-400">No supporting documents attached yet.</p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Add Another Entry + Action Buttons */}
      {canEdit && (
        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <button
            type="button"
            onClick={handleAddEntry}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-teal-600 text-teal-700 hover:bg-teal-50 text-sm font-semibold transition"
          >
            <Plus className="w-4 h-4" />
            Add Another Entry
          </button>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/dashboard"
              className="px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Back to Dashboard
            </Link>

            <button
              type="button"
              onClick={handleSaveDraft}
              disabled={savingDraft || submitting}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-sm font-semibold transition disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              {savingDraft ? 'Saving...' : 'Save as Draft'}
            </button>

            <button
              type="button"
              onClick={handleRequestSubmit}
              disabled={savingDraft || submitting}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold transition shadow-xs disabled:opacity-60"
            >
              <Send className="w-4 h-4" />
              Submit Category
            </button>
          </div>
        </div>
      )}

      {/* Review History if any */}
      {reviewHistory.length > 0 && (
        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs">
          <h3 className="text-sm font-semibold text-navy-900 mb-3">Review History</h3>
          <div className="space-y-2.5">
            {reviewHistory.map((h) => (
              <div
                key={h._id}
                className="text-xs rounded-xl bg-slate-50 border border-slate-200 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div>
                  <span className="font-semibold text-navy-800">{h.adminName}</span> changed status
                  from <strong>{h.previousStatus}</strong> to <strong>{h.newStatus}</strong>
                  {h.remarks && <div className="mt-1 text-slate-600">Remarks: {h.remarks}</div>}
                </div>
                <span className="text-slate-400 shrink-0">
                  {new Date(h.reviewedAt).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <ConfirmModal
        open={confirmOpen}
        title={`Submit ${category.categoryName}?`}
        message={`Are you sure you want to submit ${category.categoryName}? Once submitted, you may not be able to edit this category unless it is reopened by the administrator.`}
        confirmLabel="Yes, Submit Category"
        loading={submitting}
        onConfirm={handleConfirmSubmit}
        onCancel={() => setConfirmOpen(false)}
      />

      <ConfirmModal
        open={reopenConfirmOpen}
        title={`Edit / Add More to ${category.categoryName}?`}
        message="This will move the category back to Draft status so you can edit existing entries or click Add Another Entry. Remember to click Submit Category again when you finish."
        confirmLabel="Yes, Reopen to Draft"
        loading={reopening}
        onConfirm={handleConfirmReopen}
        onCancel={() => setReopenConfirmOpen(false)}
      />

      <FilePreviewModal
        doc={previewDoc}
        fetchBlob={fetchDocumentBlob}
        onClose={() => setPreviewDoc(null)}
      />
    </div>
  );
}

