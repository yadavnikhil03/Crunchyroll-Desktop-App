const { app, shell } = require("electron");
const fs = require("fs");
const path = require("path");

// Windows remembers a pinned app's icon by file path, so after an update it
// keeps showing the old one. Pointing the pin at a file with a new name fixes
// that. If the icon changes again, give the file a new name here and in
// package.json (build.extraResources).
const ICON_FILE = "icon-eyecatch.ico";

const PINS = path.join(
  "Microsoft",
  "Internet Explorer",
  "Quick Launch",
  "User Pinned",
  "TaskBar",
);

const isSamePath = (a, b) => a.toLowerCase() === b.toLowerCase();

// Only touches pins that open this app.
function refreshPins({
  dir = path.join(app.getPath("appData"), PINS),
  exe = process.execPath,
  icon = path.join(process.resourcesPath, ICON_FILE),
} = {}) {
  if (process.platform !== "win32" || !fs.existsSync(icon)) return;
  let files = [];
  try {
    files = fs.readdirSync(dir).filter((name) => /\.lnk$/i.test(name));
  } catch {
    return; // nothing has ever been pinned
  }
  for (const name of files) {
    const file = path.join(dir, name);
    try {
      const link = shell.readShortcutLink(file);
      if (!isSamePath(link.target, exe) || isSamePath(link.icon || "", icon)) {
        continue;
      }
      shell.writeShortcutLink(file, "update", {
        target: link.target,
        icon,
        iconIndex: 0,
      });
    } catch {
      // Not a normal shortcut, such as a Store app's pin.
    }
  }
}

module.exports = { refreshPins };
