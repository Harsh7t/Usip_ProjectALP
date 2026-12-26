import React from 'react';
import { Link } from 'react-router-dom';
import { signOutToHome } from '../utils/signOut.js';

export default function AccessDenied({ message = 'You do not have permission to view this content.' }) {
  return (
    <div className="mx-auto max-w-xl px-5 py-24">
      <h1>Access Restricted</h1>
      <p className="mt-3 text-ink/80">{message}</p>
      <div className="mt-8 flex flex-wrap gap-3">
        {/* The login page redirects signed-in users, so signing out is the only way to switch accounts. */}
        <button type="button" onClick={signOutToHome} className="at-btn at-btn-primary">
          Sign out and switch account
        </button>
        <Link to="/" className="at-btn">Go to the home page</Link>
      </div>
    </div>
  );
}
