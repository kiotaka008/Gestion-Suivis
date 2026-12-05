import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ForgotPasswordPage } from '../pages/ForgotPasswordPage';
import { ResetPasswordPage } from '../pages/ResetPasswordPage';
import { Sidebar } from '../components/layout/Sidebar';
import { ProtectedRoute } from '../routes/ProtectedRoute';
import { authService } from '../services/authService';
import { ApiError } from '../services/ApiError';
import { getHomeRoute, hasRole } from '../utils/permissions';
import { authEtat, connecter, rendre } from './aide';

vi.mock('../hooks/useAuth', async () => {
  const aide = await import('./aide');
  return { useAuth: () => aide.authEtat };
});
vi.mock('../services/authService', () => ({
  authService: {
    forgotPassword: vi.fn(),
    verifyResetCode: vi.fn(),
    completePasswordReset: vi.fn(),
    resetPassword: vi.fn(),
  },
}));

beforeEach(() => {
  vi.mocked(authService.forgotPassword).mockReset().mockResolvedValue(undefined);
  vi.mocked(authService.verifyResetCode).mockReset().mockResolvedValue({ resetToken: 'preuve-verifiee' });
  vi.mocked(authService.completePasswordReset).mockReset().mockResolvedValue(undefined);
  vi.mocked(authService.resetPassword).mockReset().mockResolvedValue(undefined);
  authEtat.user = null;
  authEtat.isAuthenticated = false;
  window.history.replaceState(null, '', '/');
});

describe('Mot de passe oublié', () => {
  it("envoie l'email et affiche un message qui ne dit pas si le compte existe", async () => {
    const user = userEvent.setup();
    rendre(<ForgotPasswordPage />);
    await user.type(screen.getByLabelText('Adresse e-mail'), 'agathe@company.com');
    await user.click(screen.getByRole('button', { name: 'Recevoir un code' }));
    expect(authService.forgotPassword).toHaveBeenCalledWith('agathe@company.com');
    expect(await screen.findByText(/Si un compte correspond/)).toBeInTheDocument();
  });

  it('vérifie le code puis change le mot de passe après confirmation', async () => {
    const user = userEvent.setup();
    rendre(<ForgotPasswordPage />);
    await user.type(screen.getByLabelText('Adresse e-mail'), 'agathe@company.com');
    await user.click(screen.getByRole('button', { name: 'Recevoir un code' }));
    await user.type(await screen.findByLabelText('Code de vérification'), '001234');
    await user.click(screen.getByRole('button', { name: 'Vérifier le code' }));
    expect(authService.verifyResetCode).toHaveBeenCalledWith('agathe@company.com', '001234');
    await user.type(await screen.findByLabelText('Nouveau mot de passe'), 'Nouveau12345');
    await user.type(screen.getByLabelText('Confirmer le mot de passe'), 'Nouveau12345');
    await user.click(screen.getByRole('button', { name: 'Enregistrer le mot de passe' }));
    expect(authService.completePasswordReset).toHaveBeenCalledWith('preuve-verifiee', 'Nouveau12345');
    expect(await screen.findByText(/Votre mot de passe est enregistré/)).toBeInTheDocument();
  });

  it('affiche le message du backend (messagerie non configurée)', async () => {
    vi.mocked(authService.forgotPassword).mockRejectedValue(new ApiError('Envoi non configuré.', 503, 'SERVER_ERROR'));
    const user = userEvent.setup();
    rendre(<ForgotPasswordPage />);
    await user.type(screen.getByLabelText('Adresse e-mail'), 'a@b.fr');
    await user.click(screen.getByRole('button', { name: 'Recevoir un code' }));
    expect(await screen.findByText('Envoi non configuré.')).toBeInTheDocument();
  });
});

describe('Nouveau mot de passe', () => {
  it("lit le jeton du lien, le retire de l'adresse et l'envoie", async () => {
    window.history.replaceState(null, '', '/reset-password#token=jeton-recu');
    const user = userEvent.setup();
    rendre(<ResetPasswordPage />);
    expect(window.location.hash).toBe('');
    await user.type(screen.getByLabelText('Nouveau mot de passe'), 'Nouveau12345');
    await user.type(screen.getByLabelText('Confirmer le mot de passe'), 'Nouveau12345');
    await user.click(screen.getByRole('button', { name: 'Enregistrer le mot de passe' }));
    expect(authService.resetPassword).toHaveBeenCalledWith('jeton-recu', 'Nouveau12345');
    expect(await screen.findByText(/Votre mot de passe est enregistré/)).toBeInTheDocument();
  });

  it('mots de passe différents : aucune requête', async () => {
    window.history.replaceState(null, '', '/reset-password#token=jeton-recu');
    const user = userEvent.setup();
    rendre(<ResetPasswordPage />);
    await user.type(screen.getByLabelText('Nouveau mot de passe'), 'Nouveau12345');
    await user.type(screen.getByLabelText('Confirmer le mot de passe'), 'Autre1234567');
    await user.click(screen.getByRole('button', { name: 'Enregistrer le mot de passe' }));
    expect(authService.resetPassword).not.toHaveBeenCalled();
  });

  it('lien sans jeton : formulaire absent', () => {
    rendre(<ResetPasswordPage />);
    expect(screen.getByText(/Ce lien est incomplet/)).toBeInTheDocument();
    expect(screen.queryByLabelText('Nouveau mot de passe')).not.toBeInTheDocument();
  });
});

describe('Interfaces par rôle', () => {
  it('super admin : console éditeur seulement', () => {
    connecter('super_admin');
    rendre(<Sidebar isOpen onClose={vi.fn()} />);
    expect(screen.getByRole('link', { name: 'Organisations' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Projets' })).not.toBeInTheDocument();
    expect(getHomeRoute('super_admin')).toBe('/platform');
    expect(hasRole('super_admin', 'member')).toBe(false);
  });

  it("abonnement : visible par l'administrateur, pas par le responsable", () => {
    connecter('admin');
    const { unmount } = rendre(<Sidebar isOpen onClose={vi.fn()} />);
    expect(screen.getByRole('link', { name: 'Abonnement' })).toBeInTheDocument();
    unmount();
    connecter('manager');
    rendre(<Sidebar isOpen onClose={vi.fn()} />);
    expect(screen.queryByRole('link', { name: 'Abonnement' })).not.toBeInTheDocument();
  });

  it("page d'un autre rôle : retour à l'accueil", () => {
    connecter('member');
    rendre(<ProtectedRoute allowedRoles={['super_admin']} />, { route: '/platform', chemin: '/platform' });
    expect(screen.getByTestId('emplacement')).toHaveTextContent('/');
    expect(screen.getByTestId('emplacement')).not.toHaveTextContent('/platform');
  });
});
