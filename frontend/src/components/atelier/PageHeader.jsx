import React from 'react';
import { Link } from 'react-router-dom';
import NotificationBell from '../NotificationBell.jsx';

// Top of a signed-in page: seal and way back on the left, actions on the right,
// then the page title in the display serif.
export default function PageHeader({ title, subtitle, backTo = '/', backLabel = 'Home', actions }) {
  return (
    <header className="mb-10">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-ink/20 pb-4">
        <div className="flex items-center gap-4">
          <img src="/dtu_seal.png" alt="Delhi Technological University" className="h-12 w-12" />
          <Link to={backTo} className="at-link inline-flex items-center text-sm">
            {backLabel}
          </Link>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <NotificationBell />
          {actions}
        </div>
      </div>
      <h1 className="at-title mt-8 text-headline">{title}</h1>
      {subtitle && <p className="mt-2 text-ink/75">{subtitle}</p>}
    </header>
  );
}
