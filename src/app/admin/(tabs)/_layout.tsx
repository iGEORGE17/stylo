import { Tabs } from "expo-router/js-tabs";

import { ADMIN_TABS, TabBar } from "@/components/navigation/tab-bar";
import { TabBarVisibleContext } from "@/components/navigation/tab-bar-visible";
import { colors } from "@/constants/theme";

export default function AdminTabsLayout() {
  return (
    <TabBarVisibleContext value>
      <Tabs
        tabBar={(props) => <TabBar {...props} tabs={ADMIN_TABS} />}
        screenOptions={{
          headerShown: false,
          sceneStyle: { backgroundColor: colors.background },
        }}
      >
        <Tabs.Screen name="index" options={{ title: "Bookings" }} />
        <Tabs.Screen name="services" options={{ title: "Services" }} />
        <Tabs.Screen name="hours" options={{ title: "Hours" }} />
        <Tabs.Screen name="settings" options={{ title: "Settings" }} />
      </Tabs>
    </TabBarVisibleContext>
  );
}
