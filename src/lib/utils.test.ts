import { describe, expect, it } from 'vitest';
import { clamp, formatHourLabel, formatTemperature } from './utils';
import { safeExternalHttpsUrl } from './url-safety';

describe('Core formatting and URL safety utilities', () => {
  it('formats temperatures in Celsius and Fahrenheit', () => {
    expect(formatTemperature(0, 'C')).toBe('0°C');
    expect(formatTemperature(0, 'F')).toBe('32°F');
    expect(formatTemperature(25, 'F')).toBe('77°F');
  });

  it('handles valid and invalid timestamps in formatHourLabel', () => {
    expect(formatHourLabel('invalid-date')).toBe('invalid-date');
    expect(formatHourLabel('2026-11-27T14:00:00Z')).not.toBe('');
  });

  it('clamps numeric values within bounds', () => {
    expect(clamp(-5, 0, 100)).toBe(0);
    expect(clamp(150, 0, 100)).toBe(100);
    expect(clamp(42, 0, 100)).toBe(42);
  });

  it('restricts external URLs strictly to HTTPS', () => {
    expect(safeExternalHttpsUrl('https://cpcb.nic.in/')).toBe('https://cpcb.nic.in/');
    expect(safeExternalHttpsUrl('http://example.com')).toBeNull();
    expect(safeExternalHttpsUrl('javascript:alert(1)')).toBeNull();
    expect(safeExternalHttpsUrl('not a url')).toBeNull();
  });
});
