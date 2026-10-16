import Constants from 'expo-constants';
import axios from 'axios';
import { PRODUCTION_API_URL } from '../constants/api';

export interface AppVersionConfig {
  minVersion: string;
  latestVersion: string;
  minVersionCode: number;
  latestVersionCode: number;
  forceUpdate: boolean;
  title: string;
  message: string;
  playStoreUrl: string;
  playStoreWebUrl: string;
  releaseNotes?: string[];
}

export interface AppUpdateStatus {
  updateRequired: boolean;
  installedVersion: string;
  installedVersionCode: number;
  config: AppVersionConfig | null;
}

/**
 * Returns current installed app version from Expo config
 */
export const getInstalledVersion = (): string => {
  return (
    Constants.expoConfig?.version ||
    (Constants as any).manifest?.version ||
    '1.0.1'
  );
};

/**
 * Returns current installed Android versionCode from Expo config
 */
export const getInstalledVersionCode = (): number => {
  return (
    Constants.expoConfig?.android?.versionCode ||
    (Constants as any).manifest?.android?.versionCode ||
    10
  );
};

/**
 * Compares two semantic version strings (e.g. "1.0.0" and "1.0.1")
 * Returns true if current is strictly older than minimum.
 */
export const isVersionOlder = (current: string, minimum: string): boolean => {
  if (!minimum) return false;
  const currentParts = String(current).split('.').map((n) => parseInt(n, 10) || 0);
  const minParts = String(minimum).split('.').map((n) => parseInt(n, 10) || 0);

  for (let i = 0; i < Math.max(currentParts.length, minParts.length); i++) {
    const c = currentParts[i] ?? 0;
    const m = minParts[i] ?? 0;
    if (c < m) return true;
    if (c > m) return false;
  }
  return false;
};

/**
 * Checks server for minimum version requirements and determines if force update is needed.
 */
export const checkAppUpdate = async (apiBaseUrl: string = PRODUCTION_API_URL): Promise<AppUpdateStatus> => {
  const installedVersion = getInstalledVersion();
  const installedVersionCode = getInstalledVersionCode();

  try {
    const endpoint = `${apiBaseUrl.replace(/\/$/, '')}/app-config`;
    const response = await axios.get(endpoint, {
      timeout: 6000,
      headers: {
        'Cache-Control': 'no-cache',
        'X-App-Version': installedVersion,
        'X-App-Version-Code': String(installedVersionCode)
      }
    });

    if (response.data?.success && response.data?.data) {
      const config: AppVersionConfig = response.data.data;
      const isCodeOutdated =
        Boolean(config.minVersionCode) && installedVersionCode < config.minVersionCode;
      const isSemverOutdated =
        Boolean(config.minVersion) && isVersionOlder(installedVersion, config.minVersion);

      const isForceUpdateEnabled =
        String(config.forceUpdate) !== 'false' && Boolean(config.forceUpdate);
      const updateRequired = isForceUpdateEnabled && (isCodeOutdated || isSemverOutdated);

      return {
        updateRequired,
        installedVersion,
        installedVersionCode,
        config
      };
    }
  } catch (err) {
    // If offline or network drop, allow user into cached data safely
    console.log('[VersionCheck] Non-fatal check error:', (err as any)?.message);
  }

  return {
    updateRequired: false,
    installedVersion,
    installedVersionCode,
    config: null
  };
};
