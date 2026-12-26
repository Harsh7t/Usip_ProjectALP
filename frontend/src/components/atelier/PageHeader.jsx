import React from 'react';

// Title block of an APAR page. The bar and sidebar around it come from AparLayout.
export default function PageHeader({ title, subtitle, actions }) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-4 print:hidden">
      <div>
        <h1 className="at-title text-headline">{title}</h1>
        {subtitle && <p className="mt-2 max-w-[60ch] text-ink/80">{subtitle}</p>}
      </div>
      {actions}
    </header>
  );
}
