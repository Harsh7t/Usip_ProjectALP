import React from 'react';
import { Link } from 'react-router-dom';

export default function AccessDenied({ message = 'You do not have permission to view this content.' }) {
  return (
    <div className="mx-auto max-w-xl px-5 py-24">
      <h1>Access Restricted</h1>
      <p className="mt-3 text-ink/80">{message}</p>
      <Link to="/" className="at-btn at-btn-primary mt-8">Go to the home page</Link>
    </div>
  );
}
