import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LoginPage } from '../pages/LoginPage';
import { ApiError } from '../services/ApiError';
import { erreurDatesHorsProjet } from '../utils/datesProjet';
import { rendre } from './aide';

const login = vi.fn();

vi.mock('../hooks/useAuth', () => ({
  useAuth: () => ({ login, isAuthenticated: false, isLoading: false, user: null }),
}));

beforeEach(() => {
  login.mockReset();
});

describe('Dates d’une activité dans celles du projet', () => {
  const projet = { startDate: '2026-10-01', dueDate: '2026-10-31' };

  it('accepte des dates comprises dans le projet (bornes incluses)', () => {
    expect(erreurDatesHorsProjet(projet, '2026-10-01', '2026-10-31')).toBeNull();
  });

  it('refuse une échéance après la fin du projet', () => {
    expect(erreurDatesHorsProjet(projet, '', '2026-11-15')).toBe(
      "L'échéance ne peut pas dépasser l'échéance du projet (31/10/2026)."
    );
  });

  it('refuse un début avant le début du projet', () => {
    expect(erreurDatesHorsProjet(projet, '2026-09-20', '')).toMatch(/précéder le début du projet \(01\/10\/2026\)/);
  });

  it('ne contrôle rien si le projet n’a pas de dates', () => {
    expect(erreurDatesHorsProjet({}, '2020-01-01', '2030-01-01')).toBeNull();
    expect(erreurDatesHorsProjet(undefined, '2020-01-01', '')).toBeNull();
  });
});

describe('Connexion avec un compte présent dans plusieurs organisations', () => {
  const erreurChoix = new ApiError('Ce compte existe dans plusieurs organisations : précisez l’organisation.', 422,
    'VALIDATION_ERROR', {
      validation: [{ field: 'organization', message: 'Précisez l’organisation.' }],
      raw: { organizations: [{ slug: 'demo-corp', name: 'Demo Corp' }, { slug: 'autre', name: 'Autre client' }] },
    });

  it('propose la liste des organisations et garde le mot de passe', async () => {
    login.mockRejectedValueOnce(erreurChoix).mockResolvedValueOnce(undefined);
    const user = userEvent.setup();
    rendre(<LoginPage />);

    await user.type(screen.getByLabelText('Email'), 'jean@company.com');
    await user.type(screen.getByLabelText('Mot de passe'), 'password123');
    await user.click(screen.getByRole('button', { name: /Se connecter/ }));

    const liste = await screen.findByLabelText('Organisation');
    expect(liste.tagName).toBe('SELECT');
    expect(screen.getByRole('option', { name: 'Demo Corp' })).toBeInTheDocument();
    expect(screen.getByLabelText('Mot de passe')).toHaveValue('password123');

    await user.selectOptions(liste, 'autre');
    await user.click(screen.getByRole('button', { name: /Se connecter/ }));
    expect(login).toHaveBeenLastCalledWith(expect.objectContaining({
      email: 'jean@company.com', password: 'password123', organization: 'autre',
    }));
  });

  it('garde le champ texte si le backend ne fournit pas la liste', async () => {
    login.mockRejectedValueOnce(new ApiError('Précisez l’organisation.', 422, 'VALIDATION_ERROR', {
      validation: [{ field: 'organization', message: 'Précisez l’organisation.' }],
    }));
    const user = userEvent.setup();
    rendre(<LoginPage />);

    await user.type(screen.getByLabelText('Email'), 'jean@company.com');
    await user.type(screen.getByLabelText('Mot de passe'), 'password123');
    await user.click(screen.getByRole('button', { name: /Se connecter/ }));

    expect((await screen.findByLabelText('Organisation')).tagName).toBe('INPUT');
  });

  it('efface le mot de passe après des identifiants incorrects', async () => {
    login.mockRejectedValueOnce(new ApiError('Email ou mot de passe incorrect.', 401, 'UNAUTHORIZED'));
    const user = userEvent.setup();
    rendre(<LoginPage />);

    await user.type(screen.getByLabelText('Email'), 'jean@company.com');
    await user.type(screen.getByLabelText('Mot de passe'), 'faux');
    await user.click(screen.getByRole('button', { name: /Se connecter/ }));

    expect(await screen.findByText('Email ou mot de passe incorrect.')).toBeInTheDocument();
    expect(screen.getByLabelText('Mot de passe')).toHaveValue('');
  });
});
