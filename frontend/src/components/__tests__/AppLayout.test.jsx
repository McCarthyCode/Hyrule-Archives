import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import AppLayout from '../AppLayout';
import RequireAuth from '../RequireAuth';
import { getCurrentUser, logout } from '../../api/client';

vi.mock('../../api/client', () => ({
  getCurrentUser: vi.fn(),
  getLoginUrl: vi.fn(() => '/auth/login'),
  logout: vi.fn(),
}));

function CurrentLocation() {
  const location = useLocation();
  return <p data-testid="location">{`${location.pathname}${location.search}`}</p>;
}

describe('AppLayout', () => {
  it('sends a user who logs out from a protected page to plain /login', async () => {
    getCurrentUser.mockResolvedValueOnce({ id: 'user-1', displayName: 'Link' });
    getCurrentUser.mockRejectedValue(Object.assign(new Error('Unauthorized'), { status: 401 }));
    logout.mockResolvedValue(undefined);

    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Routes>
          <Route element={<AppLayout />}>
            <Route
              path="/dashboard"
              element={
                <RequireAuth>
                  <p>Dashboard</p>
                </RequireAuth>
              }
            />
            <Route path="/login" element={<p>Login page</p>} />
          </Route>
        </Routes>
        <CurrentLocation />
      </MemoryRouter>,
    );

    await userEvent.click(await screen.findByRole('button', { name: 'Logout' }));

    expect(await screen.findByText('Login page')).toBeInTheDocument();
    expect(screen.getByTestId('location')).toHaveTextContent(/^\/login$/);
  });
});
