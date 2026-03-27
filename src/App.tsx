import React, { useState, useEffect, useCallback } from 'react';
import { parseAndAggregate } from './lib/parser';
import type { AggregatedData, DateRangeValue } from './lib/types';
import Sidebar from './components/Layout/Sidebar';
import TopBar from './components/Layout/TopBar';
import Overview from './pages/Overview';
import Daily from './pages/Daily';
import Hourly from './pages/Hourly';
import Projects from './pages/Projects';
import Models from './pages/Models';
import Sessions from './pages/Sessions';
import Trends from './pages/Trends';
import Cache from './pages/Cache';

export type Page = 'overview' | 'daily' | 'hourly' | 'projects' | 'models' | 'sessions' | 'trends' | 'cache';

declare global {
  interface Window {
    electronAPI: {
      loadData: () => Promise<string[]>;
      exportCSV: (csv: string, name: string) => Promise<boolean>;
    };
  }
}

export default function App() {
  const [page, setPage] = useState<Page>('overview');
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

  const pages: Record<Page, React.ReactNode> = {
    overview: <Overview data={data} />,
    daily: <Daily data={data} />,
    hourly: <Hourly data={data} />,
    projects: <Projects data={data} />,
    models: <Models data={data} />,
    sessions: <Sessions data={data} />,
    trends: <Trends data={data} rawLines={rawLines} />,
    cache: <Cache data={data} />,
  };

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
      <Sidebar page={page} onNavigate={setPage} />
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
              Loading usage data...
            </div>
          ) : pages[page]}
        </main>
      </div>
    </div>
  );
}
