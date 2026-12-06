// Local CONNECT-forwarding proxy for Playwright QA.
// The VM firewall resets direct egress and cached Chromium cannot complete a
// CONNECT through the runtime egress proxy (curl can). This tiny proxy
// accepts plain CONNECTs from Chromium on 127.0.0.1:8899 and forwards them
// through the runtime egress proxy (credentials from env only, never stored).
import http from "node:http";
import net from "node:net";

const EGRESS_HOST = "hatch-egress-proxy";
const EGRESS_PORT = 3128;
const raw = process.env.HTTPS_PROXY || process.env.https_proxy || "";
const m = raw.match(/^https?:\/\/(?:([^:]+):([^@]+)@)?([^/]+)/);
const AUTH = m && m[1] ? "Basic " + Buffer.from(`${m[1]}:${m[2]}`).toString("base64") : null;

const server = http.createServer((req, res) => {
  res.writeHead(405, { "Content-Type": "text/plain" });
  res.end("CONNECT-only proxy");
});

server.on("connect", (req, clientSocket, head) => {
  const target = req.url; // host:port
  const proxySocket = net.connect(EGRESS_PORT, EGRESS_HOST, () => {
    proxySocket.write(
      `CONNECT ${target} HTTP/1.1\r\nHost: ${target}\r\n` +
        (AUTH ? `Proxy-Authorization: ${AUTH}\r\n` : "") +
        `Proxy-Connection: keep-alive\r\n\r\n`
    );
  });
  let buf = Buffer.alloc(0);
  let established = false;
  const fail = (code) => {
    try { clientSocket.end(`HTTP/1.1 ${code}\r\n\r\n`); } catch {}
    proxySocket.destroy();
  };
  proxySocket.on("data", (chunk) => {
    if (established) { clientSocket.write(chunk); return; }
    buf = Buffer.concat([buf, chunk]);
    const idx = buf.indexOf("\r\n\r\n");
    if (idx === -1) return;
    const header = buf.subarray(0, idx).toString();
    if (!/^HTTP\/1\.[01] 200/.test(header)) { fail("502 Bad Gateway"); return; }
    established = true;
    clientSocket.write("HTTP/1.1 200 Connection Established\r\n\r\n");
    const rest = buf.subarray(idx + 4);
    if (rest.length) clientSocket.write(rest);
    if (head.length) proxySocket.write(head);
    clientSocket.on("data", (d) => proxySocket.write(d));
  });
  proxySocket.on("error", () => fail("502 Bad Gateway"));
  proxySocket.on("close", () => { if (established) clientSocket.end(); });
  clientSocket.on("error", () => proxySocket.destroy());
  clientSocket.on("close", () => proxySocket.destroy());
});

const PORT = 8899;
server.listen(PORT, "127.0.0.1", () => console.log(`local CONNECT proxy on 127.0.0.1:${PORT}`));
