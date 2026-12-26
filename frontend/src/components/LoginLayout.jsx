import React from 'react';
import { Link } from 'react-router-dom';

const PORTAL_NAMES = { iqac: 'IQAC Portal', apar: 'APAR Portal' };

export function LoginField({ label, htmlFor, children }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      {React.Children.map(children, (child) =>
        React.isValidElement(child)
          ? React.cloneElement(child, {
              className: `block w-full px-4 py-3 text-base ${child.props.className || ''}`.trim(),
            })
          : child
      )}
    </div>
  );
}

export function LoginLayout({
  variant = 'iqac',
  title,
  subtitle = 'Sign in with your institutional email and password.',
  children,
  loading = false,
  loadingMessage = 'Preparing sign-in…',
}) {
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p role="status" className="text-ink/75">{loadingMessage}</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col px-4 py-6">
      <Link to="/" className="at-link inline-flex items-center self-start text-sm">
        Back to home
      </Link>

      {/* The arch is the look's one curve; the seal sits in its crown. */}
      <main className="at-sheet mx-auto my-auto w-full max-w-md rounded-t-arch px-6! pb-10 pt-10 sm:px-12!">
        <div className="text-center">
          <img src="/dtu_seal.png" alt="Delhi Technological University" className="mx-auto h-28 w-28" />
          <h1 className="at-title mt-5 text-headline">{title || PORTAL_NAMES[variant] || PORTAL_NAMES.iqac}</h1>
          <p className="mx-auto mt-2 max-w-[34ch] text-sm text-ink/75">{subtitle}</p>
        </div>
        <div className="mt-7">{children}</div>
      </main>
    </div>
  );
}

export default LoginLayout;
