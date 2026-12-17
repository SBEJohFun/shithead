import test from "node:test";
import assert from "node:assert/strict";
import { settings, lanOrigins, isLocal, isPrivateIPv4 } from "../network.mjs";

test("LAN und Einzelrechner starten unabhängig von einer externen Konfiguration", () => {
  const env = { PORT: "8042", PUBLIC_URL: "https://spiel.example.org", HOST: "0.0.0.0", TLS_CERT: "cert", TLS_KEY: "key" };
  assert.deepEqual(settings(env, "--local"), { host: "127.0.0.1", port: 8042, tls: false });
  assert.deepEqual(settings(env, "--lan"), { host: "0.0.0.0", port: 8042, tls: false });
  assert.equal(settings({}).host, "127.0.0.1");
  assert.equal(settings({}, "--lan").port, 8000);
  assert.equal(settings({ PORT: "0" }).port, 0);
  for (const PORT of ["", "65536", "-2", "80.2", "http"]) assert.throws(() => settings({ PORT }), /PORT/);
});

test("Für Einladungen nur eindeutige private IPv4-Adressen und den gebundenen Port verwenden", () => {
  const adapters = () => ({
    WLAN: [{ address: "192.168.1.23" }, { address: "fe80::2" }],
    LAN: [{ address: "10.0.1.20" }, { address: "192.168.1.23" }],
    intern: [{ address: "10.2.2.1", internal: true }, { address: "127.0.0.1" }],
    WAN: [{ address: "203.0.113.1" }],
  });
  assert.deepEqual(lanOrigins("0.0.0.0", 8333, adapters), ["http://192.168.1.23:8333", "http://10.0.1.20:8333"]);
  assert.deepEqual(lanOrigins("127.0.0.1", 8000, adapters), []);
  const { host, port } = settings({ LAN_HOST: "192.168.1.23" }, "--lan");
  assert.deepEqual(lanOrigins(host, port, adapters), ["http://192.168.1.23:8000"]);
  assert.throws(() => settings({ LAN_HOST: "203.0.113.1" }, "--lan"), /LAN_HOST/);
});

test("Loopback und private Adressbereiche korrekt abgrenzen", () => {
  for (const ip of ["127.0.0.1", "::ffff:127.0.0.1", "::1"]) assert.ok(isLocal(ip));
  for (const ip of ["127.example.org", "127.0.0.1.example.org", undefined]) assert.ok(!isLocal(ip));
  for (const ip of ["172.16.0.1", "172.31.255.254"]) assert.ok(isPrivateIPv4(ip));
  for (const ip of ["172.15.0.1", "172.32.0.1", "192.169.1.1", "10.0.0.256"]) assert.ok(!isPrivateIPv4(ip));
});

test("Externe Links verwenden die konfigurierte HTTPS-Adresse, unabhängig vom internen Port", () => {
  const PUBLIC_URL = "https://spiel.example.org:8443/";
  assert.equal(settings({ PUBLIC_URL }).publicOrigin, "https://spiel.example.org:8443");
  const direct = { HOST: "0.0.0.0", PUBLIC_URL };
  assert.throws(() => settings(direct), /HTTPS/);
  assert.throws(() => settings({ ...direct, TLS_KEY: "key" }), /TLS_CERT/);
  assert.ok(settings({ ...direct, TLS_KEY: "key", TLS_CERT: "cert" }).tls);
  for (const url of ["http://spiel.example.org", PUBLIC_URL + "raum", PUBLIC_URL + "?token=x", "https://a:b@spiel.example.org"]) {
    assert.throws(() => settings({ PUBLIC_URL: url }), /PUBLIC_URL/);
  }
});

test("Auf Render.com öffentlich lauschen und die Render-Adresse für Einladungen verwenden (#49)", () => {
  const env = { PORT: "10000", RENDER_EXTERNAL_URL: "https://shithead.onrender.com" };
  assert.deepEqual(settings(env), { host: "0.0.0.0", port: 10000, tls: false, publicOrigin: "https://shithead.onrender.com" });
  assert.equal(settings(env, "--local").host, "127.0.0.1");
});
