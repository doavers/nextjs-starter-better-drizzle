#!/usr/bin/env bash
set -euo pipefail

umask 077

REMOTE="${LLDAP_BACKUP_REMOTE:-vps-sg01}"
REMOTE_PATH="${LLDAP_BACKUP_PATH:-/opt/lldap/data/}"
ADMIN_USER="admin"
LOCAL_ADMIN_PASSWORD="local-development-only-0000000000000000"
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
LOCAL_DIR="$ROOT_DIR/docker/ldap-local/data"
STAGE_DIR="$ROOT_DIR/docker/ldap-local/.stage"
PREVIOUS_DIR="$ROOT_DIR/docker/ldap-local/.previous"

# Stage-only cleanup: the live copy is never touched until validation passes.
trap 'rm -rf "$STAGE_DIR"' EXIT

ssh "$REMOTE" "test -s '${REMOTE_PATH%/}/users.db'" || {
  echo "ERROR: remote users.db missing or empty; refusing to mirror" >&2
  exit 1
}

rm -rf "$STAGE_DIR"
mkdir -p "$STAGE_DIR"
rsync -az --delete --chmod=go-rwx "$REMOTE:$REMOTE_PATH" "$STAGE_DIR/"

[ -s "$STAGE_DIR/users.db" ] || {
  echo "ERROR: staged users.db missing or empty after rsync" >&2
  exit 1
}

if ! command -v sqlite3 >/dev/null 2>&1; then
  echo "ERROR: sqlite3 not found; cannot validate staged users.db" >&2
  exit 1
fi
result=$(sqlite3 -readonly "$STAGE_DIR/users.db" "PRAGMA integrity_check;")
if [ "$result" != "ok" ]; then
  echo "ERROR: staged LLDAP database failed integrity_check: $result" >&2
  exit 1
fi

# Read both remote secrets BEFORE stopping the local container, so an SSH
# failure cannot leave the existing copy removed.
# users.db passwords are encrypted with a key derived from the server's seed,
# and LLDAP refuses to boot when that key changes. The seed in the backed-up
# lldap_config.toml is only a placeholder, so read the live one from the
# server's container (never printed).
LLDAP_KEY_SEED="$(ssh "$REMOTE" "docker inspect lldap --format '{{range .Config.Env}}{{println .}}{{end}}' | sed -n 's/^LLDAP_KEY_SEED=//p' | head -n1")"
if [ -z "$LLDAP_KEY_SEED" ]; then
  echo "could not read LLDAP_KEY_SEED from $REMOTE" >&2
  exit 1
fi

# The copied users.db keeps the server's admin password. Reset the local admin
# to the documented dev password from compose.yml.
SERVER_ADMIN_PASS="$(ssh "$REMOTE" "docker inspect lldap --format '{{range .Config.Env}}{{println .}}{{end}}' | sed -n 's/^LLDAP_LDAP_USER_PASS=//p' | head -n1")"
if [ -z "$SERVER_ADMIN_PASS" ]; then
  echo "could not read LLDAP_LDAP_USER_PASS from $REMOTE" >&2
  exit 1
fi

export LLDAP_KEY_SEED
docker compose -f "$ROOT_DIR/docker/ldap-local/compose.yml" down

rm -rf "$PREVIOUS_DIR"
if [ -d "$LOCAL_DIR" ]; then
  mv "$LOCAL_DIR" "$PREVIOUS_DIR"
fi
mv "$STAGE_DIR" "$LOCAL_DIR"
rm -rf "$PREVIOUS_DIR"

chmod -R go-rwx "$LOCAL_DIR"

docker compose -f "$ROOT_DIR/docker/ldap-local/compose.yml" up -d --force-recreate
unset LLDAP_KEY_SEED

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
