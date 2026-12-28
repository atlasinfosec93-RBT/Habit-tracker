import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.cadence.habittracker',
  appName: 'Cadence',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  android: {
    backgroundColor: '#09090B',
    allowMixedContent: true,
  },
  plugins: {},
};

export default config;
