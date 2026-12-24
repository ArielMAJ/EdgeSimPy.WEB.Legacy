import { useTranslation } from "react-i18next";
import { Href, Redirect, Slot, router, usePathname } from "expo-router";
import { Fragment, useEffect } from "react";
import { Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { PreferencesBar } from "@/components/Preferences";
import { Brand } from "@/components/Brand";
import { NIGHT } from "@/components/auth/LiveCity";
import { ConfirmEmailNotice } from "@/components/ConfirmEmailNotice";
import { CreditsLeft } from "@/components/Credits";
import { Avatar, Button, Icon, IconName, Text } from "@/components/ui";
import { useCurrentUser } from "@/lib/data";
import { preloadPages } from "@/lib/preload";
import { useSession } from "@/lib/session";
import { RADIUS, useIsWide, useTheme } from "@/lib/theme";

const SECTIONS: {
  href: Href;
  label: "simulations" | "scenarios" | "guide" | "admin" | "account";
  icon: IconName;
  matches: (path: string) => boolean;
  onlyAdmins?: boolean;
}[] = [
  {
    href: "/",
    label: "simulations",
    icon: "activity",
    matches: (path) => path === "/" || /^\/(runs|compare)/.test(path),
  },
  {
    href: "/scenarios",
    label: "scenarios",
    icon: "map",
    matches: (path) => path.startsWith("/scenarios"),
  },
  {
    href: "/guide",
    label: "guide",
    icon: "help-circle",
    matches: (path) => path.startsWith("/guide"),
  },
  {
    href: "/admin",
    label: "admin",
    icon: "sliders",
    matches: (path) => path.startsWith("/admin"),
    onlyAdmins: true,
  },
  {
    href: "/account",
    label: "account",
    icon: "user",
    matches: (path) => /^\/(account|about)/.test(path),
  },
];

export default function AppLayout() {
  const { token } = useSession();
  const wide = useIsWide();
  useEffect(() => (token ? preloadPages() : undefined), [token]);
  if (token === undefined) return null;
  if (token === null) return <Redirect href="/login" />;
  return (
    <View style={{ flex: 1, flexDirection: wide ? "row" : "column-reverse" }}>
      <Navigation wide={wide} />
      <View style={{ flex: 1 }}>
        <ConfirmEmailNotice />
        <Slot />
      </View>
    </View>
  );
}

function Navigation({ wide }: { wide: boolean }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const path = usePathname();
  const { logout } = useSession();
  const user = useCurrentUser().data;
  const sections = SECTIONS.filter(
    ({ onlyAdmins }) => !onlyAdmins || user?.isAdmin
  );
  if (!wide) {
    return (
      <View
        accessibilityRole="tablist"
        style={{
          flexDirection: "row",
          paddingTop: 6,
          paddingBottom: 6 + insets.bottom,
          borderTopWidth: 1,
          borderColor: theme.edge,
          backgroundColor: theme.surface,
        }}
      >
        {sections.map(({ label, icon, href, matches }) => {
          const current = matches(path);
          return (
            <Pressable
              key={label}
              accessibilityRole="tab"
              aria-selected={current}
              onPress={() => router.navigate(href)}
              style={{ flex: 1, minHeight: 48, alignItems: "center", gap: 2 }}
            >
              <View
                style={{
                  paddingHorizontal: 16,
                  paddingVertical: 5,
                  borderRadius: 14,
                  backgroundColor: current ? theme.accentSoft : "transparent",
                }}
              >
                <Icon
                  name={icon}
                  size={18}
                  color={current ? theme.ink : theme.muted}
                />
              </View>
              <Text
                kind="small"
                tone={current ? "ink" : "muted"}
                numberOfLines={1}
              >
                {t(`nav.${label}`)}
              </Text>
            </Pressable>
          );
        })}
      </View>
    );
  }
  return (
    <View
      style={{
        width: 216,
        padding: 14,
        paddingTop: 22 + insets.top,
        gap: 20,
        backgroundColor: NIGHT.ground,
      }}
    >
      <View style={{ paddingHorizontal: 6 }}>
        <Brand />
      </View>
      <Button
        kind="main"
        icon="play"
        label={t("nav.newSimulation")}
        onPress={() => router.navigate("/runs/new")}
      />
      <View accessibilityRole="tablist" style={{ flex: 1, gap: 4 }}>
        {sections.map(({ label, icon, href, matches }) => {
          const current = matches(path);
          const last = label === "account";
          return (
            <Fragment key={label}>
              {last && (
                <View style={{ marginTop: "auto", marginBottom: 6 }}>
                  <CreditsLeft night />
                </View>
              )}
              <Pressable
                accessibilityRole="tab"
                accessibilityLabel={t(`nav.${label}`)}
                aria-selected={current}
                onPress={() => router.navigate(href)}
                style={({ pressed }) => ({
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 12,
                  minHeight: last ? 52 : 40,
                  paddingHorizontal: last ? 8 : 12,
                  borderRadius: RADIUS.control,
                  backgroundColor:
                    current || pressed ? NIGHT.cell : "transparent",
                })}
              >
                {last && user ? (
                  <>
                    <Avatar name={user.name} />
                    <View style={{ flex: 1 }}>
                      <Text
                        kind="strong"
                        numberOfLines={1}
                        style={{ color: NIGHT.text }}
                      >
                        {user.name}
                      </Text>
                      <Text kind="small" style={{ color: NIGHT.quiet }}>
                        {t(`nav.${label}`)}
                      </Text>
                    </View>
                  </>
                ) : (
                  <>
                    <Icon
                      name={icon}
                      size={18}
                      color={current ? NIGHT.text : NIGHT.quiet}
                    />
                    <Text
                      kind="strong"
                      style={{ color: current ? NIGHT.text : NIGHT.quiet }}
                    >
                      {t(`nav.${label}`)}
                    </Text>
                  </>
                )}
              </Pressable>
            </Fragment>
          );
        })}
      </View>
      <View style={{ gap: 6, marginTop: -14 }}>
        <PreferencesBar night />
        <View style={{ flexDirection: "row", gap: 6 }}>
          <SmallLink
            icon="info"
            label={t("nav.about")}
            onPress={() => router.navigate("/about")}
          />
          <SmallLink icon="log-out" label={t("nav.logOut")} onPress={logout} />
        </View>
      </View>
    </View>
  );
}

/** Below the account, for what isn't a section. */
function SmallLink({
  icon,
  label,
  onPress,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        minHeight: 38,
        borderRadius: RADIUS.control,
        borderWidth: 1,
        borderColor: NIGHT.cell,
        backgroundColor: pressed ? NIGHT.cell : "transparent",
      })}
    >
      <Icon name={icon} size={15} color={NIGHT.quiet} />
      <Text kind="strong" style={{ color: NIGHT.quiet }}>
        {label}
      </Text>
    </Pressable>
  );
}
