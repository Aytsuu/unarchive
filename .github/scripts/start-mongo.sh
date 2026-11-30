#!/usr/bin/env bash
# Start MongoDB 8 as a single-node replica set (transactions need one), like compose.yaml does locally.
set -euo pipefail
docker run -d --name mongo -p 127.0.0.1:27017:27017 mongo:8.0 --replSet rs0 --bind_ip_all
for attempt in $(seq 1 60); do
  if docker exec mongo mongosh --quiet --eval 'db.adminCommand({ ping: 1 }).ok' >/dev/null 2>&1; then break; fi
  sleep 1
done
docker exec mongo mongosh --quiet --eval 'try { rs.status().ok } catch (e) { rs.initiate({ _id: "rs0", members: [{ _id: 0, host: "127.0.0.1:27017" }] }).ok }'
for attempt in $(seq 1 60); do
  if [ "$(docker exec mongo mongosh --quiet --eval 'db.hello().isWritablePrimary')" = "true" ]; then echo "MongoDB replica set is ready."; exit 0; fi
  sleep 1
done
echo "MongoDB did not become primary in time." >&2
exit 1
