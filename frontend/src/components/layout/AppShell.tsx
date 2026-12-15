import { Content, Header, HeaderGlobalBar, HeaderName, SkipToContent } from '@carbon/react';
import { Link, Outlet, matchPath, useLocation } from 'react-router-dom';
import { useAuth } from '../../lib/auth-context';
import { SideNavigation } from './SideNavigation';

const ROUTES: ReadonlyArray<{ pattern: string; step: number }> = [
  { pattern: '/apply', step: 0 },
  { pattern: '/apply/details/:applicationId', step: 1 },
  { pattern: '/apply/identity/:applicationId', step: 2 },
  { pattern: '/apply/progress/:applicationId', step: 3 },
];

/** Dark Carbon header shared by the shell and the login page. */
export function AppHeader() {
  const { user, logout } = useAuth();
  return (
    <Header aria-label="R2R Finance">
      <SkipToContent href="#main-content" />
      <HeaderName as={Link} to="/apply" prefix="R2R" aria-label="R2R Finance home">
        Finance
      </HeaderName>
      <HeaderGlobalBar>
        <a className="r2r-header-link" href="#main-content">
          Help and support
        </a>
        {user && (
          <button type="button" className="r2r-header-link" onClick={() => void logout()}>
            Sign out
          </button>
        )}
      </HeaderGlobalBar>
    </Header>
  );
}

/** Header, SideNav and Content as siblings; routes render inside Content. */
export function AppShell() {
  const { pathname } = useLocation();
  let step = 0;
  let applicationId: string | undefined;
  for (const route of ROUTES) {
    const match = matchPath(route.pattern, pathname);
    if (match) {
      step = route.step;
      applicationId = match.params.applicationId;
    }
  }
  return (
    <>
      <AppHeader />
      <SideNavigation current={step} applicationId={applicationId} />
      <Content id="main-content" className="r2r-content">
        <Outlet />
      </Content>
    </>
  );
}
