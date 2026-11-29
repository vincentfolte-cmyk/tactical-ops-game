import os, sqlite3, secrets, hashlib, hmac, smtplib, time, json
from email.message import EmailMessage
from datetime import datetime, timezone
from fastapi import FastAPI, HTTPException, Header
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, EmailStr, Field

DB = os.getenv("DATABASE_PATH", "game.db")
APP_SECRET = os.getenv("APP_SECRET", "CHANGE_THIS_SECRET_BEFORE_DEPLOYMENT")
CODE_TTL = 600
app = FastAPI(title="Tactical Shooter API")
app.add_middleware(CORSMiddleware, allow_origins=os.getenv("ALLOWED_ORIGINS","*").split(","), allow_credentials=False, allow_methods=["*"], allow_headers=["*"])

def db():
    c=sqlite3.connect(DB); c.row_factory=sqlite3.Row
    c.execute("""CREATE TABLE IF NOT EXISTS users(
      id INTEGER PRIMARY KEY, email TEXT UNIQUE NOT NULL, username TEXT UNIQUE,
      password_hash TEXT NOT NULL, verified INTEGER DEFAULT 0, code_hash TEXT,
      code_expires INTEGER, level INTEGER DEFAULT 1, xp REAL DEFAULT 0,
      progress TEXT DEFAULT '{}', created_at TEXT)""")
    c.commit(); return c

def hash_password(p, salt=None):
    salt = salt or secrets.token_bytes(16)
    digest=hashlib.pbkdf2_hmac("sha256", p.encode(), salt, 310000)
    return salt.hex()+":"+digest.hex()

def check_password(p, stored):
    try:
        s,d=stored.split(":"); return hmac.compare_digest(hashlib.pbkdf2_hmac("sha256",p.encode(),bytes.fromhex(s),310000).hex(),d)
    except Exception: return False

def token(uid):
    raw=f"{uid}:{int(time.time())+60*60*24*30}"
    sig=hmac.new(APP_SECRET.encode(),raw.encode(),hashlib.sha256).hexdigest()
    return raw+":"+sig

def user_from_token(auth):
    if not auth or not auth.startswith("Bearer "): raise HTTPException(401,"Bitte anmelden.")
    try:
        uid,exp,sig=auth[7:].split(":")
        raw=f"{uid}:{exp}"
        expected=hmac.new(APP_SECRET.encode(),raw.encode(),hashlib.sha256).hexdigest()
        if int(exp)<time.time() or not hmac.compare_digest(sig,expected): raise ValueError()
        return int(uid)
    except Exception: raise HTTPException(401,"Sitzung ungültig oder abgelaufen.")

def send_code(email, code):
    # Resend is the simplest hosted option; SMTP remains supported as fallback.
    resend_key=os.getenv("RESEND_API_KEY")
    sender=os.getenv("EMAIL_FROM") or os.getenv("SMTP_FROM")
    if resend_key:
        if not sender:
            raise RuntimeError("EMAIL_FROM fehlt. Bitte einen bestätigten Absender konfigurieren.")
        import urllib.request
        payload=json.dumps({"from": sender, "to": [email], "subject": "Dein Tactical Ops Bestätigungscode", "text": f"Dein Bestätigungscode lautet: {code}\\nEr ist 10 Minuten gültig."}).encode("utf-8")
        req=urllib.request.Request("https://api.resend.com/emails", data=payload, headers={"Authorization": f"Bearer {resend_key}", "Content-Type": "application/json"}, method="POST")
        with urllib.request.urlopen(req, timeout=15) as response:
            if response.status not in (200, 201, 202):
                raise RuntimeError(f"E-Mail-Anbieter meldet HTTP {response.status}")
        return True
    host=os.getenv("SMTP_HOST")
    if not host:
        print("[EMAIL] Kein Maildienst konfiguriert; Bestätigungscode wurde nicht versendet.")
        return False
    user=os.getenv("SMTP_USER")
    password=os.getenv("SMTP_PASSWORD")
    if not sender or not user or not password:
        raise RuntimeError("SMTP_FROM/EMAIL_FROM, SMTP_USER oder SMTP_PASSWORD fehlt.")
    msg=EmailMessage(); msg["Subject"]="Dein Tactical Ops Bestätigungscode"; msg["From"]=sender; msg["To"]=email
    msg.set_content(f"Dein Bestätigungscode lautet: {code}\\nEr ist 10 Minuten gültig.")
    with smtplib.SMTP(host,int(os.getenv("SMTP_PORT","587")),timeout=15) as smtp:
        smtp.starttls(); smtp.login(user,password); smtp.send_message(msg)
    return True
