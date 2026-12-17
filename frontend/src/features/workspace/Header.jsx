import { History, Settings2 } from 'lucide-react';

export default function Header({ open }) {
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
        </nav>
      </div>
    </header>
  );
}
