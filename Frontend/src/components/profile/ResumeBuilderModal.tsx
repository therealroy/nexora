import React, { useState, useId } from 'react';
import {
  X,
  Sparkles,
  FileText,
  Briefcase,
  GraduationCap,
  Wrench,
  User,
  Plus,
  Trash2,
  Check,
  Download,
  Copy,
  Printer,
  Eye,
  CheckCircle2,
  Layers,
  ChevronRight,
  ExternalLink
} from 'lucide-react';
import { resumeApi } from '../../api/resumeApi';
import type { CreateResumeRequest, ResumeExperienceItem, ResumeEducationItem } from '../../types';

interface ResumeBuilderModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  initialProfile?: {
    FULL_NAME?: string;
    EMAIL?: string;
    PHONE?: string;
    CURRENT_LOCATION?: string;
    TOTAL_EXPERIENCE_YEARS?: number;
    LINKEDIN_URL?: string;
    GITHUB_URL?: string;
    PORTFOLIO_URL?: string;
    RAW_TEXT?: string;
  };
}

const DEFAULT_SKILLS = [
  'C#',
  '.NET Core',
  'ASP.NET Web API',
  'React',
  'TypeScript',
  'SQL Server',
  'Entity Framework',
  'Azure Cloud',
  'Microservices',
  'RESTful APIs',
  'Docker',
  'CI/CD Pipelines',
  'Tailwind CSS',
  'Git'
];

