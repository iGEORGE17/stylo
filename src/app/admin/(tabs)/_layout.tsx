import { Tabs } from 'expo-router/js-tabs';

import { AdminTabBar } from '@/components/admin/admin-tab-bar';
import { colors } from '@/constants/theme';

export default function AdminTabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <AdminTabBar {...props} />}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.background } }}
    >
      <Tabs.Screen name="index" options={{ title: 'Bookings' }} />
      <Tabs.Screen name="services" options={{ title: 'Services' }} />
      <Tabs.Screen name="hours" options={{ title: 'Hours' }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings' }} />
    </Tabs>
  );
}
