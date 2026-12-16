import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { ArrowRight, ArrowUp, BookOpen, Github, LockKeyhole, X } from 'lucide-react';
import Dialog from './components/Dialog';
import ReviewArt from './features/workspace/ReviewArt';
import Header from './features/workspace/Header';
import EditorPane from './features/workspace/EditorPane';
import ReviewSettings from './features/workspace/ReviewSettings';
import { PRESET_SNIPPETS } from './features/workspace/examples';
import { useWorkspace } from './hooks/useWorkspace';
import { getLanguageById } from './utils/languages';

const ReviewPanel = lazy(() => import('./features/reviews/ReviewPanel'));
const ReviewHistory = lazy(() => import('./features/reviews/ReviewHistory'));
const ExportOptions = lazy(() => import('./features/reviews/ExportOptions'));
const GitHubImport = lazy(() => import('./features/repository/GitHubImport'));
const RepositoryExplorer = lazy(() => import('./features/repository/RepositoryExplorer'));
const CompareModelModal = lazy(() => import('./features/models/CompareModelModal'));
const ModelSettingsModal = lazy(() => import('./features/models/ModelSettingsModal'));

const examples = {
  security: 'Input validation', performance: 'Duplicate transactions',
  'clean-code': 'Order processing', 'test-generation': 'Loyalty discounts',
};

export default function App() {
  const work = useWorkspace();
  const { source, review, busy, error, comparison } = work;
  const { code, language, reviewMode, file, repo } = source;
  const [dialog, open] = useState(null);
  const results = useRef(null);
  const editor = useRef(null);
  const close = () => open(null);
  const hasOutput = Boolean(review.result || comparison || error || busy);

  useEffect(() => {
    if (hasOutput) results.current?.scrollIntoView({ block: 'start' });
  }, [hasOutput]);

  const shortcut = event => {
    if (dialog || event.target.closest('dialog,.modal-backdrop,.modal-overlay')) return;
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      work.submit();
    }
  };

  return (
    <div className="workspace" onKeyDownCapture={shortcut}>
      <a className="skip" href="#workspace">Skip to editor</a>
      <Header open={open} />
      <main className="shell" id="workspace">
        <div className="workspace-heading">
          <div className="workspace-intro">
            <ReviewArt mode={reviewMode} busy={busy} complete={Boolean(review.result)} />
            <div>
              <h1>Code review<span aria-hidden="true">.</span></h1>
              <p>Paste code or import a file, then choose a review focus.</p>
            </div>
          </div>
          <div className="source-actions">
            <button className="cp-button" onClick={() => open('examples')}><BookOpen size={16} />Examples</button>
            <button className="cp-button" onClick={() => open('import')}><Github size={17} />Import from GitHub</button>
          </div>
        </div>
        {repo?.isRepoExplorer && (
          <Suspense fallback={<p>Loading files…</p>}>
            <RepositoryExplorer repoData={repo} activeFilePath={file} reviewMode={reviewMode}
              onSelectFile={(text, path) => work.loadFile(text, path, repo)} />
          </Suspense>
        )}
        <div className="work-grid" ref={editor} id="source" tabIndex={-1}>
          <EditorPane sample={source.sample} busy={busy} code={code} language={language} file={file} onChange={work.edit}
            issues={review.result?.issues} notify={work.notify} restore={work.restore} canRestore={work.canRestore} />
          <ReviewSettings language={language} mode={reviewMode} onLanguage={work.changeLanguage}
            onMode={work.changeMode} settings={work.settings} open={open} submit={work.submit}
            busy={busy} comparing={work.comparing} empty={!code.trim()} cancel={work.cancel} />
        </div>
        <p className="data-note">
          <LockKeyhole size={14} aria-hidden="true" />
          <span>Remove secrets before submitting. Reviews may send code to configured providers and save it in history.</span>
        </p>
        {hasOutput && (
          <section ref={results} className="results-section" aria-label="Review results" aria-busy={busy}>
            <div className="results-heading">
              <h2>Review results</h2>
              {review.result?.source === 'local' && <span className="local-badge">Local checks</span>}
              <div className="result-actions">
                <a href="#source" className="quiet-button back-to-editor" aria-label="Back to editor" title="Back to editor">
                  <ArrowUp size={16} /><span>Editor</span>
                </a>
                {review.result && <Suspense fallback={null}><ExportOptions result={review.result} code={code}
                  language={language} reviewMode={reviewMode} /></Suspense>}
                <button className="quiet-button" onClick={() => { work.reset(); editor.current?.focus({ preventScroll: true }); editor.current?.scrollIntoView(); }} aria-label="Close results"><X size={17} /></button>
              </div>
            </div>
            <Suspense fallback={<p role="status">Loading review…</p>}>
              <ReviewPanel result={review.result} isLoading={review.isLoading} error={error}
                originalCode={code} language={language} reviewMode={reviewMode}
                onApplyRefactor={text => { work.apply(text); editor.current.scrollIntoView(); }}
                comparisonData={comparison} isComparing={work.comparing}
                onSelectModelResult={review.restoreReview} onOpenModelPicker={() => open('compare')} />
            </Suspense>
          </section>
        )}
      </main>
      <Suspense fallback={<div className="notice" role="status">Loading…</div>}>
        {dialog === 'examples' && (
          <Dialog title="Try an example" onClose={close}>
            <div className="example-list">
              {Object.entries(PRESET_SNIPPETS).map(([id, example]) => (
                <button key={id} onClick={() => { work.loadExample(example); close(); }}>
                  <span>{examples[id]}</span>{getLanguageById(example.language).label}<ArrowRight size={16} />
                </button>
              ))}
            </div>
          </Dialog>
        )}
        {dialog === 'settings' && <ModelSettingsModal onClose={close} onSettingsSaved={work.saveSettings} />}
        {dialog === 'import' && (
          <Dialog title="Import from GitHub" onClose={close}>
            <GitHubImport onImport={data => {
              work.loadFile(typeof data === 'string' ? data : data.code || '', data.activeFilePath, data);
              close();
            }} />
          </Dialog>
        )}
        {dialog === 'history' && (
          <ReviewHistory history={review.history} clientIp={review.clientIp} onClose={close}
            onSelect={item => { work.loadHistory(item); close(); }}
            onClear={review.clearHistory} onDeleteOne={review.deleteHistoryItem} />
        )}
        {dialog === 'compare' && <CompareModelModal isOpen onClose={close} selectedModels={work.models}
          reviewMode={reviewMode} onConfirmComparison={work.compare} />}
      </Suspense>
      {work.notice && <div className="notice" key={work.notice} role="status">{work.notice}</div>}
    </div>
  );
}
