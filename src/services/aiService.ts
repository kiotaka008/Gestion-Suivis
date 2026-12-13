import api from './api';
import type { PaginatedResponse } from '../types/api';

export interface AIMessageType {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
}

export interface AIChatResponse {
  conversationId: string;
  message: AIMessageType;
}

export interface AIConversation {
  id: string;
  title: string;
  preview: string | null;
  messageCount: number;
  createdAt: string;
  updatedAt: string | null;
}

export type AIReportType = 'weekly' | 'monthly' | 'project' | 'productivity';
export type AIRiskLevel = 'low' | 'medium' | 'high' | 'critical';

export interface AIRiskAnalysis {
  projectId: string;
  overallRisk: AIRiskLevel;
  risks: { level: AIRiskLevel; title: string; description: string; recommendation: string | null }[];
  summary: string;
  model: string;
}

export interface AIReport {
  reportType: AIReportType;
  title: string;
  content: string;
  sections: Record<string, string>;
  model: string;
}

export const aiService = {
  /** Envoie une question ; sans `conversationId`, le backend crée une nouvelle conversation. */
  async chat(content: string, conversationId?: string | null): Promise<AIChatResponse> {
    const { data } = await api.post<AIChatResponse>('/ai/chat', {
      content,
      conversationId: conversationId ?? undefined,
    });
    return data;
  },

  /** Conversations de l'utilisateur, la plus récente d'abord. */
  async conversations(perPage = 20): Promise<AIConversation[]> {
    const { data } = await api.get<PaginatedResponse<AIConversation>>('/ai/conversations', { params: { page: 1, perPage } });
    return data.data;
  },

  async messages(conversationId: string): Promise<AIMessageType[]> {
    const { data } = await api.get<PaginatedResponse<AIMessageType>>(`/ai/conversations/${conversationId}/messages`, {
      params: { page: 1, perPage: 100 },
    });
    return data.data;
  },

  async removeConversation(conversationId: string): Promise<void> {
    await api.delete(`/ai/conversations/${conversationId}`);
  },

  async analyzeRisks(projectId: string): Promise<AIRiskAnalysis> {
    const { data } = await api.post<AIRiskAnalysis>(`/ai/projects/${projectId}/risk-analysis`);
    return data;
  },

  async generateReport(reportType: AIReportType, projectId?: string): Promise<AIReport> {
    const { data } = await api.post<AIReport>('/ai/reports', { reportType, projectId });
    return data;
  },
};
