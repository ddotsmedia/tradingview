# Port record

| Service | Host binding | Container port | Chosen on | Checked with |
| --- | --- | --- | --- | --- |
| traderoute-app | 127.0.0.1:3201 | 3000 | 2026-12-02 | `ss -tulpn`, `docker ps`, `pm2 list`, nginx grep |
| traderoute-db | not published (internal network only) | 5432 | — | — |
