# Xtream Test Panel

A local, Xtream Codes compatible test panel for developing the IPTV player.
Create test lines and add Live TV, Movies and Series from a web admin. The player logs in with
**server URL + username + password**, exactly like a real panel.

No dependencies. Requires Node 18+.

## Run

```bash
npm start
# Admin: http://127.0.0.1:8080/admin   (admin / admin)
# Player server URL: http://127.0.0.1:8080
```

Environment variables:

| Variable     | Default           | Purpose                                             |
|--------------|-------------------|-----------------------------------------------------|
| `PORT`       | `8080`            | HTTP port                                           |
| `HOST`       | `127.0.0.1`       | Use `0.0.0.0` to reach it from TVs/phones on the LAN |
| `ADMIN_USER` | `admin`           | Admin login                                         |
| `ADMIN_PASS` | `admin`           | Admin password. Change it if you use `HOST=0.0.0.0`  |
| `DATA_DIR`   | `./data`          | Where `db.json` is stored                           |
| `MEDIA_DIR`  | `./media`         | Local video files that can be used as sources       |

Sign in at `/admin/login` with `ADMIN_USER` / `ADMIN_PASS`. Sessions last 12 hours; 5 wrong attempts lock that IP out for 1 minute.

## Activity tracking

The Dashboard and Activity pages show online devices (players that called the API in the last 5 minutes),
what each line is watching, and a sign-in / playback history. Streams are redirected to their source, so the
panel only sees when playback **starts**: "watching" is estimated from the title's duration (live channels: 1 hour,
or until the same device plays something else). Activity is kept in memory and resets on restart.

On first run, the panel seeds a demo line `test` / `test` (valid 7 days) plus sample open-licence content.
Delete `data/db.json` to reset.

## Content sources

- **Remote URL** (`http://…`, `https://…`): the stream URL returns a 302 redirect to it.
- **Local file**: put files in `media/` and enter the relative path (e.g. `movies/film.mkv`).
  They are served with Range support, so seeking works. The admin form suggests the files it finds.

`container_extension` is taken from the source URL if left empty (useful for testing MKV → WCJS routing).

## Supported Xtream endpoints

```
/player_api.php?username=U&password=P                       account + server info
  &action=get_live_categories | get_vod_categories | get_series_categories
  &action=get_live_streams | get_vod_streams | get_series   [&category_id=ID]
  &action=get_vod_info&vod_id=ID
  &action=get_series_info&series_id=ID
  &action=get_short_epg | get_simple_data_table             (empty listings)
/get.php?username=U&password=P&type=m3u_plus&output=ts|m3u8
/xmltv.php?username=U&password=P                            (channels only, no programmes)
/live/U/P/ID.ts   /movie/U/P/ID.ext   /series/U/P/EPISODE_ID.ext   /U/P/ID
```

Line states: wrong credentials → `auth: 0`. Expired → `auth: 1, status: "Expired"`, and content and streams are refused (403).
Disabled → `auth: 0, status: "Disabled"`.

Not simulated: EPG programmes, catch-up/timeshift, connection limit enforcement.

## Build

```bash
npm run build      # -> dist/xtream-panel-<version>.tar.gz and .zip
```

The archive contains only the app and deploy files. `data/`, `media/` and `.env` are never included.
To move your current lines and content to the server, copy `data/db.json` separately.

## Deploy

All options need a `.env` (copy `.env.example`). `ADMIN_PASS` is required whenever `HOST` is not `127.0.0.1`.
Check the panel with `curl http://<server>:8080/health`.

### Option A: Docker

```bash
tar -xzf xtream-panel-1.0.0.tar.gz && cd xtream-panel-1.0.0
cp .env.example .env && nano .env          # set ADMIN_PASS (and PUBLIC_URL)
docker compose up -d --build
```

Data persists in `./data` and `./media` next to `docker-compose.yml`.

### Option B: Node + systemd (Ubuntu/Debian)

```bash
# Node 18+ required:  node -v
sudo useradd --system --home /opt/xtream-panel --shell /usr/sbin/nologin xtream
sudo mkdir -p /opt/xtream-panel
sudo tar -xzf xtream-panel-1.0.0.tar.gz -C /opt/xtream-panel --strip-components=1
sudo cp /opt/xtream-panel/.env.example /opt/xtream-panel/.env && sudo nano /opt/xtream-panel/.env
sudo chown -R xtream:xtream /opt/xtream-panel && sudo chmod 600 /opt/xtream-panel/.env
sudo cp /opt/xtream-panel/deploy/xtream-panel.service /etc/systemd/system/
sudo systemctl daemon-reload && sudo systemctl enable --now xtream-panel
sudo journalctl -u xtream-panel -f        # logs
```

### HTTPS with nginx (recommended for public servers)

Use `deploy/nginx.conf`, then `sudo certbot --nginx -d panel.example.com`. In `.env` set
`HOST=127.0.0.1`, `TRUST_PROXY=1`, `PUBLIC_URL=https://panel.example.com`. Players then use
`https://panel.example.com` as the server URL.

Without nginx, open the port (`sudo ufw allow 8080/tcp`) and use `http://<server-ip>:8080`.

### Upgrading

Extract the new archive over the old folder (your `data/`, `media/` and `.env` are untouched), then
`sudo systemctl restart xtream-panel` or `docker compose up -d --build`.
