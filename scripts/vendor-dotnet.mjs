// Stage 8B: builds and vendors the C# runtime for Run into ui/vendor/dotnet/.
//
//   DOTNET=/path/to/dotnet node scripts/vendor-dotnet.mjs          # (re)vendor
//   DOTNET=/path/to/dotnet node scripts/vendor-dotnet.mjs --check  # rebuild and compare, change nothing
//
// What it does:
//   1. checks the SDK is exactly the pinned one (tools/csharp-runner/global.json);
//   2. copies tools/csharp-runner to a fixed temporary folder and restores its
//      packages from nuget.org into an empty package folder, in locked mode
//      (packages.lock.json pins Roslyn's content hashes);
//   3. checks every downloaded package against the sha512 pinned below and
//      verifies its NuGet signatures (Microsoft author signature and
//      nuget.org repository signature);
//   4. publishes the runner (the .NET 10 browser runtime, the whole framework
//      and Roslyn) and copies the published files, unchanged, to
//      ui/vendor/dotnet/framework/ (no leading underscore, so static-site
//      builds such as Jekyll don't drop the folder);
//   5. packs the .NET 10 reference assemblies (what learner programs are
//      compiled against) into ui/vendor/dotnet/references.bin;
//   6. copies the licence and notice files and writes manifest.json, whose
//      SHA-256 is recorded in ui/js/run/runtimeManifest.js.
// The application loads nothing from here until C# is first run.

import { readFile, writeFile, mkdir, rm, cp, readdir, stat } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PROJECT = join(ROOT, "tools", "csharp-runner");
const OUT = join(ROOT, "ui", "vendor", "dotnet");
const CHECK = process.argv.includes("--check");
const DOTNET = process.env.DOTNET || "dotnet";
const SDK = JSON.parse(await readFile(join(PROJECT, "global.json"), "utf8")).sdk.version;
const WORK = join(tmpdir(), "iseecode-csharp-vendor");

// sha512 (base64) of each downloaded .nupkg file the build uses. (The
// lock file's contentHash is NuGet's hash of the unsigned content, which is
// checked by NuGet itself during the locked restore.)
const PACKAGES = {
  "microsoft.codeanalysis.csharp/5.9.0": "pjIhVe62OXX1os6tkUW0lJ3eTmveLnq0YojCJoztOjEpE3ho6UFAm8gaHpM/tTLPutoWh6OQyDg52zAUalN2IQ==",
  "microsoft.codeanalysis.common/5.9.0": "zJKrcLzk55lrfCwd/VNpMitaxQqPuip674vavVni5EfVnrsiqupS7xBqltKi37VF9zPd4gZ6LcgUuoBwQp6fRw==",
  "microsoft.codeanalysis.analyzers/5.9.0-1.26328.17": "i6S7Z6J2u5NSiyrjyeCyFB6QiJykwMMbtf8wupHIsVkybOW48Rc7XZO7jDXl8FhyKcW0PkD9k4CCXW6Q2WUW8w==",
  "microsoft.net.sdk.webassembly.pack/10.0.13": "S79YNcN2WdZjFKs0pxUdwMu4EgiWX9SIjXmKPDaGvAoGqQRd/35sY6NN0oeb4+3AI2Q6SFrU/WTbTP9ag0pztg==",
  "microsoft.netcore.app.runtime.mono.browser-wasm/10.0.13": "pKDVCO6lxhLbrejlnXAGRRjUx3RU4QVdoOCDY0ekZsGAILd09HagKk49Nsj4uS2H3GE0KPCovD7H7PpUa1a/FQ==",
  "microsoft.netcore.app.ref/10.0.13": "VE8mNXuWljFOtfjF58uHz+56F2sC7ahlco8H9/Xu6We0+kRsQkVBJi7H9RlmMxx4cASyJfydSeNku7Q97MaV0A==",
};

// Roslyn's own licence text isn't inside its packages (only its notices
// are), so it is taken from the commit the packages name.
const ROSLYN_LICENSE = { url: "https://raw.githubusercontent.com/dotnet/roslyn/35d9211b841e7613c1d2f8f5af6d628ace696c4c/License.txt", sha256: "ae48df11a335dc1a615f4f938b69cba73bcf4485c4f97af49b38efb0f216353b" };

const env = {
  ...process.env,
  DOTNET_CLI_TELEMETRY_OPTOUT: "1",
  DOTNET_NOLOGO: "1",
  DOTNET_SKIP_FIRST_TIME_EXPERIENCE: "1",
  DOTNET_CLI_HOME: join(WORK, "home"),
  NUGET_PACKAGES: join(WORK, "packages"),
};
const dotnet = (args, opts = {}) => execFileSync(DOTNET, args, { env, encoding: "utf8", ...opts });
const sha256 = (b) => createHash("sha256").update(b).digest("hex");
const sha512b64 = (b) => createHash("sha512").update(b).digest("base64");

