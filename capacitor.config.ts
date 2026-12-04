import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.visuallearningbook.app',
  appName: 'Visual Learning Book',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
    backgroundColor: '#f7f2e8',
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 900,
      launchAutoHide: true,
      backgroundColor: '#f7f2e8',
      showSpinner: false,
      androidScaleType: 'CENTER_CROP',
      splashFullScreen: false,
      splashImmersive: false,
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#f7f2e8',
      overlaysWebView: false,
    },
  },
}

export default config
