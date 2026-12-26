import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { selectIsAuthenticated } from '../store/slices/authSlice.js';

const PORTALS = [
  {
    id: 'iqac',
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
    title: 'APAR Portal',
    description: 'Fill in your annual performance appraisal, or assess and review the ones sent to you.',
    cta: 'Open APAR',
    onClick: (navigate) => navigate('/apar/login'),
  },
  {
    id: 'feedback',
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
    <div className="flex min-h-svh flex-col">
      <div className="mx-auto w-full max-w-[76rem] px-5 md:px-10">
        <header className="flex items-center gap-4 py-5">
          <img src="/dtu_seal.png" alt="" className="h-14 w-14 md:h-16 md:w-16" />
          <p className="font-medium">Delhi Technological University</p>
        </header>

        <main className="px-0!">
          <div className="grid items-end gap-x-16 gap-y-4 pb-8 pt-4 lg:grid-cols-[minmax(0,1fr)_19rem] lg:pb-10 lg:pt-6">
            <h1 className="at-title max-w-[12em] text-hero text-balance">Internal Quality Assurance Cell</h1>
            <p className="max-w-[38ch] text-ink/80 lg:pb-2">
              One place for the university&rsquo;s quality data, staff appraisals and feedback reports.
            </p>
          </div>

          <ul className="border-t border-ink">
            {PORTALS.map((portal) => (
              <li key={portal.id} className="border-b border-ink/20 last:border-b-0">
                <button
                  type="button"
                  onClick={() => portal.onClick(navigate, isAuthenticated)}
                  className="group grid w-full cursor-pointer items-baseline gap-x-8 gap-y-1 py-4 text-left md:grid-cols-[17rem_minmax(0,1fr)_auto]"
                >
                  <span className="at-title text-chapter transition-colors duration-200 group-hover:text-oxblood">
                    {portal.title}
                  </span>
                  <span className="max-w-[58ch] text-ink/80">{portal.description}</span>
                  <span className="at-link text-sm group-hover:text-oxblood group-hover:decoration-oxblood">
                    {portal.id === 'iqac' && isAuthenticated ? portal.ctaAuthenticated : portal.cta}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </main>
      </div>

      <img
        src="/1703710559423.jpeg"
        alt="The open-air theatre and lawns on the DTU campus"
        className="mt-6 min-h-44 w-full flex-1 basis-44 object-cover object-[60%_60%] md:max-h-[24rem]"
      />

      <footer className="px-5 py-4 text-center text-label text-ink/75">
        © DTU Internal Quality Assurance Cell
      </footer>
    </div>
  );
}
