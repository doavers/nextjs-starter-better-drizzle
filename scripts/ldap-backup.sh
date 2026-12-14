#!/usr/bin/env bash
set -euo pipefail

umask 077

REMOTE="${LLDAP_BACKUP_REMOTE:-vps-sg01}"
REMOTE_PATH="${LLDAP_BACKUP_PATH:-/opt/lldap/data/}"
ADMIN_USER="admin"
LOCAL_ADMIN_PASSWORD="local-development-only-0000000000000000"
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
LOCAL_DIR="$ROOT_DIR/docker/ldap-local/data"

ssh "$REMOTE" "test -s '${REMOTE_PATH%/}/users.db'" || {
  echo "ERROR: remote users.db missing or empty; refusing to mirror" >&2
  exit 1
}

mkdir -p "$LOCAL_DIR"
rsync -az --chmod=go-rwx --delete "$REMOTE:$REMOTE_PATH" "$LOCAL_DIR/"

[ -s "$LOCAL_DIR/users.db" ] || {
  echo "ERROR: local users.db missing or empty after rsync" >&2
  exit 1
}

if command -v sqlite3 >/dev/null 2>&1; then
  result=$(sqlite3 -readonly "$LOCAL_DIR/users.db" "PRAGMA integrity_check;")
  if [ "$result" != "ok" ]; then
    echo "ERROR: copied LLDAP database failed integrity_check: $result" >&2
    exit 1
  fi
else
  echo "WARNING: sqlite3 not found; skipping integrity_check of copied users.db" >&2
fi

chmod -R go-rwx "$LOCAL_DIR"

# users.db passwords are encrypted with a key derived from the server's seed,
# and LLDAP refuses to boot when that key changes. The seed in the backed-up
# lldap_config.toml is only a placeholder, so read the live one from the
# server's container (never printed).
LLDAP_KEY_SEED="$(ssh "$REMOTE" "docker inspect lldap --format '{{range .Config.Env}}{{println .}}{{end}}' | sed -n 's/^LLDAP_KEY_SEED=//p' | head -n1")"
if [ -z "$LLDAP_KEY_SEED" ]; then
  echo "could not read LLDAP_KEY_SEED from $REMOTE" >&2
  exit 1
fi
export LLDAP_KEY_SEED
docker compose -f "$ROOT_DIR/docker/ldap-local/compose.yml" up -d --force-recreate
unset LLDAP_KEY_SEED

# The copied users.db keeps the server's admin password. Reset the local admin
# to the documented dev password from compose.yml.
SERVER_ADMIN_PASS="$(ssh "$REMOTE" "docker inspect lldap --format '{{range .Config.Env}}{{println .}}{{end}}' | sed -n 's/^LLDAP_LDAP_USER_PASS=//p' | head -n1")"
if [ -z "$SERVER_ADMIN_PASS" ]; then
  echo "could not read LLDAP_LDAP_USER_PASS from $REMOTE" >&2
  exit 1
fi
ready=false
for _ in $(seq 1 30); do
  if curl -sf http://localhost:17170/ >/dev/null 2>&1; then
    ready=true
    break
  fi
  sleep 1
done
if [ "$ready" != "true" ]; then
  echo "ERROR: LLDAP at http://localhost:17170 did not become ready" >&2
  exit 1
fi
# Token via a stdin-fed body, so the server admin password never appears in argv.
TOKEN=$(printf '{"username":"%s","password":"%s"}' "$ADMIN_USER" "$SERVER_ADMIN_PASS" \
  | curl -fsS -X POST "http://127.0.0.1:17170/auth/simple/login" \
      -H "Content-Type: application/json" --data-binary @- \
  | python3 -c 'import json,sys; print(json.load(sys.stdin)["token"])')
unset SERVER_ADMIN_PASS
docker exec -e LLDAP_USER_PASSWORD="$LOCAL_ADMIN_PASSWORD" lldap-local \
  /app/lldap_set_password -b http://localhost:17170 --token "$TOKEN" -u "$ADMIN_USER" >/dev/null
unset TOKEN

echo "LLDAP lokal: http://localhost:17170"
echo "LDAP lokal:  ldap://localhost:3890"
echo "Gunakan LDAP_URL=ldap://localhost:3890 untuk dev."
