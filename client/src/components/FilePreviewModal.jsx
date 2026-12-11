import { useEffect, useState } from 'react';
import { Download, X, FileText, Loader2 } from 'lucide-react';

export default function FilePreviewModal({ doc, fetchBlob, onClose }) {
  const [objectUrl, setObjectUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!doc) return;
    let urlToRevoke = '';
    let active = true;

    async function load() {
      setLoading(true);
      setError('');
      try {
        const blob = await fetchBlob(doc);
        if (!active) return;
        urlToRevoke = URL.createObjectURL(blob);
        setObjectUrl(urlToRevoke);
      } catch {
        if (active) setError('Unable to load document preview.');
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
      if (urlToRevoke) URL.revokeObjectURL(urlToRevoke);
    };
  }, [doc, fetchBlob]);

  if (!doc) return null;

  const isPdf = doc.fileType === 'application/pdf' || doc.fileExtension === 'pdf';

  const handleDownload = () => {
    if (!objectUrl) return;
    const a = document.createElement('a');
    a.href = objectUrl;
    a.download = doc.originalFileName || 'document';
    a.click();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
      <div className="w-full max-w-4xl h-[85vh] rounded-2xl bg-white shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-2.5 min-w-0">
            <FileText className="w-5 h-5 text-teal-600 shrink-0" />
            <span className="text-sm font-semibold text-navy-900 truncate">
              {doc.originalFileName}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {objectUrl && (
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-teal-600 text-white hover:bg-teal-700"
              >
                <Download className="w-3.5 h-3.5" />
                Download
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 bg-slate-100 flex items-center justify-center overflow-auto p-4">
          {loading ? (
            <div className="flex flex-col items-center gap-2 text-slate-500">
              <Loader2 className="w-7 h-7 animate-spin text-teal-600" />
              <span className="text-sm">Loading secure document preview...</span>
            </div>
          ) : error ? (
            <div className="text-sm text-rose-600 bg-rose-50 px-4 py-3 rounded-lg border border-rose-200">
              {error}
            </div>
          ) : isPdf ? (
            <iframe
              src={objectUrl}
              title={doc.originalFileName}
              className="w-full h-full rounded-lg border border-slate-200 bg-white"
            />
          ) : (
            <img
              src={objectUrl}
              alt={doc.originalFileName}
              className="max-w-full max-h-full object-contain rounded-lg shadow-md bg-white"
            />
          )}
        </div>
      </div>
    </div>
  );
}

