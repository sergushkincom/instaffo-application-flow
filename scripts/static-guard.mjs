import { existsSync, readFileSync } from "node:fs";

const problems = [];

if (!existsSync("out/index.html")) {
  problems.push("missing out/index.html");
}

for (const path of ["out/functions", "functions", "out/_worker.js", "_worker.js"]) {
  if (existsSync(path)) problems.push(`server file not allowed: ${path}`);
}

const config = readFileSync("next.config.ts", "utf8");
if (!/output:\s*["']export["']/.test(config)) {
  problems.push("next.config.ts must keep output: 'export'");
}

if (problems.length > 0) {
  console.error(problems.join("\n"));
  process.exit(1);
}
