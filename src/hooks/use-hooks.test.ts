import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useConsentGeolocation } from './use-geolocation';
import { useOnlineStatus } from './use-online-status';
import { useServiceWorker } from './use-service-worker';

describe('Platform & Sensor Hooks', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('useOnlineStatus tracks browser online and offline events', () => {
    const { result } = renderHook(() => useOnlineStatus());
    expect(typeof result.current).toBe('boolean');

    act(() => {
      window.dispatchEvent(new Event('offline'));
    });
    expect(result.current).toBe(false);

    act(() => {
      window.dispatchEvent(new Event('online'));
    });
    expect(result.current).toBe(true);
  });

  it('useConsentGeolocation handles granted coordinates and permission denial', () => {
    const getCurrentPosition = vi.fn((success: PositionCallback) => {
      success({
        coords: { latitude: 28.61394, longitude: 77.20902 },
      } as GeolocationPosition);
    });
    Object.defineProperty(navigator, 'geolocation', {
      value: { getCurrentPosition },
      configurable: true,
    });

    const { result } = renderHook(() => useConsentGeolocation());
    const onSuccess = vi.fn();
    act(() => {
      result.current.requestApproximateLocation(onSuccess);
    });

    expect(result.current.status).toBe('granted');
    expect(onSuccess).toHaveBeenCalledWith({ latitude: 28.61, longitude: 77.21 });

    const deniedPosition = vi.fn((_s: PositionCallback, error?: PositionErrorCallback | null) => {
      error?.({ code: 1, PERMISSION_DENIED: 1 } as GeolocationPositionError);
    });
    Object.defineProperty(navigator, 'geolocation', {
      value: { getCurrentPosition: deniedPosition },
      configurable: true,
    });

    act(() => {
      result.current.requestApproximateLocation(vi.fn());
    });
    expect(result.current.status).toBe('denied');
    expect(result.current.errorMessage).toMatch(/permission was declined/i);
  });

  it('useServiceWorker returns stable state in non-production test mode', () => {
    const { result } = renderHook(() => useServiceWorker());
    expect(result.current.updateAvailable).toBe(false);
    expect(() => result.current.applyUpdate()).not.toThrow();
  });
});
