import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  FiBook, FiBriefcase, FiChevronDown, FiChevronLeft, FiChevronRight, FiFileText, FiFolder,
  FiGrid, FiHome, FiPieChart, FiPlus, FiSearch, FiShare2, FiUserPlus, FiUsers, FiX
} from 'react-icons/fi';
import { resources } from '../config/tableConfig';
import { canAccessTable } from '../config/rolePermissions.js';
import { ROLES } from '../config/rolePermissions.js';
import { selectRole } from '../store/slices/authSlice.js';
import { useIqacFilter } from '../context/IqacFilterContext.jsx';
import { DepartmentService } from '../services/department.services.js';

const ROW = 'flex min-h-11 w-full items-center gap-3 rounded-[0.5rem] py-2 text-sm transition-colors duration-100';
const ROW_IDLE = 'text-sheet/80 hover:bg-sheet/12 hover:text-sheet';
const ROW_ACTIVE = 'bg-oxblood font-medium text-sheet';

export const NavLink = ({ to, icon: Icon, label, isActive, isCollapsed, addPath, onNavigate }) => (
  <div className="group relative">
    <Link
      to={to}
      onClick={onNavigate}
      aria-current={isActive ? 'page' : undefined}
      aria-label={isCollapsed ? label : undefined}
      title={isCollapsed ? label : undefined}
      className={`${ROW} ${isActive ? ROW_ACTIVE : ROW_IDLE} ${isCollapsed ? 'justify-center' : `pl-3 ${addPath ? 'pr-11' : 'pr-3'}`}`}
    >
      {React.createElement(Icon, { className: 'h-4.5 w-4.5 shrink-0' })}
      {!isCollapsed && <span className="leading-snug">{label}</span>}
    </Link>

    {addPath && (
      <Link
        to={addPath}
        onClick={onNavigate}
        aria-label={`Add to ${label}`}
        title="Add new"
        className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center text-sheet/80 hover:text-sheet focus-visible:opacity-100 lg:opacity-0 lg:group-hover:opacity-100"
      >
        <FiPlus className="h-4 w-4" />
      </Link>
    )}
  </div>
);

