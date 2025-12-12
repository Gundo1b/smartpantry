import React from 'react';
import { InventoryItem } from '../types';

interface InventoryViewProps {
  items: InventoryItem[];
  onRemove: (id: string) => void;
  onClear: () => void;
}

const InventoryView: React.FC<InventoryViewProps> = ({ items, onRemove, onClear }) => {
  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-gray-400 text-center p-6">
        <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 mb-4 opacity-50 animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
        </svg>
        <p className="text-lg font-medium">Your pantry is empty</p>
        <p className="text-sm">Scan groceries or add items manually to get started.</p>
      </div>
    );
  }

  return (
    <div className="pb-24">
      <div className="flex justify-between items-center mb-4 px-1">
        <h2 className="text-lg font-semibold text-slate-800">Your Items ({items.length})</h2>
        <button 
          onClick={onClear}
          className="text-xs text-red-500 font-medium hover:text-red-700"
        >
          Clear All
        </button>
      </div>
      <div className="grid grid-cols-1 gap-3">
        {items.map((item) => (
          <div 
            key={item.id} 
            className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex justify-between items-center animate-fadeIn"
          >
            <div>
              <p className="font-medium text-slate-800 capitalize">{item.name}</p>
              <p className="text-xs text-slate-400">Added {new Date(item.addedAt).toLocaleDateString()}</p>
            </div>
            <button 
              onClick={() => onRemove(item.id)}
              className="p-2 text-slate-400 hover:text-red-500 transition-colors"
              aria-label="Remove item"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default InventoryView;