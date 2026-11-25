import { Tabs } from "expo-router";
import { BarChart3, BookOpen, CalendarDays, Settings } from "lucide-react-native";
import { fonts } from "@/lib/theme";
import { useColors, useI18n } from "@/lib/ui-context";

export default function TabsLayout() {
  const { c } = useColors();
  const { t } = useI18n();
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: c.paper },
        headerShadowVisible: false,
        headerTitleStyle: { fontFamily: fonts.bookSemi, color: c.ink, fontSize: 22 },
        tabBarStyle: { backgroundColor: c.paper, borderTopColor: c.rule },
        tabBarActiveTintColor: c.pen,
        tabBarInactiveTintColor: c.muted,
        tabBarLabelStyle: { fontFamily: fonts.uiMedium, fontSize: 11 },
        sceneStyle: { backgroundColor: c.paper },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t("nav.entries"),
          headerTitle: "Defter",
          headerTitleStyle: { fontFamily: fonts.bookItalic, color: c.ink, fontSize: 24 },
          tabBarIcon: ({ color }) => <BookOpen color={color} size={22} />,
        }}
      />
      <Tabs.Screen name="calendar" options={{ title: t("nav.calendar"), tabBarIcon: ({ color }) => <CalendarDays color={color} size={22} /> }} />
      <Tabs.Screen name="stats" options={{ title: t("nav.stats"), tabBarIcon: ({ color }) => <BarChart3 color={color} size={22} /> }} />
      <Tabs.Screen name="settings" options={{ title: t("nav.settings"), tabBarIcon: ({ color }) => <Settings color={color} size={22} /> }} />
    </Tabs>
  );
}
