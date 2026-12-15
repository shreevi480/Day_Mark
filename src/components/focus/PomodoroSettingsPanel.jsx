import React, { useState } from 'react';
import { Bell, Volume2, RotateCcw } from 'lucide-react';
import { DEFAULT_POMODORO_SETTINGS } from '../../utils/storage';
import { requestBrowserNotificationPermission } from '../../utils/pomodoroUtils';
import './Focus.css';

export function PomodoroSettingsPanel({ settings, onSave, onClose }) {
  const [form, setForm] = useState({ ...settings });
  const [notifStatus, setNotifStatus] = useState(() =>
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );

  const handleToggleNotifications = async () => {
    if (!form.notificationsEnabled) {
      const perm = await requestBrowserNotificationPermission();
      setNotifStatus(perm);
      if (perm === 'granted') {
        setForm((prev) => ({ ...prev, notificationsEnabled: true }));
      } else {
        setForm((prev) => ({ ...prev, notificationsEnabled: false }));
      }
    } else {
      setForm((prev) => ({ ...prev, notificationsEnabled: false }));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(form);
    onClose?.();
  };

  const handleResetDefaults = () => {
    setForm({ ...DEFAULT_POMODORO_SETTINGS });
  };

  return (
    <form className="dm-card focus-settings-card fade-in" onSubmit={handleSubmit}>
      <div className="focus-settings-header">
        <div>
          <h2 className="focus-settings-title">Timer Preferences</h2>
          <p className="focus-settings-subtitle">
            Customize durations and gentle transitions. Changes apply to upcoming sessions.
          </p>
        </div>
        <button
          type="button"
          className="dm-btn dm-btn-ghost dm-btn-sm"
          onClick={handleResetDefaults}
        >
          <RotateCcw size={13} />
          <span>Defaults</span>
        </button>
      </div>

      <div className="focus-settings-durations">
        <div>
          <label className="dm-label" htmlFor="pom-focus-min">
            Focus (minutes)
          </label>
          <input
            id="pom-focus-min"
            type="number"
            min={1}
            max={180}
            className="dm-input"
            value={form.focusMinutes}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, focusMinutes: Number(e.target.value) || 25 }))
            }
          />
        </div>

        <div>
          <label className="dm-label" htmlFor="pom-short-min">
            Short Break (min)
          </label>
          <input
            id="pom-short-min"
            type="number"
            min={1}
            max={60}
            className="dm-input"
            value={form.shortBreakMinutes}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, shortBreakMinutes: Number(e.target.value) || 5 }))
            }
          />
        </div>

        <div>
          <label className="dm-label" htmlFor="pom-long-min">
            Long Break (min)
          </label>
          <input
            id="pom-long-min"
            type="number"
            min={1}
            max={90}
            className="dm-input"
            value={form.longBreakMinutes}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, longBreakMinutes: Number(e.target.value) || 15 }))
            }
          />
        </div>

        <div>
          <label className="dm-label" htmlFor="pom-interval">
            Long break every
          </label>
          <input
            id="pom-interval"
            type="number"
            min={2}
            max={12}
            className="dm-input"
            value={form.longBreakInterval}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, longBreakInterval: Number(e.target.value) || 4 }))
            }
          />
        </div>
      </div>

      <div className="focus-settings-toggles">
        <label className="focus-toggle-row">
          <div>
            <span className="focus-toggle-label">Automatic session transition</span>
            <span className="focus-toggle-hint">
              Start the next break or focus session automatically when the countdown finishes.
            </span>
          </div>
          <input
            type="checkbox"
            checked={form.autoTransition}
            onChange={(e) => setForm((prev) => ({ ...prev, autoTransition: e.target.checked }))}
          />
        </label>

        <label className="focus-toggle-row">
          <div>
            <span className="focus-toggle-label">Enable long breaks</span>
            <span className="focus-toggle-hint">
              Take a longer rest every {form.longBreakInterval} completed focus sessions.
            </span>
          </div>
          <input
            type="checkbox"
            checked={form.longBreaksEnabled}
            onChange={(e) => setForm((prev) => ({ ...prev, longBreaksEnabled: e.target.checked }))}
          />
        </label>

        <label className="focus-toggle-row">
          <div>
            <span className="focus-toggle-label">
              <Volume2 size={14} style={{ verticalAlign: '-2px', marginRight: 5 }} />
              Gentle sound chime
            </span>
            <span className="focus-toggle-hint">Play a soft chime when a session completes.</span>
          </div>
          <input
            type="checkbox"
            checked={form.soundEnabled}
            onChange={(e) => setForm((prev) => ({ ...prev, soundEnabled: e.target.checked }))}
          />
        </label>

        <label className="focus-toggle-row">
          <div>
            <span className="focus-toggle-label">
              <Bell size={14} style={{ verticalAlign: '-2px', marginRight: 5 }} />
              Browser notifications
            </span>
            <span className="focus-toggle-hint">
              {notifStatus === 'denied'
                ? 'Browser notifications are currently blocked in site permissions.'
                : notifStatus === 'unsupported'
                ? 'Browser notifications are not supported in this environment.'
                : 'Notify when a focus or break session ends while in another tab.'}
            </span>
          </div>
          <input
            type="checkbox"
            checked={form.notificationsEnabled}
            disabled={notifStatus === 'unsupported'}
            onChange={handleToggleNotifications}
          />
        </label>
      </div>

      <div className="focus-settings-actions">
        {onClose && (
          <button type="button" className="dm-btn dm-btn-secondary dm-btn-sm" onClick={onClose}>
            Cancel
          </button>
        )}
        <button type="submit" className="dm-btn dm-btn-primary dm-btn-sm">
          Save Timer Settings
        </button>
      </div>
    </form>
  );
}
