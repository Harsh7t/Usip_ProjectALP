import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { FiSearch, FiX, FiMenu, FiChevronDown } from 'react-icons/fi';
import { Link, useNavigate } from 'react-router-dom';
import { useIqacFilter } from '../context/IqacFilterContext.jsx';
import { DepartmentService } from '../services/department.services.js';
import { formRoutes } from '../utils/addFormRoutes.js';
import { canAccessForm } from '../config/rolePermissions.js';
import { ROLE_LABELS } from '../config/rolePermissions.js';
import { selectRole, selectUser } from '../store/slices/authSlice.js';
import { signOutToHome } from '../utils/signOut.js';
import NotificationBell from './NotificationBell.jsx';

export default function Header({ setMobileMenuOpen }) {
  const user = useSelector(selectUser);
  const role = useSelector(selectRole);
  const navigate = useNavigate();
  const { academicYear, departmentId } = useIqacFilter();
  const scopeIsActive = academicYear !== 'All' || departmentId !== 'All';
  const teacherId = user?.teacherId || null;
  const email = user?.email || null;
  const displayName = email || teacherId || 'Guest';
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [departments, setDepartments] = useState([]);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const searchContainerRef = useRef(null);
  const inputRef = useRef(null);
  const departmentLabel = useMemo(() => {
    if (departmentId === 'All') {
      return 'All';
    }
    return departments.find((department) => department.id === departmentId)?.name || departmentId;
  }, [departmentId, departments]);

  const filteredRoutes = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) {
      return [];
    }

    return formRoutes
      .filter((item) => canAccessForm(role, item.id))
      .map((item) => {
        const searchText = [
          item.label,
          item.path,
          ...(item.keywords || []),
          item.category
        ]
          .join(' ')
          .toLowerCase();

        const score = searchText.includes(normalizedQuery) ? 1 : 0;
        const startsWith = item.label.toLowerCase().startsWith(normalizedQuery) ? 1 : 0;

        return {
          ...item,
          score,
          startsWith
        };
      })
      .filter((item) => item.score > 0)
      .sort((a, b) => {
        if (b.startsWith - a.startsWith !== 0) {
          return b.startsWith - a.startsWith;
        }
        if (b.score - a.score !== 0) {
          return b.score - a.score;
        }
        return a.label.localeCompare(b.label);
      })
      .slice(0, 8);
  }, [query, role]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target)) {
        setIsOpen(false);
        setActiveIndex(0);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileDropdownOpen && !event.target.closest('.profile-dropdown')) {
        setProfileDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [profileDropdownOpen]);

  useEffect(() => {
    setActiveIndex(0);
  }, [filteredRoutes.length]);

  useEffect(() => {
    let cancelled = false;

    const fetchDepartments = async () => {
      try {
        const response = await DepartmentService.getDepartments();
        const list = Array.isArray(response?.data)
          ? response.data
          : Array.isArray(response)
            ? response
            : [];

        if (!cancelled) {
          setDepartments(list);
        }
      } catch {
        if (!cancelled) {
          setDepartments([]);
        }
      }
    };

    fetchDepartments();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const handleGlobalShortcut = (event) => {
      if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) {
        return;
      }

      const target = event.target;
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        (target?.isContentEditable ?? false)
      ) {
        return;
      }

      event.preventDefault();
      inputRef.current?.focus();
    };

    window.addEventListener('keydown', handleGlobalShortcut);
    return () => {
      window.removeEventListener('keydown', handleGlobalShortcut);
    };
  }, []);

  const handleNavigate = (item) => {
    navigate(item.path);
    setQuery('');
    setIsOpen(false);
    setActiveIndex(0);
  };

  const handleChange = (event) => {
    const value = event.target.value;
    setQuery(value);
    setIsOpen(Boolean(value.trim()));
  };

  const handleKeyDown = (event) => {
    if (!filteredRoutes.length) {
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % filteredRoutes.length);
      setIsOpen(true);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((prev) => (prev - 1 + filteredRoutes.length) % filteredRoutes.length);
      setIsOpen(true);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      handleNavigate(filteredRoutes[activeIndex]);
    } else if (event.key === 'Escape') {
      setIsOpen(false);
      setActiveIndex(0);
    }
  };

  const handleLogout = signOutToHome;

  const roleLabel = role ? ROLE_LABELS[role] || role : 'Guest';
  const scopeLabel = `${academicYear === 'All' ? 'All years' : academicYear}, ${departmentLabel === 'All' ? 'all branches' : departmentLabel}`;

  return (
    <header className="iqac-header sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 px-4 sm:h-20 sm:gap-6 sm:px-6 lg:px-8">
      <button
        type="button"
        onClick={() => setMobileMenuOpen(true)}
        aria-label="Open menu"
        className="-ml-2 cursor-pointer p-2 lg:hidden"
      >
        <FiMenu className="h-6 w-6" />
      </button>

      <div className="relative min-w-0 max-w-xl flex-1" ref={searchContainerRef}>
        <FiSearch className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/70" />
        <input
          type="text"
          aria-label="Find a form to add a record"
          placeholder="Find a form"
          className="h-11 w-full pl-10 pr-10 text-sm"
          ref={inputRef}
          value={query}
          onChange={handleChange}
          onFocus={() => setIsOpen(Boolean(query.trim()))}
          onKeyDown={handleKeyDown}
        />
        {query && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              setQuery('');
              setIsOpen(false);
              setActiveIndex(0);
              inputRef.current?.focus();
            }}
            className="absolute right-0 top-0 flex h-11 w-11 cursor-pointer items-center justify-center text-ink/70 hover:text-ink"
          >
            <FiX className="h-4 w-4" />
          </button>
        )}
        {isOpen && (
          <div className="absolute z-20 mt-2 w-full border border-ink bg-sheet text-ink">
            {filteredRoutes.length === 0 ? (
              <p className="px-4 py-5 text-sm text-ink/75">No forms found for “{query.trim()}”.</p>
            ) : (
              <ul className="max-h-80 overflow-y-auto">
                {filteredRoutes.map((item, index) => (
                  <li key={item.path}>
                    <button
                      type="button"
                      className={`w-full cursor-pointer px-4 py-2.5 text-left ${index === activeIndex ? 'bg-ink/8' : ''}`}
                      onMouseEnter={() => setActiveIndex(index)}
                      onMouseDown={(event) => {
                        event.preventDefault();
                        handleNavigate(item);
                      }}
                    >
                      <span className="block text-sm font-medium">{item.label}</span>
                      <span className="block text-label text-ink/70">{item.category}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <p className="border-t border-ink/20 px-4 py-2 text-label text-ink/70">
              Press / to search, Enter to open the highlighted form.
            </p>
          </div>
        )}
      </div>

      <div className="ml-auto flex items-center gap-2 sm:gap-5">
        {scopeIsActive && (
          <Link to="/app" className="at-link hidden text-sm text-sheet decoration-sheet/60 hover:text-sheet hover:decoration-sheet xl:inline" title="Change filters on Dashboard">{scopeLabel}</Link>
        )}
        <NotificationBell />

        <div className="relative profile-dropdown">
          <button
            type="button"
            onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
            aria-expanded={profileDropdownOpen}
            className="flex min-h-11 cursor-pointer items-center gap-2.5 text-left text-sm"
          >
            <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-[999px] bg-sheet font-medium text-oxblood">
              {displayName.charAt(0).toUpperCase()}
            </span>
            <span className="hidden sm:block">
              <span className="block max-w-[180px] truncate font-medium">{displayName}</span>
              <span className="block text-label text-sheet/85">{roleLabel}</span>
            </span>
            <span className="sr-only sm:hidden">Account</span>
            <FiChevronDown className={`h-4 w-4 transition-transform ${profileDropdownOpen ? 'rotate-180' : ''}`} />
          </button>

          {profileDropdownOpen && (
            <div className="iqac-menu absolute right-0 z-50 mt-3 sm:mt-6 w-64 text-sm">
              <div className="border-b border-ink/20 p-4">
                <p className="truncate font-medium">{displayName}</p>
                <p className="text-ink/75">{roleLabel}</p>
                {scopeIsActive && <Link to="/app" className="at-link mt-2 inline-block">{scopeLabel}</Link>}
              </div>
              <button type="button" onClick={handleLogout} className="w-full cursor-pointer px-4 py-3.5 text-left font-medium transition-colors duration-100 hover:bg-oxblood hover:text-sheet">
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
