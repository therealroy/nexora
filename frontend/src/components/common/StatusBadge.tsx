import React from 'react';

interface StatusBadgeProps {
  status: number | string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status }) => {
  let label = 'Unknown';
  let colorClass = 'bg-slate-100 text-slate-700 border-slate-200';

  const numStatus = typeof status === 'number' ? status : parseInt(status, 10);

  if (!isNaN(numStatus)) {
    switch (numStatus) {
      case 0:
        label = 'Discovered';
        colorClass = 'bg-blue-50 text-blue-700 border-blue-200';
        break;
      case 1:
        label = 'Matched';
        colorClass = 'bg-cyan-50 text-cyan-700 border-cyan-200';
        break;
      case 2:
        label = 'Submitted';
        colorClass = 'bg-emerald-50 text-emerald-700 border-emerald-200';
        break;
      case 3:
        label = 'Form Filled';
        colorClass = 'bg-teal-50 text-teal-700 border-teal-200';
        break;
      case 4:
        label = 'Interview Scheduled';
        colorClass = 'bg-purple-50 text-purple-700 border-purple-200';
        break;
      case 5:
        label = 'Rejected';
        colorClass = 'bg-rose-50 text-rose-700 border-rose-200';
        break;
      case 6:
        label = 'Offer Received';
        colorClass = 'bg-green-50 text-green-700 border-green-200';
        break;
      case 7:
      case 12:
        label = 'Action Required';
        colorClass = 'bg-amber-50 text-amber-700 border-amber-200 animate-pulse';
        break;
      case 8:
        label = 'Manual Apply';
        colorClass = 'bg-yellow-50 text-yellow-700 border-yellow-200';
        break;
      case 9:
        label = 'Skipped';
        colorClass = 'bg-slate-100 text-slate-600 border-slate-200';
        break;
      case 10:
        label = 'Duplicate';
        colorClass = 'bg-slate-100 text-slate-600 border-slate-200';
        break;
      case 11:
        label = 'Failed';
        colorClass = 'bg-red-50 text-red-700 border-red-200';
        break;
      default:
        label = `Status ${numStatus}`;
    }
  } else if (typeof status === 'string') {
    label = status;
    if (status.toLowerCase().includes('active')) {
      colorClass = 'bg-emerald-50 text-emerald-700 border-emerald-200';
    } else if (status.toLowerCase().includes('inactive') || status.toLowerCase().includes('expired')) {
      colorClass = 'bg-rose-50 text-rose-700 border-rose-200';
    }
  }

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-full border ${colorClass}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {label}
    </span>
  );
};
