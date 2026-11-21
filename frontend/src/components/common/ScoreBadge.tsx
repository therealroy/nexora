import React from 'react';
import { Zap } from 'lucide-react';

interface ScoreBadgeProps {
  score?: number;
  size?: string;
}

export const ScoreBadge: React.FC<ScoreBadgeProps> = ({ score = 0 }) => {
  let colorClass = 'bg-slate-100 text-slate-700 border-slate-200';
  let label = 'Match Score';

  if (score >= 85) {
    colorClass = 'bg-emerald-950/80 text-emerald-300 border-emerald-800';
    label = 'Excellent Match';
  } else if (score >= 70) {
    colorClass = 'bg-blue-950/80 text-blue-300 border-blue-800';
    label = 'Strong Match';
  } else if (score >= 50) {
    colorClass = 'bg-amber-950/80 text-amber-300 border-amber-800';
    label = 'Moderate Match';
  } else {
    colorClass = 'bg-rose-950/80 text-rose-300 border-rose-800';
    label = 'Low Match';
  }

  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold rounded-lg border ${colorClass} shadow-sm`}>
      <Zap className="h-3.5 w-3.5 fill-current" />
      <span>{score}% {label}</span>
    </span>
  );
};
