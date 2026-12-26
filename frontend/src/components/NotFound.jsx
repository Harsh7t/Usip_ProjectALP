import React from 'react';
import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-5 py-24">
      <h1>Page not found</h1>
      <p className="mt-3 text-ink/80">There is no page at this address. It may have moved, or the link may be wrong.</p>
      <Link to="/" className="at-btn at-btn-primary mt-8">Go to the home page</Link>
    </div>
  );
}
