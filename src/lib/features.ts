import i18n from "@/i18n";
import type { FeatureRules } from "./api";

export const rulesOf = ({
  isOn,
  rollout,
  percentage,
  people,
  excludedPeople,
}: FeatureRules): FeatureRules => ({
  isOn,
  rollout,
  percentage,
  people,
  excludedPeople,
});

/** Who has a feature, in a few words. */
export function whoHas(rules: FeatureRules): string {
  if (!rules.isOn) return i18n.t("features.off");
  const who = whoIsIn(rules);
  const count = rules.excludedPeople.length;
  return count ? i18n.t("features.except", { who, count }) : who;
}

function whoIsIn({ rollout, percentage, people }: FeatureRules): string {
  if (rollout === "everyone") return i18n.t("features.onEveryone");
  const groups = [
    rollout === "percentage" &&
      i18n.t("features.shareOf", { share: percentage }),
    people.length > 0 &&
      i18n.t("features.chosenCount", { count: people.length }),
  ].filter((group) => group !== false);
  if (!groups.length) return i18n.t("features.onNobody");
  const [one, other] = groups;
  return i18n.t("features.onSome", {
    groups: other ? i18n.t("features.both", { one, other }) : one,
  });
}
