import { useState, useEffect, useCallback } from 'react';
import { RefreshCw, ShieldCheck } from 'lucide-react';
import { publicApi } from '../services/api';

export default function CaptchaBox({ value, onChange, onTokenChange, websiteValue, onWebsiteChange }) {
  const [challenge, setChallenge] = useState({ question: 'Loading challenge...', captchaToken: '' });
  const [loading, setLoading] = useState(false);

  const loadChallenge = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await publicApi.get('/captcha');
      setChallenge(data);
      onTokenChange(data.captchaToken);
      onChange('');
    } catch {
      setChallenge({ question: 'Failed to load challenge. Click refresh.', captchaToken: '' });
    } finally {
      setLoading(false);
    }
  }, [onTokenChange, onChange]);

  useEffect(() => {
    loadChallenge();
  }, [loadChallenge]);

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4">
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-navy-700">
          <ShieldCheck className="w-4 h-4 text-teal-600" />
          Human Verification
        </div>
        <button
          type="button"
          onClick={loadChallenge}
          disabled={loading}
          className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:text-teal-800"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          New Challenge
        </button>
      </div>

      {/* Honeypot field hidden from human users */}
      <input
        type="text"
        name="website"
        value={websiteValue || ''}
        onChange={(e) => onWebsiteChange?.(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        className="hidden"
        aria-hidden="true"
      />

      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="px-3.5 py-2 rounded-lg bg-white border border-slate-200 text-sm font-semibold text-navy-800 select-none">
          {challenge.question}
        </div>
        <input
          type="text"
          inputMode="numeric"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Enter answer"
          required
          className="w-full sm:w-44 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
        />
      </div>
    </div>
  );
}

