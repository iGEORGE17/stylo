import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Calendar, Clock, House, Settings, type LucideIcon } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { ServiceIcon } from '@/components/service-icon';
import { AppText } from '@/components/ui/app-text';
import { colors, ICON_STROKE } from '@/constants/theme';

/** `null` uses the scissors service icon, which matches the design better than Lucide's. */
export type TabConfig = Record<string, { label: string; icon: LucideIcon | null }>;

export const ADMIN_TABS: TabConfig = {
  index: { label: 'Bookings', icon: Calendar },
  services: { label: 'Services', icon: null },
  hours: { label: 'Hours', icon: Clock },
  settings: { label: 'Settings', icon: Settings },
};

export const CUSTOMER_TABS: TabConfig = {
  index: { label: 'Home', icon: House },
  'my-bookings': { label: 'Bookings', icon: Calendar },
  settings: { label: 'Settings', icon: Settings },
};

interface TabBarProps extends BottomTabBarProps {
  tabs: TabConfig;
}

/** The bottom navigation bar from the Stitch admin screens, shared by the admin and customer tabs. */
export function TabBar({ tabs, state, navigateToTab, insets }: TabBarProps) {
  return (
    <View
      accessibilityRole="tablist"
      className="flex-row gap-xs border-t border-border bg-surface px-page-x pt-sm"
      style={{ paddingBottom: Math.max(insets.bottom, 16) }}
    >
      {state.routes.map((route, index) => {
        const tab = tabs[route.name];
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
