const { execFileSync } = require("child_process");
const path = require("path");

// Widevine signing has to come after electron-builder writes the icon and version
// into the exe. Doing it in afterPack leaves an invalid signature.
exports.default = async function afterSign(context) {
  if (process.platform === "linux") return;

  const dir = context.appOutDir;
  const moduleArgs = ["-m", "castlabs_evs.vmp", "sign-pkg", dir];
  const attempts = [
    ["python", moduleArgs],
    ["python3", moduleArgs],
    ["py", ["-3", ...moduleArgs]],
  ];

  for (const [cmd, args] of attempts) {
    try {
      execFileSync(cmd, args, { stdio: "inherit" });
      return;
    } catch {
      // try the next interpreter
    }
  }

  console.warn(
    `Widevine VMP signing failed for ${path.basename(dir)}. Sign it with: python -m castlabs_evs.vmp sign-pkg "${dir}"`,
  );
};
