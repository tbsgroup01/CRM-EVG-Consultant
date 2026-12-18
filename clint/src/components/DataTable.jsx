import React from 'react';
import { Loader } from 'lucide-react';

export const DataTable = ({ headers = [], rows = [], loading, emptyMessage = 'No records found.', onRowClick }) => {
  if (loading) {
    return (
      <div className="w-full py-10 flex justify-center items-center">
        <Loader className="h-8 w-8 animate-spin text-slate-600" />
      </div>
    );
  }

  if (rows.length === 0) {
    return (
      <div className="text-center py-12 bg-white/85 backdrop-blur-xl rounded-2xl border border-white/80 shadow-[0_8px_30px_rgba(15,23,42,0.04)]">
        <p className="text-slate-500 text-sm font-medium">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto w-full border border-slate-200/70 rounded-2xl bg-white/85 backdrop-blur-xl shadow-[0_8px_30px_rgba(15,23,42,0.04)]">
      <table className="min-w-full divide-y divide-slate-200/70 text-left text-sm">
        <thead className="bg-slate-50/80 text-slate-600 font-bold uppercase text-[11px] tracking-wider">
          <tr>
            {headers.map((h, i) => (
              <th key={i} className="px-4 sm:px-6 py-3.5">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 text-slate-800">
          {rows.map((row, i) => (
            <tr
              key={i}
              onClick={(e) => {
                if (e.target.tagName === 'INPUT' || e.target.closest('button') || e.target.closest('a')) return;
                if (onRowClick) onRowClick(row, i);
              }}
              className={`transition-colors duration-150 ${onRowClick ? 'cursor-pointer hover:bg-blue-50/50' : 'hover:bg-slate-50/70'}`}
            >
              {row.map((cell, j) => (
                <td key={j} className="px-4 sm:px-6 py-3 sm:py-4 whitespace-nowrap">{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
