import React from 'react';
import { Search, X } from 'lucide-react';

//Controlled search inputs for filtering notes 
export default function SearchBar({ value, onChange, placeholder = 'Search notes by title, content, symbols...' }) {
  return (
    <div className="search-bar">
      <Search size={18} className="search-bar-icon" aria-hidden="true" />
      <input
        type="text"
        className="search-bar-input"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label="Search notes"
      />
      {value && (
        <button
          type="button"
          className="search-bar-clear"
          onClick={() => onChange('')}
          title="Clear search"
          aria-label="Clear search"
        >
          <X size={15} />
        </button>
      )}
    </div>
  );
}
