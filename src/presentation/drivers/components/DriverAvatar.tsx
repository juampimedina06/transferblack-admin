import React, { useState } from 'react';
import clsx from 'clsx';

interface DriverAvatarProps {
  fullName?: string | null;
  avatarUrl?: string | null;
  size?: 'sm' | 'md';
  onClick?: () => void;
}

function getInitials(fullName?: string | null): string {
  if (!fullName?.trim()) return 'CO';
  return fullName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
}

export const DriverAvatar: React.FC<DriverAvatarProps> = ({
  fullName,
  avatarUrl,
  size = 'sm',
  onClick,
}) => {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const showImage = Boolean(avatarUrl && failedUrl !== avatarUrl);
  const initials = getInitials(fullName);

  const sizeClass =
    size === 'md'
      ? 'w-14 h-14 rounded-2xl text-base'
      : 'w-9 h-9 rounded-xl text-xs';

  const content = showImage ? (
    <img
      src={avatarUrl!}
      alt={fullName || 'Foto del conductor'}
      loading="lazy"
      width={size === 'md' ? 56 : 36}
      height={size === 'md' ? 56 : 36}
      onError={() => setFailedUrl(avatarUrl ?? null)}
      className="w-full h-full object-cover"
    />
  ) : (
    <span>{initials}</span>
  );

  const baseClass = clsx(
    sizeClass,
    'bg-gray-100 dark:bg-dark-surface border border-gray-200/80 dark:border-white/[0.08] flex items-center justify-center text-gray-800 dark:text-champagne-gold font-bold uppercase shrink-0 overflow-hidden select-none',
  );

  if (onClick && showImage) {
    return (
      <button
        type="button"
        onClick={onClick}
        title="Ver foto de perfil"
        aria-label={`Ver foto de perfil de ${fullName || 'conductor'}`}
        className={clsx(
          baseClass,
          'cursor-pointer hover:ring-2 hover:ring-champagne-gold/60 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-champagne-gold',
        )}
      >
        {content}
      </button>
    );
  }

  return <div className={baseClass}>{content}</div>;
};
