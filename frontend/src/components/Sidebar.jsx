import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { FiGrid, FiChevronLeft, FiChevronRight, FiFileText, FiSearch, FiX, FiPlus, FiEye, FiUserPlus } from 'react-icons/fi';
import { resources } from '../config/tableConfig';
import { canAccessTable } from '../config/rolePermissions.js';
import { ROLES } from '../config/rolePermissions.js';
import { selectRole } from '../store/slices/authSlice.js';
import { useIqacFilter } from '../context/IqacFilterContext.jsx';
import { DepartmentService } from '../services/department.services.js';

const NavLink = ({ to, icon, label, isCollapsed, matchPaths = [], addPath, setMobileMenuOpen }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [isHovered, setIsHovered] = useState(false);

  const normalizePath = (path) => {
    if (!path) {
      return null;
    }
    if (path !== '/' && path.endsWith('/')) {
      return path.slice(0, -1);
    }
    return path;
  };

  const currentPath = normalizePath(location.pathname);
  const candidatePaths = [normalizePath(to), ...matchPaths.map(normalizePath)].filter(Boolean);

  const matchesPath = (path, target) => {
    if (!path || !target) {
      return false;
    }

    if (path === '/app') {
      return target === '/app';
    }
    if (path === '/') {
      return target === '/';
    }
    return target === path || target.startsWith(`${path}/`);
  };

  const isActive = candidatePaths.some((path) => matchesPath(path, currentPath));

  const handleAddClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    navigate(addPath);
    if (setMobileMenuOpen) setMobileMenuOpen(false);
  };

  const handleLinkClick = () => {
    if (setMobileMenuOpen) setMobileMenuOpen(false);
  };

  return (
    <div
      className="relative group"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <Link
        to={to}
        onClick={handleLinkClick}
        aria-current={isActive ? 'page' : undefined}
        aria-label={isCollapsed ? label : undefined}
        title={isCollapsed ? label : undefined}
        className={`flex min-h-11 items-center gap-3 border-l-3 py-2 text-sm transition-colors duration-200 hover:bg-ink/6 ${isActive ? 'border-oxblood bg-ink/8 font-medium text-ink' : 'border-transparent text-ink/80 hover:text-ink'} ${isCollapsed ? 'justify-center pr-1' : 'pl-4 pr-11'}`}
      >
        {React.cloneElement(icon, { className: 'h-4.5 w-4.5 shrink-0' })}
        {!isCollapsed && <span className="leading-snug">{label}</span>}
      </Link>

      {addPath && !isCollapsed && (
        <button
          type="button"
          onClick={handleAddClick}
          aria-label={`Add to ${label}`}
          title="Add new"
          className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center text-ink/70 transition-opacity duration-150 hover:text-oxblood focus-visible:opacity-100 lg:opacity-0 lg:group-hover:opacity-100"
        >
          <FiPlus className="h-4 w-4" />
        </button>
      )}

      {/* Collapsed mode - tooltip with label and add option */}
      {isCollapsed && isHovered && (
        <div className="absolute left-full top-0 ml-2 z-[100] flex flex-col bg-white rounded-lg shadow-xl border border-gray-200 py-2 px-1 min-w-max">
          <span className="text-sm font-semibold text-gray-800 px-3 pb-2 border-b border-gray-100 mb-1">{label}</span>
          <Link
            to={to}
            onClick={handleLinkClick}
            className="flex items-center gap-2 px-3 py-1.5 text-sm text-gray-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-md transition-colors"
          >
            <FiEye className="w-4 h-4" />
            <span>View All</span>
          </Link>
          {addPath && (
            <Link
              to={addPath}
              onClick={handleLinkClick}
              className="flex items-center gap-2 px-3 py-1.5 text-sm text-gray-600 hover:text-green-600 hover:bg-green-50 rounded-md transition-colors"
            >
              <FiPlus className="w-4 h-4" />
              <span>Add New</span>
            </Link>
          )}
        </div>
      )}
    </div>
  );
};

const tables = resources
  .map((resource) => {
    const extraMatches = [resource.addPath, resource.editPath].filter(Boolean);
    return {
      id: resource.id,
      to: resource.tablePath,
      addPath: resource.addPath,
      label: resource.title,
      icon: <resource.icon />,
      matchPaths: extraMatches
    };
  })
  .sort((a, b) => a.label.localeCompare(b.label));

