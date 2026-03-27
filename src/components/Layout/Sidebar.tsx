import React from 'react';
import type { Page } from '../../App';

const NAV = [
  { id: 'overview', label: 'Overview', icon: '◈' },
  { id: 'daily', label: 'Daily', icon: '◫' },
  { id: 'hourly', label: 'Hourly', icon: '◷' },
  { id: 'projects', label: 'Projects', icon: '◧' },
  { id: 'models', label: 'Models', icon: '◉' },
  { id: 'sessions', label: 'Sessions', icon: '◎' },
  { id: 'trends', label: 'Trends', icon: '◈' },
  { id: 'cache', label: 'Cache', icon: '◌' },
] as const;

interface Props {
  page: Page;
  onNavigate: (p: Page) => void;
}

export default function Sidebar({ page, onNavigate }: Props) {
  return (
    <aside style={{
      width: 200,
      background: 'var(--bg2)',
      borderRight: '1px solid var(--border)',
      display: 'flex',
      flexDirection: 'column',
      paddingTop: 40,
      flexShrink: 0,
    }}>
      <div style={{ padding: '0 20px 24px', borderBottom: '1px solid var(--border)' }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--accent2)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
          CC Usage
        </div>
        <div style={{ fontSize: 11, color: 'var(--text2)', marginTop: 2 }}>Claude Code Analytics</div>
      </div>
      <nav style={{ padding: '12px 8px', flex: 1 }}>
        {NAV.map(({ id, label, icon }) => {
          const active = page === id;
          return (
            <button
              key={id}
              onClick={() => onNavigate(id as Page)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                width: '100%',
                padding: '8px 12px',
                borderRadius: 6,
                border: 'none',
                cursor: 'pointer',
                background: active ? 'var(--accent)' : 'transparent',
                color: active ? '#fff' : 'var(--text2)',
                fontSize: 13,
                fontWeight: active ? 600 : 400,
                textAlign: 'left',
                marginBottom: 2,
                transition: 'all 0.15s',
              }}
            >
              <span style={{ fontSize: 16, opacity: 0.8 }}>{icon}</span>
              {label}
            </button>
          );
        })}
      </nav>
    </aside>
  );
}
