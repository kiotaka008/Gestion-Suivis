import api from './api';
import type {
  Invoice,
  InvoiceStatus,
  Organization,
  OrganizationStatus,
  PlanId,
  PlatformRole,
  PlatformSettings,
  PlatformStats,
  PlatformUser,
} from '../types/models';

export interface CreateOrganizationPayload {
  name: string;
  ownerName?: string;
  ownerEmail: string;
  country?: string;
  plan: PlanId;
  seats: number;
}

/** Console éditeur (rôle super_admin). */
export const platformService = {
  async stats(): Promise<PlatformStats> {
    const { data } = await api.get<PlatformStats>('/platform/stats');
    return data;
  },

  async organizations(): Promise<Organization[]> {
    const { data } = await api.get<Organization[]>('/platform/organizations');
    return data;
  },

  async createOrganization(payload: CreateOrganizationPayload): Promise<Organization> {
    const { data } = await api.post<Organization>('/platform/organizations', payload);
    return data;
  },

  async updateOrganization(
    id: string,
    payload: { plan?: PlanId; status?: OrganizationStatus; seats?: number }
  ): Promise<Organization> {
    const { data } = await api.patch<Organization>(`/platform/organizations/${id}`, payload);
    return data;
  },

  async removeOrganization(id: string): Promise<void> {
    await api.delete(`/platform/organizations/${id}`);
  },

  async invoices(): Promise<Invoice[]> {
    const { data } = await api.get<Invoice[]>('/platform/invoices');
    return data;
  },

  async updateInvoice(id: string, status: InvoiceStatus): Promise<Invoice> {
    const { data } = await api.patch<Invoice>(`/platform/invoices/${id}`, { status });
    return data;
  },

  async team(): Promise<PlatformUser[]> {
    const { data } = await api.get<PlatformUser[]>('/platform/team');
    return data;
  },

  async invite(payload: { name: string; email: string; role: PlatformRole }): Promise<PlatformUser> {
    const { data } = await api.post<PlatformUser>('/platform/team', payload);
    return data;
  },

  async setMemberActive(id: string, actif: boolean): Promise<PlatformUser> {
    const { data } = await api.post<PlatformUser>(`/platform/team/${id}/${actif ? 'activate' : 'deactivate'}`);
    return data;
  },

  async settings(): Promise<PlatformSettings> {
    const { data } = await api.get<PlatformSettings>('/platform/settings');
    return data;
  },

  async updateSettings(payload: Partial<PlatformSettings>): Promise<PlatformSettings> {
    const { data } = await api.patch<PlatformSettings>('/platform/settings', payload);
    return data;
  },
};
