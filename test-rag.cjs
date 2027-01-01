const assert = require("node:assert/strict");
const { search } = require("./app/engine.ts");
const { fuse } = require("./app/semantic.ts");
const a = {
  name: "Guide.pdf",
  pages: [
    "Welcome",
    "Exam registration ends May 17.",
    "Exam registration opens in April.",
  ],
};
const b = { name: "Update.pdf", pages: ["Exam registration ends May 19."] };
const docs = [a, b];
const hits = search("Exam registration May 19", docs);
assert.equal(hits[0].doc, b);
assert.equal(hits.find((h) => h.doc === a).index, 1);
assert.equal(search("Parking fees", docs).length, 0);
assert.equal(search("Compare documents", docs).length, 4);
const semantic = Array.from({ length: 12 }, (_, index) => ({
  doc: a,
  index,
  text: "Passage " + index,
  score: 1,
}));
const ranked = fuse(hits, [...semantic, hits[0]]);
assert.equal(ranked.length, 9);
assert.equal(ranked[0].doc, b);
assert.equal(ranked[1].doc, a);
assert.equal(ranked.filter((h) => h.doc === b).length, 1);
assert.equal(fuse([], semantic)[0].text, "Passage 0");
console.log("Ranking and source coverage passed");
