import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import App from './App';

describe('App provisório', () => {
  it('mostra o título e a assinatura obrigatória do rodapé', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response('{}', { status: 200 }))));
    render(<App />);
    expect(screen.getByRole('heading', { level: 1, name: 'Diamantina Limpa' })).toBeInTheDocument();
    expect(screen.getByText(/Projeto Diamantina Inteligente/)).toBeInTheDocument();
    expect(await screen.findByText(/a API respondeu/)).toBeInTheDocument();
    vi.unstubAllGlobals();
  });
});
