import React, { useState } from 'react';
import { Github, ArrowDownToLine } from 'lucide-react';
import { fetchGitHubFile } from '../../api/client';

export default function GitHubImport({ onImport }) {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleImport = async () => {
    if (!url.trim()) return;
    setLoading(true);
    setError('');

    try {
      const data = await fetchGitHubFile(url);
      onImport(data);
      setUrl('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') handleImport();
  };

  return (
    <div className="selector-section github-selector-section">
      <label className="selector-label" htmlFor="github-import-input">
        Import from GitHub
      </label>
      <div className="github-import-group">
        <span className="github-import-group__icon">
          <Github size={16} />
        </span>
        <input
          id="github-import-input"
          className="github-import__input"
          type="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Paste GitHub repository or file URL..."
          disabled={loading}
        />
        <button
          type="button"
          className="github-import-btn"
          onClick={handleImport}
          disabled={loading || !url.trim()}
          title="Import and load into editor"
        >
          {loading ? (
            <span className="btn__spinner" style={{ width: 13, height: 13 }} />
          ) : (
            <ArrowDownToLine size={15} />
          )}
        </button>
      </div>
      {error && (
        <p style={{ color: 'var(--error)', fontSize: '0.74rem', marginTop: 4, fontWeight: 600 }}>
          {error}
        </p>
      )}
    </div>
  );
}
