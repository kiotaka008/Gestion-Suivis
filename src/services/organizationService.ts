import api from './api';
import type { Invoice, Organization, PlanId } from '../types/models';

/** Organisation de l'administrateur connecté. */
export const organizationService = {
  async get(): Promise<Organization> {
    const { data } = await api.get<Organization>('/organization');
    return data;
  },

  async update(
    payload: Partial<{ name: string; contactEmail: string; country: string; website: string }>
  ): Promise<Organization> {
    const { data } = await api.patch<Organization>('/organization', payload);
    return data;
  },

  /** Demande de changement de plan, appliquée après validation par l'éditeur. */
  async requestPlan(plan: PlanId): Promise<Organization> {
    const { data } = await api.post<Organization>('/organization/plan', { plan });
    return data;
  },

  async invoices(): Promise<Invoice[]> {
    const { data } = await api.get<Invoice[]>('/organization/invoices');
    return data;
  },

  async remove(password: string): Promise<void> {
    await api.post('/organization/delete', { password });
  },
};
