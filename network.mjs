import { networkInterfaces } from "node:os";
import { isIPv4 } from "node:net";

export function isLocal(ip) {
  const v4 = ip?.replace(/^::ffff:/, "");
  return ip === "::1" || (isIPv4(v4) && v4.startsWith("127."));
}

export function isPrivateIPv4(ip) {
  if (!isIPv4(ip)) return false;
  const [a, b] = ip.split(".").map(Number);
  return a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168);
}

export function lanOrigins(host, port, interfaces = networkInterfaces) {
  if (host !== "0.0.0.0") return isPrivateIPv4(host) ? [`http://${host}:${port}`] : [];
  const addresses = new Set();
  for (const info of Object.values(interfaces()).flat()) {
    if (info && !info.internal && isPrivateIPv4(info.address)) addresses.add(info.address);
  }
  return Array.from(addresses, ip => `http://${ip}:${port}`);
}

export function settings(env, mode) {
  const local = mode === "--local";
  const lan = mode === "--lan";
  const host = local ? "127.0.0.1" : lan ? (env.LAN_HOST || "0.0.0.0") : (env.HOST || "127.0.0.1");
  if (lan && host !== "0.0.0.0" && !isPrivateIPv4(host)) {
    throw new Error("LAN_HOST muss eine private IPv4-Adresse des Laptops sein.");
  }
  const port = Number(env.PORT ?? 8000);
  if (!/^\d+$/.test(env.PORT ?? 8000) || port < 0 || port > 65535) throw new Error("PORT muss zwischen 0 und 65535 liegen.");
  // Die beiden lokalen Startoptionen bleiben unabhängig von einer externen Konfiguration.
  if (lan || local) return { host, port, tls: false };
  // Render.com terminiert HTTPS selbst und setzt RENDER_EXTERNAL_URL automatisch.
  if (env.RENDER_EXTERNAL_URL) {
    return { host: env.HOST || "0.0.0.0", port, tls: false, publicOrigin: new URL(env.RENDER_EXTERNAL_URL).origin };
  }
  const tls = Boolean(env.TLS_CERT || env.TLS_KEY);
  if (tls && (!env.TLS_CERT || !env.TLS_KEY || !env.PUBLIC_URL)) {
    throw new Error("Für HTTPS bitte TLS_CERT, TLS_KEY und PUBLIC_URL zusammen setzen.");
  }
  let publicOrigin;
  if (env.PUBLIC_URL) {
    const url = new URL(env.PUBLIC_URL);
    if (url.protocol !== "https:" || url.username || url.password || url.pathname !== "/" || url.search || url.hash) {
      throw new Error("PUBLIC_URL muss eine HTTPS-Adresse ohne Zugangsdaten, Pfad, Parameter oder Fragment sein.");
    }
    if (!tls && !isLocal(host) && host !== "localhost") {
      throw new Error("Für einen HTTPS-Proxy npm start auf 127.0.0.1 verwenden. Direktes HTTPS benötigt Zertifikat und Schlüssel.");
    }
    publicOrigin = url.origin;
  }
  return { host, port, tls, publicOrigin };
}
