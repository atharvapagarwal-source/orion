import React from 'react';
import { Calendar, AlertCircle } from 'lucide-react';

interface DataDateSelectorProps {
  selectedDate: string;
  availableDates: string[];
  onDateChange: (date: string) => void;
  disabled?: boolean;
  error?: string | null;
}

function formatDateOption(dateStr: string): string {
  const d = new Date(`${dateStr}T00:00:00.000Z`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return `${dateStr} (${d.toLocaleDateString('en-IN', {
    timeZone: 'UTC',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })})`;
}

export const DataDateSelector: React.FC<DataDateSelectorProps> = ({
  selectedDate,
  availableDates,
  onDateChange,
  disabled = false,
  error = null,
}) => {
  return (
    <div className="flex flex-wrap items-center gap-2 bg-white border border-slate-200 rounded-xl px-3 py-2 shadow-sm">
      <div className="flex items-center space-x-1.5 text-xs font-semibold text-slate-700">
        <Calendar className="w-3.5 h-3.5 text-teal-600" />
        <label htmlFor="shared-data-date">Data date:</label>
      </div>

      {error ? (
        <span className="inline-flex items-center gap-1 text-xs font-medium text-rose-700" title={error}>
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>Date query error</span>
        </span>
      ) : availableDates.length === 0 ? (
        <span className="text-xs font-mono text-slate-500">No reading dates available</span>
      ) : (
        <select
          id="shared-data-date"
          value={selectedDate}
          disabled={disabled}
          onChange={(e) => onDateChange(e.target.value)}
          className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-mono text-slate-900 focus:outline-none focus:border-teal-600 disabled:opacity-50 cursor-pointer"
        >
          {availableDates.map((d) => (
            <option key={d} value={d}>
              {formatDateOption(d)}
            </option>
          ))}
        </select>
      )}
    </div>
  );
};
