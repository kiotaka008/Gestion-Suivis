import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HelpPage } from '../pages/HelpPage';
import { authEtat, connecter, rendre } from './aide';

vi.mock('../hooks/useAuth', async () => {
  const aide = await import('./aide');
  return { useAuth: () => aide.authEtat };
});

beforeEach(() => {
  authEtat.user = null;
  authEtat.isAuthenticated = false;
});

describe("Centre d'aide", () => {
  it('explique les parcours des trois espaces et permet de filtrer les réponses', async () => {
    const user = userEvent.setup();
    rendre(<HelpPage />, { route: '/help' });

    expect(screen.getByRole('heading', { name: 'Centre d’aide' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Accès et compte' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Espace client' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Console éditeur' })).toBeInTheDocument();

    await user.type(screen.getByRole('searchbox'), 'mot de passe');

    expect(screen.getByRole('button', { name: /réinitialiser mon mot de passe/i })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Console éditeur' })).not.toBeInTheDocument();
  });

  it('fournit une action de support et retourne à la connexion depuis l’aide publique', () => {
    rendre(<HelpPage />, { route: '/help' });

    expect(screen.getByRole('link', { name: 'Connexion' })).toHaveAttribute('href', '/login');
    expect(screen.getByRole('link', { name: /contacter le support/i })).toHaveAttribute(
      'href',
      'mailto:support@altiora-prest.com'
    );
  });

  it('retourne au tableau de bord depuis l’aide de l’espace connecté', () => {
    connecter('member');
    rendre(<HelpPage />, { route: '/workspace/help' });

    expect(screen.getByRole('link', { name: 'Retour à mon espace' })).toHaveAttribute('href', '/');
  });

  it('retourne à la console pour un compte éditeur', () => {
    connecter('super_admin');
    rendre(<HelpPage />, { route: '/workspace/help' });

    expect(screen.getByRole('link', { name: 'Retour à mon espace' })).toHaveAttribute('href', '/platform');
  });
});
