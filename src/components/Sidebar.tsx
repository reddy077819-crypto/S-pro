import type { NavSection, StudentProfile } from '../types';
import { SafeImage } from './SafeImage';

export const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  icon: string;
  secondaryColor?: boolean;
}> = [
  { id: 'home', label: 'Home', icon: 'home' },
  { id: 'nova', label: 'AIT Tumkur', icon: 'auto_awesome', secondaryColor: true },
  { id: 'courses', label: 'My Courses', icon: 'class' },
  { id: 'library', label: 'Study Library', icon: 'menu_book' },
  { id: 'quizzes', label: 'Quizzes', icon: 'quiz' },
  { id: 'papers', label: 'Question Papers', icon: 'description' },
  { id: 'flashcards', label: 'Flashcards', icon: 'style' },
  { id: 'planner', label: 'Study Planner', icon: 'calendar_month' },
  { id: 'explore', label: 'Explore', icon: 'explore' },
  { id: 'performance', label: 'Performance', icon: 'monitoring' },
  { id: 'bookmarks', label: 'Bookmarks', icon: 'bookmark' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
];

interface SidebarProps {
  activeSection: NavSection;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onSelectSection: (section: NavSection) => void;
  onSignOut: () => void;
  profile: StudentProfile;
}

export function Sidebar({
  activeSection,
  collapsed,
  onToggleCollapse,
  onSelectSection,
  onSignOut,
  profile,
}: SidebarProps) {
  const initials = profile.name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <>
      {/* Collapsible Desktop Sidebar */}
      <aside
        className={`hidden md:flex flex-col justify-between ${
          collapsed ? 'w-20' : 'w-60'
        } min-h-screen sticky top-0 h-screen bg-light-surface-container-low dark:bg-dark-surface-container-lowest border-r border-light-outline-variant dark:border-dark-outline-variant p-gutter-md shrink-0 overflow-y-auto`}
      >
        <div className="flex flex-col gap-gutter-lg">
          <div className="flex items-center justify-between px-gutter-xs">
            <button
              type="button"
              onClick={() => onSelectSection('home')}
              className="flex items-center gap-gutter-sm text-left whitespace-nowrap shrink-0"
              aria-label="Go to LEARNIX home"
            >
              <div className="w-9 h-9 rounded-md bg-light-primary dark:bg-dark-primary flex items-center justify-center text-light-on-primary dark:text-dark-on-primary shrink-0">
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  school
                </span>
              </div>
              {!collapsed && (
                <span className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface tracking-tight">
                  LEARNIX
                </span>
              )}
            </button>
            {!collapsed && (
              <button
                type="button"
                onClick={onToggleCollapse}
                aria-label="Collapse sidebar"
                className="w-8 h-8 rounded-md flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  dock_to_left
                </span>
              </button>
            )}
          </div>

          {collapsed && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Expand sidebar"
              className="mx-auto w-9 h-9 rounded-md flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                dock_to_right
              </span>
            </button>
          )}

          <nav aria-label="Primary navigation" className="flex flex-col gap-gutter-xs">
            {NAV_ITEMS.map((item) => {
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectSection(item.id)}
                  title={collapsed ? item.label : undefined}
                  aria-current={active ? 'page' : undefined}
                  className={`flex items-center ${
                    collapsed ? 'justify-center px-gutter-sm' : 'gap-gutter-md px-gutter-md'
                  } py-gutter-sm min-h-[40px] rounded-md font-label text-label-lg whitespace-nowrap transition-colors duration-state-change ${
                    active
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high'
                  }`}
                >
                  <span
                    className={`material-symbols-outlined text-title-md shrink-0 ${
                      !active && item.secondaryColor
                        ? 'text-light-secondary dark:text-dark-secondary'
                        : ''
                    }`}
                    aria-hidden="true"
                    style={active ? { fontVariationSettings: "'FILL' 1" } : undefined}
                  >
                    {item.icon}
                  </span>
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="mt-gutter-md flex flex-col gap-gutter-xs">
          <button
            type="button"
            onClick={() => onSelectSection('settings')}
            className={`p-gutter-sm rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex items-center ${
              collapsed ? 'justify-center' : 'gap-gutter-sm'
            } text-left hover:border-light-primary dark:hover:border-dark-primary transition-colors duration-state-change`}
          >
            <SafeImage
              src={profile.avatarUrl}
              alt={profile.name}
              fallbackIcon="person"
              fallbackLabel={initials}
              className="w-9 h-9 rounded-full object-cover shrink-0"
              fallbackClassName="w-9 h-9 rounded-full shrink-0"
            />
            {!collapsed && (
              <div className="min-w-0">
                <p className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface truncate">
                  {profile.name}
                </p>
                <p className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                  {profile.college}
                </p>
              </div>
            )}
          </button>
          <button
            type="button"
            onClick={onSignOut}
            title="Sign out"
            className={`flex items-center ${
              collapsed ? 'justify-center px-gutter-sm' : 'gap-gutter-sm px-gutter-md'
            } py-gutter-xs min-h-[36px] rounded-md font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-error dark:hover:text-dark-error hover:bg-light-error-container/30 dark:hover:bg-dark-error-container/25 transition-colors duration-state-change`}
          >
            <span className="material-symbols-outlined text-title-md shrink-0" aria-hidden="true">
              logout
            </span>
            {!collapsed && <span>Sign out</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 h-16 bg-light-surface/92 dark:bg-dark-surface/92 backdrop-blur-md border-t border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-xs flex items-center justify-around"
      >
        <button
          type="button"
          onClick={() => onSelectSection('home')}
          className={`flex flex-col items-center justify-center min-w-[44px] min-h-[44px] gap-0.5 ${
            activeSection === 'home'
              ? 'text-light-primary dark:text-dark-primary'
              : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
          }`}
        >
          <span
            className="material-symbols-outlined text-title-lg"
            aria-hidden="true"
            style={activeSection === 'home' ? { fontVariationSettings: "'FILL' 1" } : undefined}
          >
            home
          </span>
          <span className="font-label text-label-sm">Home</span>
        </button>
        <button
          type="button"
          onClick={() => onSelectSection('library')}
          className={`flex flex-col items-center justify-center min-w-[44px] min-h-[44px] gap-0.5 ${
            activeSection === 'library'
              ? 'text-light-primary dark:text-dark-primary'
              : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
          }`}
        >
          <span
            className="material-symbols-outlined text-title-lg"
            aria-hidden="true"
            style={activeSection === 'library' ? { fontVariationSettings: "'FILL' 1" } : undefined}
          >
            menu_book
          </span>
          <span className="font-label text-label-sm">Library</span>
        </button>
        <button
          type="button"
          onClick={() => onSelectSection('nova')}
          aria-label="Akshaya Institute of Technology, Tumkur Study Assistant"
          className="w-12 h-12 -mt-5 rounded-full bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary shadow-md flex items-center justify-center shrink-0"
        >
          <span className="material-symbols-outlined text-headline-sm" aria-hidden="true">
            auto_awesome
          </span>
        </button>
        <button
          type="button"
          onClick={() => onSelectSection('quizzes')}
          className={`flex flex-col items-center justify-center min-w-[44px] min-h-[44px] gap-0.5 ${
            activeSection === 'quizzes'
              ? 'text-light-primary dark:text-dark-primary'
              : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
          }`}
        >
          <span
            className="material-symbols-outlined text-title-lg"
            aria-hidden="true"
            style={activeSection === 'quizzes' ? { fontVariationSettings: "'FILL' 1" } : undefined}
          >
            quiz
          </span>
          <span className="font-label text-label-sm">Quizzes</span>
        </button>
        <button
          type="button"
          onClick={() => onSelectSection('settings')}
          className={`flex flex-col items-center justify-center min-w-[44px] min-h-[44px] gap-0.5 ${
            activeSection === 'settings'
              ? 'text-light-primary dark:text-dark-primary'
              : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
          }`}
        >
          <span
            className="material-symbols-outlined text-title-lg"
            aria-hidden="true"
            style={activeSection === 'settings' ? { fontVariationSettings: "'FILL' 1" } : undefined}
          >
            person
          </span>
          <span className="font-label text-label-sm">Profile</span>
        </button>
      </nav>
    </>
  );
}
