import { Tabs } from "expo-router/js-tabs";

import { CUSTOMER_TABS, TabBar } from "@/components/navigation/tab-bar";
import { TabBarVisibleContext } from "@/components/navigation/tab-bar-visible";
import { colors } from "@/constants/theme";
import { useAuthStore } from "@/stores/auth-store";

/** Signed-in customers get Home, Bookings and Settings tabs; guests see Home on its own. */
export default function CustomerTabsLayout() {
  const signedIn = useAuthStore((state) => state.session !== null);
  return (
    <TabBarVisibleContext value={signedIn}>
      <Tabs
        tabBar={(props) =>
          signedIn ? <TabBar {...props} tabs={CUSTOMER_TABS} /> : null
        }
        screenOptions={{
          headerShown: false,
          sceneStyle: { backgroundColor: colors.background },
        }}
      >
        <Tabs.Screen name="index" options={{ title: "Home" }} />
        <Tabs.Protected guard={signedIn}>
          <Tabs.Screen name="my-bookings" options={{ title: "Bookings" }} />
          <Tabs.Screen name="settings" options={{ title: "Settings" }} />
        </Tabs.Protected>
      </Tabs>
    </TabBarVisibleContext>
  );
}
