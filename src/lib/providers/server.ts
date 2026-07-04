// Server-only: imported only in API routes.

import { verifyToken, getAggregatedData } from '@/lib/vercel';
import { verifyAtlasCredentials, getAtlasAggregatedData } from '@/lib/mongodb-atlas';
import { verifyClerkKey, getClerkAggregatedData } from '@/lib/clerk-billing';
import { verifyGoogleAIKey, getGoogleAIAggregatedData } from '@/lib/google-ai';
import { verifyMapboxToken, getMapboxAggregatedData } from '@/lib/mapbox';
import { verifyGCPCredentials, getGCPAggregatedData } from '@/lib/gcp';
import { verifyFirebaseCredentials, getFirebaseAggregatedData } from '@/lib/firebase';
import { verifyBDLKey, getBDLAggregatedData } from '@/lib/balldontlie';

export interface ServerProviderDef {
  requiredCredFields: string[];
  verify: (creds: Record<string, string>) => Promise<unknown>;
  getData: (creds: Record<string, string>, config: Record<string, string>) => Promise<unknown>;
}

export const SERVER_PROVIDERS: Record<string, ServerProviderDef> = {
  vercel: {
    requiredCredFields: ['token'],
    verify: (creds) => verifyToken(creds.token),
    getData: (creds, config) =>
      getAggregatedData(creds.token, config.teamId || creds.teamId, config.projectId),
  },

  'mongodb-atlas': {
    requiredCredFields: ['publicKey', 'privateKey'],
    verify: (creds) => verifyAtlasCredentials(creds.publicKey, creds.privateKey),
    getData: (creds, config) =>
      getAtlasAggregatedData(creds.publicKey, creds.privateKey, config.orgId, config.groupId),
  },

  clerk: {
    requiredCredFields: ['secretKey'],
    verify:  (creds) => verifyClerkKey(creds.secretKey),
    getData: (creds) => getClerkAggregatedData(creds.secretKey),
  },

  'google-ai': {
    requiredCredFields: ['apiKey'],
    verify:  (creds) => verifyGoogleAIKey(creds.apiKey),
    getData: (creds) => getGoogleAIAggregatedData(creds.apiKey),
  },

  mapbox: {
    requiredCredFields: ['accessToken'],
    verify:  (creds) => verifyMapboxToken(creds.accessToken),
    getData: (creds) => getMapboxAggregatedData(creds.accessToken),
  },

  gcp: {
    requiredCredFields: ['serviceAccountJson'],
    verify:  (creds) => verifyGCPCredentials(creds.serviceAccountJson),
    getData: (creds) => getGCPAggregatedData(creds.serviceAccountJson),
  },

  firebase: {
    requiredCredFields: ['serviceAccountJson'],
    verify:  (creds) => verifyFirebaseCredentials(creds.serviceAccountJson),
    getData: (creds) => getFirebaseAggregatedData(creds.serviceAccountJson),
  },

  'balldontlie': {
    requiredCredFields: ['apiKey'],
    verify:  (creds) => verifyBDLKey(creds.apiKey),
    getData: (creds) => getBDLAggregatedData(creds.apiKey),
  },
};
