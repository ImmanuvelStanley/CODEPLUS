import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

export default function CollapsibleSection({ title, icon, badge, children, defaultOpen = false }) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className={`collapsible ${isOpen ? 'collapsible--open' : 'collapsible--closed'}`}>
      <button
        type="button"
        className="collapsible__header"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
      >
        <div className="collapsible__title-group">
          {icon && <span className="collapsible__icon">{icon}</span>}
          <span className="collapsible__title">{title}</span>
          {badge !== undefined && badge !== null && (
            <span className="collapsible__badge">{badge}</span>
          )}
        </div>
        <ChevronDown
          size={18}
          className={`collapsible__chevron ${isOpen ? 'collapsible__chevron--open' : ''}`}
        />
      </button>
      {isOpen && (
        <div className="collapsible__content collapsible__content--open">
          <div className="collapsible__inner">
            {children}
          </div>
        </div>
      )}
    </div>
  );
}
