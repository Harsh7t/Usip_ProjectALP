import React, { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { FiCheckSquare, FiGrid, FiMenu, FiUser } from 'react-icons/fi';
import { ROLES, ROLE_LABELS } from '../config/aparRoles.js';
import { selectAparAcademicYear, selectAparRole } from '../store/slices/aparAuthSlice.js';
import { NavLink, SidebarFrame } from './Sidebar.jsx';
import NotificationBell from './NotificationBell.jsx';
import ProfileDropdown from './ProfileDropdown.jsx';

const HOME = {
  [ROLES.DEAN]: '/apar/dean',
  [ROLES.REPORTING_OFFICER]: '/apar/reporting',
  [ROLES.REVIEWING_OFFICER]: '/apar/reporting'
};

// Frame around every signed-in APAR page, matching the IQAC portal.
export default function AparLayout() {
  const role = useSelector(selectAparRole);
  const academicYear = useSelector(selectAparAcademicYear);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const { pathname } = useLocation();
  const currentPath = pathname.replace(/\/$/, '');
  const home = HOME[role] ?? '/apar/dashboard';

  const pages = [
    { to: home, icon: FiGrid, label: 'Dashboard' },
    ...(home === '/apar/dashboard' ? [{ to: '/apar/iqac-approvals', icon: FiCheckSquare, label: 'IQAC Approvals' }] : []),
    { to: '/apar/profile', icon: FiUser, label: 'My Profile' }
  ];

  return (
    <div className="flex min-h-screen print:block">
      <SidebarFrame
        title="APAR Portal"
        subtitle={ROLE_LABELS[role] || role}
        homeTo={home}
        isCollapsed={isCollapsed}
        setIsCollapsed={setIsCollapsed}
        mobileMenuOpen={mobileMenuOpen}
        setMobileMenuOpen={setMobileMenuOpen}
      >
        <nav aria-label="APAR" className="flex-grow space-y-0.5 overflow-y-auto px-3 py-4">
          {pages.map((page) => (
            <NavLink
              key={page.to}
              {...page}
              // The form is opened from the dashboard, so it counts as part of it.
              isActive={currentPath === page.to || (page.to === home && currentPath === '/apar-form')}
              isCollapsed={isCollapsed}
              onNavigate={() => setMobileMenuOpen(false)}
            />
          ))}
        </nav>
      </SidebarFrame>

      <div className="flex min-w-0 flex-1 flex-col print:block">
        <header className="iqac-header sticky top-3 z-30 mx-3 mt-3 flex h-16 shrink-0 items-center gap-3 px-4 sm:mx-6 sm:px-5 lg:mx-8">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open menu"
            className="-ml-2 cursor-pointer p-2 lg:hidden"
          >
            <FiMenu className="h-6 w-6" />
          </button>
          <p className="min-w-0 truncate text-sm">
            <span className="hidden font-medium md:inline">Annual Performance Assessment Report</span>
            <span className="font-medium md:hidden">APAR</span>
            {academicYear && <span className="text-ink/75">, {academicYear}</span>}
          </p>
          <div className="ml-auto flex items-center gap-2 sm:gap-5">
            <NotificationBell />
            <ProfileDropdown />
          </div>
        </header>
        <main className="flex-1 p-4 sm:p-6 lg:p-8 print:p-0">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
