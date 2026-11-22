import { screen } from '@testing-library/angular';
import { renderApp } from '../testing/render-app';

describe('App', () => {
  it('shows the "Todos" heading', async () => {
    await renderApp();

    expect(screen.getByRole('heading', { level: 1, name: 'Todos' })).toBeInTheDocument();
  });
});
