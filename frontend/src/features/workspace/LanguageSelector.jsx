import React, { useState, useRef, useEffect, useMemo } from 'react';
import { LANGUAGES, getLanguageById } from '../../utils/languages';
import { ChevronDown, Check, Search, X } from 'lucide-react';

export default function LanguageSelector({ selected, onChange }) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [highlightIndex, setHighlightIndex] = useState(0);

  const containerRef = useRef(null);
  const searchInputRef = useRef(null);
  const listRef = useRef(null);

  const currentLang = getLanguageById(selected) || LANGUAGES[0];

  // Filter languages based on search query in a single unified column
  const filteredLanguages = useMemo(() => {
    if (!search.trim()) return LANGUAGES;
    const q = search.toLowerCase().trim();
    return LANGUAGES.filter((lang) => {
      return (
        lang.label.toLowerCase().includes(q) ||
        lang.id.toLowerCase().includes(q)
      );
    });
  }, [search]);

  // Reset highlight index when filtered list changes
  useEffect(() => {
    setHighlightIndex(0);
  }, [filteredLanguages.length]);

  useEffect(() => {
    listRef.current?.children[highlightIndex]?.scrollIntoView({ block: 'nearest' });
  }, [highlightIndex]);

  // Click outside to close dropdown
  useEffect(() => {
    function handleClickOutside(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
        setSearch('');
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('touchstart', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [isOpen]);

  // Auto-focus search input when opened
  useEffect(() => {
    if (isOpen) {
      const timeout = setTimeout(() => {
        if (searchInputRef.current) {
          searchInputRef.current.focus();
        }
      }, 50);
      return () => clearTimeout(timeout);
    } else {
      setSearch('');
    }
  }, [isOpen]);

  const handleSelect = (langId) => {
    onChange(langId);
    setIsOpen(false);
    setSearch('');
  };

  // Keyboard navigation
  const handleKeyDown = (e) => {
    if (!isOpen) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
        e.preventDefault();
        setIsOpen(true);
      }
      return;
    }

    if (e.key === 'Escape') {
      e.preventDefault();
      setIsOpen(false);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightIndex((prev) => (prev + 1 < filteredLanguages.length ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightIndex((prev) => (prev - 1 >= 0 ? prev - 1 : filteredLanguages.length - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredLanguages[highlightIndex]) {
        handleSelect(filteredLanguages[highlightIndex].id);
      }
    }
  };

  return (
    <div className="selector-section lang-selector-wrapper" ref={containerRef} onKeyDown={handleKeyDown}>
      <label className="selector-label" id="lang-select-label" htmlFor="language-select">Language</label>

      {/* Trigger Button */}
      <button
        type="button"
        id="language-select"
        className={`lang-custom-trigger ${isOpen ? 'lang-custom-trigger--open' : ''}`}
        onClick={() => setIsOpen(!isOpen)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={`Language, ${currentLang.label}`}
      >
        <span className="lang-trigger-name" key={selected}>{currentLang.label}</span>

        <ChevronDown
          size={16}
          className={`lang-trigger-chevron ${isOpen ? 'lang-trigger-chevron--rotated' : ''}`}
        />
      </button>

      {/* Animated Dropdown Menu */}
      {isOpen && (
        <div className="lang-dropdown-panel" role="listbox" tabIndex={-1} style={{ backgroundColor: '#ffffff', opacity: 1 }}>
          {/* Search Header */}
          <div className="lang-dropdown-search-box">
            <Search size={14} className="lang-search-icon" />
            <input
              ref={searchInputRef}
              type="text"
              className="lang-search-input"
              aria-label="Search languages" placeholder="Search languages…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onClick={(e) => e.stopPropagation()}
            />
            {search && (
              <button
                type="button"
                className="lang-search-clear"
                onClick={(e) => {
                  e.stopPropagation();
                  setSearch('');
                  searchInputRef.current?.focus();
                }}
                title="Clear search"
              >
                <X size={12} />
              </button>
            )}
          </div>

          {/* Single Column Language Options List */}
          <div className="lang-options-scroll" ref={listRef}>
            {filteredLanguages.length === 0 ? (
              <div className="lang-options-empty">
                <span>No matching languages</span>
              </div>
            ) : (
              filteredLanguages.map((lang, idx) => {
                const isSelected = lang.id === selected;
                const isHighlighted = idx === highlightIndex;

                return (
                  <button
                    key={lang.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    className={`lang-option-item ${isSelected ? 'lang-option-item--selected' : ''} ${
                      isHighlighted ? 'lang-option-item--highlighted' : ''
                    }`}
                    style={{ '--item-idx': idx }}
                    onClick={() => handleSelect(lang.id)}
                    onMouseEnter={() => setHighlightIndex(idx)}
                  >
                    <span className="lang-option-label">{lang.label}</span>

                    {isSelected && (
                      <span className="lang-option-check-wrap">
                        <Check size={14} className="lang-option-check" />
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