const version = dotnet(["--version"], { cwd: tmpdir() }).trim();
if (version !== SDK) throw new Error(`the .NET SDK must be ${SDK} (found ${version}); set DOTNET to it`);

await rm(WORK, { recursive: true, force: true });
await mkdir(WORK, { recursive: true });
const src = join(WORK, "src");
await cp(PROJECT, src, { recursive: true, filter: (p) => !/[\\/](bin|obj)([\\/]|$)/.test(p) });
const publish = join(WORK, "publish");
dotnet(["publish", join(src, "ISeeCode.CSharpRunner.csproj"), "-c", "Release", "-o", publish, "-p:RestoreLockedMode=true", "-nologo", "-v", "q"], { cwd: src, stdio: ["ignore", "inherit", "inherit"] });

// Packages: exactly the expected set, each matching its pinned hash where one
// is pinned, and each signed by Microsoft and nuget.org.
const packages = {};
for (const id of await readdir(env.NUGET_PACKAGES)) {
  for (const v of await readdir(join(env.NUGET_PACKAGES, id))) {
    const key = `${id}/${v}`;
    if (!(key in PACKAGES)) throw new Error(`unexpected package ${key}`);
    const nupkg = join(env.NUGET_PACKAGES, id, v, `${id}.${v}.nupkg`);
    const actual = sha512b64(await readFile(nupkg));
    if (PACKAGES[key] !== actual) throw new Error(`${key}: sha512 ${actual} doesn't match the pinned value`);
    // A failed verification exits non-zero, which throws here.
    const verify = execFileSync(DOTNET, ["nuget", "verify", "--all", nupkg], { env, encoding: "utf8" });
    if (!/Signature type: Author/.test(verify) || !/Signature type: Repository/.test(verify)) throw new Error(`${key}: missing author or repository signature`);
    if (!/CN=Microsoft Corporation, O=Microsoft Corporation/.test(verify)) throw new Error(`${key}: not author-signed by Microsoft`);
    packages[key] = { sha512: actual, nupkg };
  }
}
for (const key of Object.keys(PACKAGES)) if (!packages[key]) throw new Error(`package ${key} was not restored`);

// Framework files, unchanged.
const frameworkDir = join(publish, "wwwroot", "_framework");
const names = (await readdir(frameworkDir)).filter((n) => !/\.(br|gz)$/.test(n)).sort();
const framework = [];
for (const name of names) {
  const bytes = await readFile(join(frameworkDir, name));
  framework.push({ name, bytes: bytes.length, sha256: sha256(bytes), data: bytes });
}
const nativeName = names.find((n) => /^dotnet\.native\.[a-z0-9]+\.wasm$/.test(n));
const nativeJs = names.find((n) => /^dotnet\.native\.[a-z0-9]+\.js$/.test(n));
const runtimeJs = names.find((n) => /^dotnet\.runtime\.[a-z0-9]+\.js$/.test(n));
if (!nativeName || !nativeJs || !runtimeJs || !names.includes("dotnet.js")) throw new Error("the published runtime is missing its loader or binary");

// Reference assemblies, packed into one file (index in the manifest).
const refPack = join(env.NUGET_PACKAGES, "microsoft.netcore.app.ref", "10.0.13");
const refDir = join(refPack, "ref", "net10.0");
const refNames = (await readdir(refDir)).filter((n) => n.endsWith(".dll")).sort();
const refEntries = [];
const refParts = [];
let offset = 0;
for (const name of refNames) {
  const bytes = await readFile(join(refDir, name));
  refEntries.push({ name, offset, bytes: bytes.length });
  refParts.push(bytes);
  offset += bytes.length;
}
const references = Buffer.concat(refParts);

// Licences and notices, unchanged, from the packages (and Roslyn's licence
// from its repository at the packages' commit).
const roslynLicense = Buffer.from(await (await fetch(ROSLYN_LICENSE.url)).arrayBuffer());
if (sha256(roslynLicense) !== ROSLYN_LICENSE.sha256) throw new Error("Roslyn's License.txt doesn't match its pinned hash");
const runtimePack = join(env.NUGET_PACKAGES, "microsoft.netcore.app.runtime.mono.browser-wasm", "10.0.13");
const wasmPack = join(env.NUGET_PACKAGES, "microsoft.net.sdk.webassembly.pack", "10.0.13");
const roslynPack = join(env.NUGET_PACKAGES, "microsoft.codeanalysis.csharp", "5.9.0");
const roslynCommonPack = join(env.NUGET_PACKAGES, "microsoft.codeanalysis.common", "5.9.0");
const licenses = {
  "dotnet-runtime-LICENSE.TXT": await readFile(join(runtimePack, "LICENSE.TXT")),
  "dotnet-runtime-THIRD-PARTY-NOTICES.TXT": await readFile(join(runtimePack, "THIRD-PARTY-NOTICES.TXT")),
  "dotnet-webassembly-pack-THIRD-PARTY-NOTICES.TXT": await readFile(join(wasmPack, "THIRD-PARTY-NOTICES.TXT")),
  "dotnet-reference-pack-LICENSE.TXT": await readFile(join(refPack, "LICENSE.TXT")),
  "dotnet-reference-pack-THIRD-PARTY-NOTICES.TXT": await readFile(join(refPack, "THIRD-PARTY-NOTICES.TXT")),
  "roslyn-License.txt": roslynLicense,
  "roslyn-csharp-ThirdPartyNotices.rtf": await readFile(join(roslynPack, "ThirdPartyNotices.rtf")),
  "roslyn-common-ThirdPartyNotices.rtf": await readFile(join(roslynCommonPack, "ThirdPartyNotices.rtf")),
};

