import React from 'react';
import { Check, Palette } from 'lucide-react';
import { NOTE_COLORS } from '../utils/storage';
// color switch picker for note card backgrounds
export default function ColorPicker({ value, onChange, compact = false }) {
  const isPreset = NOTE_COLORS.some((c) => c.value.toLowerCase() === (value || '').toLowerCase());
  return (
    <div className={`color-picker ${compact ? 'color-picker--compact' : ''}`}>
      <div className="color-picker-swatches" role="group" aria-label="Note background color">
        {NOTE_COLORS.map((c) => {
          const active = (value || '#FFFFFF').toLowerCase() === c.value.toLowerCase();
          return (
            <button
              key={c.value}
              type="button"
              className={`color-swatch ${active ? 'active' : ''}`}
              style={{ backgroundColor: c.value }}
              title={c.name}
              aria-label={`Set color ${c.name}`}
              onClick={() => onChange(c.value)}>
              {active && <Check size={14} color="#24212D" strokeWidth={2.5} />}
            </button>
          );
        })}
        <label
          className={`color-swatch color-swatch--custom ${!isPreset && value ? 'active' : ''}`}
          title="Custom Color"
          aria-label="Choose custom background color"
          style={!isPreset && value ? { backgroundColor: value } : undefined}>
          <Palette size={14} />
          <input
            type="color"
            value={value && value.startsWith('#') ? value : '#FFFFFF'}
            onChange={(e) => onChange(e.target.value)}
            className="sr-only-color-input"/>
        </label>
      </div>
    </div>
  );
}
