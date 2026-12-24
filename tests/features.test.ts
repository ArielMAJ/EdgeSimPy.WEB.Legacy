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
  [{ isOn: false }, "Off for everyone"],
  [{}, "On for everyone"],
  [{ excludedPeople: ["c@b.co"] }, "On for everyone, except 1 person"],
  [{ rollout: "percentage" }, "On for 20% of the people and 2 chosen people"],
  [{ rollout: "percentage", people: [] }, "On for 20% of the people"],
  [{ rollout: "users", people: ["a@b.co"] }, "On for 1 chosen person"],
  [{ rollout: "users", people: [] }, "On, but nobody was chosen yet"],
])("says who has a feature with %j", (rules, text) => {
  expect(whoHas({ ...RULES, ...rules })).toBe(text);
});
