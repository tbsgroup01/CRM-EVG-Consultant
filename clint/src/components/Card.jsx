import React from 'react';

export const Card = ({ title, children, className = '' }) => (
  <div className={`bg-white/85 backdrop-blur-xl rounded-2xl border border-white/80 shadow-[0_8px_30px_rgba(15,23,42,0.04)] p-4 sm:p-6 transition-all ${className}`}>
    {title && <h3 className="text-base sm:text-lg font-bold text-slate-900 border-b border-slate-100 pb-3 mb-4">{title}</h3>}
    {children}
  </div>
);
