#!/usr/bin/env bash
set -euo pipefail

REMOTE="${LLDAP_BACKUP_REMOTE:-vps-sg01}"
REMOTE_PATH="${LLDAP_BACKUP_PATH:-/opt/lldap/data/}"
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
LOCAL_DIR="$ROOT_DIR/docker/ldap-local/data"

mkdir -p "$LOCAL_DIR"
rsync -az --delete "$REMOTE:$REMOTE_PATH" "$LOCAL_DIR/"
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

# The copied users.db keeps the server's admin password. Reset the local admin
# to the documented dev password so .env bind credentials keep working.
SERVER_ADMIN_PASS="$(ssh "$REMOTE" "docker inspect lldap --format '{{range .Config.Env}}{{println .}}{{end}}' | sed -n 's/^LLDAP_LDAP_USER_PASS=//p' | head -n1")"
if [ -z "$SERVER_ADMIN_PASS" ]; then
  echo "could not read LLDAP_LDAP_USER_PASS from $REMOTE" >&2
  exit 1
fi
for _ in $(seq 1 30); do
  curl -sf http://localhost:17170/ >/dev/null 2>&1 && break
  sleep 1
done
docker exec lldap-local /app/lldap_set_password \
  --base-url http://localhost:17170 \
  --admin-username admin \
  --admin-password "$SERVER_ADMIN_PASS" \
  -u admin \
  -p "local-development-only-0000000000000000" >/dev/null

echo "LLDAP lokal: http://localhost:17170"
echo "LDAP lokal:  ldap://localhost:3890"
echo "Gunakan LDAP_URL=ldap://localhost:3890 untuk dev."
