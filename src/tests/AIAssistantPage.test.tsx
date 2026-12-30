import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { AIAssistantPage } from '../pages/AIAssistantPage';
import { authService } from '../services/authService';
import { projectService } from '../services/projectService';
import { aiService } from '../services/aiService';

vi.mock('../services/authService', () => ({
  authService: { config: vi.fn() },
}));

vi.mock('../services/projectService', () => ({
  projectService: { listAll: vi.fn() },
}));

vi.mock('../services/aiService', () => ({
  aiService: {
    conversations: vi.fn(),
    messages: vi.fn(),
    chat: vi.fn(),
    analyzeRisks: vi.fn(),
    generateReport: vi.fn(),
  },
}));

vi.mock('../components/ai/AIChat', () => ({
  AIChat: ({ disabled }: { disabled: boolean }) => (
    <div data-testid="ai-chat" data-disabled={String(disabled)} />
  ),
}));

vi.mock('../components/ai/AIInsightsPanel', () => ({
  AIInsightsPanel: ({ disabled }: { disabled: boolean }) => (
    <div data-testid="ai-insights" data-disabled={String(disabled)} />
  ),
}));

const configuration = {
  registrationEnabled: false,
  companySignupEnabled: false,
  passwordResetEnabled: true,
};

describe('AIAssistantPage availability and loading errors', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(authService.config).mockResolvedValue({
      ...configuration,
      aiAssistantEnabled: true,
    });
    vi.mocked(projectService.listAll).mockResolvedValue([]);
    vi.mocked(aiService.conversations).mockResolvedValue([]);
  });

  it('keeps chat and insight actions disabled until availability is confirmed', () => {
    vi.mocked(authService.config).mockReturnValue(new Promise(() => undefined));

    render(<AIAssistantPage />);

    expect(screen.getByText("Vérification de la disponibilité de l'assistant IA…")).toBeInTheDocument();
    expect(screen.getByTestId('ai-chat')).toHaveAttribute('data-disabled', 'true');
    expect(screen.getByTestId('ai-insights')).toHaveAttribute('data-disabled', 'true');
  });

  it('disables the assistant and explains the error when configuration cannot be loaded', async () => {
    vi.mocked(authService.config).mockRejectedValue(new Error('offline'));

    render(<AIAssistantPage />);

    expect(await screen.findByText(/Impossible de vérifier la disponibilité de l'assistant IA/)).toBeInTheDocument();
    expect(screen.getByTestId('ai-chat')).toHaveAttribute('data-disabled', 'true');
    expect(screen.getByTestId('ai-insights')).toHaveAttribute('data-disabled', 'true');
  });

  it('reports project and history loading failures instead of hiding them', async () => {
    vi.mocked(projectService.listAll).mockRejectedValue(new Error('projects offline'));
    vi.mocked(aiService.conversations).mockRejectedValue(new Error('history offline'));

    render(<AIAssistantPage />);

    expect(await screen.findByText(/Impossible de charger les projets pour l'analyse/)).toBeInTheDocument();
    expect(await screen.findByText(/Impossible de charger l'historique des conversations/)).toBeInTheDocument();
    expect(screen.getByTestId('ai-chat')).toHaveAttribute('data-disabled', 'false');
  });
});
