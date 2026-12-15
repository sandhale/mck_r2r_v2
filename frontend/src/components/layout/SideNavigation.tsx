import { SideNav, SideNavItems, SideNavLink } from '@carbon/react';
import { Link } from 'react-router-dom';
import { STEPS } from './steps';

interface Props {
  /** Zero-based index of the current step. */
  current: number;
  applicationId?: string;
}

export function SideNavigation({ current, applicationId }: Props) {
  return (
    <SideNav isFixedNav expanded isChildOfHeader={false} aria-label="Open an account" className="r2r-sidenav">
      <p className="r2r-sidenav-title">Open an account</p>
      <SideNavItems>
        {STEPS.map((step, i) => {
          const path = step.path(applicationId);
          if (i <= current && path) {
            return (
              <SideNavLink key={step.navLabel} as={Link} to={path} isActive={i === current} aria-current={i === current ? 'page' : undefined}>
                {step.navLabel}
              </SideNavLink>
            );
          }
          return (
            <li key={step.navLabel} className="cds--side-nav__item r2r-nav-upcoming">
              <span className="r2r-nav-upcoming__text">
                {step.navLabel}
                <span className="cds--visually-hidden"> (not started)</span>
              </span>
            </li>
          );
        })}
      </SideNavItems>
    </SideNav>
  );
}
