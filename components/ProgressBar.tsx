import React from 'react';

interface ProgressBarProps {
  current: number;
  max: number;
  color?: string;
  label?: string;
  height?: string;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({ current, max, color = 'bg-cyan-500', label, height = 'h-4' }) => {
  const percentage = Math.min(100, Math.max(0, (current / max) * 100));
  
  return (
    <div className={`w-full bg-slate-800 rounded-full overflow-hidden relative border border-slate-700 ${height}`}>
      <div 
        className={`${color} h-full transition-all duration-200 ease-out`} 
        style={{ width: `${percentage}%` }}
      />
      {label && (
        <span className="absolute inset-0 flex items-center justify-center text-xs font-bold text-white drop-shadow-md">
          {label}
        </span>
      )}
    </div>
  );
};