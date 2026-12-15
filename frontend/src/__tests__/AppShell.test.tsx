import { describe, expect, it } from 'vitest';
import { screen, within } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { clearSession } from '../lib/apollo-client';
import { renderApp } from './render';

function shell(route: string) {
  clearSession();
  return renderApp(
    <Routes>
      <Route element={<AppShell />}>
        <Route path="/apply" element={<p>page one</p>} />
        <Route path="/apply/identity/:applicationId" element={<p>page three</p>} />
      </Route>
    </Routes>,
    { route },
  );
}

describe('AppShell', () => {
  it('renders Header, SideNav and Content as siblings in that order', () => {
    const { container } = shell('/apply');
    const kids = Array.from(container.children).map((el) => el.tagName.toLowerCase());
    expect(kids.indexOf('header')).toBeLessThan(kids.indexOf('nav'));
    expect(kids.indexOf('nav')).toBeLessThan(kids.indexOf('main'));
    expect(screen.getByRole('link', { name: 'R2R Finance home' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Help and support' })).toBeInTheDocument();
  });

  it('provides a skip link to the main content', () => {
    shell('/apply');
    expect(screen.getByRole('link', { name: 'Skip to main content' })).toHaveAttribute('href', '#main-content');
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main-content');
  });

  it('marks the first step current and later steps as not started', () => {
    shell('/apply');
    const nav = screen.getByRole('navigation', { name: 'Open an account' });
    expect(within(nav).getByRole('link', { name: 'Choose your account' })).toHaveAttribute('aria-current', 'page');
    expect(within(nav).queryByRole('link', { name: /Your details/ })).not.toBeInTheDocument();
    expect(within(nav).getAllByText('(not started)', { exact: false })).toHaveLength(3);
  });

  it('links completed steps and marks the identity step current', () => {
    shell('/apply/identity/abc-123');
    const nav = screen.getByRole('navigation', { name: 'Open an account' });
    expect(within(nav).getByRole('link', { name: 'Choose your account' })).toHaveAttribute('href', '/apply');
    expect(within(nav).getByRole('link', { name: 'Your details' })).toHaveAttribute('href', '/apply/details/abc-123');
    expect(within(nav).getByRole('link', { name: 'Confirm your identity' })).toHaveAttribute('aria-current', 'page');
    expect(within(nav).getAllByText('(not started)', { exact: false })).toHaveLength(1);
  });
});
