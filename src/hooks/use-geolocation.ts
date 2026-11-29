import { useCallback, useState } from 'react';

export type GeolocationStatus = 'idle' | 'requesting' | 'granted' | 'denied' | 'unsupported';

export interface GeolocationResult {
  status: GeolocationStatus;
  errorMessage: string | null;
  requestApproximateLocation: (
    onSuccess: (coords: { latitude: number; longitude: number }) => void
  ) => void;
}

export function useConsentGeolocation(): GeolocationResult {
  const [status, setStatus] = useState<GeolocationStatus>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const requestApproximateLocation = useCallback(
    (onSuccess: (coords: { latitude: number; longitude: number }) => void) => {
      if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
        setStatus('unsupported');
        setErrorMessage('Browser geolocation is unavailable. Please select a city manually.');
        return;
      }

      setStatus('requesting');
      setErrorMessage(null);

      navigator.geolocation.getCurrentPosition(
        (position) => {
          setStatus('granted');
          // Round to 2 decimal places (~1.1 km) so no precise home address is stored
          const latitude = Number(position.coords.latitude.toFixed(2));
          const longitude = Number(position.coords.longitude.toFixed(2));
          onSuccess({ latitude, longitude });
        },
        (err) => {
          setStatus('denied');
          setErrorMessage(
            err.code === err.PERMISSION_DENIED
              ? 'Location permission was declined. You can search or pick any city manually.'
              : 'Unable to determine approximate location. Please select a city manually.'
          );
        },
        {
          enableHighAccuracy: false,
          timeout: 7000,
          maximumAge: 300_000,
        }
      );
    },
    []
  );

  return { status, errorMessage, requestApproximateLocation };
}
