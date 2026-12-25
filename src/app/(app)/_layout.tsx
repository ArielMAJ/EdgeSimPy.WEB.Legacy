import { useTranslation } from "react-i18next";
import {
  Href,
  Redirect,
  Slot,
  router,
  useGlobalSearchParams,
  usePathname,
} from "expo-router";
import { Fragment, useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { PreferencesBar } from "@/components/Preferences";
import { Brand } from "@/components/Brand";
import { NIGHT } from "@/components/auth/LiveCity";
import { ConfirmEmailNotice } from "@/components/ConfirmEmailNotice";
import { CreditsLeft } from "@/components/Credits";
import { Avatar, Button, Icon, IconName, Text } from "@/components/ui";
import { useCurrentUser, usePublicationRequests } from "@/lib/data";
import { preloadPages } from "@/lib/preload";
import { returnTo } from "@/lib/return-to";
import { useSession } from "@/lib/session";
import { RADIUS, useIsWide, useTheme } from "@/lib/theme";
import { useVisits } from "@/lib/way-back";

const SECTIONS: {
  href: Href;
  label:
    "simulations" | "scenarios" | "algorithms" | "guide" | "admin" | "account";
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
    href: "/algorithms",
    label: "algorithms",
    icon: "code",
    matches: (path) => path.startsWith("/algorithms"),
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
  if (token === null) return <LogInFirst />;
  return <Pages wide={wide} />;
}

function Pages({ wide }: { wide: boolean }) {
  useVisits();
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

/** And come back to the same page */
function LogInFirst() {
  const { ended, left } = useSession();
  const path = usePathname();
  const params = useGlobalSearchParams<Record<string, string>>();
  const [address] = useState(() => {
    const inPath = new Set(path.split("/"));
    const rest = Object.entries(params).filter(
      ([, value]) => typeof value === "string" && !inPath.has(value)
    );
    const search = new URLSearchParams(rest).toString();
    return search ? `${path}?${search}` : path;
  });
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    // Who logs out in the page of the account has finished
    if (left && !ended && address === "/account") returnTo.clear();
    else returnTo.save(address, left);
    setSaved(true);
  }, [address, ended, left]);
  return saved ? <Redirect href="/login" /> : null;
}

function Navigation({ wide }: { wide: boolean }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const path = usePathname();
  const { logout } = useSession();
  const user = useCurrentUser().data;
  const waiting = usePublicationRequests(!!user?.isAdmin).data?.length;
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
                {label === "admin" && !!waiting && <Waiting />}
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
              <View
                style={{
                  flexDirection: last ? "row" : "column",
                  borderRadius: RADIUS.control,
                  backgroundColor: last && current ? NIGHT.cell : "transparent",
                }}
              >
                <Pressable
                  accessibilityRole="tab"
                  accessibilityLabel={t(`nav.${label}`)}
                  aria-selected={current}
                  onPress={() => router.navigate(href)}
                  style={({ pressed }) => ({
                    flex: last ? 1 : undefined,
                    flexDirection: "row",
                    alignItems: "center",
                    gap: last ? 10 : 12,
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
                      {label === "admin" && !!waiting && <Waiting />}
                    </>
                  )}
                </Pressable>
                {last && <LogOut label={t("nav.logOut")} onPress={logout} />}
              </View>
            </Fragment>
          );
        })}
      </View>
      <View style={{ gap: 6, marginTop: -14 }}>
        <PreferencesBar night />
        <Pressable
          accessibilityRole="button"
          onPress={() => router.navigate("/about")}
          style={({ pressed }) => ({
            alignSelf: "center",
            justifyContent: "center",
            minHeight: 28,
            paddingHorizontal: 12,
            opacity: pressed ? 0.6 : 1,
          })}
        >
          <Text kind="small" style={{ color: NIGHT.quiet }}>
            {t("auth.aboutThisApp")}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

/** A point over the icon: something needs an answer. */
function Waiting() {
  const theme = useTheme();
  return (
    <View
      style={{
        position: "absolute",
        top: 5,
        right: 10,
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: theme.danger,
      }}
    />
  );
}

/** In the box of the account, but not part of what opens it. */
function LogOut({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({
        alignSelf: "center",
        alignItems: "center",
        justifyContent: "center",
        width: 34,
        height: 34,
        marginRight: 6,
        borderRadius: RADIUS.control - 1,
        borderWidth: 1,
        borderColor: NIGHT.cell,
        backgroundColor: pressed ? NIGHT.cell : "transparent",
      })}
    >
      <Icon name="log-out" size={15} color={NIGHT.quiet} />
    </Pressable>
  );
}