// The dark sidebar both portals share: seal and title on top, page links inside.
export function SidebarFrame({ title, subtitle, homeTo, isCollapsed, setIsCollapsed, mobileMenuOpen, setMobileMenuOpen, children }) {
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
        className={`iqac-sidebar flex flex-col max-lg:transition-transform max-lg:duration-200 fixed lg:sticky top-0 h-screen z-50 lg:z-20 ${isCollapsed ? 'w-20' : 'w-72'
          } ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
      <div
        className={`flex h-16 sm:h-20 shrink-0 items-center bg-oxblood ${isCollapsed ? 'justify-center px-1' : 'justify-between px-4'
          }`}
      >
        <Link
          to={homeTo}
          onClick={() => setMobileMenuOpen(false)}
          className={`items-center ${isCollapsed ? 'hidden' : 'flex min-w-0'
            }`}
        >
          <img src="/dtu_seal.png" alt="" className="mr-3 h-11 w-11 shrink-0 rounded-[999px] bg-[#fff]" />
          <div className="min-w-0">
            <span className="at-title block truncate text-2xl leading-tight">{title}</span>
            <span className="block truncate text-label text-sheet/85">{subtitle}</span>
          </div>
        </Link>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            aria-label={isCollapsed ? 'Expand menu' : 'Collapse menu'}
            className="hidden cursor-pointer p-1.5 hover:bg-sheet/15 lg:block"
          >
            {isCollapsed ? <FiChevronRight /> : <FiChevronLeft />}
          </button>
          <button
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close menu"
            className="lg:hidden cursor-pointer p-2 hover:bg-sheet/15"
          >
            <FiX className="w-5 h-5" />
          </button>
        </div>
      </div>
        {children}
      </div>
    </>
  );
}

const GROUPS = [
  {
    label: 'Research',
    icon: FiFileText,
    ids: [
      'books_chapters_published', 'collaborative_research_exchanges', 'conference_research_papers',
      'journal_research_papers', 'patents', 'phd_defences', 'research_funding_grants', 'research_innovation_awards'
    ]
  },
  {
    label: 'Teaching',
    icon: FiBook,
    ids: [
      'courses', 'developed_e_contents', 'programmes', 'programmes_with_field_research',
      'student_centric_methods', 'teachers_using_ict'
    ]
  },
  {
    label: 'Students',
    icon: FiUsers,
    ids: [
      'capability_enhancement_schemes', 'mentor_stress_support_sessions', 'student_financial_support_events',
      'student_performance_activities', 'students', 'students_competitive_exams', 'students_higher_education_placements'
    ]
  },
  {
    label: 'Faculty & Staff',
    icon: FiBriefcase,
    ids: [
      'faculty', 'faculty_development_programs', 'faculty_visits', 'financial_support_events',
      'professional_affiliations', 'professional_staff_trainings', 'staff_trainings'
    ]
  },
  {
    label: 'Collaboration & Revenue',
    icon: FiShare2,
    ids: [
      'collaborative_activities', 'extension_outreach_activities', 'functional_mous',
      'revenue_from_consultancies', 'revenue_from_corporate_trainings'
    ]
  },
  {
    label: 'Department',
    icon: FiHome,
    ids: ['departments', 'dept_library_books', 'dept_professional_schemes', 'it_infrastructure_stock_items']
  }
];

// A table added to tableConfig but not to GROUPS still shows up, under "Other".
const groupOf = (id) => GROUPS.find((group) => group.ids.includes(id))?.label ?? 'Other';

const tables = resources
  .map((resource) => ({
    id: resource.id,
    to: resource.tablePath,
    addPath: resource.addPath,
    label: resource.title,
    icon: resource.icon,
    group: groupOf(resource.id)
  }))
  .sort((a, b) => a.label.localeCompare(b.label));

export default function Sidebar({ mobileMenuOpen, setMobileMenuOpen }) {
  const role = useSelector(selectRole);
  const { departmentId } = useIqacFilter();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [departments, setDepartments] = useState([]);
  const { pathname } = useLocation();
  const currentPath = pathname.replace(/\/$/, '');
  const activeTableId = currentPath.match(/^\/app\/(?:tables|add)\/([^/]+)/)?.[1];
  const activeGroup = activeTableId ? groupOf(activeTableId) : null;
  const [openGroup, setOpenGroup] = useState(activeGroup);

  useEffect(() => {
    if (activeGroup) setOpenGroup(activeGroup);
  }, [activeGroup]);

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

  const isSearching = Boolean(searchTerm.trim());
  const showNoResults = isSearching && filteredTables.length === 0;

  const visibleGroups = [...GROUPS, { label: 'Other', icon: FiFolder }]
    .map((group) => ({ ...group, tables: accessibleTables.filter((table) => table.group === group.label) }))
    .filter((group) => group.tables.length > 0);

  const closeMobileMenu = () => setMobileMenuOpen(false);

  const handleGroupClick = (label) => {
    if (isCollapsed) {
      setIsCollapsed(false);
      setOpenGroup(label);
    } else {
      setOpenGroup(openGroup === label ? null : label);
    }
  };

  const renderPage = (to, icon, label) => (
    <NavLink to={to} icon={icon} label={label} isActive={currentPath === to} isCollapsed={isCollapsed} onNavigate={closeMobileMenu} />
  );

  const renderTable = (table) => (
    <NavLink
      key={table.id}
      to={table.to}
      addPath={table.addPath}
      icon={table.icon}
      label={table.label}
      isActive={table.id === activeTableId}
      onNavigate={closeMobileMenu}
    />
  );

  return (
    <SidebarFrame
      title="IQAC Portal"
      subtitle={departmentLabel}
      homeTo="/app"
      isCollapsed={isCollapsed}
      setIsCollapsed={setIsCollapsed}
      mobileMenuOpen={mobileMenuOpen}
      setMobileMenuOpen={setMobileMenuOpen}
    >
      <nav aria-label="IQAC" className="flex-grow space-y-0.5 overflow-y-auto px-3 py-4">
        {!isCollapsed && (
          <div className="pb-3">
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

        {renderPage('/app', FiGrid, 'Dashboard')}
        {renderPage('/app/reports', FiPieChart, 'Reports')}
        {role === ROLES.IQAC_HEAD && renderPage('/app/user-management', FiUserPlus, 'User Management')}

        <hr className="mx-3 my-3 border-sheet/20" />

        {!isCollapsed && (
          <div>
            {accessibleTables.length === 0 && !searchTerm.trim() && (
              <div className="px-3 py-6 text-sm text-sheet/80">
                No tables are available for your role.
              </div>
            )}

            {showNoResults && (
              <div className="px-3 py-6 text-sm text-sheet/80">
                No tables match "{searchTerm.trim()}".
              </div>
            )}
          </div>
        )}

        {isSearching && !isCollapsed ? filteredTables.map(renderTable) : visibleGroups.map(({ label, icon, tables: groupTables }) => {
          const isOpen = !isCollapsed && openGroup === label;
          const hasCurrent = activeGroup === label;
          return (
            <div key={label}>
              <button
                type="button"
                onClick={() => handleGroupClick(label)}
                aria-expanded={isOpen}
                aria-label={isCollapsed ? label : undefined}
                title={isCollapsed ? label : undefined}
                className={`${ROW} cursor-pointer text-left ${isCollapsed && hasCurrent ? ROW_ACTIVE : ROW_IDLE} ${isOpen || hasCurrent ? 'font-medium text-sheet' : ''} ${isCollapsed ? 'justify-center' : 'px-3'}`}
              >
                {React.createElement(icon, { className: 'h-4.5 w-4.5 shrink-0' })}
                {!isCollapsed && (
                  <>
                    <span className="flex-1 leading-snug">{label}</span>
                    <span className="text-label text-sheet/70">{groupTables.length}</span>
                    <FiChevronDown className={`h-4 w-4 shrink-0 ${isOpen ? 'rotate-180' : ''}`} />
                  </>
                )}
              </button>
              {isOpen && (
                <div className="mb-2 ml-5 space-y-0.5 border-l border-sheet/20 pl-2">
                  {groupTables.map(renderTable)}
                </div>
              )}
            </div>
          );
        })}
      </nav>
    </SidebarFrame>
  );
}
