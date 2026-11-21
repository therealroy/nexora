import React, { useState, useEffect } from 'react';
import { 
  Globe, 
  RefreshCw, 
  Power, 
  Plus, 
  Trash2, 
  DownloadCloud, 
  CheckCircle2, 
  AlertCircle, 
  ExternalLink, 
  Sparkles, 
  X,
  Radio,
  Key,
  Briefcase,
  Activity,
  ShieldCheck,
  Building2,
  Clock,
  Layers,
  Check,
  AlertTriangle,
  Lock
} from 'lucide-react';
import { adminApi } from '../api/adminApi';

interface JobSource {
  SOURCE_ID: string;
  NAME: string;
  BASE_URL: string;
  IS_ACTIVE: boolean;
  CONNECTOR_TYPE_NAME: string;
  TOTAL_JOBS_DISCOVERED?: number;
  NEW_JOBS_TODAY?: number;
  LAST_RUN_TIME?: string;
  CONNECTION_STATUS?: string; // "Connected", "Awaiting Credentials", "API Error", "Disabled"
  AUTH_STATUS?: string; // "Public Open API", "Partner Key Required", "Configured"
  LAST_SYNC_STATUS?: string;
  LAST_SYNC_ERROR?: string;
  API_RESPONSE_STATUS?: string;
  NEXT_SYNC_TIME?: string;
  HAS_CREDENTIALS?: boolean;
  CLIENT_ID?: string;
}

const PRESETS = [
  {
    name: 'Company Career Pages (Greenhouse)',
    url: 'https://boards-api.greenhouse.io/v1/boards/cloudflare/jobs',
    type: 'GreenhouseConnector',
    description: 'Official Greenhouse API for global enterprise tech leaders (Cloudflare, GitHub, Stripe, Figma). 100% verified application URLs.'
  },
  {
    name: 'Startup Career Pages (Lever)',
    url: 'https://api.lever.co/v0/postings/spotify?mode=json',
    type: 'LeverConnector',
    description: 'Official Lever ATS public postings for venture-backed unicorns (Spotify, Lever). 100% verified application URLs.'
  },
  {
    name: 'Arbeitnow Remote Tech API',
    url: 'https://www.arbeitnow.com/api/job-board-api',
    type: 'ArbeitnowApi',
    description: 'Free public live JSON feed of European & global software engineering and remote tech jobs (No key needed).'
  },
  {
    name: 'Jobicy Remote Jobs Feed',
    url: 'https://jobicy.com/api/v2/remote-jobs',
    type: 'JobicyApi',
    description: 'Public REST feed of remote developer, engineer, and tech opportunities across global hubs.'
  },
  {
    name: 'Remotive Software API',
    url: 'https://remotive.com/api/remote-jobs?category=software-dev',
    type: 'RemotiveApi',
    description: 'Curated remote developer and software jobs with JSON response.'
  },
  {
    name: 'Custom REST API / Feed',
    url: '',
    type: 'GenericRestApi',
    description: 'Connect any custom REST JSON endpoint, scraper, or RSS/JSON job feed.'
  }
];

