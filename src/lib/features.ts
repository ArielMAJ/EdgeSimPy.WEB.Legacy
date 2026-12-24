import type { FeatureRules } from "./api";
import { counted } from "./format";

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
  if (!rules.isOn) return "Off for everyone";
  const chosen = rules.people.length;
  const without = rules.excludedPeople.length
    ? `, except ${counted(rules.excludedPeople.length, "person", "people")}`
    : "";
  if (rules.rollout === "everyone") return `On for everyone${without}`;
  const groups = [
    rules.rollout === "percentage" && `${rules.percentage}% of the people`,
    chosen > 0 && counted(chosen, "chosen person", "chosen people"),
  ].filter(Boolean);
  if (!groups.length) return "On, but nobody was chosen yet";
  return `On for ${groups.join(" and ")}${without}`;
}
