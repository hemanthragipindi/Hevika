/**
 * Hevika mobile color palette.
 * Matches the web app's dark navy + electric blue brand identity
 * from globals.css HSL variables.
 */
export const colors = {
  // Backgrounds
  background: '#131a2e',       // hsl(222, 47%, 11%)
  surface: '#1a2340',          // hsl(222, 47%, 15%)
  surfaceElevated: '#1f2b4d',  // Slightly lighter for modals/sheets

  // Primary brand
  primary: '#3b82f6',          // hsl(217, 91%, 60%)
  primaryDark: '#2563eb',      // hsl(217, 91%, 50%)
  primaryLight: '#60a5fa',     // Lighter shade for disabled/tints

  // Semantic
  success: '#16a34a',          // hsl(142, 76%, 36%)
  successLight: '#22c55e',
  error: '#ef4444',            // hsl(0, 84%, 60%)
  errorLight: '#f87171',
  warning: '#f59e0b',
  warningLight: '#fbbf24',

  // Text
  textPrimary: '#ffffff',
  textSecondary: '#94a3b8',    // hsl(215, 20%, 65%)
  textTertiary: '#64748b',
  textInverse: '#0f172a',

  // Borders & dividers
  border: '#1e293b',           // hsl(217, 33%, 18%)
  borderLight: '#334155',
  divider: '#1e293b',

  // Input
  inputBackground: '#1e293b',
  inputBorder: '#334155',
  inputFocusBorder: '#3b82f6',
  placeholder: '#64748b',

  // Transparent overlays
  overlay: 'rgba(0, 0, 0, 0.5)',
  glass: 'rgba(255, 255, 255, 0.03)',
} as const;

export type ColorKey = keyof typeof colors;
