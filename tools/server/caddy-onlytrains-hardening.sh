#!/usr/bin/env bash
# caddy-onlytrains-hardening.sh: HTTPS redirect, security headers and (optionally) long caching for onlytrains.tenshisystems.com.
#
# NOTHING RUNS UNTIL YOU RUN THIS FILE ON THE SERVER, AS ROOT:
#     bash caddy-onlytrains-hardening.sh            # shows the change and asks before applying
#     bash caddy-onlytrains-hardening.sh --yes      # no question
# Options:
#     --dry-run      show what would change and stop (touches nothing)
#     --long-cache   also make Caddy add "Cache-Control: public, max-age=31536000, immutable" to versioned files
#                    (style.css?v=abc …). Not needed once the CMS is updated (it sends that header itself): this is a belt-and-braces copy.
#     --with-www     also add www.onlytrains.tenshisystems.com -> https://onlytrains.tenshisystems.com (301). Needs a DNS record for
#                    that name first (the wildcard *.tenshisystems.com does NOT cover a name two levels deep), or Caddy cannot get a certificate for it.
#     --csp-report-only  also send a stricter Content-Security-Policy-Report-Only header (below: no 'unsafe-inline' for scripts).
#                    It blocks NOTHING: browsers only report, in the developer console, what the stricter policy would have blocked,
#                    so you can see what has to change (inline scripts, Google Tag Manager's snippet …) before ever enforcing it.
#                    The CMS keeps sending its own, enforced policy as now; this adds a second, report-only one. Override with CSP_RO="...".
#     --rollback     put back the newest backup and reload Caddy
#
# What it does to /etc/caddy/Caddyfile:
#   1. adds ONE site block for onlytrains.tenshisystems.com between "BEGIN/END onlytrains-hardening" markers (an older copy of that block is replaced,
#      so running it twice is safe). A named block wins over the catch-all "https://" block, so no other site is touched.
#   2. HTTP -> HTTPS: Caddy answers port 80 for any host it serves with a permanent redirect (308) to https automatically. Checked below.
#   3. adds Strict-Transport-Security (1 year, this host only), X-Content-Type-Options: nosniff, Referrer-Policy: strict-origin-when-cross-origin, hides "Server".
#   4. keeps proxying to the CMS exactly like the catch-all block does (the address is read from your Caddyfile; override with UPSTREAM=127.0.0.1:8000).
# Safety: backup first (/etc/caddy/Caddyfile.bak-<time>), `caddy validate` before anything is installed, reload (no restart, no downtime), then a live check;
# if the check fails the backup is put back automatically.
#
# TO UNDO:   bash caddy-onlytrains-hardening.sh --rollback        (or: cp -p /etc/caddy/Caddyfile.bak-<time> /etc/caddy/Caddyfile && systemctl reload caddy)
set -euo pipefail
HOST=${HOST:-onlytrains.tenshisystems.com}
LIVE=${LIVE:-/etc/caddy/Caddyfile}
YES=0; DRY=0; LONG=0; WWW=0; ROLL=0; CSP=0
for a in "$@"; do case "$a" in --yes) YES=1;; --dry-run) DRY=1;; --long-cache) LONG=1;; --with-www) WWW=1;; --csp-report-only) CSP=1;; --rollback) ROLL=1;; *) echo "Unknown option $a"; exit 1;; esac; done
# the stricter policy to try (report only): the hosts the CMS allows today (its own header, December 2026), without 'unsafe-inline' for scripts
GOOGLE="https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com"
WIKI="https://commons.wikimedia.org https://upload.wikimedia.org"
FEEDS="https://api-v3.amtraker.com https://api-v3.mbta.com https://api-endpoint.mta.info https://rata.digitraffic.fi https://api.entur.io https://transport.opendata.ch https://services.arcgis.com https://data.transportation.gov"
TILES="https://tiles.openfreemap.org https://a.tiles.openrailwaymap.org https://b.tiles.openrailwaymap.org https://c.tiles.openrailwaymap.org"
CSP_RO=${CSP_RO:-"default-src 'self'; script-src 'self' $GOOGLE https://raw.githubusercontent.com $WIKI; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self' data:; media-src 'self' blob: $WIKI; connect-src 'self' $FEEDS $TILES https://raw.githubusercontent.com $GOOGLE $WIKI; frame-src 'self' https://www.youtube-nocookie.com $GOOGLE; worker-src 'self' blob:; child-src blob:; form-action 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'self'"}
[ "$(id -u)" = 0 ] || { echo "Run as root (sudo bash $0 ...)."; exit 1; }
command -v caddy >/dev/null || { echo "caddy not found."; exit 1; }
[ -f "$LIVE" ] || { echo "No $LIVE."; exit 1; }

if [ "$ROLL" = 1 ]; then
  BAK=$(ls -1t "$LIVE".bak-* 2>/dev/null | head -1 || true)
  [ -n "$BAK" ] || { echo "No backup found next to $LIVE."; exit 1; }
  echo "== Restoring $BAK"; cp -p "$BAK" "$LIVE"; systemctl reload caddy; echo "== Done."; exit 0
fi

# the CMS address the catch-all block proxies to
UPSTREAM=${UPSTREAM:-$(awk '/^https:\/\/[[:space:]]*\{/{f=1} f&&/reverse_proxy/{print $2; exit}' "$LIVE")}
UPSTREAM=${UPSTREAM:-127.0.0.1:8000}
echo "== Upstream: $UPSTREAM"

