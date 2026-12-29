/** Turns the SVG files from make-art.py into the WebP files the game loads. See README.md. */
import fs from "node:fs";
import { chromium } from "playwright-core";

const [, , from = "svg", to = "..", executablePath] = process.argv;
const sizes = JSON.parse(fs.readFileSync(`${from}/sizes.json`, "utf8"));
const browser = await chromium.launch(executablePath ? { executablePath } : { channel: "chrome" });
for (const look of "abc") {
  for (const [name, [width, height, scale]] of Object.entries(sizes)) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale });
    const svg = fs.readFileSync(`${from}/${name}-${look}.svg`, "utf8");
    await page.setContent(`<style>*{margin:0}svg{display:block}</style>${svg}`);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(150);
    const png = (await page.screenshot({ omitBackground: true })).toString("base64");
    // Chrome makes the WebP: small files that look the same.
    const webp = await page.evaluate(async (data) => {
      const image = new Image();
      image.src = `data:image/png;base64,${data}`;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = image.width;
      canvas.height = image.height;
      canvas.getContext("2d").drawImage(image, 0, 0);
      return canvas.toDataURL("image/webp", 0.86).split(",")[1];
    }, png);
    fs.writeFileSync(`${to}/${name}-${look}.webp`, Buffer.from(webp, "base64"));
    await page.close();
  }
}
await browser.close();