export const AdminSourcesPage: React.FC = () => {
  const [sources, setSources] = useState<JobSource[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notification, setNotification] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null);

  // Syncing states per source
  const [syncingMap, setSyncingMap] = useState<Record<string, boolean>>({});
  const [testingMap, setTestingMap] = useState<Record<string, boolean>>({});
  const [syncingAll, setSyncingAll] = useState(false);

  // Add Source Modal
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [modalLoading, setModalLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    baseUrl: '',
    connectorTypeName: 'GenericRestApi',
    authType: 'Public',
    apiKey: '',
    clientId: '',
    clientSecret: '',
    syncImmediately: true
  });

  // Configure Credentials Modal
  const [credentialsModalSource, setCredentialsModalSource] = useState<JobSource | null>(null);
  const [credsFormData, setCredsFormData] = useState({
    apiKey: '',
    clientId: '',
    clientSecret: '',
    authType: 'ApiKey'
  });
  const [credsLoading, setCredsLoading] = useState(false);

  // View Jobs Modal
  const [jobsModalSource, setJobsModalSource] = useState<JobSource | null>(null);
  const [sourceJobs, setSourceJobs] = useState<any[]>([]);
  const [sourceJobsTotal, setSourceJobsTotal] = useState(0);
  const [sourceJobsLoading, setSourceJobsLoading] = useState(false);
  const [sourceJobsPage, setSourceJobsPage] = useState(1);

  // Test Result Alert/Modal
  const [testResult, setTestResult] = useState<{
    sourceName: string;
    isSuccess: boolean;
    statusCode: number;
    responseTimeMs: number;
    sampleJobs: number;
    message: string;
  } | null>(null);

  const fetchSources = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await adminApi.getSources();
      setSources((res.data as any) || []);
    } catch (err: any) {
      setError(err?.message || 'Failed to fetch platform job connectors.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSources();
  }, []);

  const handleToggleSource = async (sourceId: string, currentStatus: boolean) => {
    try {
      await adminApi.toggleSource(sourceId, !currentStatus);
      setSources(prev => prev.map(s => s.SOURCE_ID === sourceId ? { ...s, IS_ACTIVE: !currentStatus } : s));
      setNotification({
        type: 'success',
        message: `Connector status updated to ${!currentStatus ? 'Active' : 'Disabled'}.`
      });
    } catch (err: any) {
      alert('Failed to toggle source status: ' + (err?.message || 'Unknown error'));
    }
  };

  const handleSyncSource = async (source: JobSource) => {
    try {
      setSyncingMap(prev => ({ ...prev, [source.SOURCE_ID]: true }));
      const res = await adminApi.syncSource(source.SOURCE_ID);
      const result = res.data || {};
      
      setNotification({
        type: res.status === 200 || (result.JobsFetched ?? 0) > 0 ? 'success' : 'info',
        message: result.Message || `Synced jobs from ${source.NAME}!`
      });
      await fetchSources();
    } catch (err: any) {
      setNotification({
        type: 'error',
        message: err?.response?.data?.message || err?.message || `Failed to sync ${source.NAME}`
      });
    } finally {
      setSyncingMap(prev => ({ ...prev, [source.SOURCE_ID]: false }));
    }
  };

  const handleSyncAll = async () => {
    try {
      setSyncingAll(true);
      const res = await adminApi.syncAllSources();
      setNotification({
        type: 'success',
        message: res.message || 'Successfully triggered job sync across all active connectors!'
      });
      await fetchSources();
    } catch (err: any) {
      setNotification({
        type: 'error',
        message: err?.response?.data?.message || err?.message || 'Failed to sync all job sources.'
      });
    } finally {
      setSyncingAll(false);
    }
  };

  const handleTestSource = async (source: JobSource) => {
    try {
      setTestingMap(prev => ({ ...prev, [source.SOURCE_ID]: true }));
      const res = await adminApi.testSource(source.SOURCE_ID);
      const data = res.data || {};

      setTestResult({
        sourceName: source.NAME,
        isSuccess: data.IsSuccess ?? (res.status === 200),
        statusCode: data.StatusCode ?? 200,
        responseTimeMs: data.ResponseTimeMs ?? 0,
        sampleJobs: data.SampleJobsFound ?? 0,
        message: data.Message || res.message || 'Connection test completed.'
      });

      await fetchSources();
    } catch (err: any) {
      const errData = err?.response?.data?.data || {};
      setTestResult({
        sourceName: source.NAME,
        isSuccess: false,
        statusCode: errData.StatusCode || err?.response?.status || 500,
        responseTimeMs: errData.ResponseTimeMs || 0,
        sampleJobs: 0,
        message: errData.Message || err?.response?.data?.message || err?.message || 'Connection test failed.'
      });
    } finally {
      setTestingMap(prev => ({ ...prev, [source.SOURCE_ID]: false }));
    }
  };

  const handleOpenCredentialsModal = (source: JobSource) => {
    setCredentialsModalSource(source);
    setCredsFormData({
      apiKey: '',
      clientId: source.CLIENT_ID || '',
      clientSecret: '',
      authType: 'ApiKey'
    });
  };

  const handleSaveCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!credentialsModalSource) return;

    try {
      setCredsLoading(true);
      await adminApi.configureCredentials(credentialsModalSource.SOURCE_ID, {
        apiKey: credsFormData.apiKey.trim() || undefined,
        clientId: credsFormData.clientId.trim() || undefined,
        clientSecret: credsFormData.clientSecret.trim() || undefined,
        authType: credsFormData.authType
      });

      setNotification({
        type: 'success',
        message: `Credentials configured for ${credentialsModalSource.NAME}! Testing connection...`
      });

      const currentSrc = credentialsModalSource;
      setCredentialsModalSource(null);
      await fetchSources();

      // Trigger test connection automatically after saving credentials
      handleTestSource(currentSrc);
    } catch (err: any) {
      alert(err?.response?.data?.message || err?.message || 'Failed to save credentials.');
    } finally {
      setCredsLoading(false);
    }
  };

  const handleOpenJobsModal = async (source: JobSource, page: number = 1) => {
    setJobsModalSource(source);
    setSourceJobsPage(page);
    try {
      setSourceJobsLoading(true);
      const res = await adminApi.getSourceJobs(source.SOURCE_ID, page, 15);
      const data = res.data || {};
      setSourceJobs(data.Jobs || []);
      setSourceJobsTotal(data.TotalJobs || 0);
    } catch (err: any) {
      console.error('Failed to load source jobs:', err);
    } finally {
      setSourceJobsLoading(false);
    }
  };

  const handleDeleteSource = async (source: JobSource) => {
    if (!window.confirm(`Are you sure you want to remove connector "${source.NAME}" and its associated discovered jobs?`)) {
      return;
    }
    try {
      await adminApi.deleteSource(source.SOURCE_ID);
      setSources(prev => prev.filter(s => s.SOURCE_ID !== source.SOURCE_ID));
      setNotification({
        type: 'success',
        message: `Job connector "${source.NAME}" removed successfully.`
      });
    } catch (err: any) {
      alert('Failed to delete job source: ' + (err?.message || 'Unknown error'));
    }
  };

  const handleSelectPreset = (preset: typeof PRESETS[0]) => {
    setFormData({
      ...formData,
      name: preset.name,
      baseUrl: preset.url,
      connectorTypeName: preset.type
    });
  };

  const handleCreateSource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.baseUrl.trim()) {
      alert('Please provide both a Name and Base / Endpoint URL for the Job API.');
      return;
    }

    try {
      setModalLoading(true);
      const res = await adminApi.createSource({
        name: formData.name.trim(),
        baseUrl: formData.baseUrl.trim(),
        connectorTypeName: formData.connectorTypeName.trim(),
        apiKey: formData.apiKey.trim() || undefined,
        isActive: true
      });

      const created = res.data;
      setIsAddModalOpen(false);
      setFormData({
        name: '',
        baseUrl: '',
        connectorTypeName: 'GenericRestApi',
        authType: 'Public',
        apiKey: '',
        clientId: '',
        clientSecret: '',
        syncImmediately: true
      });

      setNotification({
        type: 'success',
        message: `Job API connector "${formData.name}" added successfully!`
      });

      await fetchSources();

      if (formData.syncImmediately && created?.SOURCE_ID) {
        handleSyncSource(created);
      }
    } catch (err: any) {
      alert(err?.response?.data?.message || err?.message || 'Failed to create Job API source.');
    } finally {
      setModalLoading(false);
    }
  };

  const getConnectorBadgeColor = (connStatus?: string) => {
    switch (connStatus) {
      case 'Connected':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'Awaiting Credentials':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'API Error':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'Disabled':
        return 'bg-slate-100 text-slate-500 border-slate-200';
      default:
        return 'bg-sky-50 text-sky-700 border-sky-200';
    }
  };

  const getPlatformIcon = (name: string) => {
    const n = name.toLowerCase();
    if (n.includes('indeed')) return <span className="font-bold text-blue-600 text-xs">ID</span>;
    if (n.includes('linkedin')) return <span className="font-bold text-sky-700 text-xs">in</span>;
    if (n.includes('naukri')) return <span className="font-bold text-indigo-600 text-xs">NK</span>;
    if (n.includes('apna')) return <span className="font-bold text-purple-600 text-xs">AP</span>;
    if (n.includes('workindia')) return <span className="font-bold text-amber-600 text-xs">WI</span>;
    if (n.includes('superset')) return <span className="font-bold text-emerald-600 text-xs">SS</span>;
    if (n.includes('greenhouse') || n.includes('company career')) return <span className="font-bold text-teal-600 text-xs">GH</span>;
    if (n.includes('lever') || n.includes('startup career')) return <span className="font-bold text-cyan-600 text-xs">LV</span>;
    if (n.includes('arbeitnow')) return <span className="font-bold text-violet-600 text-xs">AN</span>;
    if (n.includes('jobicy') || n.includes('live job')) return <span className="font-bold text-pink-600 text-xs">JB</span>;
    return <Radio className="w-3.5 h-3.5 text-purple-600" />;
  };

  return (
    <div className="space-y-5">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-1">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2.5">
            <Globe className="w-7 h-7 text-purple-600" />
            <span>Job Connectors & Scrapers</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Dynamic connector hub with live canonical URL validation, credential management, and automated background sync.
          </p>
        </div>

        <div className="flex items-center flex-wrap gap-2 self-start sm:self-auto">
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-semibold text-xs transition-all shadow-xs cursor-pointer active:scale-98"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Job API</span>
          </button>

          <button
            onClick={handleSyncAll}
            disabled={syncingAll || loading}
            className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-purple-50 border border-purple-200 hover:bg-purple-100 text-purple-700 font-semibold text-xs transition-all shadow-2xs active:scale-98 disabled:opacity-60 cursor-pointer"
            title="Fetch and sync jobs from all active connectors"
          >
            <DownloadCloud className={`w-3.5 h-3.5 text-purple-600 ${syncingAll ? 'animate-bounce' : ''}`} />
            <span>{syncingAll ? 'Syncing All...' : 'Sync All'}</span>
          </button>

          <button
            onClick={fetchSources}
            className="flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-xs transition-all shadow-2xs cursor-pointer"
            title="Refresh connectors list"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-purple-600 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Notifications */}
      {notification && (
        <div
          className={`p-3.5 rounded-xl flex items-center justify-between text-xs transition-all animate-fadeIn ${
            notification.type === 'success'
              ? 'bg-emerald-50 border border-emerald-200 text-emerald-900'
              : notification.type === 'info'
              ? 'bg-sky-50 border border-sky-200 text-sky-900'
              : 'bg-rose-50 border border-rose-200 text-rose-900'
          }`}
        >
          <div className="flex items-center space-x-2">
            {notification.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : notification.type === 'info' ? (
              <ShieldCheck className="w-4 h-4 text-sky-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span className="font-medium">{notification.message}</span>
          </div>
          <button
            onClick={() => setNotification(null)}
            className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Test Connection Alert Modal */}
      {testResult && (
        <div className="p-4 rounded-xl border bg-white shadow-md animate-fadeIn flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-slate-200">
          <div className="flex items-start space-x-3">
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
              testResult.isSuccess ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
            }`}>
              {testResult.isSuccess ? <Check className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-xs text-slate-900">{testResult.sourceName} Test Result:</span>
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                  testResult.isSuccess ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-amber-50 text-amber-700 border border-amber-200'
                }`}>
                  HTTP {testResult.statusCode}
                </span>
                {testResult.responseTimeMs > 0 && (
                  <span className="text-[10px] text-slate-400 font-mono flex items-center gap-1">
                    <Activity className="w-3 h-3 text-purple-500" />
                    {testResult.responseTimeMs}ms
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-600 mt-0.5">{testResult.message}</p>
            </div>
          </div>

          <button
            onClick={() => setTestResult(null)}
            className="px-3 py-1 rounded-lg text-xs font-semibold text-slate-500 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer self-end sm:self-center"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Connectors Grid - Compact Responsive Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {loading ? (
          <div className="col-span-full py-12 text-center text-slate-500 bg-white rounded-xl border border-slate-200">
            <RefreshCw className="w-5 h-5 text-purple-600 animate-spin mx-auto mb-2" />
            <p className="text-xs font-medium text-slate-600">Auditing and loading all 13 job connectors...</p>
          </div>
        ) : sources.length > 0 ? (
          sources.map((src) => {
            const isSyncing = !!syncingMap[src.SOURCE_ID];
            const isTesting = !!testingMap[src.SOURCE_ID];
            const connStatus = src.CONNECTION_STATUS || (src.IS_ACTIVE ? 'Connected' : 'Disabled');
            const authStatus = src.AUTH_STATUS || 'Public Open API';

            return (
              <div
                key={src.SOURCE_ID}
                className={`bg-white border rounded-xl p-3 shadow-2xs hover:shadow-xs transition-all flex flex-col justify-between space-y-2.5 ${
                  connStatus === 'Connected'
                    ? 'border-slate-200 hover:border-purple-300'
                    : connStatus === 'Awaiting Credentials'
                    ? 'border-amber-200/80 bg-amber-50/15'
                    : 'border-slate-200'
                }`}
              >
                {/* Header: Platform Logo, Name, Auth Tag & Enable/Disable Toggle */}
                <div className="flex items-center justify-between gap-1.5">
                  <div className="flex items-center space-x-2 min-w-0">
                    <div className="w-7 h-7 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-center shrink-0">
                      {getPlatformIcon(src.NAME)}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-bold text-slate-900 text-xs truncate" title={src.NAME}>
                        {src.NAME}
                      </h3>
                      <div className="flex items-center gap-1 mt-0.5">
                        <span className="text-[9px] font-mono text-slate-400 truncate max-w-[120px]">
                          {src.CONNECTOR_TYPE_NAME}
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => handleToggleSource(src.SOURCE_ID, src.IS_ACTIVE)}
                    className={`px-2 py-0.5 rounded-md border font-semibold text-[10px] flex items-center space-x-1 transition-all cursor-pointer shrink-0 ${
                      src.IS_ACTIVE
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                        : 'bg-slate-100 border-slate-200 text-slate-500 hover:bg-slate-200'
                    }`}
                    title={src.IS_ACTIVE ? 'Click to disable' : 'Click to enable'}
                  >
                    <Power className="w-2.5 h-2.5" />
                    <span>{src.IS_ACTIVE ? 'Active' : 'Off'}</span>
                  </button>
                </div>

                {/* Status Badges Row: Connection Status & Auth Status */}
                <div className="flex items-center justify-between gap-1.5 text-[10px]">
                  <span className={`px-2 py-0.5 rounded-md border font-semibold inline-flex items-center gap-1 ${getConnectorBadgeColor(connStatus)}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${
                      connStatus === 'Connected' ? 'bg-emerald-500 animate-pulse' :
                      connStatus === 'Awaiting Credentials' ? 'bg-amber-500' :
                      connStatus === 'API Error' ? 'bg-rose-500' : 'bg-slate-400'
                    }`} />
                    <span>{connStatus}</span>
                  </span>

                  <span className={`px-2 py-0.5 rounded-md font-mono font-medium border text-[10px] truncate max-w-[140px] ${
                    authStatus.includes('Public') ? 'bg-sky-50 text-sky-700 border-sky-100' : 'bg-purple-50 text-purple-700 border-purple-100'
                  }`} title={authStatus}>
                    {authStatus}
                  </span>
                </div>

                {/* Metrics Row: Total Discovered, New Today & API Response */}
                <div className="grid grid-cols-3 gap-1 bg-slate-50/80 rounded-lg p-1.5 border border-slate-100 text-center">
                  <div>
                    <span className="block text-[9px] uppercase tracking-wider text-slate-400 font-semibold">Jobs</span>
                    <span className="font-extrabold text-slate-800 text-xs">
                      {src.TOTAL_JOBS_DISCOVERED ?? 0}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[9px] uppercase tracking-wider text-slate-400 font-semibold">Today</span>
                    <span className="font-extrabold text-emerald-600 text-xs">
                      +{src.NEW_JOBS_TODAY ?? 0}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[9px] uppercase tracking-wider text-slate-400 font-semibold">Response</span>
                    <span className="font-extrabold text-slate-700 text-xs truncate block" title={src.API_RESPONSE_STATUS || '200 OK'}>
                      {src.API_RESPONSE_STATUS || '200 OK'}
                    </span>
                  </div>
                </div>

                {/* Last Sync Timestamp */}
                <div className="flex items-center justify-between text-[10px] text-slate-400 px-0.5">
                  <span className="flex items-center gap-1 truncate">
                    <Clock className="w-3 h-3 text-slate-300 shrink-0" />
                    <span>{src.LAST_RUN_TIME ? new Date(src.LAST_RUN_TIME).toLocaleDateString() : 'Never Synced'}</span>
                  </span>

                  <a
                    href={src.BASE_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-purple-600 truncate max-w-[120px] flex items-center gap-1"
                    title={src.BASE_URL}
                  >
                    <span>Endpoint</span>
                    <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                  </a>
                </div>

                {/* Actions Toolbar: Test, Sync, Creds, Jobs, Delete */}
                <div className="flex items-center justify-between pt-2 border-t border-slate-100 gap-1">
                  <div className="flex items-center space-x-1 shrink-0">
                    {/* Test Button */}
                    <button
                      onClick={() => handleTestSource(src)}
                      disabled={isTesting}
                      className="px-2 py-1 rounded-md text-[11px] font-semibold bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100 transition-all cursor-pointer flex items-center gap-1"
                      title="Test API connectivity & response latency"
                    >
                      <Activity className={`w-3 h-3 text-purple-600 ${isTesting ? 'animate-spin' : ''}`} />
                      <span>{isTesting ? 'Testing...' : 'Test'}</span>
                    </button>

                    {/* Sync Button */}
                    <button
                      onClick={() => handleSyncSource(src)}
                      disabled={isSyncing || !src.IS_ACTIVE}
                      className={`flex items-center space-x-1 px-2 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                        src.IS_ACTIVE
                          ? 'bg-purple-50 border border-purple-200 text-purple-700 hover:bg-purple-100 active:scale-98'
                          : 'bg-slate-50 border border-slate-200 text-slate-400 cursor-not-allowed'
                      }`}
                      title="Fetch latest verified live jobs"
                    >
                      <DownloadCloud className={`w-3 h-3 ${isSyncing ? 'animate-bounce text-purple-600' : ''}`} />
                      <span>{isSyncing ? 'Syncing...' : 'Sync'}</span>
                    </button>

                    {/* Credentials Button */}
                    <button
                      onClick={() => handleOpenCredentialsModal(src)}
                      className="px-2 py-1 rounded-md text-[11px] font-semibold bg-slate-50 border border-slate-200 text-slate-600 hover:bg-purple-50 hover:text-purple-700 transition-all cursor-pointer flex items-center gap-1"
                      title="Configure API Key, OAuth2, or Client Credentials"
                    >
                      <Key className="w-3 h-3 text-amber-500" />
                      <span>Creds</span>
                    </button>

                    {/* View Jobs Button */}
                    <button
                      onClick={() => handleOpenJobsModal(src)}
                      className="px-2 py-1 rounded-md text-[11px] font-semibold bg-slate-50 border border-slate-200 text-slate-600 hover:bg-sky-50 hover:text-sky-700 transition-all cursor-pointer flex items-center gap-1"
                      title="View active jobs discovered from this source"
                    >
                      <Briefcase className="w-3 h-3 text-sky-500" />
                      <span>Jobs</span>
                    </button>
                  </div>

                  <button
                    onClick={() => handleDeleteSource(src)}
                    className="p-1 rounded-md text-slate-300 hover:text-rose-600 hover:bg-rose-50 transition-all cursor-pointer"
                    title="Remove connector"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })
        ) : (
          <div className="col-span-full py-8 text-center text-slate-500 bg-white rounded-xl border border-slate-200 text-xs">
            No connector sources found.
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* MODAL 1: CONFIGURE API CREDENTIALS                                        */}
      {/* ========================================================================= */}
      {credentialsModalSource && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden animate-scaleUp">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-purple-50 to-indigo-50/50">
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-lg bg-purple-600 flex items-center justify-center text-white">
                  <Key className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Configure {credentialsModalSource.NAME} Credentials
                  </h2>
                  <p className="text-[11px] text-slate-500">Provide official API Key or OAuth Client credentials to authenticate</p>
                </div>
              </div>
              <button
                onClick={() => setCredentialsModalSource(null)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveCredentials} className="p-5 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Authentication Method
                </label>
                <select
                  value={credsFormData.authType}
                  onChange={(e) => setCredsFormData({ ...credsFormData, authType: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-purple-500/20"
                >
                  <option value="ApiKey">API Key / Bearer Token</option>
                  <option value="OAuth2">OAuth2 (Client ID & Client Secret)</option>
                  <option value="PartnerRequired">Enterprise Partner Gateway</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  API Key / Token (if applicable)
                </label>
                <input
                  type="password"
                  placeholder="e.g. sk_live_... or Bearer token"
                  value={credsFormData.apiKey}
                  onChange={(e) => setCredsFormData({ ...credsFormData, apiKey: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-purple-500/20 font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Client ID / App ID
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. client_id_12345"
                    value={credsFormData.clientId}
                    onChange={(e) => setCredsFormData({ ...credsFormData, clientId: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-purple-500/20 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Client Secret
                  </label>
                  <input
                    type="password"
                    placeholder="••••••••••••"
                    value={credsFormData.clientSecret}
                    onChange={(e) => setCredsFormData({ ...credsFormData, clientSecret: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-purple-500/20 font-mono"
                  />
                </div>
              </div>

              <div className="p-3 bg-purple-50/50 rounded-xl border border-purple-100 text-[11px] text-slate-600 flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
                <span>
                  Credentials are stored encrypted and used solely for scheduled server-to-server job synchronization.
                </span>
              </div>

              <div className="flex items-center justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCredentialsModalSource(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={credsLoading}
                  className="px-5 py-2 text-xs font-semibold text-white bg-purple-600 hover:bg-purple-700 rounded-xl shadow-xs disabled:opacity-50"
                >
                  {credsLoading ? 'Saving...' : 'Save & Test'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: VIEW FETCHED JOBS FROM THIS CONNECTOR                             */}
      {/* ========================================================================= */}
      {jobsModalSource && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden animate-scaleUp">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-lg bg-sky-600 flex items-center justify-center text-white">
                  <Briefcase className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Jobs From {jobsModalSource.NAME}
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    {sourceJobsTotal} total jobs discovered • All with verified canonical URLs
                  </p>
                </div>
              </div>
              <button
                onClick={() => setJobsModalSource(null)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
              {sourceJobsLoading ? (
                <div className="py-12 text-center text-slate-500">
                  <RefreshCw className="w-5 h-5 text-purple-600 animate-spin mx-auto mb-2" />
                  <p className="text-xs">Loading fetched jobs...</p>
                </div>
              ) : sourceJobs.length > 0 ? (
                sourceJobs.map((j: any) => (
                  <div
                    key={j.JOB_ID}
                    className="p-3 rounded-xl border border-slate-200 bg-white hover:border-purple-200 transition-all flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <h4 className="font-bold text-xs text-slate-900 truncate">{j.JOB_TITLE}</h4>
                      <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-1">
                        <span className="font-medium text-slate-700">{j.COMPANY_NAME}</span>
                        <span>•</span>
                        <span>{j.LOCATION}</span>
                        <span>•</span>
                        <span className="text-[10px] text-slate-400">{new Date(j.POSTED_DATE).toLocaleDateString()}</span>
                      </div>
                    </div>

                    <a
                      href={j.APPLICATION_URL || j.JOB_URL}
                      target="_blank"
                      rel="noreferrer"
                      className="px-2.5 py-1 rounded-lg text-[11px] font-semibold text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200 shrink-0 flex items-center gap-1 cursor-pointer"
                      title="Open Verified Canonical Application Listing"
                    >
                      <span>Live Link</span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  </div>
                ))
              ) : (
                <div className="py-12 text-center text-slate-500 text-xs">
                  No jobs currently imported from this connector. Click "Sync" to discover openings.
                </div>
              )}
            </div>

            <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-between text-xs bg-slate-50">
              <span className="text-slate-500">
                Showing page {sourceJobsPage} of {Math.max(1, Math.ceil(sourceJobsTotal / 15))}
              </span>
              <div className="flex items-center space-x-1">
                <button
                  disabled={sourceJobsPage <= 1}
                  onClick={() => handleOpenJobsModal(jobsModalSource, sourceJobsPage - 1)}
                  className="px-2.5 py-1 rounded-md border text-slate-600 disabled:opacity-40"
                >
                  Prev
                </button>
                <button
                  disabled={sourceJobsPage * 15 >= sourceJobsTotal}
                  onClick={() => handleOpenJobsModal(jobsModalSource, sourceJobsPage + 1)}
                  className="px-2.5 py-1 rounded-md border text-slate-600 disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: ADD JOB API / SCRAPER                                            */}
      {/* ========================================================================= */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-xl overflow-hidden animate-scaleUp">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-purple-50 to-indigo-50/50">
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-xl bg-purple-600 flex items-center justify-center text-white shadow-sm">
                  <Plus className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">Add New Job API / Scraper</h2>
                  <p className="text-xs text-slate-500">Configure a verified live feed to automatically import real jobs to the portal</p>
                </div>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSource} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                  <span>Quick Presets (One-Click Setup)</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {PRESETS.map((p, idx) => (
                    <button
                      type="button"
                      key={idx}
                      onClick={() => handleSelectPreset(p)}
                      className={`p-2 text-left rounded-xl border transition-all cursor-pointer ${
                        formData.baseUrl === p.url && p.url !== ''
                          ? 'bg-purple-50 border-purple-300 ring-2 ring-purple-500/20'
                          : 'bg-slate-50 hover:bg-slate-100 border-slate-200'
                      }`}
                    >
                      <div className="font-semibold text-xs text-slate-900">{p.name}</div>
                      <div className="text-[10px] text-slate-500 truncate mt-0.5">{p.description}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3 pt-1">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    API / Connector Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Greenhouse Tech Openings"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-purple-500/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Endpoint URL *
                  </label>
                  <input
                    type="url"
                    required
                    placeholder="https://boards-api.greenhouse.io/v1/boards/{company}/jobs"
                    value={formData.baseUrl}
                    onChange={(e) => setFormData({ ...formData, baseUrl: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-purple-500/20 font-mono"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Connector Type
                    </label>
                    <select
                      value={formData.connectorTypeName}
                      onChange={(e) => setFormData({ ...formData, connectorTypeName: e.target.value })}
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:bg-white"
                    >
                      <option value="GreenhouseConnector">Greenhouse Job Board</option>
                      <option value="LeverConnector">Lever ATS</option>
                      <option value="ArbeitnowApi">Arbeitnow API</option>
                      <option value="JobicyApi">Jobicy API</option>
                      <option value="RemotiveApi">Remotive API</option>
                      <option value="GenericRestApi">Generic REST JSON</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      API Key (Optional)
                    </label>
                    <input
                      type="password"
                      placeholder="Optional token"
                      value={formData.apiKey}
                      onChange={(e) => setFormData({ ...formData, apiKey: e.target.value })}
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:bg-white font-mono"
                    />
                  </div>
                </div>

                <label className="flex items-center space-x-2 pt-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.syncImmediately}
                    onChange={(e) => setFormData({ ...formData, syncImmediately: e.target.checked })}
                    className="rounded text-purple-600 focus:ring-purple-500 w-4 h-4"
                  />
                  <span className="text-xs text-slate-700 font-medium">Fetch and discover real jobs immediately upon adding</span>
                </label>
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={modalLoading}
                  className="px-5 py-2 text-xs font-semibold text-white bg-purple-600 hover:bg-purple-700 rounded-xl shadow-xs disabled:opacity-50"
                >
                  {modalLoading ? 'Connecting...' : 'Connect Job API'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
