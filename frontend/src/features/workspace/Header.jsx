import { Github, History, Settings2, Waves, Pause } from 'lucide-react';
import { useState } from 'react';

export default function Header({ open }) {
  const [reduced, setReduced] = useState(() => document.documentElement.dataset.motion === 'reduced');
  function changeMotion() {
    const next = reduced ? 'auto' : 'reduced';
    document.documentElement.dataset.motion = next;
    setReduced(!reduced);
    try { localStorage.setItem('codeplus.motion', next); } catch { /* Storage can be disabled. */ }
  }
  return (
    <header className="topbar">
      <div className="shell">
        <a className="wordmark" href="#workspace" aria-label="CodePlus workspace">
          <img src="/mark.svg" width="35" height="35" alt="" />
          <span>Code<b>Plus</b></span>
        </a>
        <nav aria-label="Workspace tools">
          <button className="quiet-button" onClick={() => open('history')} aria-label="Review history" title="Review history">
            <History size={17} /><span>History</span>
          </button>
          <button className="quiet-button" onClick={() => open('settings')} aria-label="Model settings" title="Model settings">
            <Settings2 size={17} /><span>Settings</span>
          </button>
          <button className="icon-button motion-toggle" onClick={changeMotion} aria-pressed={reduced}
            aria-label="Reduce motion" title={reduced ? 'Use system motion settings' : 'Reduce motion'}>
            {reduced ? <Pause size={17} /> : <Waves size={18} />}
          </button>
          <a className="icon-button" aria-label="CodePlus on GitHub" title="CodePlus on GitHub"
             href="https://github.com/ImmanuvelStanley/CODEPLUS" target="_blank" rel="noreferrer">
            <Github size={18} />
          </a>
        </nav>
      </div>
    </header>
  );
}
