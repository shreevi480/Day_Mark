import React from 'react';
import {
  LayoutDashboard,
  CalendarClock,
  Timer,
  Sparkles,
  CheckSquare,
  BookOpen,
  BarChart3,
  Database,
  X,
} from 'lucide-react';
import { useDaymark } from '../../context/DaymarkContext';
import { formatCountdown } from '../../utils/pomodoroUtils';
import './Layout.css';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'planner', label: 'Daily Planner', icon: CalendarClock },
  { id: 'focus', label: 'Focus', icon: Timer },
  { id: 'habits', label: 'My Habits', icon: Sparkles },
  { id: 'tasks', label: 'My Tasks', icon: CheckSquare },
  { id: 'journal', label: 'My Journal', icon: BookOpen },
  { id: 'statistics', label: 'Statistics', icon: BarChart3 },
];

export function Sidebar({ activePage, onNavigate, onOpenBackup, mobileOpen, onCloseMobile }) {
  const { pomodoroTimerState, liveRemainingSeconds } = useDaymark();
  const showLivePill =
    pomodoroTimerState.status === 'running' || pomodoroTimerState.status === 'paused';

  const handleNav = (id) => {
    onNavigate(id);
    onCloseMobile?.();
  };

  return (
    <>
      {mobileOpen && <div className="sidebar-backdrop" onClick={onCloseMobile} aria-hidden="true" />}
      <aside className={`dm-sidebar ${mobileOpen ? 'open' : ''}`} aria-label="Main navigation">
        <div className="sidebar-top">
          <div className="sidebar-brand-row">
            <button
              type="button"
              className="sidebar-brand"
              onClick={() => handleNav('dashboard')}
              aria-label="Go to Daymark Dashboard"
            >
              <span className="brand-mark" aria-hidden="true">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M12 3C7.03 3 3 7.03 3 12C3 16.97 7.03 21 12 21C16.97 21 21 16.97 21 12"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                  <path
                    d="M15.5 4.5C15.5 8.5 19.5 8.5 19.5 8.5C15.5 8.5 15.5 12.5 15.5 12.5C15.5 8.5 11.5 8.5 11.5 8.5C15.5 8.5 15.5 4.5 15.5 4.5Z"
                    fill="var(--cherry-deep)"
                    opacity="0.9"
                  />
                  <circle cx="9.5" cy="14.5" r="2.2" fill="var(--sage-deep)" />
                </svg>
              </span>
              <span className="brand-text">
                <span className="brand-name">Daymark</span>
              </span>
            </button>
            <button
              type="button"
              className="dm-icon-btn sidebar-mobile-close"
              onClick={onCloseMobile}
              aria-label="Close navigation"
            >
              <X size={18} />
            </button>
          </div>
          <p className="brand-tagline">Your day, one step at a time.</p>
        </div>

        <nav className="sidebar-nav">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`sidebar-nav-item ${isActive ? 'active' : ''}`}
                onClick={() => handleNav(item.id)}
                aria-current={isActive ? 'page' : undefined}
              >
                <span className="nav-indicator" aria-hidden="true" />
                <Icon size={17} strokeWidth={isActive ? 2 : 1.7} />
                <span style={{ flex: 1 }}>{item.label}</span>
                {item.id === 'focus' && showLivePill && (
                  <span
                    className={`sidebar-timer-badge ${
                      pomodoroTimerState.status === 'running' ? 'running' : 'paused'
                    }`}
                  >
                    {formatCountdown(liveRemainingSeconds)}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <hr className="editorial-rule" />
          <button
            type="button"
            className="sidebar-utility-btn"
            onClick={() => {
              onCloseMobile?.();
              onOpenBackup();
            }}
          >
            <Database size={15} />
            <span>Backup &amp; Data</span>
          </button>
        </div>
      </aside>
    </>
  );
}