const manifest = {
  runtime: ".NET 10.0.13 (Mono, browser-wasm)",
  compiler: "Roslyn 5.9.0 (Microsoft.CodeAnalysis.CSharp)",
  language: "C# 14",
  sdk: SDK,
  mainAssembly: "ISeeCode.CSharpRunner",
  nativeName,
  scripts: { loader: "dotnet.js", native: nativeJs, runtime: runtimeJs },
  framework: framework.map(({ name, bytes, sha256: h }) => ({ name, path: `ui/vendor/dotnet/framework/${name}`, bytes, sha256: h })),
  references: { path: "ui/vendor/dotnet/references.bin", bytes: references.length, sha256: sha256(references), entries: refEntries },
  packages: Object.fromEntries(Object.entries(packages).map(([k, v]) => [k, v.sha512])),
};
manifest.totalBytes = manifest.framework.reduce((s, f) => s + f.bytes, 0) + references.length;
const manifestText = JSON.stringify(manifest, null, 1) + "\n";

if (CHECK) {
  const problems = [];
  for (const f of framework) {
    const file = join(OUT, "framework", f.name);
    if (!existsSync(file)) problems.push(`missing ${f.name}`);
    else if (sha256(await readFile(file)) !== f.sha256) problems.push(`differs: ${f.name}`);
  }
  const committed = existsSync(join(OUT, "framework")) ? await readdir(join(OUT, "framework")) : [];
  for (const n of committed) if (!names.includes(n)) problems.push(`extra file: ${n}`);
  if (!existsSync(join(OUT, "references.bin")) || sha256(await readFile(join(OUT, "references.bin"))) !== manifest.references.sha256) problems.push("differs: references.bin");
  if (!existsSync(join(OUT, "manifest.json")) || (await readFile(join(OUT, "manifest.json"), "utf8")) !== manifestText) problems.push("differs: manifest.json");
  for (const [n, b] of Object.entries(licenses)) if (!existsSync(join(OUT, "licenses", n)) || sha256(await readFile(join(OUT, "licenses", n))) !== sha256(b)) problems.push(`differs: licenses/${n}`);
  console.log(JSON.stringify({ reproduced: problems.length === 0, problems, manifestSha256: sha256(manifestText), totalBytes: manifest.totalBytes }, null, 2));
  process.exit(problems.length ? 1 : 0);
}

await rm(join(OUT, "framework"), { recursive: true, force: true });
await rm(join(OUT, "licenses"), { recursive: true, force: true });
await mkdir(join(OUT, "framework"), { recursive: true });
await mkdir(join(OUT, "licenses"), { recursive: true });
for (const f of framework) await writeFile(join(OUT, "framework", f.name), f.data);
await writeFile(join(OUT, "references.bin"), references);
for (const [n, b] of Object.entries(licenses)) await writeFile(join(OUT, "licenses", n), b);
await writeFile(join(OUT, "manifest.json"), manifestText);
// Anchor the manifest in the application's code.
const manifestModule = join(ROOT, "ui", "js", "run", "runtimeManifest.js");
const before = await readFile(manifestModule, "utf8");
const after = before
  .replace(/(manifest: \{ path: "ui\/vendor\/dotnet\/manifest\.json", sha256: ")[0-9a-f]{64}(", bytes: )\d+( \})/, `$1${sha256(manifestText)}$2${Buffer.byteLength(manifestText)}$3`)
  .replace(/(downloadBytes: )\d+( \+ )\d+(,\n  \/\/ The memory limits declared by the vendored)/, `$1${manifest.totalBytes}$2${Buffer.byteLength(manifestText)}$3`);
if (after === before && !before.includes(sha256(manifestText))) throw new Error("couldn't update ui/js/run/runtimeManifest.js");
await writeFile(manifestModule, after);
const sizes = await Promise.all([join(OUT, "references.bin")].map((p) => stat(p)));
console.log(JSON.stringify({
  manifestSha256: sha256(manifestText),
  manifestBytes: Buffer.byteLength(manifestText),
  totalBytes: manifest.totalBytes,
  frameworkFiles: framework.length,
  referenceAssemblies: refEntries.length,
  referencesBytes: sizes[0].size,
  roslynLicenseSha256: sha256(roslynLicense),
  packages: manifest.packages,
}, null, 2));
