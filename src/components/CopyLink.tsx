import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Platform, Share } from "react-native";
import type { Shareable } from "@/lib/api";
import { linkTo } from "@/lib/links";
import { Button } from "./ui";

/** The address only opens for who can see it, so it can be sent to anyone. */
export function CopyLink({
  kind,
  id,
  iconOnly,
}: {
  kind: Shareable;
  id: string;
  iconOnly?: boolean;
}) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2500);
    return () => clearTimeout(timer);
  }, [copied]);
  const link = linkTo(kind, id);
  const copy = async () => {
    try {
      if (Platform.OS === "web") {
        await navigator.clipboard.writeText(link);
        setCopied(true);
      } else await Share.share({ message: link });
    } catch {
      // Without permission, it is still in the address of the page
    }
  };
  return (
    <Button
      iconOnly={iconOnly}
      icon={copied ? "check" : "link"}
      label={t(copied ? "share.copied" : "share.copyLink")}
      onPress={copy}
    />
  );
}
