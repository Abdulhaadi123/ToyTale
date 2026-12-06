// Where the axe-core accessibility engine's browser bundle is. To use it:  npm i -D axe-core
const path = require("path");
const candidates = ["axe-core/axe.min.js", path.join(__dirname, "axe/node_modules/axe-core/axe.min.js")];
let found = null;
for (const c of candidates) {
  try {
    found = require.resolve(c);
    break;
  } catch {
    /* try the next one */
  }
}
if (!found) throw new Error("axe-core is not installed. Run:  npm i -D axe-core");
module.exports = found;
