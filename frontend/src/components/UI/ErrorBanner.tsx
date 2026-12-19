// src/components/UI/ErrorBanner.tsx
import { useAppStore } from '../../store/appStore';

export default function ErrorBanner() {
  const { error, setError } = useAppStore();
  if (!error) return null;

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, zIndex: 9999,
      background: 'rgba(239,68,68,.95)', backdropFilter: 'blur(8px)',
      color: '#fff', padding: '10px 16px',
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      fontSize: 12, fontFamily: 'DM Mono, monospace',
      borderBottom: '1px solid rgba(255,255,255,.2)',
    }}>
      <span>⚠ {error}</span>
      <button
        onClick={() => setError(null)}
        style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', fontSize: 14 }}
      >✕</button>
    </div>
  );
}
