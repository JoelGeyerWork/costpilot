'use client';

import { SiVercel, SiMongodb, SiAmazonwebservices, SiGooglecloud, SiClerk, SiGooglegemini, SiMapbox, SiFirebase } from 'react-icons/si';
import { GiBasketballBall } from 'react-icons/gi';
import { cn } from '@/lib/utils';
import type { IconType } from 'react-icons';

interface LogoConfig {
  Icon: IconType;
  iconClass: string;
  bgClass: string;
  label: string;
}

const LOGOS: Record<string, LogoConfig> = {
  vercel: {
    Icon: SiVercel,
    iconClass: 'text-black dark:text-white',
    bgClass: 'bg-white dark:bg-black border border-border',
    label: 'Vercel',
  },
  'mongodb-atlas': {
    Icon: SiMongodb,
    iconClass: 'text-[#00ED64]',
    bgClass: 'bg-[#001E2B]',
    label: 'MongoDB Atlas',
  },
  mapbox: {
    Icon: SiMapbox,
    iconClass: 'text-white',
    bgClass: 'bg-[#000000]',
    label: 'Mapbox',
  },
  'google-ai': {
    Icon: SiGooglegemini,
    iconClass: 'text-[#1B73E8]',
    bgClass: 'bg-white border border-border',
    label: 'Google AI Studio',
  },
  clerk: {
    Icon: SiClerk,
    iconClass: 'text-white',
    bgClass: 'bg-[#6C47FF]',
    label: 'Clerk',
  },
  aws: {
    Icon: SiAmazonwebservices,
    iconClass: 'text-[#FF9900]',
    bgClass: 'bg-[#232F3E]',
    label: 'AWS',
  },
  gcp: {
    Icon: SiGooglecloud,
    iconClass: 'text-[#4285F4]',
    bgClass: 'bg-white border border-border',
    label: 'Google Cloud',
  },
  firebase: {
    Icon: SiFirebase,
    iconClass: 'text-[#FFCA28]',
    bgClass: 'bg-[#1A1A1A]',
    label: 'Firebase',
  },
  'balldontlie': {
    Icon: GiBasketballBall,
    iconClass: 'text-[#F97316]',
    bgClass: 'bg-[#111111]',
    label: 'Ball Don\'t Lie',
  },
};

const SIZE_MAP = {
  sm: { wrapper: 'p-1 rounded',    icon: 'h-3 w-3' },
  md: { wrapper: 'p-2 rounded-md', icon: 'h-4 w-4' },
  lg: { wrapper: 'p-2.5 rounded-md', icon: 'h-5 w-5' },
};

interface ProviderLogoProps {
  provider: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/** Branded provider logo inside a coloured pill. */
export function ProviderLogo({ provider, size = 'md', className }: ProviderLogoProps) {
  const config = LOGOS[provider];
  const { wrapper, icon } = SIZE_MAP[size];

  if (!config) {
    // Fallback: plain muted circle
    return (
      <div className={cn(wrapper, 'bg-muted flex items-center justify-center', className)}>
        <span className={cn(icon, 'rounded-full bg-muted-foreground/30')} />
      </div>
    );
  }

  const { Icon, iconClass, bgClass } = config;
  return (
    <div className={cn(wrapper, bgClass, 'flex items-center justify-center shrink-0', className)}>
      <Icon className={cn(icon, iconClass)} />
    </div>
  );
}

/** Just the icon element, no wrapper — useful inside badges. */
export function ProviderIcon({ provider, className }: { provider: string; className?: string }) {
  const config = LOGOS[provider];
  if (!config) return null;
  const { Icon, iconClass } = config;
  return <Icon className={cn('h-3 w-3', iconClass, className)} />;
}

/** Human-readable label for a provider id. */
export function providerLabel(provider: string): string {
  return LOGOS[provider]?.label ?? provider;
}
