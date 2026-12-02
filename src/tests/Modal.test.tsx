import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Modal } from '../components/ui/Modal';

const attendre = () => new Promise((r) => setTimeout(r, 150));

function afficher() {
  render(
    <Modal isOpen onClose={vi.fn()} title="Essai">
      <input aria-label="Premier" />
      <input aria-label="Second" />
    </Modal>
  );
}

describe('Modal : focus initial', () => {
  it('place le curseur sur le premier champ', async () => {
    afficher();
    await attendre();
    expect(screen.getByLabelText('Premier')).toHaveFocus();
  });

  it('ne déplace pas le curseur si une saisie a déjà commencé', async () => {
    afficher();
    screen.getByLabelText('Second').focus();
    await attendre();
    expect(screen.getByLabelText('Second')).toHaveFocus();
  });
});
