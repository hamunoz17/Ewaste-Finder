import React from 'react';
import { AVAILABLE_STATES, TargetState } from '../types';
import { Check } from 'lucide-react';

interface StateSelectorProps {
  selectedStates: TargetState[];
  onChange: (states: TargetState[]) => void;
  disabled: boolean;
}

export const StateSelector: React.FC<StateSelectorProps> = ({ selectedStates, onChange, disabled }) => {
  const toggleState = (state: TargetState) => {
    if (selectedStates.includes(state)) {
      onChange(selectedStates.filter(s => s !== state));
    } else {
      onChange([...selectedStates, state]);
    }
  };

  return (
    <div className="space-y-3">
      <label className="block text-sm font-medium text-slate-700">Estados Objetivo</label>
      <div className="flex flex-wrap gap-2">
        {AVAILABLE_STATES.map((state) => {
          const isSelected = selectedStates.includes(state);
          return (
            <button
              key={state}
              onClick={() => toggleState(state)}
              disabled={disabled}
              className={`
                relative inline-flex items-center px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200
                ${isSelected 
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-200 border border-blue-600' 
                  : 'bg-white text-slate-600 border border-slate-200 hover:border-blue-300 hover:bg-slate-50'
                }
                ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
              `}
            >
              {isSelected && <Check size={14} className="mr-1.5" />}
              {state}
            </button>
          );
        })}
      </div>
      <p className="text-xs text-slate-500">
        Selecciona uno o más estados donde deseas buscar cargas de eWaste.
      </p>
    </div>
  );
};