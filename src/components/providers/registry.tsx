'use client';

import React from 'react';
import { VercelSummaryCard } from '@/components/providers/vercel/VercelSummaryCard';
import { AtlasSummaryCard } from '@/components/providers/mongodb-atlas/AtlasSummaryCard';
import { ClerkSummaryCard } from '@/components/providers/clerk/ClerkSummaryCard';
import { GoogleAISummaryCard } from '@/components/providers/google-ai/GoogleAISummaryCard';
import { MapboxSummaryCard } from '@/components/providers/mapbox/MapboxSummaryCard';
import { GCPSummaryCard } from '@/components/providers/gcp/GCPSummaryCard';
import { FirebaseSummaryCard } from '@/components/providers/firebase/FirebaseSummaryCard';
import { BallDontLieSummaryCard } from '@/components/providers/balldontlie/BallDontLieSummaryCard';

import { VercelDetailView } from '@/components/providers/vercel/VercelDetailView';
import { AtlasDetailView } from '@/components/providers/mongodb-atlas/AtlasDetailView';
import { ClerkDetailView } from '@/components/providers/clerk/ClerkDetailView';
import { GoogleAIDetailView } from '@/components/providers/google-ai/GoogleAIDetailView';
import { MapboxDetailView } from '@/components/providers/mapbox/MapboxDetailView';
import { GCPDetailView } from '@/components/providers/gcp/GCPDetailView';
import { FirebaseDetailView } from '@/components/providers/firebase/FirebaseDetailView';
import { BallDontLieDetailView } from '@/components/providers/balldontlie/BallDontLieDetailView';

export interface ProviderViewProps {
  data: unknown;
  loading: boolean;
  error: string | null;
}

export const SUMMARY_CARDS: Record<string, React.ComponentType<ProviderViewProps>> = {
  vercel:          VercelSummaryCard     as React.ComponentType<ProviderViewProps>,
  'mongodb-atlas': AtlasSummaryCard      as React.ComponentType<ProviderViewProps>,
  clerk:           ClerkSummaryCard      as React.ComponentType<ProviderViewProps>,
  'google-ai':     GoogleAISummaryCard   as React.ComponentType<ProviderViewProps>,
  mapbox:          MapboxSummaryCard     as React.ComponentType<ProviderViewProps>,
  gcp:             GCPSummaryCard        as React.ComponentType<ProviderViewProps>,
  firebase:        FirebaseSummaryCard      as React.ComponentType<ProviderViewProps>,
  'balldontlie':   BallDontLieSummaryCard   as React.ComponentType<ProviderViewProps>,
};

export const DETAIL_VIEWS: Record<string, React.ComponentType<ProviderViewProps>> = {
  vercel:          VercelDetailView      as React.ComponentType<ProviderViewProps>,
  'mongodb-atlas': AtlasDetailView       as React.ComponentType<ProviderViewProps>,
  clerk:           ClerkDetailView       as React.ComponentType<ProviderViewProps>,
  'google-ai':     GoogleAIDetailView    as React.ComponentType<ProviderViewProps>,
  mapbox:          MapboxDetailView      as React.ComponentType<ProviderViewProps>,
  gcp:             GCPDetailView         as React.ComponentType<ProviderViewProps>,
  firebase:        FirebaseDetailView       as React.ComponentType<ProviderViewProps>,
  'balldontlie':   BallDontLieDetailView    as React.ComponentType<ProviderViewProps>,
};
