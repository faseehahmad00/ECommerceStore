#!/bin/sh
# Start command of the backend container.
set -eu
cd /app/apps/backend

node /app/scripts/validate-shared-secrets.js

echo "Updating the database"
yarn -s medusa db:migrate
echo "Updating the search index"
yarn -s medusa db:migrate:search --execute-all-search

exec yarn -s medusa start -H 0.0.0.0 -p 9000
