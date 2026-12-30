import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { AIChat } from '../components/ai/AIChat';

describe('AIChat', () => {
  beforeEach(() => {
    Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
      configurable: true,
      value: vi.fn(),
    });
  });

  it('disables message input and send action when the assistant is unavailable', () => {
    render(<AIChat messages={[]} isLoading={false} disabled onSend={vi.fn()} />);

    expect(screen.getByPlaceholderText("Posez une question à l'IA...")).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Envoyer' })).toBeDisabled();
  });
});
