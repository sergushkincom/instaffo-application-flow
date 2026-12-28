import { spawn, type ChildProcess } from "node:child_process";
import { existsSync } from "node:fs";
import { createConnection } from "node:net";
import { describe, expect, it } from "vitest";

const chrome = process.env.CHROME_PATH ?? "/usr/bin/google-chrome";
const port = 3107;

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

describe("blocked review primary", () => {
  it("opens the salary step and focuses the field", async () => {
    const server = await startServer();
    if (!server && !(await portOpen(port))) {
      expect(existsSync(chrome), "chrome is required to check the salary button").toBe(true);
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
      await page.setViewport({ width: 1280, height: 900, deviceScaleFactor: 1 });
      await page.evaluateOnNewDocument(() => {
        localStorage.setItem("instaffo-lang", "en");
        localStorage.setItem(
          "instaffo-draft",
          JSON.stringify({
            "job-long": {
              answers: { salary_expectation: 95000, notice_period: "3_months", german_level: "B1" },
              phase: { type: "review" },
            },
            "job-bad": {
              answers: { salary_expectation: 90000 },
              phase: { type: "review" },
            },
          }),
        );
      });
      await page.goto(`http://127.0.0.1:${port}`, { waitUntil: "networkidle0" });
      for (const jobId of ["job-long", "job-bad"]) {
        await page.select("#job", jobId);
        await page.waitForSelector("[data-action='change-salary']");
        const scroller = await page.$(".device-scroll .main");
        if (scroller) await scroller.evaluate((node) => ((node as HTMLElement).scrollTop = 240));
        await page.click("[data-action='change-salary']");
        await page.waitForFunction(() => document.activeElement?.id === "salary_expectation");
        const result = await page.evaluate(() => {
          const field = document.getElementById("salary_expectation");
          const scroller = document.querySelector(".device-scroll .main");
          if (!(field instanceof HTMLElement) || !(scroller instanceof HTMLElement)) {
            return { focused: false, inView: false };
          }
          const fieldBox = field.getBoundingClientRect();
          const view = scroller.getBoundingClientRect();
          return {
            focused: document.activeElement === field,
            inView: fieldBox.top >= view.top - 1 && fieldBox.bottom <= view.bottom + 1,
          };
        });
        expect(result.focused, jobId).toBe(true);
        expect(result.inView, jobId).toBe(true);
        const back = await page.$("button.btn-ghost");
        if (scroller && back) {
          await scroller.evaluate((node) => ((node as HTMLElement).scrollTop = 180));
          await back.click();
          await page.waitForFunction(() => document.activeElement?.id === "step-heading");
          const top = await scroller.evaluate((node) => (node as HTMLElement).scrollTop);
          expect(top, `${jobId} back`).toBe(0);
        }
      }
    } finally {
      await browser.close();
      server?.kill();
    }
  }, 40000);
});
