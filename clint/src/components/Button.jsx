import React from 'react';

export const Button = ({ children, variant = 'primary', onClick, type = 'button', className = '', disabled }) => {
  const base = 'px-4 py-2 rounded-xl font-semibold text-sm transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer inline-flex items-center justify-center gap-1.5';
  const variants = {
    primary: 'bg-gradient-to-r from-sky-500 via-blue-600 to-indigo-600 text-white hover:from-sky-600 hover:to-indigo-700 shadow-sm shadow-blue-500/20 focus:ring-blue-500',
    secondary: 'bg-white/90 border border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300 focus:ring-slate-400',
    danger: 'bg-red-600 text-white hover:bg-red-700 shadow-sm shadow-red-500/20 focus:ring-red-500'
  };
  return (
    <button type={type} disabled={disabled} onClick={onClick} className={`${base} ${variants[variant]} ${className}`}>
      {children}
    </button>
  );
};
