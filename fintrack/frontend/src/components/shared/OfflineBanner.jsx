import { useNetworkStatus } from '@/hooks';

export function OfflineBanner() {
  const isOnline = useNetworkStatus();
  if (isOnline) return null;

  return (
    <div style={{
      position: 'sticky', top: 56, zIndex: 200, width: '100%',
      background: '#854F0B', color: '#FAEEDA',
      padding: '10px 28px', fontSize: 13.5,
      display: 'flex', alignItems: 'center', gap: 10,
      borderBottom: '1px solid #633806',
    }}>
      <span style={{ fontSize: 16 }}>📡</span>
      <span>You're offline — changes won't save until you reconnect.</span>
    </div>
  );
}
