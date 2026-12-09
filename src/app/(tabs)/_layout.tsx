import { Tabs } from "expo-router/js-tabs";

import { TabBar } from "@/components/layout/tab-bar";

// Khung 4 tab dưới. Mỗi file trong thư mục (tabs)/ là một tab;
// thanh tab tự vẽ theo Figma (src/components/tab-bar.tsx) thay cho thanh mặc định.
export default function TabsLayout() {
  return (
    <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="tin-nhan" />
      <Tabs.Screen name="da-luu" />
      <Tabs.Screen name="tai-khoan" />
    </Tabs>
  );
}
