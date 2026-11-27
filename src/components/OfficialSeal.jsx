import React from 'react';

export default function OfficialSeal({ className = "w-28 h-28" }) {
  return (
    <div className={`relative flex items-center justify-center select-none ${className}`}>
      <img
        src="/ir-official-stamp-clean.png"
        alt="IR InfoTech Official Seal"
        className="w-full h-full object-contain block pointer-events-none drop-shadow-sm"
        style={{ width: '100%', height: '100%' }}
      />
    </div>
  );
}
