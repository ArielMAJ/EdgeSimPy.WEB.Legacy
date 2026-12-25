import { type ReactNode, useDeferredValue, useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import type { Scope, Shared } from "@/lib/api";
import { type Listed, useCurrentUser } from "@/lib/data";
import { useIsWide } from "@/lib/theme";
import { Choice, Empty, Field, Icon, Row, Text } from "./ui";

type Whose = Exclude<Scope, "available">;

/** Whose things a page lists, and what is searched in them. */
export function useHub() {
  const [scope, setScope] = useState<Whose>("mine");
  const [text, setText] = useState("");
  const search = useDeferredValue(text.trim());
  return { scope, setScope, text, setText, listed: { scope, search } };
}

/** Someone who has nothing, and is not looking for something of others. */
export const isNew = ({ listed }: ReturnType<typeof useHub>) =>
  listed.scope === "mine" && !listed.search;

export function HubBar({ hub }: { hub: ReturnType<typeof useHub> }) {
  const { t } = useTranslation();
  const wide = useIsWide();
  const isAdmin = useCurrentUser().data?.isAdmin;
  const scopes: Whose[] = ["mine", "shared", "public"];
  if (isAdmin) scopes.push("everyone");
  return (
    <View style={{ flexDirection: wide ? "row" : "column", gap: 10 }}>
      <View style={{ flex: wide ? 1.4 : undefined }}>
        <Choice
          name={t("hub.whose")}
          options={scopes.map((value) => ({
            value,
            label: t(`hub.scopes.${value}`),
          }))}
          value={hub.scope}
          onChange={hub.setScope}
        />
      </View>
      <View style={{ flex: wide ? 1 : undefined }}>
        <Field
          name={t("hub.search")}
          placeholder={t("hub.search")}
          autoCapitalize="none"
          autoCorrect={false}
          value={hub.text}
          onChangeText={hub.setText}
        />
      </View>
    </View>
  );
}

/** When a list has nothing, says why. */
export function NothingHere({
  listed: { scope, search },
  children,
}: {
  listed: Listed;
  children?: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <Empty
      message={
        search
          ? t("hub.nothingFound", { search })
          : t(`hub.empty.${scope as Whose}`)
      }
    >
      {!search && children}
    </Empty>
  );
}

/** Who made it, and whether everyone can see it. Nothing for what is only mine. */
export function Whose({ of }: { of: Shared & { isExample?: boolean } }) {
  const { t } = useTranslation();
  if (of.isExample) {
    const isHidden = of.visibility === "private";
    return (
      <Row gap={5}>
        <Icon name={isHidden ? "eye-off" : "package"} size={12} />
        <Text kind="small" tone="muted" numberOfLines={1}>
          {t(isHidden ? "hub.standardHidden" : "hub.standard")}
        </Text>
      </Row>
    );
  }
  if (of.mine && of.visibility === "private") return null;
  return (
    <Row gap={5}>
      <Icon name={of.visibility === "public" ? "globe" : "users"} size={12} />
      <Text kind="small" tone="muted" numberOfLines={1}>
        {of.mine
          ? t("hub.public")
          : t("hub.by", {
              name: of.ownerName || of.ownerEmail || t("hub.someone"),
            })}
      </Text>
    </Row>
  );
}
