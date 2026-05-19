import React, { useState, useEffect, useCallback } from 'react';
import { parseAndAggregate } from './lib/parser';
import type { AggregatedData, DateRangeValue } from './lib/types';
import Sidebar from './components/Layout/Sidebar';
import TopBar from './components/Layout/TopBar';
import Overview from './pages/Overview';
import Daily from './pages/Daily';
import Hourly from './pages/Hourly';
import Projects from './pages/Projects';
import ProjectDetail from './pages/ProjectDetail';
import Models from './pages/Models';
import Sessions from './pages/Sessions';
import Trends from './pages/Trends';
import Cache from './pages/Cache';
import { useT } from './i18n/LocaleContext';

export type Page =
  | 'overview' | 'daily' | 'hourly' | 'projects' | 'project-detail'
  | 'models' | 'sessions' | 'trends' | 'cache';

declare global {
  interface Window {
    electronAPI: {
      loadData: () => Promise<string[]>;
      exportCSV: (csv: string, name: string) => Promise<boolean>;
    };
  }
}

export default function App() {
  const t = useT();
  const [page, setPage] = useState<Page>('overview');
  const [selectedProjectSlug, setSelectedProjectSlug] = useState<string | null>(null);
  const [data, setData] = useState<AggregatedData | null>(null);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState<DateRangeValue>({ type: '30d' });
  const [rawLines, setRawLines] = useState<string[]>([]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const lines = await window.electronAPI.loadData();
      setRawLines(lines);
      setData(parseAndAggregate(lines, dateRange));
    } finally {
      setLoading(false);
    }
  }, [dateRange]);

  useEffect(() => { loadData(); }, []);

  useEffect(() => {
    if (rawLines.length > 0) {
      setData(parseAndAggregate(rawLines, dateRange));
    }
  }, [dateRange, rawLines]);

  const handleNavigate = (p: Page) => {
    setPage(p);
    if (p !== 'project-detail') setSelectedProjectSlug(null);
  };

  const openProject = (slug: string) => {
    setSelectedProjectSlug(slug);
    setPage('project-detail');
  };

  const renderPage = () => {
    switch (page) {
      case 'overview': return <Overview data={data} />;
      case 'daily': return <Daily data={data} rawLines={rawLines} dateRange={dateRange} />;
      case 'hourly': return <Hourly data={data} />;
      case 'projects': return <Projects data={data} onOpenProject={openProject} />;
      case 'project-detail':
        return (
          <ProjectDetail
            data={data}
            slug={selectedProjectSlug}
            onBack={() => handleNavigate('projects')}
          />
        );
      case 'models': return <Models data={data} />;
      case 'sessions': return <Sessions data={data} />;
      case 'trends': return <Trends data={data} rawLines={rawLines} />;
      case 'cache': return <Cache data={data} />;
    }
  };

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
      <Sidebar page={page} onNavigate={handleNavigate} />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <TopBar
          loading={loading}
          onRefresh={loadData}
          dateRange={dateRange}
          onDateRangeChange={setDateRange}
          loadedAt={data?.loadedAt}
        />
        <main style={{ flex: 1, overflow: 'auto', padding: '24px' }}>
          {loading && !data ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text2)' }}>
              {t('app.loading')}
            </div>
          ) : renderPage()}
        </main>
      </div>
    </div>
  );
}
