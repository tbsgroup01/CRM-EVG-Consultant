import React from 'react';
import { X } from 'lucide-react';

export const Modal = ({ isOpen, onClose, title, children }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-sm">
      <div className="bg-white/95 backdrop-blur-2xl rounded-2xl border border-white/80 max-w-lg w-full p-5 sm:p-6 shadow-2xl relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>
        <h2 className="text-lg sm:text-xl font-bold text-slate-900 mb-4 pr-8">{title}</h2>
        {children}
      </div>
    </div>
  );
};
