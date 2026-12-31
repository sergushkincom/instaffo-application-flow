import { spawn, type ChildProcess } from "node:child_process";
import { existsSync } from "node:fs";
import { createConnection } from "node:net";
import { describe, expect, it } from "vitest";

const chrome = process.env.CHROME_PATH ?? "/usr/bin/google-chrome";
const port = 3099;

function portOpen(target: number): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = createConnection({ port: target, host: "127.0.0.1" });
    socket.once("connect", () => {
      socket.end();
      resolve(true);
    });
    socket.once("error", () => resolve(false));
  });
}

async function startServer(): Promise<ChildProcess | null> {
  if (!existsSync("out/index.html") || !existsSync(chrome)) return null;
  if (await portOpen(port)) return null;
  const child = spawn(process.execPath, ["scripts/serve-static.mjs", String(port)], {
    stdio: "ignore",
    detached: false,
  });
  for (let i = 0; i < 40; i++) {
    if (await portOpen(port)) return child;
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  child.kill();
  return null;
}

describe("job select chevron", () => {
  it("sits within 1px of the field center in English and German", async () => {
    const server = await startServer();
    if (!server && !(await portOpen(port))) {
      expect(existsSync(chrome), "chrome is required to check the chevron").toBe(true);
      return;
    }
    const puppeteer = await import("puppeteer-core");
    const browser = await puppeteer.launch({
      executablePath: chrome,
      headless: true,
      args: ["--no-sandbox", "--disable-dev-shm-usage"],
    });
    try {
      const page = await browser.newPage();
      await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
      await page.goto(`http://127.0.0.1:${port}`, { waitUntil: "networkidle0" });
      for (const label of ["English", "Deutsch"]) {
        await page.evaluate((name) => {
          document.querySelector<HTMLButtonElement>(`button[aria-label="${name}"]`)?.click();
        }, label);
        await page.waitForFunction(
          (name) => document.documentElement.lang === (name === "English" ? "en" : "de"),
          {},
          label,
        );
        const deltas = await page.evaluate(() => {
          return [...document.querySelectorAll("select")].map((field) => {
            const icon = field.parentElement?.querySelector(".job-chevron");
            if (!icon) return { id: field.id, delta: 99 };
            const fieldBox = field.getBoundingClientRect();
            const iconBox = icon.getBoundingClientRect();
            const fieldCenter = fieldBox.top + fieldBox.height / 2;
            const iconCenter = iconBox.top + iconBox.height / 2;
            return { id: field.id, delta: Math.abs(iconCenter - fieldCenter) };
          });
        });
        expect(deltas.length).toBeGreaterThan(0);
        for (const row of deltas) {
          expect(row.delta, `${label} ${row.id}`).toBeLessThanOrEqual(1);
        }
      }
    } finally {
      await browser.close();
      server?.kill();
    }
  }, 40000);
});
