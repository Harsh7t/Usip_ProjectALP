import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { FiBarChart2, FiFileText, FiMessageSquare } from 'react-icons/fi';
import { selectIsAuthenticated } from '../store/slices/authSlice.js';

const PORTALS = [
  {
    id: 'iqac',
    Icon: FiBarChart2,
    title: 'IQAC Portal',
    description: 'Enter and review quality data, NAAC tables, reports and department submissions.',
    cta: 'Sign in to IQAC',
    ctaAuthenticated: 'Open dashboard',
    onClick: (navigate, isAuthenticated) => {
      if (isAuthenticated) navigate('/app', { replace: true });
      else navigate('/login');
    },
  },
  {
    id: 'apar',
    Icon: FiFileText,
    title: 'APAR Portal',
    description: 'Fill in your annual performance appraisal, or assess and review the ones sent to you.',
    cta: 'Open APAR',
    onClick: (navigate) => navigate('/apar/login'),
  },
  {
    id: 'feedback',
    Icon: FiMessageSquare,
    title: 'Feedback Analysis',
    description: 'Upload feedback forms as CSV or Excel files and get a written report.',
    cta: 'Analyse feedback',
    onClick: (navigate) => navigate('/feedback-analysis'),
  },
];

export default function LandingPage() {
  const navigate = useNavigate();
  const isAuthenticated = useSelector(selectIsAuthenticated);

  return (
    <div className="relative isolate flex min-h-svh flex-col px-5 md:px-10">
      {/* Fixed, so on phones the photo fills the screen instead of stretching down the stacked boxes. */}
      <img
        src="/1703710559423.jpeg"
        alt=""
        className="fixed inset-0 -z-20 h-lvh w-full object-cover object-[60%_50%]"
      />
      <div className="fixed inset-0 -z-10 h-lvh bg-ink/45" />

      <main className="mx-auto flex w-full max-w-[min(100rem,150svh)] flex-1 flex-col justify-between gap-16 px-0! md:gap-[8svh] pb-6 pt-4 max-md:max-w-none md:pb-[2svh] md:pt-[2.5svh]">
        <header className="text-center text-white [text-shadow:0_1px_12px_rgb(0_0_0/0.55)]">
          {/* The seal is transparent inside, so the white circle behind it keeps its own red and white. */}
          <img src="/dtu_seal.png" alt="" className="mx-auto size-32 rounded-full! bg-[#fff] md:size-[clamp(8rem,min(23svh,24vw),17rem)]" />
          <p className="mt-3 font-medium md:text-[clamp(1.125rem,2.6svh,1.75rem)]">Delhi Technological University</p>
          <h1 className="at-title mt-1 text-[clamp(2.75rem,min(6.4vw,10.5svh),7rem)]! leading-none! text-balance text-white!">Internal Quality Assurance Cell</h1>
        </header>

        <ul className="grid gap-x-6 gap-y-14 md:max-h-[55svh] md:flex-1 md:grid-cols-3">
          {PORTALS.map((portal) => (
            <li key={portal.id}>
              <button
                type="button"
                onClick={() => portal.onClick(navigate, isAuthenticated)}
                className="group relative flex h-full w-full cursor-pointer flex-col items-start bg-sheet px-6 pb-6 pt-14 text-left lg:px-8 lg:pb-8 lg:pt-[8svh] transition-transform duration-200 hover:-translate-y-1 focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-white motion-reduce:transform-none"
              >
                <span className="absolute -top-8 left-6 grid size-17 lg:-top-[5svh] lg:left-8 lg:size-[10svh] place-items-center bg-oxblood text-sheet">
                  <portal.Icon aria-hidden="true" className="size-1/2" />
                </span>
                <span className="at-title text-chapter lg:text-[clamp(1.75rem,5.2svh,3.5rem)]">{portal.title}</span>
                <span className="mb-6 mt-2 text-ink/80 lg:text-[clamp(1rem,2.5svh,1.625rem)] lg:leading-normal">{portal.description}</span>
                <span className="at-link mt-auto text-sm lg:text-[clamp(0.9375rem,2svh,1.25rem)] group-hover:text-oxblood group-hover:decoration-oxblood">
                  {portal.id === 'iqac' && isAuthenticated ? portal.ctaAuthenticated : portal.cta}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </main>

      <footer className="pb-4 text-center text-label text-white [text-shadow:0_1px_4px_rgb(0_0_0/0.8)]">
        © DTU Internal Quality Assurance Cell
      </footer>
    </div>
  );
}
