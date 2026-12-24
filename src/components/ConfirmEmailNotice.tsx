import { useTranslation } from "react-i18next";
import { useMutation } from "@tanstack/react-query";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { mutations } from "@/lib/api";
import { useCurrentUser } from "@/lib/data";
import { useSession } from "@/lib/session";
import { useTheme } from "@/lib/theme";
import { Button, Icon, Row, Text } from "./ui";

/** On top of every page until the person opens the link of the email. */
export function ConfirmEmailNotice() {
  const { t } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { request } = useSession();
  const user = useCurrentUser().data;
  const send = useMutation({
    mutationFn: () => request(mutations.sendEmailConfirmation),
  });
  if (!user || user.isEmailConfirmed) return null;
  return (
    <View
      accessibilityLiveRegion="polite"
      style={{
        backgroundColor: theme.surface,
        borderColor: theme.late,
        borderBottomWidth: 2,
        paddingHorizontal: 12,
        paddingTop: 8 + insets.top,
        paddingBottom: 8,
      }}
    >
      <Row wrap gap={8}>
        <Icon name="mail" color={theme.late} />
        <Text
          tone={send.error ? "danger" : "ink"}
          style={{ flexShrink: 1, flexGrow: 1, minWidth: 200 }}
        >
          {send.error
            ? send.error.message
            : send.isSuccess
              ? t("notice.sent", { email: user.email })
              : t("notice.confirm", { email: user.email })}
        </Text>
        {!send.isSuccess && (
          <Button
            label={t("notice.sendAgain")}
            busy={send.isPending}
            onPress={() => send.mutate()}
          />
        )}
      </Row>
    </View>
  );
}
