import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Button } from '../components/ui/Button';

describe('Button', () => {
  it('affiche le texte correctement', () => {
    render(<Button>Cliquer ici</Button>);
    expect(screen.getByText('Cliquer ici')).toBeInTheDocument();
  });

  it('appelle onClick quand on clique', async () => {
    const handleClick = vi.fn();
    const user = userEvent.setup();
    
    render(<Button onClick={handleClick}>Cliquer</Button>);
    
    await user.click(screen.getByText('Cliquer'));
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('est désactivé quand disabled est true', () => {
    render(<Button disabled>Désactivé</Button>);
    expect(screen.getByText('Désactivé')).toBeDisabled();
  });

  it('affiche un spinner quand isLoading est true', () => {
    const { container } = render(<Button isLoading>Chargement</Button>);
    // Le spinner est un SVG avec la classe animate-spin
    const spinner = container.querySelector('.animate-spin');
    expect(spinner).toBeInTheDocument();
  });

  it('distingue visuellement une action de suppression du bouton principal', () => {
    render(
      <>
        <Button>Continuer</Button>
        <Button variant="danger">Supprimer</Button>
      </>
    );

    expect(screen.getByText('Continuer')).toHaveClass('bg-brand-gold', 'text-brand-navy');
    expect(screen.getByText('Supprimer')).toHaveClass('border-danger', 'text-danger');
    expect(screen.getByText('Supprimer')).not.toHaveClass('bg-danger');
  });

});