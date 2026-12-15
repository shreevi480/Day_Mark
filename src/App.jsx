import React, { useEffect, useState } from 'react';
import { DaymarkProvider } from './context/DaymarkContext';
import { Layout } from './components/layout/Layout';
import { Dashboard } from './pages/Dashboard';
import { Planner } from './pages/Planner';
import { Focus } from './pages/Focus';
import { Habits } from './pages/Habits';
import { Tasks } from './pages/Tasks';
import { Journal } from './pages/Journal';
import { Statistics } from './pages/Statistics';

const VALID_PAGES = ['dashboard', 'planner', 'focus', 'habits', 'tasks', 'journal', 'statistics'];

function getPageFromHash() {
  const raw = window.location.hash.replace(/^#\/?/, '').toLowerCase();
  return VALID_PAGES.includes(raw) ? raw : 'dashboard';
}

export function App() {
  const [activePage, setActivePage] = useState(getPageFromHash);

  useEffect(() => {
    const handleHashChange = () => {
      setActivePage(getPageFromHash());
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const navigate = (page) => {
    const target = VALID_PAGES.includes(page) ? page : 'dashboard';
    setActivePage(target);
    window.location.hash = `#/${target}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderPage = () => {
    switch (activePage) {
      case 'planner':
        return <Planner onNavigate={navigate} />;
      case 'focus':
        return <Focus />;
      case 'habits':
        return <Habits />;
      case 'tasks':
        return <Tasks onNavigate={navigate} />;
      case 'journal':
        return <Journal />;
      case 'statistics':
        return <Statistics />;
      case 'dashboard':
      default:
        return <Dashboard onNavigate={navigate} />;
    }
  };

  return (
    <DaymarkProvider>
      <Layout activePage={activePage} onNavigate={navigate}>
        {renderPage()}
      </Layout>
    </DaymarkProvider>
  );
}

export default App;
