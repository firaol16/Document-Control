import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import App from './App';
import React from 'react';

// Mock child components to isolate App testing
vi.mock('./components/Login', () => ({ default: () => <div data-testid="login-component">Login Component</div> }));
vi.mock('./components/Sidebar', () => ({ default: () => <div data-testid="sidebar-component">Sidebar</div> }));
vi.mock('./components/Dashboard', () => ({ default: () => <div data-testid="dashboard-component">Dashboard</div> }));
vi.mock('./components/Logo', () => ({ default: () => <div data-testid="logo-component">Logo</div> }));

describe('App Component', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('renders the Login component by default when no user is logged in', () => {
    render(<App />);
    expect(screen.getByTestId('login-component')).toBeInTheDocument();
  });

  it('renders the main layout when user is logged in', () => {
    // Set mock user in local storage
    localStorage.setItem('user', JSON.stringify({ username: 'admin', role: 'Admin' }));
    localStorage.setItem('token', 'fake-token');

    render(<App />);
    
    // The main app layout should be visible
    expect(screen.getByTestId('sidebar-component')).toBeInTheDocument();
    expect(screen.getByTestId('dashboard-component')).toBeInTheDocument();
    expect(screen.getByText(/Yekatit 12 Hospital Medical College/i)).toBeInTheDocument();
  });
});
