import { Image, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/app-text';

/**
 * Stitch "Splash Screen", shown while the app starts. The brand block is the same image, at the same
 * size and position, as the native splash (app.json), so the hand-over does not move.
 */
const SPLASH_IMAGE = require('../../assets/images/splash/brand.png');
const SPLASH_IMAGE_WIDTH = 120;
const SPLASH_IMAGE_HEIGHT = 158;

export function StartupSplash() {
  const insets = useSafeAreaInsets();
  return (
    <View className="flex-1 items-center justify-center bg-background" accessibilityLabel="Stylo, unisex salon">
      <Image
        source={SPLASH_IMAGE}
        accessibilityIgnoresInvertColors
        style={{ width: SPLASH_IMAGE_WIDTH, height: SPLASH_IMAGE_HEIGHT }}
      />
      <View
        className="absolute left-0 right-0 flex-row items-center justify-center gap-sm"
        style={{ bottom: Math.max(insets.bottom, 16) + 24 }}
      >
        <View className="h-1.5 w-1.5 rounded-full bg-olive-accent" />
        <AppText variant="body-sm" tone="secondary">
          Look good. Feel good.
        </AppText>
      </View>
    </View>
  );
}
