import React from 'react';
import {
  Sparkles,
  FileSignature,
  TrendingUp,
  UserCheck,
  Compass,
  Send,
  Bot,
  Brain,
  Code,
  Cpu,
  Wand2,
  Zap,
  FileText,
  Briefcase,
  Search,
  Globe,
  Layers,
  GraduationCap
} from 'lucide-react';

export const resolveAiToolIcon = (iconName?: string): React.ElementType => {
  switch (iconName?.toLowerCase()) {
    case 'filesignature': return FileSignature;
    case 'trendingup': return TrendingUp;
    case 'usercheck': return UserCheck;
    case 'compass': return Compass;
    case 'send': return Send;
    case 'sparkles': return Sparkles;
    case 'bot': return Bot;
    case 'brain': return Brain;
    case 'code': return Code;
    case 'cpu': return Cpu;
    case 'wand2': return Wand2;
    case 'zap': return Zap;
    case 'filetext': return FileText;
    case 'briefcase': return Briefcase;
    case 'search': return Search;
    case 'globe': return Globe;
    case 'layers': return Layers;
    case 'graduationcap': return GraduationCap;
    default: return Sparkles;
  }
};

