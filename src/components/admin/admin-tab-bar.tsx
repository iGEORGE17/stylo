import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Calendar, Clock, Settings, type LucideIcon } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { ServiceIcon } from '@/components/service-icon';
import { AppText } from '@/components/ui/app-text';
import { colors, ICON_STROKE } from '@/constants/theme';

/** `null` uses the scissors service icon, which matches the design better than Lucide's. */
const TABS: Record<string, { label: string; icon: LucideIcon | null }> = {
  index: { label: 'Bookings', icon: Calendar },
  services: { label: 'Services', icon: null },
  hours: { label: 'Hours', icon: Clock },
  settings: { label: 'Settings', icon: Settings },
};

/** The four-item admin navigation bar from the Stitch admin screens. */
export function AdminTabBar({ state, navigateToTab, insets }: BottomTabBarProps) {
  return (
    <View
      accessibilityRole="tablist"
      className="flex-row gap-xs border-t border-border bg-surface px-page-x pt-sm"
      style={{ paddingBottom: Math.max(insets.bottom, 16) }}
    >
      {state.routes.map((route, index) => {
        const tab = TABS[route.name];
        if (!tab) return null;
        const focused = state.index === index;
        const color = focused ? colors.primary : colors['secondary-text'];
        const strokeWidth = focused ? 2 : ICON_STROKE;
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityLabel={tab.label}
            accessibilityState={{ selected: focused }}
            onPress={() => navigateToTab(route.key)}
            className="min-h-11 flex-1 items-center justify-center gap-xs py-xs"
          >
            {tab.icon ? (
              <tab.icon size={20} color={color} strokeWidth={strokeWidth} />
            ) : (
              <ServiceIcon name="scissors" size={20} color={color} strokeWidth={strokeWidth} />
            )}
            <AppText variant="label-sm" tone={focused ? 'default' : 'secondary'}>
              {tab.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}
