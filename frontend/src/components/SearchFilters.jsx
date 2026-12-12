import { Search, RotateCcw } from 'lucide-react';

const CATEGORIES = ['', 'concert', 'conference', 'sports', 'theatre'];

export function SearchFilters({ filters, onChange, onSearch, onReset }) {
  function handleField(key, value) {
    onChange({ ...filters, [key]: value });
  }

  function handleSubmit(e) {
    e.preventDefault();
    onSearch(filters);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <div className="lg:col-span-2">
          <label className="mb-1 block text-xs font-medium text-slate-600">
            Search Name / Venue / Code
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={filters.q}
              onChange={(e) => handleField('q', e.target.value)}
              placeholder="e.g. Symphony, Arena, CON-2026"
              className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">Category</label>
          <select
            value={filters.category}
            onChange={(e) => handleField('category', e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm capitalize focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          >
            {CATEGORIES.map((cat) => (
              <option key={cat || 'all'} value={cat}>
                {cat ? cat.charAt(0).toUpperCase() + cat.slice(1) : 'All categories'}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">From Date</label>
          <input
            type="date"
            value={filters.startDate}
            onChange={(e) => handleField('startDate', e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">To Date</label>
          <input
            type="date"
            value={filters.endDate}
            onChange={(e) => handleField('endDate', e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Min $</label>
            <input
              type="number"
              min="0"
              step="1"
              value={filters.minPrice}
              onChange={(e) => handleField('minPrice', e.target.value)}
              placeholder="0"
              className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Max $</label>
            <input
              type="number"
              min="0"
              step="1"
              value={filters.maxPrice}
              onChange={(e) => handleField('maxPrice', e.target.value)}
              placeholder="500"
              className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
        <div className="flex flex-1 flex-wrap gap-2">
          <input
            type="text"
            value={filters.name}
            onChange={(e) => handleField('name', e.target.value)}
            placeholder="Filter by exact event name..."
            className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs focus:border-indigo-500 focus:outline-none sm:w-52"
          />
          <input
            type="text"
            value={filters.venue}
            onChange={(e) => handleField('venue', e.target.value)}
            placeholder="Filter by venue..."
            className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs focus:border-indigo-500 focus:outline-none sm:w-48"
          />
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700"
          >
            <Search className="h-3.5 w-3.5" />
            Search Events
          </button>
        </div>
      </div>
    </form>
  );
}