export const ResumeBuilderModal: React.FC<ResumeBuilderModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  initialProfile
}) => {
  if (!isOpen) return null;

  // Active editor tab: 'basics' | 'summary' | 'experience' | 'skills' | 'education'
  const [activeTab, setActiveTab] = useState<'basics' | 'summary' | 'experience' | 'skills' | 'education'>('basics');
  const [template, setTemplate] = useState<'modern' | 'executive' | 'minimal'>('modern');
  const [mobileView, setMobileView] = useState<'editor' | 'preview'>('editor');

  // Form state
  const [fullName, setFullName] = useState(initialProfile?.FULL_NAME || 'Subrata Roy');
  const [professionalTitle, setProfessionalTitle] = useState('Senior Full-Stack .NET Developer');
  const [email, setEmail] = useState(initialProfile?.EMAIL || 'roy417996@gmail.com');
  const [phone, setPhone] = useState(initialProfile?.PHONE || '+91 9876543210');
  const [location, setLocation] = useState(initialProfile?.CURRENT_LOCATION || 'Kolkata, India');
  const [linkedInUrl, setLinkedInUrl] = useState(initialProfile?.LINKEDIN_URL || 'linkedin.com/in/subrata-roy');
  const [githubUrl, setGithubUrl] = useState(initialProfile?.GITHUB_URL || 'github.com/subrata-roy');
  const [portfolioUrl, setPortfolioUrl] = useState(initialProfile?.PORTFOLIO_URL || '');

  const [summary, setSummary] = useState(
    'Results-driven Full-Stack Engineer with 6+ years of experience architecting resilient enterprise microservices, REST APIs, and responsive frontends. Specialized in C#, .NET 9, React, and Azure cloud infrastructure with a relentless focus on performance, ATS standards, and test-driven quality.'
  );

  const [experiences, setExperiences] = useState<ResumeExperienceItem[]>([
    {
      COMPANY: 'Enterprise Cloud Technologies',
      ROLE: 'Senior Full Stack Software Engineer',
      DURATION: '2023 - Present',
      LOCATION: 'Kolkata / Remote, India',
      DESCRIPTION:
        '• Architected high-throughput REST APIs and background workers using ASP.NET Core & C#, serving 500K+ daily transactions.\n• Engineered modular React & TypeScript administrative dashboards with real-time analytics.\n• Reduced database query latency by 45% through indexed SQL Server tuning and EF Core optimization.\n• Automated multi-stage Docker build and CI/CD pipelines deploying to Azure Cloud.'
    },
    {
      COMPANY: 'Digital Systems Solutions',
      ROLE: 'Software Development Specialist',
      DURATION: '2020 - 2023',
      LOCATION: 'Bengaluru, India',
      DESCRIPTION:
        '• Developed enterprise ERP modules and multi-tenant billing gateways with C# and Web API.\n• Designed relational database schemas in SQL Server with strict ACID transaction guarantees.\n• Collaborated in cross-functional agile sprints to deliver customer-facing web apps on schedule.'
    }
  ]);

  const [skills, setSkills] = useState<string[]>(DEFAULT_SKILLS);
  const [newSkillInput, setNewSkillInput] = useState('');

  const [education, setEducation] = useState<ResumeEducationItem[]>([
    {
      DEGREE: 'Bachelor of Technology in Computer Science & Engineering',
      INSTITUTION: 'Maulana Abul Kalam Azad University of Technology',
      YEAR: '2020'
    }
  ]);

  const [saving, setSaving] = useState(false);
  const [copiedText, setCopiedText] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Skill management
  const handleAddSkill = (skill: string) => {
    const trimmed = skill.trim();
    if (trimmed && !skills.includes(trimmed)) {
      setSkills([...skills, trimmed]);
      setNewSkillInput('');
    }
  };

  const handleRemoveSkill = (skill: string) => {
    setSkills(skills.filter(s => s !== skill));
  };

  // Experience management
  const handleAddExperience = () => {
    setExperiences([
      ...experiences,
      {
        COMPANY: 'Company Name',
        ROLE: 'Software Engineer',
        DURATION: '2024 - Present',
        LOCATION: 'Location, Country',
        DESCRIPTION: '• Key achievement and impact on performance or architecture.\n• Collaborated with engineering teams to deploy microservices.'
      }
    ]);
  };

  const handleUpdateExperience = (index: number, field: keyof ResumeExperienceItem, value: string) => {
    const updated = [...experiences];
    updated[index] = { ...updated[index], [field]: value };
    setExperiences(updated);
  };

  const handleRemoveExperience = (index: number) => {
    setExperiences(experiences.filter((_, i) => i !== index));
  };

  // Education management
  const handleAddEducation = () => {
    setEducation([
      ...education,
      {
        DEGREE: 'Degree or Certification',
        INSTITUTION: 'University or Provider',
        YEAR: 'Year'
      }
    ]);
  };

  const handleUpdateEducation = (index: number, field: keyof ResumeEducationItem, value: string) => {
    const updated = [...education];
    updated[index] = { ...updated[index], [field]: value };
    setEducation(updated);
  };

  const handleRemoveEducation = (index: number) => {
    setEducation(education.filter((_, i) => i !== index));
  };

  // AI Summary Generator Presets
  const handleAiEnhanceSummary = (roleType: string) => {
    if (roleType === 'backend') {
      setSummary(
        `High-impact Backend Engineer specialized in high-concurrency distributed systems, ASP.NET Core, C#, and relational data modeling. Track record of optimizing API performance, streamlining CI/CD delivery, and engineering fault-tolerant background processing services.`
      );
    } else if (roleType === 'fullstack') {
      setSummary(
        `Results-driven Full-Stack Software Engineer with expertise in C#, .NET Core, React, and TypeScript. Passionate about crafting scalable end-to-end architectures, clean UI component libraries, and robust RESTful microservices that drive measurable business outcomes.`
      );
    } else if (roleType === 'cloud') {
      setSummary(
        `Cloud Application Architect & .NET Engineer adept at delivering cloud-native systems on Azure. Deep experience in containerization, Docker, Kubernetes, event-driven pipelines, and enterprise software security.`
      );
    }
  };

  // Compile Plain Text
  const getCompiledPlainText = () => {
    const lines: string[] = [];
    lines.push(fullName.toUpperCase());
    lines.push(professionalTitle);
    lines.push(`Email: ${email} | Phone: ${phone} | Location: ${location}`);
    if (linkedInUrl || githubUrl || portfolioUrl) {
      lines.push(`LinkedIn: ${linkedInUrl} | GitHub: ${githubUrl} | Portfolio: ${portfolioUrl}`);
    }
    lines.push('');
    lines.push('PROFESSIONAL SUMMARY');
    lines.push(summary);
    lines.push('');
    lines.push('CORE TECHNICAL SKILLS');
    lines.push(skills.join(', '));
    lines.push('');
    lines.push('PROFESSIONAL EXPERIENCE');
    experiences.forEach(exp => {
      lines.push(`${exp.ROLE} | ${exp.COMPANY} | ${exp.DURATION} | ${exp.LOCATION}`);
      lines.push(exp.DESCRIPTION);
      lines.push('');
    });
    lines.push('EDUCATION & CREDENTIALS');
    education.forEach(edu => {
      lines.push(`${edu.DEGREE} - ${edu.INSTITUTION} (${edu.YEAR})`);
    });
    return lines.join('\n');
  };

  const handleCopyPlainText = () => {
    navigator.clipboard.writeText(getCompiledPlainText());
    setCopiedText(true);
    setTimeout(() => setCopiedText(false), 3000);
  };

  const handlePrint = () => {
    window.print();
  };

  // Save to Master Resume in Backend
  const handleSaveMasterResume = async () => {
    if (!fullName.trim()) {
      setError('Full Name is required.');
      return;
    }

    try {
      setSaving(true);
      setError(null);

      const payload: CreateResumeRequest = {
        FULL_NAME: fullName.trim(),
        PROFESSIONAL_TITLE: professionalTitle.trim(),
        EMAIL: email.trim(),
        PHONE: phone.trim(),
        LOCATION: location.trim(),
        LINKEDIN_URL: linkedInUrl.trim(),
        GITHUB_URL: githubUrl.trim(),
        PORTFOLIO_URL: portfolioUrl.trim(),
        SUMMARY: summary.trim(),
        EXPERIENCES: experiences,
        EDUCATION: education,
        SKILLS: skills,
        TEMPLATE: template,
        RAW_TEXT: getCompiledPlainText()
      };

      await resumeApi.createResume(payload);
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Failed to save master resume.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 lg:p-6 animate-in fade-in">
      <div className="bg-white rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-200 w-full max-w-6xl h-[94vh] sm:h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95">
        {/* Modal Top Banner */}
        <div className="flex items-center justify-between px-3.5 sm:px-6 py-2.5 sm:py-3.5 border-b border-slate-100 bg-gradient-to-r from-slate-50 via-indigo-50/30 to-purple-50/40 gap-2 sm:gap-4 shrink-0">
          <div className="flex items-center space-x-2.5 sm:space-x-3 min-w-0 flex-1">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-md shadow-indigo-600/20 shrink-0">
              <Sparkles className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <h2 className="text-sm sm:text-base lg:text-lg font-bold text-slate-900 truncate">
                  AI Resume Studio
                </h2>
                <span className="hidden xs:inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-700 uppercase tracking-wider shrink-0">
                  ATS 95+
                </span>
              </div>
              <p className="hidden md:block text-xs text-slate-500 truncate">
                Design an ATS-friendly, professional resume with AI assistance & auto-sync to profile.
              </p>
            </div>
          </div>

          {/* Mobile View Switcher (Editor vs Live Preview) */}
          <div className="flex lg:hidden items-center bg-slate-200/80 p-0.5 rounded-xl shrink-0">
            <button
              type="button"
              onClick={() => setMobileView('editor')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                mobileView === 'editor'
                  ? 'bg-white text-indigo-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Editor
            </button>
            <button
              type="button"
              onClick={() => setMobileView('preview')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all flex items-center space-x-1 ${
                mobileView === 'preview'
                  ? 'bg-white text-indigo-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>Preview</span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            </button>
          </div>

          <div className="flex items-center space-x-1 sm:space-x-2 shrink-0">
            <button
              onClick={handlePrint}
              type="button"
              className="hidden sm:inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-2xs transition-colors"
              title="Print or Save as PDF via browser"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / PDF</span>
            </button>

            <button
              onClick={handleCopyPlainText}
              type="button"
              className="hidden xs:inline-flex items-center space-x-1 px-2.5 sm:px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-2xs transition-colors"
              title="Copy ATS plain text"
            >
              {copiedText ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{copiedText ? 'Copied!' : 'Copy'}</span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 sm:p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {error && (
          <div className="px-4 sm:px-6 py-2 bg-rose-50 border-b border-rose-200 text-rose-800 text-xs font-medium shrink-0">
            {error}
          </div>
        )}

        {/* Modal Main Content: Split into Editor & Live Preview */}
        <div className="grid grid-cols-1 lg:grid-cols-12 flex-1 overflow-hidden divide-y lg:divide-y-0 lg:divide-x divide-slate-100 min-h-0">
          {/* ========================================================= */}
          {/* LEFT COLUMN: RESUME BUILDER FORM TABS (7 cols)            */}
          {/* ========================================================= */}
          <div className={`lg:col-span-7 flex flex-col overflow-hidden bg-slate-50/50 min-h-0 ${
            mobileView === 'editor' ? 'flex flex-1' : 'hidden lg:flex'
          }`}>
            {/* Editor Sub-Tabs Navigation */}
            <div className="flex items-center space-x-1 p-2 bg-white border-b border-slate-200/80 overflow-x-auto text-xs font-semibold text-slate-600 shrink-0 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
              <button
                type="button"
                onClick={() => setActiveTab('basics')}
                className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl transition-all whitespace-nowrap shrink-0 ${
                  activeTab === 'basics' ? 'bg-indigo-50 text-indigo-700 shadow-2xs font-bold' : 'hover:bg-slate-100 text-slate-600'
                }`}
              >
                <User className="w-3.5 h-3.5" />
                <span>Personal Info</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('summary')}
                className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl transition-all whitespace-nowrap shrink-0 ${
                  activeTab === 'summary' ? 'bg-indigo-50 text-indigo-700 shadow-2xs font-bold' : 'hover:bg-slate-100 text-slate-600'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>AI Summary</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('experience')}
                className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl transition-all whitespace-nowrap shrink-0 ${
                  activeTab === 'experience' ? 'bg-indigo-50 text-indigo-700 shadow-2xs font-bold' : 'hover:bg-slate-100 text-slate-600'
                }`}
              >
                <Briefcase className="w-3.5 h-3.5" />
                <span>Experience ({experiences.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('skills')}
                className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl transition-all whitespace-nowrap shrink-0 ${
                  activeTab === 'skills' ? 'bg-indigo-50 text-indigo-700 shadow-2xs font-bold' : 'hover:bg-slate-100 text-slate-600'
                }`}
              >
                <Wrench className="w-3.5 h-3.5" />
                <span>Skills ({skills.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('education')}
                className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl transition-all whitespace-nowrap shrink-0 ${
                  activeTab === 'education' ? 'bg-indigo-50 text-indigo-700 shadow-2xs font-bold' : 'hover:bg-slate-100 text-slate-600'
                }`}
              >
                <GraduationCap className="w-3.5 h-3.5" />
                <span>Education ({education.length})</span>
              </button>
            </div>

            {/* Tab Form Scroll Area */}
            <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-4 sm:space-y-5 min-h-0">
              {/* TAB 1: BASICS */}
              {activeTab === 'basics' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Full Name <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={fullName}
                        onChange={e => setFullName(e.target.value)}
                        placeholder="Subrata Roy"
                        className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-semibold text-slate-900"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Target Job Title <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={professionalTitle}
                        onChange={e => setProfessionalTitle(e.target.value)}
                        placeholder="Senior Full-Stack .NET Developer"
                        className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-semibold text-indigo-700"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Email Address <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="email"
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        placeholder="roy417996@gmail.com"
                        className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Phone Number <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={phone}
                        onChange={e => setPhone(e.target.value)}
                        placeholder="+91 9876543210"
                        className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Location (City, Country)
                      </label>
                      <input
                        type="text"
                        value={location}
                        onChange={e => setLocation(e.target.value)}
                        placeholder="Kolkata, India"
                        className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        LinkedIn Profile / Username
                      </label>
                      <input
                        type="text"
                        value={linkedInUrl}
                        onChange={e => setLinkedInUrl(e.target.value)}
                        placeholder="linkedin.com/in/username"
                        className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 font-mono text-xs"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        GitHub Profile / Projects
                      </label>
                      <input
                        type="text"
                        value={githubUrl}
                        onChange={e => setGithubUrl(e.target.value)}
                        placeholder="github.com/username"
                        className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 font-mono text-xs"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: SUMMARY */}
              {activeTab === 'summary' && (
                <div className="space-y-4">
                  <div className="p-3.5 rounded-2xl bg-gradient-to-r from-purple-50 to-indigo-50 border border-purple-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center space-x-1.5 text-xs font-bold text-indigo-700 uppercase tracking-wider">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>AI Summary Generator Presets</span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Click a profile archetype to auto-write an ATS-optimized summary:
                      </p>
                    </div>

                    <div className="flex items-center space-x-2 flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleAiEnhanceSummary('fullstack')}
                        className="px-2.5 py-1 rounded-lg bg-white border border-indigo-200 text-indigo-700 text-xs font-semibold hover:bg-indigo-50 shadow-2xs transition-colors"
                      >
                        Full-Stack Lead
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAiEnhanceSummary('backend')}
                        className="px-2.5 py-1 rounded-lg bg-white border border-indigo-200 text-indigo-700 text-xs font-semibold hover:bg-indigo-50 shadow-2xs transition-colors"
                      >
                        Backend Specialist
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAiEnhanceSummary('cloud')}
                        className="px-2.5 py-1 rounded-lg bg-white border border-indigo-200 text-indigo-700 text-xs font-semibold hover:bg-indigo-50 shadow-2xs transition-colors"
                      >
                        Cloud Architect
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Professional Summary / Objective
                    </label>
                    <textarea
                      rows={6}
                      value={summary}
                      onChange={e => setSummary(e.target.value)}
                      placeholder="Write 3-4 impactful sentences summarizing your key experience, technical stacks, and notable achievements..."
                      className="w-full p-3.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 leading-relaxed"
                    />
                    <div className="flex justify-between items-center text-[11px] text-slate-400 mt-1">
                      <span>Tip: Mention years of experience, core technologies, and quantifiable achievements.</span>
                      <span>{summary.length} characters</span>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: WORK EXPERIENCE */}
              {activeTab === 'experience' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">Work Experience</h4>
                      <p className="text-xs text-slate-500">Add your previous and current professional roles.</p>
                    </div>
                    <button
                      type="button"
                      onClick={handleAddExperience}
                      className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold border border-indigo-200 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Role</span>
                    </button>
                  </div>

                  {experiences.map((exp, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-2xs space-y-3 relative group"
                    >
                      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                        <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                          Position #{idx + 1}
                        </span>
                        {experiences.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveExperience(idx)}
                            className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                            title="Remove role"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Company</label>
                          <input
                            type="text"
                            value={exp.COMPANY}
                            onChange={e => handleUpdateExperience(idx, 'COMPANY', e.target.value)}
                            placeholder="Company Name"
                            className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white text-slate-900 font-semibold"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Job Title / Role</label>
                          <input
                            type="text"
                            value={exp.ROLE}
                            onChange={e => handleUpdateExperience(idx, 'ROLE', e.target.value)}
                            placeholder="Senior Software Engineer"
                            className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white text-indigo-700 font-semibold"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Dates / Duration</label>
                          <input
                            type="text"
                            value={exp.DURATION}
                            onChange={e => handleUpdateExperience(idx, 'DURATION', e.target.value)}
                            placeholder="e.g. 2022 - Present"
                            className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white text-slate-700"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Location</label>
                          <input
                            type="text"
                            value={exp.LOCATION}
                            onChange={e => handleUpdateExperience(idx, 'LOCATION', e.target.value)}
                            placeholder="City, Country / Remote"
                            className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white text-slate-700"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                            Key Responsibilities & Achievements (Bullets recommended)
                          </label>
                          <textarea
                            rows={3}
                            value={exp.DESCRIPTION}
                            onChange={e => handleUpdateExperience(idx, 'DESCRIPTION', e.target.value)}
                            placeholder="• Bullet 1: Built scalable APIs with C#\n• Bullet 2: Reduced query time by 30%"
                            className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white text-slate-800 font-mono resize-y"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* TAB 4: SKILLS */}
              {activeTab === 'skills' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Add Technical Skills & Frameworks
                    </label>
                    <div className="flex space-x-2">
                      <input
                        type="text"
                        value={newSkillInput}
                        onChange={e => setNewSkillInput(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddSkill(newSkillInput);
                          }
                        }}
                        placeholder="Type skill and press Enter (e.g. GraphQL, AWS, Redis)..."
                        className="flex-1 px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800"
                      />
                      <button
                        type="button"
                        onClick={() => handleAddSkill(newSkillInput)}
                        className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs transition-colors shadow-2xs"
                      >
                        Add
                      </button>
                    </div>
                  </div>

                  {/* Active Skills Chips */}
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                      Current Skills on Resume ({skills.length})
                    </label>
                    <div className="flex flex-wrap gap-2 p-3 bg-white border border-slate-200 rounded-2xl min-h-[90px]">
                      {skills.map(s => (
                        <span
                          key={s}
                          className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-xl bg-indigo-50 border border-indigo-200/80 text-indigo-700 text-xs font-semibold"
                        >
                          <span>{s}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveSkill(s)}
                            className="text-indigo-400 hover:text-indigo-800 ml-1"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Quick-add suggestions */}
                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                      Recommended Tech Stack Presets
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        'C#',
                        '.NET Core',
                        'ASP.NET Core',
                        'Entity Framework',
                        'React',
                        'TypeScript',
                        'SQL Server',
                        'Azure Cloud',
                        'Microservices',
                        'Docker',
                        'Kubernetes',
                        'PostgreSQL',
                        'Redis',
                        'Tailwind CSS',
                        'CI/CD'
                      ].map(preset => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => handleAddSkill(preset)}
                          disabled={skills.includes(preset)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
                            skills.includes(preset)
                              ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-default'
                              : 'bg-white hover:bg-indigo-50 text-slate-700 border-slate-200 hover:border-indigo-200 cursor-pointer'
                          }`}
                        >
                          + {preset}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 5: EDUCATION */}
              {activeTab === 'education' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">Education & Degrees</h4>
                      <p className="text-xs text-slate-500">Highlight academic credentials and certifications.</p>
                    </div>
                    <button
                      type="button"
                      onClick={handleAddEducation}
                      className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold border border-indigo-200 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Degree</span>
                    </button>
                  </div>

                  {education.map((edu, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-2xs space-y-3 relative"
                    >
                      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                        <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                          Degree #{idx + 1}
                        </span>
                        {education.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveEducation(idx)}
                            className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="sm:col-span-2">
                          <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                            Degree & Major
                          </label>
                          <input
                            type="text"
                            value={edu.DEGREE}
                            onChange={e => handleUpdateEducation(idx, 'DEGREE', e.target.value)}
                            placeholder="Bachelor of Technology in Computer Science"
                            className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white text-slate-900 font-semibold"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                            Graduation Year
                          </label>
                          <input
                            type="text"
                            value={edu.YEAR}
                            onChange={e => handleUpdateEducation(idx, 'YEAR', e.target.value)}
                            placeholder="2020"
                            className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white text-slate-700"
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                            Institution / University
                          </label>
                          <input
                            type="text"
                            value={edu.INSTITUTION}
                            onChange={e => handleUpdateEducation(idx, 'INSTITUTION', e.target.value)}
                            placeholder="University or College Name"
                            className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white text-slate-800"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Editor Bottom Nav Buttons */}
            <div className="p-3 sm:p-4 bg-white border-t border-slate-200/80 flex items-center justify-between text-xs shrink-0">
              <div className="flex items-center space-x-1.5 text-slate-500 font-medium text-[11px] sm:text-xs">
                <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-500 shrink-0" />
                <span className="hidden xs:inline">Auto-saved in live preview</span>
                <span className="xs:hidden">Auto-saved</span>
              </div>

              <div className="flex items-center space-x-1.5 sm:space-x-2">
                {activeTab !== 'basics' && (
                  <button
                    type="button"
                    onClick={() => {
                      if (activeTab === 'education') setActiveTab('skills');
                      else if (activeTab === 'skills') setActiveTab('experience');
                      else if (activeTab === 'experience') setActiveTab('summary');
                      else if (activeTab === 'summary') setActiveTab('basics');
                    }}
                    className="px-2.5 sm:px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 font-semibold text-slate-700 transition-colors"
                  >
                    Previous
                  </button>
                )}

                {activeTab !== 'education' ? (
                  <button
                    type="button"
                    onClick={() => {
                      if (activeTab === 'basics') setActiveTab('summary');
                      else if (activeTab === 'summary') setActiveTab('experience');
                      else if (activeTab === 'experience') setActiveTab('skills');
                      else if (activeTab === 'skills') setActiveTab('education');
                    }}
                    className="px-3 sm:px-4 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold transition-colors flex items-center space-x-1"
                  >
                    <span>Next</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setMobileView('preview')}
                    className="lg:hidden px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold transition-colors flex items-center space-x-1 shadow-2xs"
                  >
                    <span>Preview ATS</span>
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* ========================================================= */}
          {/* RIGHT COLUMN: LIVE RESUME PREVIEW (5 cols)                */}
          {/* ========================================================= */}
          <div className={`lg:col-span-5 flex flex-col bg-slate-100/70 overflow-hidden min-h-0 ${
            mobileView === 'preview' ? 'flex flex-1' : 'hidden lg:flex'
          }`}>
            {/* Live Preview Header Toolbar */}
            <div className="flex items-center justify-between px-3 sm:px-4 py-2 sm:py-2.5 bg-white border-b border-slate-200/80 text-xs shrink-0 gap-2">
              <div className="flex items-center space-x-1.5 font-bold text-slate-700">
                <button
                  type="button"
                  onClick={() => setMobileView('editor')}
                  className="lg:hidden flex items-center text-indigo-600 hover:text-indigo-800 text-xs font-semibold mr-1"
                >
                  ← Edit
                </button>
                <Eye className="w-3.5 h-3.5 text-indigo-600 hidden xs:inline" />
                <span className="hidden sm:inline">Live ATS Resume View</span>
                <span className="sm:hidden text-[11px]">ATS Preview</span>
              </div>

              {/* Template switcher */}
              <div className="flex items-center space-x-1 bg-slate-100 p-0.5 rounded-lg text-[11px] font-semibold shrink-0">
                <button
                  type="button"
                  onClick={() => setTemplate('modern')}
                  className={`px-2 py-1 rounded-md transition-all ${
                    template === 'modern' ? 'bg-white text-indigo-700 shadow-2xs font-bold' : 'text-slate-600'
                  }`}
                >
                  Modern
                </button>
                <button
                  type="button"
                  onClick={() => setTemplate('executive')}
                  className={`px-2 py-1 rounded-md transition-all ${
                    template === 'executive' ? 'bg-white text-indigo-700 shadow-2xs font-bold' : 'text-slate-600'
                  }`}
                >
                  Executive
                </button>
                <button
                  type="button"
                  onClick={() => setTemplate('minimal')}
                  className={`px-2 py-1 rounded-md transition-all ${
                    template === 'minimal' ? 'bg-white text-indigo-700 shadow-2xs font-bold' : 'text-slate-600'
                  }`}
                >
                  Minimal ATS
                </button>
              </div>
            </div>

            {/* Resume Sheet Preview Container (Print Target) */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 flex justify-center">
              <div
                id="resume-print-area"
                className={`w-full max-w-[500px] bg-white rounded-xl shadow-md border border-slate-200 p-6 sm:p-7 text-slate-800 space-y-4 text-[12px] leading-relaxed transition-all ${
                  template === 'executive' ? 'font-serif' : 'font-sans'
                }`}
              >
                {/* Header Section */}
                <div className={`space-y-1.5 ${template === 'executive' ? 'text-center border-b pb-3 border-slate-200' : ''}`}>
                  {template === 'modern' && (
                    <div className="w-full h-1 bg-gradient-to-r from-indigo-600 to-purple-600 rounded-full mb-3" />
                  )}
                  <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">
                    {fullName.toUpperCase()}
                  </h1>
                  <div className="text-xs font-bold text-indigo-700 uppercase tracking-wide">
                    {professionalTitle}
                  </div>
                  <div className="text-[10px] text-slate-500 flex flex-wrap gap-x-2 gap-y-0.5 pt-0.5">
                    <span>{email}</span>
                    <span>•</span>
                    <span>{phone}</span>
                    <span>•</span>
                    <span>{location}</span>
                  </div>
                  {(linkedInUrl || githubUrl) && (
                    <div className="text-[10px] text-indigo-600 flex flex-wrap gap-x-2 gap-y-0.5">
                      {linkedInUrl && <span>{linkedInUrl}</span>}
                      {githubUrl && <span>• {githubUrl}</span>}
                    </div>
                  )}
                </div>

                {/* Professional Summary */}
                {summary && (
                  <div className="space-y-1 pt-1">
                    <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-900 border-b border-slate-200 pb-0.5">
                      Professional Summary
                    </h2>
                    <p className="text-[11px] text-slate-700 leading-normal">{summary}</p>
                  </div>
                )}

                {/* Skills */}
                {skills.length > 0 && (
                  <div className="space-y-1 pt-1">
                    <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-900 border-b border-slate-200 pb-0.5">
                      Technical Skills
                    </h2>
                    <p className="text-[11px] text-slate-700 leading-normal">{skills.join(' • ')}</p>
                  </div>
                )}

                {/* Experience */}
                {experiences.length > 0 && (
                  <div className="space-y-2.5 pt-1">
                    <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-900 border-b border-slate-200 pb-0.5">
                      Work Experience
                    </h2>
                    {experiences.map((exp, i) => (
                      <div key={i} className="space-y-0.5">
                        <div className="flex justify-between items-baseline text-[11px]">
                          <span className="font-bold text-slate-900">{exp.ROLE}</span>
                          <span className="text-[10px] text-slate-500 font-medium">{exp.DURATION}</span>
                        </div>
                        <div className="text-[10px] text-indigo-700 font-semibold">
                          {exp.COMPANY} • {exp.LOCATION}
                        </div>
                        <div className="text-[10px] text-slate-600 whitespace-pre-line leading-relaxed pt-0.5">
                          {exp.DESCRIPTION}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Education */}
                {education.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-900 border-b border-slate-200 pb-0.5">
                      Education
                    </h2>
                    {education.map((edu, i) => (
                      <div key={i} className="flex justify-between items-baseline text-[10px]">
                        <div>
                          <div className="font-bold text-slate-900">{edu.DEGREE}</div>
                          <div className="text-slate-500">{edu.INSTITUTION}</div>
                        </div>
                        <div className="text-slate-400 font-medium">{edu.YEAR}</div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Footer Micro Tag */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[9px] text-slate-400">
                  <span>NEXORA AI ATS Verified Candidate</span>
                  <span>{fullName}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Bottom Sticky Action Bar */}
        <div className="p-3 sm:p-4 bg-white border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 shrink-0">
          <div className="hidden sm:flex items-center space-x-2 text-xs text-slate-500">
            <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
            <span className="truncate">Ready to set as active resume for 1-Click AI Auto-Apply</span>
          </div>

          <div className="flex items-center space-x-2 sm:space-x-3 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold text-xs transition-colors shrink-0"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={handleSaveMasterResume}
              disabled={saving}
              className="flex-1 sm:flex-initial flex items-center justify-center space-x-1.5 sm:space-x-2 px-4 sm:px-6 py-2 sm:py-2.5 rounded-xl bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-500 hover:to-indigo-500 text-white font-bold text-xs shadow-md shadow-brand-500/20 active:scale-98 transition-all disabled:opacity-50 cursor-pointer truncate"
            >
              {saving ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin shrink-0" />
                  <span className="truncate">Saving Master Resume...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-300 shrink-0" />
                  <span className="truncate">Save & Activate Master Resume</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

