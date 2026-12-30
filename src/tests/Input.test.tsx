import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Input } from '../components/ui/Input';

describe('Input', () => {
  it('permet de révéler un mot de passe au clavier', async () => {
    const user = userEvent.setup();
    render(<Input label="Mot de passe" name="password" isPassword />);

    const password = screen.getByLabelText('Mot de passe');
    const toggle = screen.getByRole('button', { name: 'Afficher le mot de passe' });
    await user.tab();
    expect(password).toHaveFocus();
    await user.tab();
    expect(toggle).toHaveFocus();
    await user.keyboard('{Enter}');

    expect(password).toHaveAttribute('type', 'text');
  });

  it('relie le message d’erreur au champ', () => {
    render(<Input label="Adresse e-mail" name="email" error="Adresse invalide." />);

    const input = screen.getByLabelText('Adresse e-mail');
    expect(input).toHaveAttribute('aria-describedby', 'email-error');
    expect(screen.getByRole('alert')).toHaveTextContent('Adresse invalide.');
  });
});
