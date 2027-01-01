const assert = require("node:assert/strict");
const { extract, search } = require("./app/engine.ts");
const { passages } = require("./app/semantic.ts");
const { questions } = require("./app/questions.ts");
const read = (content) => extract(new File([content], "Notes.TXT"));
(async () => {
  const doc = await read("\uFEFFCampus\r\n\r\nAmber Box — मंगलवार\r\n");
  assert.equal(doc.pages.length, 3);
  assert.equal(search("Amber", [doc])[0].index, 2);
  assert.equal(
    search("What's on line 3?", [doc])[0].text,
    "Amber Box — मंगलवार",
  );
  assert.equal(search("line 2", [doc]).length, 0);
  assert.equal(search("line 123", [doc]).length, 0);
  assert.equal(passages([doc])[1].index, 2);
  assert.equal(questions("Read line 3. Explain it.").length, 1);
  for (const data of [
    "\n  ",
    "a\0b",
    new Uint8Array([255, 254]),
    "A".repeat(1000001),
    "a\n".repeat(10001),
  ])
    await assert.rejects(read(data));
  URL.revokeObjectURL(doc.url);
  console.log("Text checks passed");
})();
