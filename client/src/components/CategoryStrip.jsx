import React from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

const CATEGORIES = [
  { name: 'Vegetables & Fruits', emoji: '🥦', color: 'bg-green-50 text-green-700 border-green-200' },
  { name: 'Dairy & Eggs',        emoji: '🥛', color: 'bg-blue-50 text-blue-700 border-blue-200' },
  { name: 'Staples & Grains',    emoji: '🌾', color: 'bg-yellow-50 text-yellow-700 border-yellow-200' },
  { name: 'Snacks & Beverages',  emoji: '🍿', color: 'bg-purple-50 text-purple-700 border-purple-200' },
  { name: 'Personal Care',       emoji: '🧴', color: 'bg-pink-50 text-pink-700 border-pink-200' },
  { name: 'Household',           emoji: '🏠', color: 'bg-slate-50 text-slate-700 border-slate-200' },
  { name: 'Meat & Seafood',      emoji: '🍗', color: 'bg-red-50 text-red-700 border-red-200' },
  { name: 'Bakery',              emoji: '🍞', color: 'bg-amber-50 text-amber-700 border-amber-200' },
  { name: 'Frozen Foods',        emoji: '❄️', color: 'bg-cyan-50 text-cyan-700 border-cyan-200' },
  { name: 'Baby & Kids',         emoji: '👶', color: 'bg-orange-50 text-orange-700 border-orange-200' },
];

export { CATEGORIES };

export default function CategoryStrip({ activeCategory, onSelect }) {
  return (
    <div className="border-b border-gray-100 bg-white">
      <div className="mx-auto max-w-7xl px-4">
        <div className="flex gap-2 overflow-x-auto py-3 scrollbar-hide">
          <button
            onClick={() => onSelect?.(null)}
            className={`flex shrink-0 items-center gap-1.5 rounded-full border px-4 py-1.5 text-sm font-medium transition-all ${
              !activeCategory
                ? 'border-brand-500 bg-brand-600 text-white'
                : 'border-gray-200 bg-white text-gray-600 hover:border-brand-300 hover:text-brand-600'
            }`}
          >
            🛒 All
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat.name}
              onClick={() => onSelect?.(cat.name)}
              className={`flex shrink-0 items-center gap-1.5 rounded-full border px-4 py-1.5 text-sm font-medium transition-all ${
                activeCategory === cat.name
                  ? 'border-brand-500 bg-brand-600 text-white'
                  : `${cat.color} hover:border-brand-300`
              }`}
            >
              <span>{cat.emoji}</span>
              <span className="whitespace-nowrap">{cat.name}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
