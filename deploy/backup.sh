#!/usr/bin/env sh
# Nightly copy of the subscriber database, which is the only copy of the list.
# Cron on the VPS: 15 3 * * * /srv/augur-newsletter/deploy/backup.sh
# Copying the backups off the server is still to decide (see README, Open items).
set -eu
cd "$(dirname "$0")"
mkdir -p backups
stamp=$(date -u +%Y%m%dT%H%M%SZ)
# SQLite's online backup is safe while the app is running.
sqlite3 data/newsletter.sqlite ".backup backups/newsletter-$stamp.sqlite"
gzip "backups/newsletter-$stamp.sqlite"
# Keep 30 days.
find backups -name 'newsletter-*.sqlite.gz' -mtime +30 -delete
