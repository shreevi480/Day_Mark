import React, { useState } from 'react';
import { Menu } from 'lucide-react';
import { Sidebar } from './Sidebar';
import { Toast } from '../common/Toast';
import { DataBackupModal } from '../common/DataBackupModal';
import './Layout.css';

export function Layout({ activePage, onNavigate, children }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [backupOpen, setBackupOpen] = useState(false);

  return (
    <div className="dm-shell">
      <Sidebar
        activePage={activePage}
        onNavigate={onNavigate}
        onOpenBackup={() => setBackupOpen(true)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="dm-main-wrapper">
        <header className="dm-mobile-topbar">
          <button
            type="button"
            className="dm-icon-btn"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation menu"
          >
            <Menu size={20} />
          </button>
          <span className="mobile-brand-name">Daymark</span>
          <span style={{ width: 32 }} aria-hidden="true" />
        </header>

        <main className="dm-main-content">{children}</main>
      </div>

      <DataBackupModal open={backupOpen} onClose={() => setBackupOpen(false)} />
      <Toast />
    </div>
  );
}
