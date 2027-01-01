const assert = require("node:assert/strict");
const { questions } = require("./app/questions.ts");
const parts = [
  "2. Where are unwanted emails stored?",
  "3. How long are unwanted emails kept before deletion?",
  "4. Summarize this PDF.",
];
for (const separator of [" ", "\n", "\n\n"])
  assert.deepEqual(questions(parts.join(separator)), parts);
assert.deepEqual(questions("What is spam? Why filter it?"), [
  "What is spam?",
  "Why filter it?",
]);
assert.deepEqual(questions("Explain the fee of 12.50 rupees."), [
  "Explain the fee of 12.50 rupees.",
]);
assert.deepEqual(questions("Read page 2. Explain the results."), [
  "Read page 2. Explain the results.",
]);
