import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Linking, View } from "react-native";
import type { Paper } from "@/lib/api";
import { Button, Row, Text } from "./ui";

const LONG = 220;

/** Title, authors and what it is about. Only links that open a page are used. */
export function PaperDetails({ paper }: { paper: Paper }) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const { title, authors, abstract, url } = paper;
  const isLong = abstract.length > LONG;
  const canOpen = /^https?:\/\//.test(url);
  return (
    <View style={{ gap: 6 }}>
      <View style={{ gap: 2 }}>
        <Text kind="strong">{title}</Text>
        {!!authors && <Text tone="muted">{authors}</Text>}
      </View>
      {!!abstract && (
        <Text numberOfLines={isLong && !isOpen ? 3 : undefined}>
          {abstract}
        </Text>
      )}
      {(canOpen || isLong) && (
        <Row wrap>
          {canOpen && (
            <Button
              icon="external-link"
              label={t("paper.open")}
              onPress={() => Linking.openURL(url)}
            />
          )}
          {isLong && (
            <Button
              label={t(isOpen ? "paper.less" : "paper.more")}
              onPress={() => setIsOpen(!isOpen)}
            />
          )}
        </Row>
      )}
    </View>
  );
}
