import React from 'react';

export const Select = ({ label, id, options = [], register, errors, containerClassName = "mb-4", className = "", ...rest }) => (
  <div className={containerClassName}>
    {label && <label htmlFor={id} className="block text-sm font-semibold text-gray-700 mb-1">{label}</label>}
    <select
      id={id}
      {...(register ? register(id) : {})}
      {...rest}
      className={`w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm text-slate-900 bg-slate-50/70 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all ${className}`}
    >
      {options.map(opt => (
        <option key={opt.value} value={opt.value}>{opt.label}</option>
      ))}
    </select>
    {errors?.[id] && <p className="mt-1 text-xs text-red-600">{errors[id].message}</p>}
  </div>
);
