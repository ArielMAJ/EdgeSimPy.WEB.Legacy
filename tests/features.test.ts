import type { FeatureRules } from "../src/lib/api";
import { whoHas } from "../src/lib/features";

const RULES: FeatureRules = {
  isOn: true,
  rollout: "everyone",
  percentage: 20,
  people: ["a@b.co", "b@b.co"],
  excludedPeople: [],
};

test.each<[Partial<FeatureRules>, string]>([
  [{ isOn: false }, "Disabled for everyone"],
  [{}, "Enabled for everyone"],
  [{ excludedPeople: ["c@b.co"] }, "Enabled for everyone, except 1 user"],
  [{ rollout: "percentage" }, "Enabled for 20% of users and 2 selected users"],
  [{ rollout: "percentage", people: [] }, "Enabled for 20% of users"],
  [{ rollout: "users", people: ["a@b.co"] }, "Enabled for 1 selected user"],
  [{ rollout: "users", people: [] }, "Enabled, no users selected"],
])("says who has a feature with %j", (rules, text) => {
  expect(whoHas({ ...RULES, ...rules })).toBe(text);
});
