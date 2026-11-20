import React from 'react';
import { Github } from 'lucide-react';

export default function Header() {
  return (
    <header className="app-header app-header--3d">
      <div className="app-header__brand">
        {/* 3D Floating Isometric Code Symbol */}
        <div className="brand-logo-3d" title="CODEPLUS">
          {/* Ambient Glow Aura */}
          <div className="brand-logo-3d__glow" />
          
          {/* Ground Float Shadow */}
          <div className="brand-logo-3d__ground-shadow" />
          
          {/* 3D Floating Levitation Box */}
          <div className="brand-logo-3d__float-wrap">
            <div className="brand-logo-3d__box">
              <div className="brand-logo-3d__edge brand-logo-3d__edge--bottom" />
              <div className="brand-logo-3d__edge brand-logo-3d__edge--right" />
              <div className="brand-logo-3d__face">
                <span className="brand-logo-3d__code-symbol">&lt;/&gt;</span>
                <div className="brand-logo-3d__glass-sheen" />
              </div>
            </div>
          </div>
          
          {/* 3D Dual Orbital Rings */}
          <div className="brand-logo-3d__orbit brand-logo-3d__orbit--outer" />
          <div className="brand-logo-3d__orbit brand-logo-3d__orbit--inner" />
        </div>

        <div className="app-header__text-block">
          <div className="app-header__title-row">
            <h1 className="app-header__title" title="CODEPLUS">
              <span className="brand-wordmark__code">CODE</span>
              <span className="app-header__title-accent brand-wordmark__plus">PLUS</span>
            </h1>
          </div>
          <p className="app-header__subtitle">
            Automated code review, security analysis & performance optimization.
          </p>
        </div>
      </div>

      <div className="app-header__actions">
        <a
          href="https://github.com"
          target="_blank"
          rel="noopener noreferrer"
          className="btn-3d btn-3d--icon"
          title="GitHub Repository"
        >
          <Github size={18} />
        </a>
      </div>
    </header>
  );
}

