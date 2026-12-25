import { useTranslation } from "react-i18next";
import { useState } from "react";
import { Button } from "@/components/ui";
import { goToArta, type ArtaLogin } from "@/lib/arta";
import { toast } from "@/lib/toasts";

/** Goes to the page of ARTA, to log in or to connect the account of who is here. */
export function useGoToArta(arta: ArtaLogin, connecting: string | null) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const go = async () => {
    setBusy(true);
    try {
      await goToArta(arta, connecting);
    } catch {
      toast.show(t("arta.cantOpen"));
      setBusy(false);
    }
    // Coming back with the button of the browser shows this same page
    setTimeout(() => setBusy(false), 8000);
  };
  return { go, busy };
}

export function ArtaButton({
  arta,
  label,
  roomy,
}: {
  arta: ArtaLogin;
  label: string;
  roomy?: boolean;
}) {
  const { go, busy } = useGoToArta(arta, null);
  return (
    <Button
      icon="log-in"
      roomy={roomy}
      label={label}
      busy={busy}
      onPress={go}
    />
  );
}
