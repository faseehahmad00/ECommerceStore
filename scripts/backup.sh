#!/usr/bin/env bash
# Saves the database and the uploaded images, and deletes backups older than
# RETENTION_DAYS (default 7). Run it every night with cron:
#   0 3 * * * /path/to/ECommerceStore/scripts/backup.sh
# The backups hold customer data: keep them private.
set -euo pipefail
cd "$(dirname "$0")/.."
umask 077

BACKUP_DIR="${BACKUP_DIR:-$PWD/backups}"
RETENTION_DAYS="${RETENTION_DAYS:-7}"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
mkdir -p "$BACKUP_DIR"

docker compose exec -T postgres pg_dump -U store -d store --no-owner --no-acl \
  | gzip >"$BACKUP_DIR/database-$STAMP.sql.gz.partial"
mv "$BACKUP_DIR/database-$STAMP.sql.gz.partial" "$BACKUP_DIR/database-$STAMP.sql.gz"
mkdir -p apps/backend/static
tar -czf "$BACKUP_DIR/images-$STAMP.tar.gz" -C apps/backend static

find "$BACKUP_DIR" -type f \( -name 'database-*.sql.gz' -o -name 'images-*.tar.gz' \) \
  -mtime "+$RETENTION_DAYS" -delete
echo "Saved $BACKUP_DIR/database-$STAMP.sql.gz and images-$STAMP.tar.gz"
