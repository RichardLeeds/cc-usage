import React from 'react';
import type { Page } from '../../App';
import { useT } from '../../i18n/LocaleContext';
import type { TranslationKey } from '../../i18n/en';

const NAV: { id: Page; labelKey: TranslationKey; icon: string }[] = [
  { id: 'overview', labelKey: 'nav.overview', icon: '◈' },
  { id: 'daily',    labelKey: 'nav.daily',    icon: '◫' },
  { id: 'hourly',   labelKey: 'nav.hourly',   icon: '◷' },
  { id: 'projects', labelKey: 'nav.projects', icon: '◧' },
  { id: 'models',   labelKey: 'nav.models',   icon: '◉' },
  { id: 'sessions', labelKey: 'nav.sessions', icon: '◎' },
  { id: 'trends',   labelKey: 'nav.trends',   icon: '◈' },
  { id: 'cache',    labelKey: 'nav.cache',    icon: '◌' },
];

interface Props {
  page: Page;
  onNavigate: (p: Page) => void;
}

export default function Sidebar({ page, onNavigate }: Props) {
  const t = useT();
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
          {t('sidebar.brand')}
        </div>
        <div style={{ fontSize: 11, color: 'var(--text2)', marginTop: 2 }}>{t('sidebar.tagline')}</div>
      </div>
      <nav style={{ padding: '12px 8px', flex: 1 }}>
        {NAV.map(({ id, labelKey, icon }) => {
          // For 'projects', also light up when we're on the project-detail page.
          const active = page === id || (id === 'projects' && page === 'project-detail');
          return (
            <button
              key={id}
              onClick={() => onNavigate(id)}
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
              <span style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: 20,
                fontSize: 16,
                opacity: 0.85,
                flexShrink: 0,
              }}>{icon}</span>
              <span>{t(labelKey)}</span>
            </button>
          );
        })}
      </nav>
    </aside>
  );
}
