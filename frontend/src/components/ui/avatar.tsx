import * as React from 'react';
import { cn } from '@/lib/utils';
import { getInitials } from '@/lib/utils';

interface AvatarProps {
  name?: string;
  src?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  style?: React.CSSProperties;
}

const SIZES = {
  xs: { wh: 24, font: 9 },
  sm: { wh: 30, font: 11 },
  md: { wh: 36, font: 13 },
  lg: { wh: 44, font: 16 },
  xl: { wh: 56, font: 20 },
};

// Generate a deterministic color from name
function nameColor(name = '') {
  const colors = [
    'linear-gradient(135deg,#7c3aed,#6366f1)',
    'linear-gradient(135deg,#2563eb,#7c3aed)',
    'linear-gradient(135deg,#16a34a,#059669)',
    'linear-gradient(135deg,#d97706,#ea580c)',
    'linear-gradient(135deg,#dc2626,#9f1239)',
    'linear-gradient(135deg,#0891b2,#2563eb)',
    'linear-gradient(135deg,#7c3aed,#db2777)',
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return colors[Math.abs(hash) % colors.length];
}

function Avatar({ name, src, size = 'md', className }: AvatarProps) {
  const { wh, font } = SIZES[size];
  return (
    <div
      className={cn('avatar', className)}
      style={{
        width: wh,
        height: wh,
        fontSize: font,
        background: src ? undefined : nameColor(name),
        backgroundImage: src ? undefined : nameColor(name),
        flexShrink: 0,
      }}
    >
      {src ? (
        <img src={src} alt={name} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} />
      ) : (
        getInitials(name || '?')
      )}
    </div>
  );
}

function AvatarGroup({ names, max = 3, size = 'sm' }: { names: string[]; max?: number; size?: AvatarProps['size'] }) {
  const shown = names.slice(0, max);
  const rest = names.length - max;
  const { wh } = SIZES[size!];
  return (
    <div style={{ display: 'flex', alignItems: 'center' }}>
      {shown.map((name, i) => (
        <div key={i} style={{ marginLeft: i === 0 ? 0 : -8, position: 'relative', zIndex: shown.length - i }}>
          <Avatar name={name} size={size} style={{ border: '2px solid var(--bg-surface)' } as any} />
        </div>
      ))}
      {rest > 0 && (
        <div
          style={{
            marginLeft: -8,
            width: wh,
            height: wh,
            borderRadius: '50%',
            background: 'var(--bg-overlay)',
            border: '2px solid var(--bg-surface)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 10,
            fontWeight: 700,
            color: 'var(--text-secondary)',
          }}
        >
          +{rest}
        </div>
      )}
    </div>
  );
}

export { Avatar, AvatarGroup };
