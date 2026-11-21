import { apiClient } from './apiClient';
import type { ApiResponse, AiToolItemDto } from '../types';

export const normalizeAiTool = (raw: any): AiToolItemDto => ({
  id: raw?.id || raw?.Id || String(Math.random()),
  name: raw?.name || raw?.Name || 'AI Tool',
  description: raw?.description || raw?.Description || '',
  path: raw?.path || raw?.Path || '',
  icon: raw?.icon || raw?.Icon || 'Sparkles',
  gradient: raw?.gradient || raw?.Gradient || 'from-purple-600 to-indigo-600 text-white',
  badge: raw?.badge || raw?.Badge || '',
  badgeColor: raw?.badgeColor || raw?.BadgeColor || 'bg-purple-50 text-purple-700 border-purple-200',
  isActive: raw?.isActive ?? raw?.IsActive ?? true,
  sortOrder: Number(raw?.sortOrder ?? raw?.SortOrder ?? 1),
  openInNewTab: Boolean(raw?.openInNewTab ?? raw?.OpenInNewTab ?? false),
  createdAt: raw?.createdAt || raw?.CreatedAt,
  updatedAt: raw?.updatedAt || raw?.UpdatedAt
});

export const aiToolsApi = {
  // Public endpoint for candidate portal / navbar dropdown
  getActiveTools: async (): Promise<ApiResponse<AiToolItemDto[]>> => {
    const res = await apiClient.get<ApiResponse<any[]>>('/api/v1/ai-tools');
    const tools = Array.isArray(res.data?.data) ? res.data.data.map(normalizeAiTool) : [];
    return { ...res.data, data: tools };
  },

  // Admin endpoints
  getAllTools: async (): Promise<ApiResponse<AiToolItemDto[]>> => {
    const res = await apiClient.get<ApiResponse<any[]>>('/api/v1/admin/ai-tools');
    const tools = Array.isArray(res.data?.data) ? res.data.data.map(normalizeAiTool) : [];
    return { ...res.data, data: tools };
  },

  getToolById: async (id: string): Promise<ApiResponse<AiToolItemDto>> => {
    const res = await apiClient.get<ApiResponse<any>>(`/api/v1/admin/ai-tools/${id}`);
    const tool = res.data?.data ? normalizeAiTool(res.data.data) : ({} as AiToolItemDto);
    return { ...res.data, data: tool };
  },

  createTool: async (data: Partial<AiToolItemDto>): Promise<ApiResponse<AiToolItemDto>> => {
    const res = await apiClient.post<ApiResponse<any>>('/api/v1/admin/ai-tools', data);
    window.dispatchEvent(new CustomEvent('aiToolsUpdated'));
    const tool = res.data?.data ? normalizeAiTool(res.data.data) : ({} as AiToolItemDto);
    return { ...res.data, data: tool };
  },

  updateTool: async (id: string, data: Partial<AiToolItemDto>): Promise<ApiResponse<AiToolItemDto>> => {
    const res = await apiClient.put<ApiResponse<any>>(`/api/v1/admin/ai-tools/${id}`, data);
    window.dispatchEvent(new CustomEvent('aiToolsUpdated'));
    const tool = res.data?.data ? normalizeAiTool(res.data.data) : ({} as AiToolItemDto);
    return { ...res.data, data: tool };
  },

  deleteTool: async (id: string): Promise<ApiResponse<boolean>> => {
    const res = await apiClient.delete<ApiResponse<boolean>>(`/api/v1/admin/ai-tools/${id}`);
    window.dispatchEvent(new CustomEvent('aiToolsUpdated'));
    return res.data;
  },

  toggleToolStatus: async (id: string): Promise<ApiResponse<boolean>> => {
    const res = await apiClient.put<ApiResponse<boolean>>(`/api/v1/admin/ai-tools/${id}/toggle`);
    window.dispatchEvent(new CustomEvent('aiToolsUpdated'));
    return res.data;
  },

  resetDefaults: async (): Promise<ApiResponse<AiToolItemDto[]>> => {
    const res = await apiClient.post<ApiResponse<any[]>>('/api/v1/admin/ai-tools/reset-defaults');
    window.dispatchEvent(new CustomEvent('aiToolsUpdated'));
    const tools = Array.isArray(res.data?.data) ? res.data.data.map(normalizeAiTool) : [];
    return { ...res.data, data: tools };
  }
};
