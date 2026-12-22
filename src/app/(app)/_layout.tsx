import { Href, Redirect, Slot, router, usePathname } from "expo-router";
import { Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Icon, IconName, Text } from "@/components/ui";
import { useCurrentUser } from "@/lib/data";
import { useSession } from "@/lib/session";
import { useIsWide, useTheme } from "@/lib/theme";

const SECTIONS: {
  href: Href;
  label: string;
  icon: IconName;
  matches: (path: string) => boolean;
  onlyAdmins?: boolean;
}[] = [
  {
    href: "/",
    label: "Runs",
    icon: "activity",
    matches: (path) => path === "/" || /^\/(runs|compare)/.test(path),
  },
  {
    href: "/scenarios",
    label: "Scenarios",
    icon: "map",
    matches: (path) => path.startsWith("/scenarios"),
  },
  {
    href: "/admin",
    label: "Admin",
    icon: "sliders",
    matches: (path) => path.startsWith("/admin"),
    onlyAdmins: true,
  },
  {
    href: "/account",
    label: "Account",
    icon: "user",
    matches: (path) => path.startsWith("/account"),
  },
];

export default function AppLayout() {
  const { token } = useSession();
  const wide = useIsWide();
  if (token === undefined) return null;
  if (token === null) return <Redirect href="/login" />;
  return (
    <View style={{ flex: 1, flexDirection: wide ? "row" : "column-reverse" }}>
      <Navigation wide={wide} />
      <View style={{ flex: 1 }}>
        <Slot />
      </View>
    </View>
  );
}

function Navigation({ wide }: { wide: boolean }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const path = usePathname();
  const isAdmin = useCurrentUser().data?.isAdmin;
  const sections = SECTIONS.filter(({ onlyAdmins }) => !onlyAdmins || isAdmin);
  return (
    <View
      accessibilityRole="tablist"
      style={{
        backgroundColor: theme.surface,
        borderColor: theme.line,
        flexDirection: wide ? "column" : "row",
        ...(wide
          ? {
              width: 184,
              borderRightWidth: 1,
              padding: 12,
              paddingTop: 20 + insets.top,
              gap: 4,
            }
          : { borderTopWidth: 1, paddingBottom: insets.bottom }),
      }}
    >
      {wide && (
        <Text
          kind="heading"
          style={{ paddingHorizontal: 12, marginBottom: 16 }}
        >
          EdgeSimPy
        </Text>
      )}
      {sections.map((section) => {
        const current = section.matches(path);
        return (
          <Pressable
            key={section.label}
            accessibilityRole="tab"
            accessibilityState={{ selected: current }}
            onPress={() => router.navigate(section.href)}
            style={{
              flex: wide ? undefined : 1,
              flexDirection: wide ? "row" : "column",
              alignItems: "center",
              gap: wide ? 12 : 2,
              minHeight: wide ? 44 : 56,
              paddingHorizontal: 12,
              justifyContent: wide ? "flex-start" : "center",
              borderRadius: wide ? 6 : 0,
              backgroundColor: current && wide ? theme.ground : "transparent",
            }}
          >
            <Icon
              name={section.icon}
              color={current ? theme.ink : theme.muted}
              size={20}
            />
            <Text
              kind={wide ? "strong" : "small"}
              tone={current ? "ink" : "muted"}
            >
              {section.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
