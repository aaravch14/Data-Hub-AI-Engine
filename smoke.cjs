const { chromium } = require("playwright-core");
(async () => {
  const b = await chromium.launch({
    executablePath: "/usr/bin/chromium",
    args: ["--no-sandbox"],
  });
  try {
    const p = await b.newPage({ viewport: { width: 1366, height: 880 } });
    p.on("pageerror", (e) => console.log(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") console.log(m.text().slice(0, 200));
    });
    await p.goto("http://localhost:3100", { waitUntil: "networkidle" });
    await p.screenshot({ path: "/tmp/home.jpg" });
    await p.setViewportSize({ width: 390, height: 844 });
    await p.screenshot({ path: "/tmp/mobile.jpg" });
    await p.setInputFiles("input", ["public/0.pdf", "public/1.pdf"]);
    await p.getByLabel("Select 1.pdf").waitFor();
    console.log((await p.locator("body").innerText()).slice(-500));
    await p.fill("textarea", "How do neural networks learn?");
    await p.press("textarea", "Enter");
    console.log(await p.locator(".cite").allTextContents());
    await p.locator(".cite").first().click({ timeout: 3000 });
    await p.waitForSelector('canvas[width="1000"]', { timeout: 4000 });
    console.log("viewer passed");
    await p.keyboard.press("Escape");
    await p.getByText("2 sources").click();
    await p.getByLabel("Select 1.pdf").click();
    await p.fill("textarea", "neural networks");
    await p.press("textarea", "Enter");
    const second = p.locator(".thread section").nth(1);
    await second.locator("small").waitFor({ timeout: 5000 });
    if (await second.locator(".cite").count()) throw Error("Selection failed");
    console.log("Selection passed");
  } finally {
    await b.close();
  }
})();
