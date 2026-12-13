#!/usr/bin/env python3
"""
Google Analytics'te özel boyut ve metrikleri tanımlar (GA Admin API).

Oyunun gönderdiği olay parametreleri (src/services/analytics.ts) standart
raporlarda kırılım olarak görünsün diye GA mülküne kaydedilmeleri gerekir.
Betik tekrar çalıştırılabilir: var olan tanımlar atlanır, yalnızca eksikler eklenir.

Giriş: gcloud'un kendi istemcisi Analytics düzenleme iznini isteyemiyor ("This app is
blocked"); bu yüzden Play Games betiğindeki masaüstü istemcisi kullanılır
(~/.android-keys/pengolo-cli-oauth.json). İlk çalıştırmada tarayıcıda Google girişi
açılır, yenileme anahtarı ~/.android-keys/pengolo-ga-token.json'a yazılır.
Analytics Admin API istemcinin Cloud projesinde açık değilse betik açar.

Çalıştırma:  python3 scripts/analytics/ga_definitions.py [--dry-run]
"""
import http.server
import json
import os
import secrets
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

PROPERTY = "properties/569384644"
KEYS = os.path.expanduser("~/.android-keys")
CLIENT_FILE = os.path.join(KEYS, "pengolo-cli-oauth.json")
TOKEN_FILE = os.path.join(KEYS, "pengolo-ga-token.json")
SCOPES = "https://www.googleapis.com/auth/analytics.edit https://www.googleapis.com/auth/cloud-platform"
API = "https://analyticsadmin.googleapis.com/v1beta"

# (parametre, görünen ad, açıklama) — olay kapsamlı metin boyutları
EVENT_DIMENSIONS = [
    # 1.3.0 `level` gönderiyordu; GA'nın yerleşik `level` boyutuyla çakıştığı için boş kaldı.
    # 1.3.1'den itibaren `level_id` (bkz. services/analytics.firebase.ts PARAM_NAMES).
    ("level", "Level", "Bölüm kimliği (ör. w2-15) ya da reklamda bölüm numarası"),
    ("level_id", "Level ID", "Bölüm kimliği (ör. w2-15) ya da reklamda bölüm numarası (1.3.1+)"),
    ("mode", "Level mode", "adventure / daily"),
    ("stars", "Stars", "Bölüm sonunda alınan yıldız (kapı olayında sahip olunan yıldız)"),
    ("kind", "Help or share kind", "hint / undo; paylaşımda level / duel / app"),
    ("method", "Help method", "free / coins / video"),
    ("source", "Coin source", "Coin kazanma ya da harcama kaynağı"),
    ("item", "Cosmetic item", "Satın alınan kostüm"),
    ("from", "Shop opened from", "Mağazanın açıldığı yer"),
    ("product", "IAP product", "Gerçek parayla satın alma ürünü"),
    ("status", "IAP status", "Satın alma sonucu"),
    ("earned", "Reward earned", "Ödüllü reklam sonunda ödül alındı mı (1/0)"),
    ("result", "Duel result", "Düello sonucu"),
    ("prize", "Wheel prize", "Çarktan çıkan ödül"),
    ("section", "Gate section", "Yıldız kapısının önündeki bölge"),
]

# (parametre, görünen ad, açıklama, birim) — olay kapsamlı metrikler
EVENT_METRICS = [
    ("moves", "Moves", "Hamle sayısı", "STANDARD"),
    ("par", "Par", "Bölümün en kısa çözümü", "STANDARD"),
    ("hints", "Hints used", "Denemede kullanılan ipucu", "STANDARD"),
    ("undos", "Undos used", "Denemede kullanılan geri alma", "STANDARD"),
    ("attempt", "Attempt", "Kaçıncı deneme", "STANDARD"),
    ("seconds", "Time in level", "Bölümde geçen süre", "SECONDS"),
    ("amount", "Coin amount", "Kazanılan ya da harcanan coin", "STANDARD"),
    ("price", "Cosmetic price", "Kostümün coin fiyatı", "STANDARD"),
    ("needed", "Stars needed", "Kapıyı açmak için gereken yıldız", "STANDARD"),
    ("spin", "Wheel spin", "Günün kaçıncı çark çevirişi", "STANDARD"),
]

# Kullanıcı özellikleri (services/analytics.firebase.ts)
USER_DIMENSIONS = [
    ("max_level", "Max level", "Açılmış en ileri bölüm numarası"),
    ("total_stars", "Total stars", "Toplam yıldız"),
]


def post_form(url: str, fields: dict) -> dict:
    req = urllib.request.Request(url, data=urllib.parse.urlencode(fields).encode(),
                                 headers={"Content-Type": "application/x-www-form-urlencoded"})
    return json.load(urllib.request.urlopen(req))


