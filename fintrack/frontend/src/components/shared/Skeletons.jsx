// Reusable skeleton loading components

export function SkeletonBox({ width = '100%', height = 20, radius = 6, style = {} }) {
  return (
    <div
      className="skeleton"
      style={{ width, height, borderRadius: radius, ...style }}
    />
  );
}

export function SkeletonCard({ rows = 3 }) {
  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <SkeletonBox height={16} width="60%" />
      {Array.from({ length: rows }).map((_, i) => (
        <SkeletonBox key={i} height={12} width={`${85 - i * 10}%`} />
      ))}
    </div>
  );
}

export function SkeletonStatGrid({ count = 4 }) {
  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: `repeat(${count}, 1fr)`,
      gap: 16,
      marginBottom: 20,
    }}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card-sm" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <SkeletonBox height={11} width="50%" />
          <SkeletonBox height={28} width="70%" />
          <SkeletonBox height={10} width="40%" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonTableRow() {
  return (
    <tr>
      <td><SkeletonBox height={14} width={14} radius={3} /></td>
      <td>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <SkeletonBox width={32} height={32} radius={8} style={{ flexShrink: 0 }} />
          <SkeletonBox height={13} width={140} />
        </div>
      </td>
      <td><SkeletonBox height={20} width={80} radius={20} /></td>
      <td><SkeletonBox height={13} width={80} /></td>
      <td><SkeletonBox height={13} width={60} /></td>
      <td style={{ textAlign: 'right' }}><SkeletonBox height={14} width={80} style={{ marginLeft: 'auto' }} /></td>
      <td><SkeletonBox height={28} width={60} radius={6} /></td>
    </tr>
  );
}

export function SkeletonDashboard() {
  return (
    <div className="page-content">
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 24 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <SkeletonBox height={28} width={180} />
          <SkeletonBox height={14} width={220} />
        </div>
        <SkeletonBox height={38} width={150} radius={8} />
      </div>

      {/* Stat cards */}
      <SkeletonStatGrid count={4} />

      {/* Net worth bar */}
      <div className="card" style={{ padding: '16px 20px', marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
          <SkeletonBox height={14} width={80} />
          <SkeletonBox height={22} width={120} />
        </div>
        <SkeletonBox height={8} radius={4} />
        <div style={{ display: 'flex', gap: 20, marginTop: 8 }}>
          {[80, 100, 70].map((w, i) => <SkeletonBox key={i} height={11} width={w} />)}
        </div>
      </div>

      {/* Charts row */}
      <div className="grid-2" style={{ marginBottom: 20 }}>
        {[0, 1].map(i => (
          <div key={i} className="card">
            <SkeletonBox height={16} width="50%" style={{ marginBottom: 16 }} />
            <SkeletonBox height={180} radius={8} />
          </div>
        ))}
      </div>

      {/* Bottom row */}
      <div className="grid-2">
        {[3, 4].map(rows => <SkeletonCard key={rows} rows={rows} />)}
      </div>
    </div>
  );
}
