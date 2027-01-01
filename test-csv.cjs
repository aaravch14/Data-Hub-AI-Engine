const assert = require("node:assert/strict");
const { extract, search } = require("./app/engine.ts");
const { passages } = require("./app/semantic.ts");
const read = (text) => extract(new File([text], "data.csv"));
(async () => {
  const doc = await read(
    '\uFEFFTeam,Note,Days\r\nArt,"Red, blue",7\r\nBooks,"Line one\nLine two",17\r\n',
  );
  assert.equal(doc.pages.length, 2);
  assert.equal(doc.csv.rows[0][1], "Red, blue");
  assert.equal(search("What is in row 3?", [doc])[0].index, 1);
  assert.equal(search("Days for Books", [doc])[0].index, 1);
  assert.equal(passages([doc]).length, 2);
  assert.equal(search("row 5", [doc]).length, 0);
  for (const input of [
    "A,A\n1,2",
    "A,B\n1",
    "A,B",
    "A,B\n1,2,3",
    "A,B\n" + "1,2\n".repeat(2001),
  ])
    await assert.rejects(read(input));
  URL.revokeObjectURL(doc.url);
  console.log("CSV checks passed");
})();
