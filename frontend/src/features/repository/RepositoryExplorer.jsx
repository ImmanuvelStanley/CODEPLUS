import "../../styles/reviews.css";
import '../../styles/repository.css';
import React, { useState, useMemo, useRef } from 'react';
import { Code2, Image as ImageIcon, FileText, FolderGit2, Check, ArrowRight, ExternalLink, Filter, ListFilter } from 'lucide-react';
import { filterAndSortFiles } from '../../utils/fileFilters';

const API_BASE = import.meta.env.VITE_API_URL || '';

export default function RepositoryExplorer({ repoData, activeFilePath, onSelectFile, reviewMode }) {
  const [activeTab, setActiveTab] = useState('code');
  const latest = useRef(0);
  const [loadError, setLoadError] = useState('');
  const [loadingPath, setLoadingPath] = useState('');
  const [failedImages, setFailedImages] = useState({});
  const [showAll, setShowAll] = useState(false);

  const codeFiles = repoData.codeFiles || [];
  const imageFiles = repoData.imageFiles || [];

  // Apply filter/sort based on review mode
  const { sortedFiles, relevantCount, modeLabel } = useMemo(
    () => filterAndSortFiles(codeFiles, reviewMode),
    [codeFiles, reviewMode]
  );

  // Determine which files to display
  const hasFiltering = relevantCount < sortedFiles.length && reviewMode !== 'general';

  const handleFileClick = async (file) => {
    const selection = ++latest.current;
    setLoadError('');
    setLoadingPath('');

    if (file.inlineContent) {
      onSelectFile(file.inlineContent, file.path);
      return;
    }

    setLoadingPath(file.path);
    try {
      if (file.downloadUrl) {
        const res = await fetch(file.downloadUrl);
        if (!res.ok) throw new Error();
        const rawCode = await res.text();
        if (latest.current === selection) onSelectFile(rawCode, file.path);
      }
    } catch (err) {
      if (latest.current === selection) setLoadError('Could not load this file. Try another file.');
    } finally {
      if (latest.current === selection) setLoadingPath('');
    }
  };

  const handleImageError = (path) => {
    setFailedImages((prev) => ({ ...prev, [path]: true }));
  };

  const getProxiedImageUrl = (rawUrl) => {
    if (!rawUrl) return '';
    return `${API_BASE}/ai/github-proxy-asset?url=${encodeURIComponent(rawUrl)}`;
  };

  const renderFileCard = (file, index, isRelevant) => {
    const isSelected = activeFilePath === file.path;
    const isLoading = loadingPath === file.path;

    return (
      <div
        key={file.path}
        role="button" tabIndex={0}
        onKeyDown={event => { if (event.key === 'Enter') handleFileClick(file); }}
        onClick={() => handleFileClick(file)}
        className={`repo-file-card ${isSelected ? 'repo-file-card--selected' : ''} ${isRelevant ? 'repo-file-card--relevant' : ''}`}
        style={{
          padding: '12px 14px',
          borderRadius: 'var(--radius-sm)',
          background: isSelected ? 'var(--accent-light)' : 'var(--bg-tertiary)',
          border: isSelected ? '1.5px solid var(--accent-primary)' : '1px solid var(--border-subtle)',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          transition: 'all var(--transition-fast)',
        }}
      >
        <FileText size={16} color={isSelected ? 'var(--accent-primary)' : 'var(--text-muted)'} style={{ flexShrink: 0 }} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: '0.83rem', fontWeight: isSelected ? 700 : 600, color: isSelected ? 'var(--accent-primary)' : 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {file.name}
          </div>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {file.path}
          </div>
        </div>
        {isLoading ? (
          <span className="btn__spinner" style={{ width: 14, height: 14, borderColor: 'var(--accent-primary)' }} />
        ) : isSelected ? (
          <Check size={16} color="var(--accent-primary)" />
        ) : (
          <ArrowRight size={14} color="var(--text-muted)" />
        )}
      </div>
    );
  };

  return (
    <div className="glass-card" style={{ marginBottom: 24, border: '1px solid var(--accent-primary)' }}>
      <div className="glass-card__header" style={{ background: 'var(--accent-light)', borderBottom: '1px solid var(--border-subtle)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <FolderGit2 size={20} color="var(--accent-primary)" />
          <div>
            <div style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--text-primary)' }}>
              Repository Explorer: {repoData.repoName}
            </div>
            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
              Categorized tree view of project source files and media assets
            </div>
          </div>
        </div>

        {/* Tab Badges */}
        <div className="tab-bar">
          <button
            type="button"
            className={`tab-bar__item ${activeTab === 'code' ? 'tab-bar__item--active' : ''}`}
            onClick={() => setActiveTab('code')}
          >
            <Code2 size={16} />
            <span>Code Files</span>
            <span className="collapsible__badge" style={{ background: activeTab === 'code' ? 'var(--accent-primary)' : 'var(--bg-tertiary)', color: activeTab === 'code' ? '#ffffff' : 'var(--text-muted)' }}>
              {codeFiles.length}
            </span>
          </button>
          <button
            type="button"
            className={`tab-bar__item ${activeTab === 'images' ? 'tab-bar__item--active' : ''}`}
            onClick={() => setActiveTab('images')}
          >
            <ImageIcon size={16} />
            <span>Image Assets</span>
            <span className="collapsible__badge" style={{ background: activeTab === 'images' ? 'var(--accent-primary)' : 'var(--bg-tertiary)', color: activeTab === 'images' ? '#ffffff' : 'var(--text-muted)' }}>
              {imageFiles.length}
            </span>
          </button>
        </div>
      </div>

      <div className="glass-card__body" style={{ padding: 16 }}>
        {loadError && <p role="alert">{loadError}</p>}
        {/* TAB 1: CODE FILES */}
        {activeTab === 'code' && (
          <div>
            {/* Filter status bar */}
            {hasFiltering && (
              <div className="repo-filter-bar">
                <div className="repo-filter-bar__info">
                  <Filter size={14} />
                  <span>
                    Sorted for <strong>{modeLabel}</strong> — <strong>{relevantCount}</strong> relevant of {sortedFiles.length} files
                  </span>
                </div>
                <button
                  type="button"
                  className={`repo-filter-bar__toggle ${showAll ? 'repo-filter-bar__toggle--active' : ''}`}
                  onClick={() => setShowAll(!showAll)}
                  title={showAll ? 'Show sorted view with relevance groups' : 'Show all files in a flat list'}
                >
                  <ListFilter size={14} />
                  {showAll ? 'Grouped View' : 'Flat View'}
                </button>
              </div>
            )}

            {codeFiles.length === 0 ? (
              <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>No source code files detected in repository.</p>
            ) : hasFiltering && !showAll ? (
              /* Grouped view: relevant files first, then others */
              <>
                {relevantCount > 0 && (
                  <>
                    <div className="repo-file-group-label repo-file-group-label--relevant">
                      <span className="repo-file-group-dot repo-file-group-dot--relevant" />
                      Relevant for {modeLabel} ({relevantCount})
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))', gap: 10, marginBottom: 16 }}>
                      {sortedFiles.slice(0, relevantCount).map((file, i) => renderFileCard(file, i, true))}
                    </div>
                  </>
                )}

                {sortedFiles.length > relevantCount && (
                  <>
                    <div className="repo-file-group-label repo-file-group-label--other">
                      <span className="repo-file-group-dot repo-file-group-dot--other" />
                      Other Files ({sortedFiles.length - relevantCount})
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))', gap: 10 }}>
                      {sortedFiles.slice(relevantCount).map((file, i) => renderFileCard(file, i, false))}
                    </div>
                  </>
                )}
              </>
            ) : (
              /* Flat view: all files */
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))', gap: 10 }}>
                {sortedFiles.map((file, i) => renderFileCard(file, i, i < relevantCount))}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: IMAGE & MEDIA ASSETS */}
        {activeTab === 'images' && (
          <div>
            {imageFiles.length === 0 ? (
              <div className="empty-state" style={{ padding: '30px 20px' }}>
                <ImageIcon size={40} className="empty-state__icon" />
                <p className="empty-state__title">No Image Assets Found</p>
                <p className="empty-state__desc">This repository does not contain image files (.png, .jpg, .svg, .webp) in its directory structure.</p>
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 14 }}>
                {imageFiles.map((img) => {
                  const isFailed = failedImages[img.path];
                  const proxiedSrc = getProxiedImageUrl(img.downloadUrl);

                  return (
                    <div
                      key={img.path}
                      style={{
                        padding: 12,
                        borderRadius: 'var(--radius-sm)',
                        background: 'var(--bg-tertiary)',
                        border: '1px solid var(--border-subtle)',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        textAlign: 'center',
                      }}
                    >
                      <div style={{
                        width: '100%',
                        height: 120,
                        background: '#ffffff',
                        borderRadius: 6,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginBottom: 8,
                        overflow: 'hidden',
                        border: '1px solid var(--border-subtle)',
                        position: 'relative',
                      }}>
                        {isFailed ? (
                          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                            <ImageIcon size={28} color="var(--text-muted)" />
                            <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>Preview unavailable</span>
                          </div>
                        ) : (
                          <img
                            src={proxiedSrc}
                            alt={img.name}
                            style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                            onError={() => handleImageError(img.path)}
                          />
                        )}
                      </div>
                      <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-primary)', width: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={img.name}>
                        {img.name}
                      </span>
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: 6, width: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={img.path}>
                        {img.path}
                      </span>
                      <a
                        href={img.downloadUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn--ghost"
                        style={{ padding: '3px 8px', fontSize: '0.72rem', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                      >
                        <ExternalLink size={12} /> View Raw
                      </a>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

