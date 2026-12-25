import { useTranslation } from "react-i18next";
import { useState } from "react";
import { ProviderIcon } from "@/components/auth/ProviderMark";
import { Button } from "@/components/ui";
import { goToArta, type ArtaLogin } from "@/lib/arta";
import { NAMES, type Provider } from "@/lib/providers";
import { toast } from "@/lib/toasts";

/** Goes to Google, Apple or ARTA, to log in or to connect the account of who is here. */
export function useGoTo(
  provider: Provider,
  login: ArtaLogin,
  connecting: string | null
) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const go = async () => {
    setBusy(true);
    try {
      await goToArta(provider, login, connecting);
    } catch {
      toast.show(t("arta.cantOpen", { who: NAMES[provider] }));
      setBusy(false);
    }
    // Coming back with the button of the browser shows this same page
    setTimeout(() => setBusy(false), 8000);
  };
  return { go, busy };
}

export function ProviderButton({
  provider,
  login,
  label,
  roomy,
}: {
  provider: Provider;
  login: ArtaLogin;
  label: string;
  roomy?: boolean;
}) {
  const { go, busy } = useGoTo(provider, login, null);
  return (
    <Button
      mark={<ProviderIcon provider={provider} />}
      roomy={roomy}
      label={label}
      busy={busy}
      onPress={go}
    />
  );
}
