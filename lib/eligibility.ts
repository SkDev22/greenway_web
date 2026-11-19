/** Labels for the eligibility-check answers stored on an enquiry (keys from components/eligibility). */
export const ANSWER_LABELS: Record<string, string> = {
  goal: "Goal",
  dest: "Destination",
  age: "Age",
  edu: "Highest education",
  eng: "English test",
  work: "Work experience",
  tdest: "Destination",
  vdest: "Destination",
  party: "Travelling with",
  when: "Travel date",
  before: "Travelled before",
  budget: "Budget",
};

/**
 * Stored answers on an enquiry. New enquiries keep them as an ordered list of
 * [question, answer] pairs (Postgres JSON objects don't keep key order); older ones
 * may be a plain object. Always read them through answerEntries().
 */
export type StoredAnswers = [string, string][] | Record<string, string>;

export function answerEntries(answers: StoredAnswers | null | undefined): [string, string][] {
  if (!answers) return [];
  const list = Array.isArray(answers) ? answers : Object.entries(answers);
  return list.filter(([, v]) => Boolean(v)).map(([k, v]) => [ANSWER_LABELS[k] ?? k, v]);
}