export default function Sidebar({ mobileMenuOpen, setMobileMenuOpen }) {
  const role = useSelector(selectRole);
  const { departmentId } = useIqacFilter();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [departments, setDepartments] = useState([]);

  const departmentLabel = useMemo(() => {
    if (departmentId === 'All') {
      return 'IQAC';
    }
    return departments.find((department) => department.id === departmentId)?.name || departmentId;
  }, [departmentId, departments]);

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

  const accessibleTables = useMemo(() => {
    if (!role) {
      return [];
    }
    return tables.filter((table) => canAccessTable(role, table.id));
  }, [role]);

  const filteredTables = useMemo(() => {
    const normalizedQuery = searchTerm.trim().toLowerCase();
    if (!normalizedQuery) {
      return accessibleTables;
    }

    return accessibleTables.filter((table) => table.label.toLowerCase().includes(normalizedQuery));
  }, [accessibleTables, searchTerm]);

  const showNoResults = searchTerm.trim() && filteredTables.length === 0;

  return (
    <>
      {/* Mobile overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      <div
        className={`iqac-sidebar flex flex-col transition-all duration-300 ease-in-out fixed lg:sticky top-0 h-screen z-50 lg:z-20 ${isCollapsed ? 'w-20' : 'w-72'
          } ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
      <div
        className={`flex h-16 sm:h-20 shrink-0 items-center border-b border-ink/20 ${isCollapsed ? 'justify-center px-1' : 'justify-between px-4'
          }`}
      >
        <Link
          to="/app"
          onClick={() => setMobileMenuOpen(false)}
          className={`items-center ${isCollapsed ? 'hidden' : 'flex min-w-0'
            }`}
        >
          <img src="/dtu_seal.png" alt="" className="mr-3 h-11 w-11 shrink-0" />
          <div className="min-w-0">
            <span className="at-title block truncate text-2xl leading-tight">IQAC Portal</span>
            <span className="block truncate text-label text-ink/75">{departmentLabel}</span>
          </div>
        </Link>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            aria-label={isCollapsed ? 'Expand menu' : 'Collapse menu'}
            className="hidden cursor-pointer p-1.5 hover:bg-ink/8 lg:block"
          >
            {isCollapsed ? <FiChevronRight /> : <FiChevronLeft />}
          </button>
          <button
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close menu"
            className="lg:hidden p-2 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <FiX className="w-5 h-5 text-gray-600" />
          </button>
        </div>
      </div>
      <nav className="flex-grow mt-4 overflow-y-auto">
        {!isCollapsed && (
          <div className="px-4 pb-3">
            <div className="relative">
              <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search tables..."
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                aria-label="Search tables"
                className="w-full py-2 pl-9 pr-9 text-sm"
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 focus:outline-none"
                >
                  <FiX />
                </button>
              )}
            </div>
          </div>
        )}

        <NavLink to="/app" icon={<FiGrid />} label="Dashboard" isCollapsed={isCollapsed} setMobileMenuOpen={setMobileMenuOpen} />
        <NavLink to="/app/reports" icon={<FiFileText />} label="Reports" isCollapsed={isCollapsed} setMobileMenuOpen={setMobileMenuOpen} />
        {role === ROLES.IQAC_HEAD && (
          <NavLink to="/app/user-management" icon={<FiUserPlus />} label="User Management" isCollapsed={isCollapsed} setMobileMenuOpen={setMobileMenuOpen} />
        )}

        {!isCollapsed && (
          <div>
            {accessibleTables.length === 0 && !searchTerm.trim() && (
              <div className="px-4 py-6 text-sm text-gray-500">
                No tables are available for your role.
              </div>
            )}

            {showNoResults && (
              <div className="px-4 py-6 text-sm text-gray-500">
                No tables match "{searchTerm.trim()}".
              </div>
            )}
          </div>
        )}

        {filteredTables.map((table) => (
          <NavLink
            key={table.to}
            to={table.to}
            addPath={table.addPath}
            icon={table.icon}
            label={table.label}
            isCollapsed={isCollapsed}
            matchPaths={table.matchPaths}
            setMobileMenuOpen={setMobileMenuOpen}
          />
        ))}
      </nav>
    </div>
    </>
  );
}
