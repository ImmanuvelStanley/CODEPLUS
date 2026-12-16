import { Github, History, Settings2 } from 'lucide-react';

export default function Header({ open }) {
  return (
    <header className="topbar">
      <div className="shell">
        <div className="wordmark"><img src="/mark.svg" width="35" height="35" alt="" />CodePlus</div>
        <nav aria-label="Workspace tools">
          <button className="quiet-button" onClick={() => open('history')} aria-label="Review history">
            <History size={17} /><span>History</span>
          </button>
          <button className="quiet-button" onClick={() => open('settings')} aria-label="Model settings">
            <Settings2 size={17} /><span>Settings</span>
          </button>
          <a className="icon-button" aria-label="CodePlus on GitHub" title="CodePlus on GitHub"
             href="https://github.com/ImmanuvelStanley/CODEPLUS" target="_blank" rel="noreferrer">
            <Github size={19} />
          </a>
        </nav>
      </div>
    </header>
  );
}