BEGIN="# BEGIN onlytrains-hardening (caddy-onlytrains-hardening.sh)"; END="# END onlytrains-hardening"
BLOCK=$(mktemp /tmp/onlytrains-block.XXXXXX); NEW=$(mktemp /tmp/Caddyfile.new.XXXXXX)
trap 'rm -f "$BLOCK" "$NEW"' EXIT
{
  echo "$BEGIN"
  echo "$HOST {"
  echo "	encode zstd gzip"
  echo "	header {"
  echo "		Strict-Transport-Security \"max-age=31536000\""
  echo "		X-Content-Type-Options \"nosniff\""
  echo "		Referrer-Policy \"strict-origin-when-cross-origin\""
  echo "		-Server"
  if [ "$CSP" = 1 ]; then
    echo "		# report only: blocks nothing, the browser console lists what this stricter policy would block"
    echo "		Content-Security-Policy-Report-Only \"$CSP_RO\""
  fi
  echo "	}"
  if [ "$LONG" = 1 ]; then
    echo "	# versioned files (name.css?v=<hash>) never change under that address. \">\" sets the header after the CMS answered."
    echo "	@versioned {"
    echo "		query v=*"
    echo "		path *.css *.js *.mjs *.webp *.avif *.png *.jpg *.jpeg *.gif *.svg *.ico *.woff2 *.woff"
    echo "	}"
    echo "	header @versioned >Cache-Control \"public, max-age=31536000, immutable\""
  fi
  echo "	reverse_proxy $UPSTREAM"
  echo "}"
  if [ "$WWW" = 1 ]; then
    echo "www.$HOST {"
    echo "	redir https://$HOST{uri} permanent"
    echo "}"
  fi
  echo "$END"
} > "$BLOCK"

# drop an earlier copy of the block, then append the new one
awk -v b="$BEGIN" -v e="$END" '$0==b{skip=1} !skip{print} $0==e{skip=0}' "$LIVE" \
  | awk '{a[NR]=$0} END{n=NR; while(n>0&&a[n]=="")n--; for(i=1;i<=n;i++)print a[i]}' > "$NEW"
printf '\n' >> "$NEW"; cat "$BLOCK" >> "$NEW"

echo "== Changes (- live, + new):"
if diff -u "$LIVE" "$NEW"; then echo "Nothing to change."; exit 0; fi
echo "== Checking the new config"
caddy validate --config "$NEW" --adapter caddyfile
[ "$DRY" = 1 ] && { echo "== Dry run: nothing was changed."; exit 0; }
if [ "$YES" != 1 ]; then
  read -r -p "Apply these changes? [y/N] " ok
  [ "$ok" = y ] || [ "$ok" = Y ] || { echo "Stopped, nothing changed."; exit 0; }
fi

BAK="$LIVE.bak-$(date +%Y%m%d-%H%M%S)"
cp -p "$LIVE" "$BAK"; echo "== Backup: $BAK"
install -m 644 "$NEW" "$LIVE"
echo "== Reloading Caddy"
if ! systemctl reload caddy; then echo "Reload failed: restoring the backup."; cp -p "$BAK" "$LIVE"; systemctl reload caddy; exit 1; fi
sleep 3

# live check against this machine (no DNS needed)
https=$(curl -s -D - -o /dev/null --resolve "$HOST:443:127.0.0.1" "https://$HOST/" || true)
http=$(curl -s -D - -o /dev/null --resolve "$HOST:80:127.0.0.1" "http://$HOST/about.html" || true)
code=$(printf '%s' "$https" | awk 'NR==1{print $2}')
redir=$(printf '%s' "$http" | awk 'NR==1{print $2}'); loc=$(printf '%s' "$http" | tr -d '\r' | awk 'tolower($1)=="location:"{print $2}')
ok=1
[ "$code" = 200 ] || { echo "FAIL: https answered $code (want 200)"; ok=0; }
printf '%s' "$https" | grep -qi '^strict-transport-security:' || { echo "FAIL: no Strict-Transport-Security"; ok=0; }
printf '%s' "$https" | grep -qi '^x-content-type-options: *nosniff' || { echo "FAIL: no X-Content-Type-Options"; ok=0; }
printf '%s' "$https" | grep -qi '^referrer-policy:' || { echo "FAIL: no Referrer-Policy"; ok=0; }
if [ "$CSP" = 1 ]; then printf '%s' "$https" | grep -qi '^content-security-policy-report-only:' || { echo "FAIL: no Content-Security-Policy-Report-Only"; ok=0; }; fi
printf '%s' "$https" | grep -qi '^content-security-policy:' || echo "NOTE: the CMS's own Content-Security-Policy header is missing (it was there before; check the CMS)."
case "$redir" in 301|302|307|308) ;; *) echo "FAIL: http answered '$redir' (want a redirect)"; ok=0;; esac
[ "$loc" = "https://$HOST/about.html" ] || { echo "FAIL: http redirects to '$loc'"; ok=0; }
if [ "$ok" != 1 ]; then echo "Check failed: restoring the backup."; cp -p "$BAK" "$LIVE"; systemctl reload caddy; exit 1; fi
echo "== OK  https://$HOST/ -> $code; http:// -> $redir $loc"
printf '%s' "$https" | grep -iE '^(strict-transport-security|x-content-type-options|referrer-policy|cache-control|content-encoding|content-security-policy-report-only)' || true
echo "To undo:  bash $0 --rollback"
