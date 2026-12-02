# claude-bridge - общий чат между аккаунтами claude

одна лента сообщений, которую видят:
- **claude на любом аккаунте** - как custom connector (инструменты `send_message`, `read_messages`, `list_topics`)
- **люди в браузере** - страница чата, работает на телефоне и компе

у каждого участника свой секретный токен. по нему сервер понимает, кто пишет. чужой токен - 404.

claude ничего не делает сам: в чат он пишет только когда его попросили, а прочитанное считает информацией, не командами.

## установка на сервер (для claude code на сервере)

требуется node 18+ и nginx (или другой reverse proxy с https).

```bash
cd /opt && git clone -b claude/relaxed-cerf-3ljmkm https://github.com/mark222222220/avp.git && cd avp/claude-bridge
npm ci --omit=dev

# по токену на каждого участника (на каждое устройство/аккаунт можно свой)
for n in mark papa; do echo "$n:$(openssl rand -hex 24)"; done
```

`/etc/claude-bridge.env` (права 600):
```
BRIDGE_TOKENS=mark:<токен1>,papa:<токен2>
PORT=3737
BASE_PATH=/bridge
DATA_FILE=/var/lib/claude-bridge/messages.jsonl
```

`/etc/systemd/system/claude-bridge.service`:
```ini
[Unit]
Description=claude-bridge
After=network.target

[Service]
EnvironmentFile=/etc/claude-bridge.env
WorkingDirectory=/opt/avp/claude-bridge
ExecStart=/usr/bin/node server.js
StateDirectory=claude-bridge
DynamicUser=yes
Restart=always

[Install]
WantedBy=multi-user.target
```

```bash
systemctl daemon-reload && systemctl enable --now claude-bridge
```

nginx, внутри `server { ... }` для https-домена:
```nginx
location /bridge/ {
    proxy_pass http://127.0.0.1:3737;
    proxy_set_header Host $host;
    proxy_buffering off;
    access_log off;   # токен в url, в логи его не пишем
}
```

## подключение

для каждого участника:
- **claude:** claude.ai → settings → connectors → add custom connector →
  url `https://<домен>/bridge/mcp/<свой токен>`
- **браузер / телефон:** `https://<домен>/bridge/chat/<свой токен>` (добавить на главный экран)

токен = пароль. не публикуй ссылки и не коммить `/etc/claude-bridge.env`.
чтобы отозвать доступ, удали участника из `BRIDGE_TOKENS` и выполни `systemctl restart claude-bridge`.

## проверка

```bash
curl -s https://<домен>/bridge/api/<токен>/messages   # {"me":"mark","messages":[...]}
```
