import { Code2, ShieldCheck, Zap, Sparkles, FileText, TestTube2, Check } from 'lucide-react';

const symbols = {
  general: Code2, security: ShieldCheck, performance: Zap, 'clean-code': Sparkles,
  documentation: FileText, 'test-generation': TestTube2,
};

// The top layer changes with the review focus. The scan runs only during a request.
export default function ReviewArt({ mode, busy, complete }) {
  const Symbol = complete && !busy ? Check : symbols[mode] || Code2;
  return (
    <svg viewBox="0 0 150 130" className="review-art" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="cp-plate" x1="0" y1="0" x2="1" y2=".7">
          <stop stopColor="#b1a5ff" /><stop offset=".48" stopColor="#8163ff" /><stop offset="1" stopColor="#5131df" />
        </linearGradient>
        <linearGradient id="cp-edge">
          <stop stopColor="#855dff" /><stop offset=".5" stopColor="#6740d5" /><stop offset="1" stopColor="#3424a6" />
        </linearGradient>
        <linearGradient id="cp-glass" x2="1" y2="1">
          <stop stopColor="#fff" /><stop offset=".55" stopColor="#e2ddff" /><stop offset="1" stopColor="#afa3ff" />
        </linearGradient>
        <path id="cp-tile" d="M20 45Q13 41 20 37L67 12Q75 8 83 12L130 37Q137 41 130 45L83 70Q75 74 67 70Z" />
      </defs>
      <g className="art-layers">
        <use href="#cp-tile" y="45" fill="#ab9de5" opacity=".27" />
        <use href="#cp-tile" y="40" fill="url(#cp-glass)" stroke="#b7afff" />
        <g className="art-mid">
          <use href="#cp-tile" y="25" fill="#ad9cff" />
          <use href="#cp-tile" y="21" fill="url(#cp-glass)" stroke="#fff" strokeWidth="1.8" />
        </g>
        <g className="art-cap">
          <use href="#cp-tile" y="7" fill="url(#cp-edge)" />
          <use href="#cp-tile" y="4" fill="url(#cp-edge)" />
          <use href="#cp-tile" fill="url(#cp-plate)" stroke="#ffffffa0" strokeWidth="1.5" />
          <g transform="translate(75 41) scale(1 .78) rotate(-12) translate(-24 -24)">
            <Symbol key={complete && !busy ? 'done' : mode} className="art-symbol" width="48" height="48" color="white" strokeWidth={2.4} />
          </g>
          {busy && <path className="art-scan" d="m50 29 48 25" stroke="#b2fff4" strokeWidth="4" strokeLinecap="round" />}
        </g>
      </g>
      <path className="art-star" d="M122 3q1 10 10 10-9 1-10 10-1-9-10-10 9-1 10-10" fill="#7255ff" />
      <path className="art-star" d="M21 88q1 8 8 8-7 1-8 8-1-7-8-8 7-1 8-8" fill="#17ad9f" />
    </svg>
  );
}
