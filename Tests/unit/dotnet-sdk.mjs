// Finds a .NET 10 SDK for the native C# checks: DOTNET, or dotnet on the
// PATH. Returns null without one (the checks are then reported as skips).

import { spawnSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";

export function findDotnet() {
  const exe = process.env.DOTNET || "dotnet";
  const sdks = spawnSync(exe, ["--list-sdks"], { encoding: "utf8" });
  if (sdks.status !== 0) return null;
  const line = sdks.stdout.trim().split("\n").filter((l) => l.startsWith("10.")).pop();
  if (!line) return null;
  const [, version, base] = /^(\S+) \[(.+)\]$/.exec(line);
  const root = join(base, "..");
  const csc = join(base, version, "Roslyn", "bincore", "csc.dll");
  const refPacks = join(root, "packs", "Microsoft.NETCore.App.Ref");
  const runtimes = spawnSync(exe, ["--list-runtimes"], { encoding: "utf8" }).stdout.split("\n").map((l) => /^Microsoft\.NETCore\.App (10\.\S+)/.exec(l)).filter(Boolean).map((m) => m[1]);
  if (!existsSync(csc) || !existsSync(refPacks) || !runtimes.length) return null;
  const refVersion = readdirSync(refPacks).filter((v) => v.startsWith("10.")).sort().pop();
  const refDir = join(refPacks, refVersion, "ref", "net10.0");
  return { exe, csc, refs: readdirSync(refDir).filter((f) => f.endsWith(".dll")).map((f) => join(refDir, f)), runtime: runtimes.pop() };
}
