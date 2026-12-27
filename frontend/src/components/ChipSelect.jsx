import React, { useId } from 'react';
import { optionLabel, optionValue } from '../utils/formLayout.js';

// A short list of choices as buttons. Clicking the chosen one again clears it, unless it is required.
export default function ChipSelect({ label, options, value, onChange, required, disabled }) {
    const name = useId();
    return (
        <div role="radiogroup" aria-label={label} aria-required={required || undefined} className="flex flex-wrap gap-2">
            {options.map((option) => {
                const v = optionValue(option);
                return (
                    <label key={v} className="form-chip">
                        <input
                            type="radio"
                            name={name}
                            value={v}
                            checked={value === v}
                            required={required}
                            disabled={disabled}
                            onChange={() => onChange(v)}
                            onClick={() => { if (value === v && !required) onChange(''); }}
                        />
                        <span>{optionLabel(option)}</span>
                    </label>
                );
            })}
        </div>
    );
}