class Register(BaseModel):
    email: EmailStr
    password: str = Field(min_length=10, max_length=128)
class Verify(BaseModel):
    email: EmailStr
    code: str = Field(pattern=r"^[0-9]{6}$")
    username: str = Field(min_length=3, max_length=20, pattern=r"^[A-Za-z0-9_]+$")
class Login(BaseModel):
    email: EmailStr
    password: str
class Save(BaseModel):
    level: int = Field(ge=1, le=999)
    xp: float = Field(ge=0, le=100)
    progress: dict

@app.post("/api/register")
def register(x:Register):
    c=db()
    if c.execute("SELECT id FROM users WHERE email=?",(x.email.lower(),)).fetchone():
        c.close(); raise HTTPException(409,"Diese E-Mail ist bereits registriert.")
    code=f"{secrets.randbelow(1000000):06d}"
    cur=c.execute("INSERT INTO users(email,password_hash,code_hash,code_expires,created_at) VALUES(?,?,?,?,?)",
      (x.email.lower(),hash_password(x.password),hashlib.sha256(code.encode()).hexdigest(),int(time.time())+CODE_TTL,datetime.now(timezone.utc).isoformat()))
    user_id=cur.lastrowid
    c.commit(); c.close()
    try:
        delivered=send_code(x.email,code)
    except Exception as e:
        c=db(); c.execute("DELETE FROM users WHERE id=? AND verified=0",(user_id,)); c.commit(); c.close()
        print(f"[EMAIL ERROR] {type(e).__name__}: {e}")
        raise HTTPException(502,"E-Mail konnte nicht versendet werden. Bitte Maildienst und Absender auf Render prüfen.")
    if not delivered:
        c=db(); c.execute("DELETE FROM users WHERE id=? AND verified=0",(user_id,)); c.commit(); c.close()
        return {"ok":False,"message":"Es wurde KEINE E-Mail gesendet. Auf Render fehlt noch die Konfiguration von RESEND_API_KEY und EMAIL_FROM (oder SMTP)." }
    return {"ok":True,"message":"Bestätigungscode wurde gesendet. Er ist 10 Minuten gültig."}

@app.post("/api/verify")
def verify(x:Verify):
    c=db(); u=c.execute("SELECT * FROM users WHERE email=?",(x.email.lower(),)).fetchone()
    if not u or u["verified"] or not u["code_hash"] or u["code_expires"]<time.time() or not hmac.compare_digest(u["code_hash"],hashlib.sha256(x.code.encode()).hexdigest()):
        c.close(); raise HTTPException(400,"Code ungültig oder abgelaufen.")
    if c.execute("SELECT id FROM users WHERE username=?",(x.username,)).fetchone():
        c.close(); raise HTTPException(409,"Dieser Benutzername ist bereits vergeben.")
    c.execute("UPDATE users SET verified=1,username=?,code_hash=NULL,code_expires=NULL WHERE id=?",(x.username,u["id"]))
    c.commit(); t=token(u["id"]); c.close()
    return {"token":t,"username":x.username}

@app.post("/api/login")
def login(x:Login):
    c=db(); u=c.execute("SELECT * FROM users WHERE email=?",(x.email.lower(),)).fetchone(); c.close()
    if not u or not check_password(x.password,u["password_hash"]): raise HTTPException(401,"E-Mail oder Passwort falsch.")
    if not u["verified"]: raise HTTPException(403,"Bitte zuerst deine E-Mail bestätigen.")
    return {"token":token(u["id"]),"username":u["username"]}

@app.get("/api/me")
def me(authorization:str|None=Header(default=None)):
    uid=user_from_token(authorization); c=db(); u=c.execute("SELECT username,level,xp,progress FROM users WHERE id=?",(uid,)).fetchone(); c.close()
    if not u: raise HTTPException(404,"Konto nicht gefunden.")
    return {"username":u["username"],"level":u["level"],"xp":u["xp"],"progress":json.loads(u["progress"])}

@app.put("/api/progress")
def save(x:Save, authorization:str|None=Header(default=None)):
    uid=user_from_token(authorization); c=db()
    c.execute("UPDATE users SET level=?,xp=?,progress=? WHERE id=?",(x.level,x.xp,json.dumps(x.progress),uid))
    c.commit(); c.close(); return {"ok":True}

@app.get("/api/health")
def health(): return {"status":"ok"}

app.mount("/", StaticFiles(directory="web", html=True), name="web")
