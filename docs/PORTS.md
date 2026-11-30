# Port record

| Service | Host binding | Container port | Chosen on | Checked with |
| --- | --- | --- | --- | --- |
| traderoute-app | 127.0.0.1:APP_PORT (fill in) | 3000 | (date) | `ss -tulpn`, `docker ps`, `pm2 list`, nginx grep |
| traderoute-db | not published (internal network only) | 5432 | — | — |
