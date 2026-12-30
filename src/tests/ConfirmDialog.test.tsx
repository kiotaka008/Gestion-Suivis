import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';

describe('ConfirmDialog', () => {
  it('identifie une suppression avec une icône et un libellé explicite', () => {
    render(
      <ConfirmDialog
        isOpen
        onClose={vi.fn()}
        onConfirm={vi.fn()}
        title="Supprimer le projet ?"
        confirmLabel="Supprimer"
      />
    );

    const deleteButton = screen.getByRole('button', { name: 'Supprimer' });
    expect(deleteButton.querySelector('svg')).toBeInTheDocument();
  });
});