def login(client: dict) -> str:
    """Yerel adrese dönen tarayıcı girişi; yenileme anahtarını saklar."""
    got: dict = {}
    state = secrets.token_urlsafe(16)

    class Handler(http.server.BaseHTTPRequestHandler):
        def do_GET(self):
            q = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
            ok = q.get("state", [""])[0] == state and "code" in q
            if ok:
                got["code"] = q["code"][0]
            elif "error" in q:
                got["error"] = q["error"][0]
            self.send_response(200)
            self.send_header("Content-Type", "text/plain; charset=utf-8")
            self.end_headers()
            self.wfile.write(("Pengolo: giris tamam, bu sekmeyi kapatabilirsin." if ok
                              else "Pengolo: giris basarisiz").encode())

        def log_message(self, *args):
            pass

    server = http.server.HTTPServer(("127.0.0.1", 0), Handler)
    redirect = f"http://127.0.0.1:{server.server_port}"
    url = client["auth_uri"] + "?" + urllib.parse.urlencode({
        "client_id": client["client_id"], "redirect_uri": redirect, "response_type": "code",
        "scope": SCOPES, "access_type": "offline", "prompt": "consent", "state": state,
    })
    print("Tarayıcıda Google girişi açılıyor. Açılmazsa bu adresi aç:\n" + url, flush=True)
    subprocess.run(["open", url])
    while "code" not in got and "error" not in got:
        server.handle_request()
    if "error" in got:
        sys.exit("Giriş başarısız: " + got["error"])
    tokens = post_form(client["token_uri"], {
        "code": got["code"], "client_id": client["client_id"], "client_secret": client["client_secret"],
        "redirect_uri": redirect, "grant_type": "authorization_code",
    })
    fd = os.open(TOKEN_FILE, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, "w") as f:
        json.dump({"refresh_token": tokens["refresh_token"]}, f)
    return tokens["access_token"]


def token() -> str:
    client = json.load(open(CLIENT_FILE))["installed"]
    if os.path.exists(TOKEN_FILE):
        try:
            return post_form(client["token_uri"], {
                "refresh_token": json.load(open(TOKEN_FILE))["refresh_token"],
                "client_id": client["client_id"], "client_secret": client["client_secret"],
                "grant_type": "refresh_token",
            })["access_token"]
        except urllib.error.HTTPError:
            pass  # süresi dolmuş ya da geri alınmış: yeniden giriş
    return login(client)


def ensure_api() -> None:
    """Analytics Admin API, OAuth istemcisinin projesinde açık olmalı (kota oraya yazılır)."""
    project = json.load(open(CLIENT_FILE))["installed"]["project_id"]
    name = f"projects/{project}/services/analyticsadmin.googleapis.com"
    base = "https://serviceusage.googleapis.com/v1"
    headers = {"Authorization": f"Bearer {TOKEN}", "Content-Type": "application/json"}
    state = json.load(urllib.request.urlopen(urllib.request.Request(f"{base}/{name}", headers=headers)))["state"]
    if state == "ENABLED":
        return
    print(f"Analytics Admin API {project} projesinde açılıyor...", flush=True)
    urllib.request.urlopen(urllib.request.Request(f"{base}/{name}:enable", data=b"{}", method="POST", headers=headers))
    time.sleep(20)  # açılması birkaç saniye sürer


def call(method: str, path: str, body=None):
    req = urllib.request.Request(
        f"{API}/{path}",
        method=method,
        data=json.dumps(body).encode() if body is not None else None,
        headers={
            "Authorization": f"Bearer {TOKEN}",
            "Content-Type": "application/json",
        },
    )
    try:
        with urllib.request.urlopen(req) as res:
            return json.load(res)
    except urllib.error.HTTPError as err:
        sys.exit(f"{method} {path} → {err.code}\n{err.read().decode()}")


def list_all(kind: str, key: str):
    items, page = [], ""
    while True:
        data = call("GET", f"{PROPERTY}/{kind}?pageSize=200" + (f"&pageToken={page}" if page else ""))
        items += data.get(key, [])
        page = data.get("nextPageToken", "")
        if not page:
            return items


def main() -> None:
    dry = "--dry-run" in sys.argv
    dims = {(d["parameterName"], d["scope"]) for d in list_all("customDimensions", "customDimensions")}
    mets = {m["parameterName"] for m in list_all("customMetrics", "customMetrics")}

    todo = []
    for param, name, desc in EVENT_DIMENSIONS:
        if (param, "EVENT") not in dims:
            todo.append(("customDimensions", {"parameterName": param, "displayName": name, "description": desc, "scope": "EVENT"}))
    for param, name, desc in USER_DIMENSIONS:
        if (param, "USER") not in dims:
            todo.append(("customDimensions", {"parameterName": param, "displayName": name, "description": desc, "scope": "USER"}))
    for param, name, desc, unit in EVENT_METRICS:
        if param not in mets:
            todo.append(("customMetrics", {"parameterName": param, "displayName": name, "description": desc, "scope": "EVENT", "measurementUnit": unit}))

    print(f"Var olan: {len(dims)} boyut, {len(mets)} metrik. Eklenecek: {len(todo)}")
    for kind, body in todo:
        print(f"  + {kind[6:-1].lower():9} {body['scope']:5} {body['parameterName']}")
        if not dry:
            call("POST", f"{PROPERTY}/{kind}", body)
    print("Bitti." if not dry else "Deneme: hiçbir şey yazılmadı.")


if __name__ == "__main__":
    TOKEN = token()
    ensure_api()
    main()
