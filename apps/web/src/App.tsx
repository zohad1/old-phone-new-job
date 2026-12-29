import { useEffect, useSyncExternalStore } from 'react';
import { Home } from './features/home/Home.tsx';
import { Settings } from './features/settings/Settings.tsx';
import { Setup } from './features/setup/Setup.tsx';
import { Shared } from './features/shared/Shared.tsx';
import { Start } from './features/start/Start.tsx';
import { Try } from './features/try/Try.tsx';
import { loadDiary, showDemo, useStore } from './store.ts';

const listen = (callback: () => void) => {
  window.addEventListener('hashchange', callback);
  return () => window.removeEventListener('hashchange', callback);
};

const TITLES: Record<string, string> = {
  try: 'Try it without a meter',
  setup: 'Set up this phone',
  home: 'Your electricity',
  example: 'An example home',
  settings: 'Settings',
  r: 'A report from the old phone',
};

export default function App() {
  const hash = useSyncExternalStore(listen, () => location.hash);
  const [, page = '', rest = ''] = hash.split('/');
  const ready = useStore((state) => state.ready);

  const demo = useStore((state) => state.demo);
  const example = page === 'example';

  // The example takes the place of the real diary only while its page is open.
  useEffect(() => {
    if (ready && example !== demo) void (example ? showDemo() : loadDiary());
  }, [ready, example, demo]);

  useEffect(() => {
    const title = TITLES[page];
    document.title = title ? `${title} · Old Phone, New Job` : 'Old Phone, New Job';
    window.scrollTo(0, 0);
  }, [page]);

  if (page === 'r') return <Shared packed={rest} />;
  if (page === 'try') return <Try />;
  if (!ready || example !== demo) return null;
  if (page === 'setup') return <Setup />;
  if (page === 'home' || example) return <Home />;
  if (page === 'settings') return <Settings />;
  return <Start />;
}
