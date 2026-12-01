/**
 * Runtime tokens for APIs that cannot take a Tailwind class (camera overlays,
 * QR SVG, StatusBar, navigation theme). Keep in sync with src/global.css.
 */
export const colors = {
  background: '#F8FAFC',
  card: '#FFFFFF',
  text: '#0F172A',
  textMuted: '#475569',
  primary: '#2563EB',
  primaryForeground: '#FFFFFF',
  success: '#10B981',
  warning: '#F59E0B',
  error: '#EF4444',
  border: '#E2E8F0',
} as const;
