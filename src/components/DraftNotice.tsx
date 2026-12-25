import { useTranslation } from "react-i18next";
import { Reveal } from "./motion";
import { Button, Row, Text } from "./ui";

/** Says that what is open wasn't saved the last time. */
export function DraftNotice({
  open,
  gap = 14,
  onDiscard,
}: {
  open: boolean;
  /** Of the page around it */
  gap?: number;
  onDiscard: () => void;
}) {
  const { t } = useTranslation();
  return (
    <Reveal open={open} gap={gap}>
      <Row wrap>
        <Text tone="muted" style={{ flexShrink: 1 }}>
          {t("draft.text")}
        </Text>
        <Button label={t("draft.discard")} onPress={onDiscard} />
      </Row>
    </Reveal>
  );
}
