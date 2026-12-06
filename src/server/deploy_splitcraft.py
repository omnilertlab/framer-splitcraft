#!/usr/bin/env python3
"""Deploy the SplitCraft Worker to Cloudflare Free tier via the API.

Usage (from ~/workspace/framer-studio):
  python3 src/server/deploy_splitcraft.py

Bundles src/server/src/index.js with esbuild (template inlined as text),
uploads it with PUT /accounts/{id}/workers/scripts/splitcraft
(multipart metadata + main module), binds D1 omnilert-framer-db, and enables
the workers.dev subdomain.

FREE-TIER GUARDRAILS (hard):
  - NO KV binding, NO KV writes anywhere in the Worker.
  - NO cron trigger (account already uses 1/5 on omnilert-compliance-api).
  - Secrets (POLAR_API_KEY, POLAR_WEBHOOK_SECRET, TELEGRAM_BOT_TOKEN) are
    NEVER set by this script — the stored Polar credential cannot be copied
    into a Worker secret by Muse. Yuto sets them in the Cloudflare dashboard:
    Workers & Pages > splitcraft > Settings > Variables. See DEPLOY.md.
Auth goes through the stored custom.cloudflare credential surrogate.
The real token never appears here, in args, env or logs.
"""
import json
import subprocess
import sys
import urllib.request
import uuid
import glob

sys.path.insert(0, "/opt/muse/skills/custom-connector-setup/bin")
from dynamic_credentials import add_surrogate_to_request, read_json_response

ACCOUNT_ID = "42841f3da979218e01656d276715d630"
SUBDOMAIN = "yazduniaca"
WORKER_NAME = "splitcraft"
D1_BINDING = "DB"
D1_ID = "3150076f-16df-4a14-aa2b-558edf2c0e02"
BASE = "/home/hatch/workspace/framer-studio"
ESBUILD = "/home/hatch/workspace/edge-api-factory/node_modules/.bin/esbuild"


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        raise RuntimeError("redirect refused, verify the endpoint")


def api(method, path, body=None, content_type="application/json"):
    url = "https://api.cloudflare.com/client/v4" + path
    data = body if isinstance(body, bytes) else (json.dumps(body).encode() if body is not None else None)
    req = urllib.request.Request(url, data=data, method=method)
    req.add_header("Content-Type", content_type)
    add_surrogate_to_request(req, "custom.cloudflare", allowed_hosts=["api.cloudflare.com"])
    with urllib.request.build_opener(NoRedirect()).open(req, timeout=60) as resp:
        result = read_json_response(resp)
    if not result.get("success"):
        print(json.dumps(result, indent=2))
        raise SystemExit(f"API {method} {path} failed")
    return result


def main():
    src = f"{BASE}/src/server/src/index.js"
    out = f"{BASE}/src/server/dist/index.js"
    subprocess.run(["mkdir", "-p", f"{BASE}/src/server/dist"], check=True)
    # Public site JS: index.js imports it as "../dist/site-js.txt" (text
    # loader) because .js must stay a code loader for the Worker bundle.
    subprocess.run(["cp", f"{BASE}/src/web/assets/site.js", f"{BASE}/src/server/dist/site-js.txt"], check=True)
    # Plugin dev preview: same trick — copy the hashed preview bundle to
    # stable .txt names (index.js imports ../dist/plugin-dev-{js,css}.txt).
    # Glob keeps this working when content hashes change on rebuild.
    mjs = glob.glob(f"{BASE}/plugin/dist-preview/index-*.mjs")
    css = glob.glob(f"{BASE}/plugin/dist-preview/assets/index-*.css")
    assert len(mjs) == 1 and len(css) == 1, f"plugin preview bundle mismatch: {mjs} {css}"
    subprocess.run(["cp", mjs[0], f"{BASE}/src/server/dist/plugin-dev-js.txt"], check=True)
    subprocess.run(["cp", css[0], f"{BASE}/src/server/dist/plugin-dev-css.txt"], check=True)
    r = subprocess.run(
        [ESBUILD, src, "--bundle", "--format=esm", "--platform=browser",
         "--target=es2022", "--loader:.template=text",
         "--loader:.html=text", "--loader:.css=text", "--loader:.svg=text",
         "--loader:.txt=text",
         "--outfile=" + out],
        capture_output=True, text=True,
    )
    if r.returncode != 0:
        print(r.stdout, r.stderr, file=sys.stderr)
        raise SystemExit(f"esbuild failed ({r.returncode})")
    with open(out, "rb") as f:
        script = f.read()
    print(f"bundled {WORKER_NAME}: {len(script)} bytes")

    metadata = {
        "main_module": "index.js",
        "compatibility_date": "2026-12-06",
        "bindings": [{"type": "d1", "name": D1_BINDING, "id": D1_ID}],
        # No vars, no KV, no cron. Secrets are set by Yuto in the dashboard.
    }
    boundary = uuid.uuid4().hex
    body = (
        b"--" + boundary.encode() + b"\r\n"
        b'Content-Disposition: form-data; name="metadata"\r\n'
        b"Content-Type: application/json\r\n\r\n"
        + json.dumps(metadata).encode() + b"\r\n"
        + b"--" + boundary.encode() + b"\r\n"
        b'Content-Disposition: form-data; name="index.js"; filename="index.js"\r\n'
        b"Content-Type: application/javascript+module\r\n\r\n"
        + script + b"\r\n"
        + b"--" + boundary.encode() + b"--\r\n"
    )
    result = api("PUT", f"/accounts/{ACCOUNT_ID}/workers/scripts/{WORKER_NAME}", body,
                 content_type=f"multipart/form-data; boundary={boundary}")
    print("upload ok, deployment:", result["result"].get("deployment_id"),
          "handlers:", result["result"].get("handlers"))

    sub = api("POST", f"/accounts/{ACCOUNT_ID}/workers/scripts/{WORKER_NAME}/subdomain", {"enabled": True})
    print("subdomain enabled:", sub["result"].get("enabled"))
    print(f"LIVE: https://{WORKER_NAME}.{SUBDOMAIN}.workers.dev")


if __name__ == "__main__":
    main()
