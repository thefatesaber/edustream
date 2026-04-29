import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'ca.cstj.etudia',
  appName: 'EtudIrA',
  webDir: 'out',
  server: {
    // Point to your live Vercel app — the APK is just a wrapper
    url: 'https://edu-stream-beige.vercel.app',
    cleartext: true,
  },
};

export default config;
