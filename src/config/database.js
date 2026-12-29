import mongoose from "mongoose";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execute = promisify(execFile);
let connectionPromise;

mongoose.connection.on('disconnected', () => {
  connectionPromise = undefined;
});

// Windows can resolve Atlas SRV records through its system DNS when Node's
// SRV lookup is unavailable. Keep the original environment value unchanged.
async function resolveAtlasOnWindows(uri) {
  const original = new URL(uri);
  const command = [
    "$ErrorActionPreference = 'Stop'",
    "$srv = @(Resolve-DnsName -Name ('_mongodb._tcp.' + $env:TECHORION_MONGO_HOST) -Type SRV)",
    "$txt = ''",
    "try { $txt = ((Resolve-DnsName -Name $env:TECHORION_MONGO_HOST -Type TXT | ForEach-Object { $_.Strings -join '' }) -join '&') } catch {}",
    "@{ hosts = @($srv | ForEach-Object { $_.NameTarget.TrimEnd('.') + ':' + $_.Port }); txt = $txt } | ConvertTo-Json -Compress",
  ].join("; ");
  const { stdout } = await execute(
    "powershell.exe",
    ["-NoProfile", "-NonInteractive", "-Command", command],
    {
      windowsHide: true,
      timeout: 15000,
      env: { ...process.env, TECHORION_MONGO_HOST: original.hostname },
    },
  );
  const records = JSON.parse(stdout);
  if (!records.hosts?.length)
    throw new Error("No Atlas SRV records were returned.");
  const options = new URLSearchParams(records.txt || "");
  for (const [key, value] of original.searchParams) options.set(key, value);
  if (!options.has("tls") && !options.has("ssl")) options.set("tls", "true");
  const credentials = original.username
    ? original.username + ":" + original.password + "@"
    : "";
  return (
    "mongodb://" +
    credentials +
    records.hosts.join(",") +
    original.pathname +
    "?" +
    options
  );
}

export async function connectDatabase() {
  if (!process.env.MONGODB_URI)
    throw new Error("Set MONGODB_URI in server/.env");
  if (mongoose.connection.readyState === 1) return mongoose;
  if (connectionPromise) return connectionPromise;
  const uri = process.env.MONGODB_URI;
  connectionPromise = (async () => {
    try {
      await mongoose.connect(uri);
    } catch (error) {
      if (
        process.platform !== "win32" ||
        !uri.startsWith("mongodb+srv://") ||
        error.syscall !== "querySrv"
      )
        throw error;
      await mongoose.connect(await resolveAtlasOnWindows(uri));
    }
    return mongoose;
  })().catch(error => {
    connectionPromise = undefined;
    throw error;
  });
  return connectionPromise;
}
