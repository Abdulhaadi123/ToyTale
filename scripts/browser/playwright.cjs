// Finds Playwright: the project's own install first, then the one that ships with the Claude Code cloud container.
// To use these scripts elsewhere:  npm i -D playwright && npx playwright install chromium
const candidates = ["playwright", "/opt/node-tools/node_modules/playwright"];
for (const name of candidates) {
  try {
    module.exports = require(name);
    return;
  } catch {
    /* try the next one */
  }
}
throw new Error("Playwright is not installed. Run:  npm i -D playwright && npx playwright install chromium");
