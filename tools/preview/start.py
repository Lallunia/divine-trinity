#!/usr/bin/env python3
"""Start or refresh a loopback-only preview. Private state survives restarting the services."""
import base64
import hashlib
import hmac
import json
import os
import re
from pathlib import Path
import secrets
import shutil
import signal
import subprocess
import sys
import time
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[2]
STATE = Path.home() / "Library/Application Support/DivineTrinityJourney"
PG = Path(os.environ.get("PREVIEW_PG_BIN", "/opt/homebrew/opt/postgresql@17/bin"))
BIN = STATE / "bin"
ORIGIN = "http://127.0.0.1:8794"
os.umask(0o077)
STATE.mkdir(parents=True, exist_ok=True)
(STATE / "sockets").mkdir(exist_ok=True)
secret_file = STATE / "secrets.json"
if not secret_file.exists():
    with secret_file.open("x") as f:
        json.dump({role:secrets.token_urlsafe(length) for role,length in [('postgres',36),('authenticator',36),('authadmin',36),('jwt',48)]},f)
keys = json.loads(secret_file.read_text())
admin_env = dict(os.environ, PGPASSWORD=keys["postgres"])
psql = [str(PG/"psql"), "-X", "-U","postgres","-h","127.0.0.1","-p","55232","-d","postgres","-v","ON_ERROR_STOP=1"]
def sql(statement, capture=False):
    return subprocess.run(psql + (["-Atq"] if capture else ["-q"]),env=admin_env,input=statement,text=True,stdout=subprocess.PIPE,check=True).stdout.strip()

def jwt(role):
    def b(value): return base64.urlsafe_b64encode(value).rstrip(b"=")
    payload = b(json.dumps({"role":role,"iss":"supabase","iat":int(time.time()),"exp":int(time.time())+86400*90}).encode())
    data=b(b'{"alg":"HS256","typ":"JWT"}') + b"." + payload
    return (data+b"."+b(hmac.digest(keys["jwt"].encode(),data,"sha256"))).decode()

def start(name, command, env, cwd=STATE, restart=False):
    pid_file=STATE/(name+".pid")
    if pid_file.exists():
        try:
            pid=int(pid_file.read_text())
            desc=subprocess.run(["ps","-p",str(pid),"-o","command="],capture_output=True,text=True).stdout
            if all(str(part) in desc for part in command):
                if not restart: return
                os.kill(pid,signal.SIGTERM)
                for _ in range(50):
                    if not subprocess.run(["ps","-p",str(pid)],stdout=subprocess.DEVNULL).returncode: time.sleep(.04)
                    else: break
        except ProcessLookupError: pass
    with (STATE/(name+".log")).open("ab") as log:
        proc=subprocess.Popen(command,env=env,cwd=cwd,stdin=subprocess.DEVNULL,stdout=log,stderr=subprocess.STDOUT,start_new_session=True)
    pid_file.write_text(str(proc.pid))

def ready(url):
    for _ in range(100):
        try:
            with urlopen(url,timeout=1) as r:
                if r.status==200: return
        except OSError: time.sleep(.15)
    raise RuntimeError("Service did not start: "+url+". See private logs in "+str(STATE))

if not (STATE/"pg/PG_VERSION").exists():
    pw=STATE/"init.pw"
    try:
        pw.write_text(keys["postgres"])
        subprocess.run([PG/"initdb","-D",STATE/"pg","-U","postgres","--pwfile",pw,"--auth=scram-sha-256","--encoding=UTF8","--locale=C"],check=True,stdout=subprocess.DEVNULL)
    finally: pw.unlink(missing_ok=True)
if subprocess.run([PG/"pg_isready","-h","127.0.0.1","-p","55232"],stdout=subprocess.DEVNULL).returncode:
    # Private Unix socket directory and loopback TCP require a password.
    config=STATE/"pg/postgresql.conf"
    if "port = 55232" not in config.read_text():
        with config.open("a") as out: out.write("\nlisten_addresses = '127.0.0.1'\nport = 55232\nunix_socket_directories = '"+str(STATE/"sockets").replace("'","''")+"'\n")
    subprocess.run([PG/"pg_ctl","-D",STATE/"pg","-l",STATE/"postgres.log","-w","start"],check=True,stdout=subprocess.DEVNULL)
if sql("select count(*) from pg_roles where rolname='authenticator';",True)=="0":
    sql("""begin;
    create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
    create role authenticator login noinherit password '%s'; grant anon, authenticated, service_role to authenticator;
    create role supabase_auth_admin login password '%s'; create schema auth authorization supabase_auth_admin;
    alter role supabase_auth_admin set search_path to auth;
    grant usage on schema auth to anon,authenticated,service_role;
    alter default privileges in schema public grant all on tables to service_role;
    alter default privileges in schema public grant all on sequences to service_role;
    alter default privileges in schema public revoke execute on functions from public;
    grant usage on schema public to anon,authenticated,service_role;
    grant create on database postgres to supabase_auth_admin;
    create extension if not exists pgcrypto;
    commit;""" % (keys['authenticator'],keys['authadmin']))
start('mail',[str(BIN/'mailpit'),'--listen','127.0.0.1:55236','--smtp','127.0.0.1:55235'],os.environ.copy())
authenv=dict(os.environ,API_EXTERNAL_URL=ORIGIN+"/auth/v1",GOTRUE_API_HOST='127.0.0.1',GOTRUE_API_PORT='55234',GOTRUE_SITE_URL=ORIGIN,
    GOTRUE_URI_ALLOW_LIST=ORIGIN+'/**',GOTRUE_JWT_SECRET=keys['jwt'],GOTRUE_JWT_AUD='authenticated',GOTRUE_JWT_DEFAULT_GROUP_NAME='authenticated',
    GOTRUE_DB_DRIVER='postgres',GOTRUE_DB_DATABASE_URL='postgres://supabase_auth_admin:'+keys['authadmin']+'@127.0.0.1:55232/postgres?sslmode=disable',
    GOTRUE_DB_NAMESPACE='auth',GOTRUE_DB_MIGRATIONS_PATH=str(BIN/'migrations'),DB_NAMESPACE='auth',
    GOTRUE_EXTERNAL_EMAIL_ENABLED='true',GOTRUE_MAILER_AUTOCONFIRM='false',GOTRUE_SMTP_HOST='127.0.0.1',GOTRUE_SMTP_PORT='55235',
    GOTRUE_SMTP_ADMIN_EMAIL='preview@example.test',GOTRUE_MAILER_URLPATHS_CONFIRMATION='/auth/v1/verify',GOTRUE_MAILER_URLPATHS_RECOVERY='/auth/v1/verify',GOTRUE_SMTP_SENDER_NAME='Divine Trinity Preview',
    GOTRUE_RATE_LIMIT_EMAIL_SENT='100',GOTRUE_SMTP_MAX_FREQUENCY='1s')
start('auth',[str(BIN/'auth')],authenv,BIN,restart='--restart-auth' in sys.argv)
ready('http://127.0.0.1:55234/health')
def migrate(file, force=False):
    digest=hashlib.sha256(file.read_bytes()).hexdigest()
    existing=sql("select digest from preview_local.migrations where name='"+file.name+"';",True)
    if existing==digest and not force: return False
    script=file.read_text()
    # Run each file and its version marker in a single transaction.
    script=re.sub(r"(?im)^begin;[ \t]*$", "", script, count=1) if re.search(r"(?im)^commit;[ \t]*$",script) else script
    script=re.sub(r"(?im)^commit;[ \t]*$", "", script)
    sql("begin;\n"+script+"\ninsert into preview_local.migrations values ('"+file.name+"','"+digest+"') on conflict(name) do update set digest=excluded.digest;\ncommit;")
    print("Applied",file.name,flush=True)
    return True
sql("create schema if not exists preview_local; create table if not exists preview_local.migrations(name text primary key,digest text not null);")
migrate(ROOT/'tools/preview/baseline.sql')
migrate(ROOT/'supabase/beta-krediter.sql')
sql("grant select on public.dt_wallet,public.dt_credit_log to authenticated; grant execute on function public.adm_is_owner(),public.trn_my_credits() to authenticated; grant execute on all functions in schema public to service_role;")
release_changed=False
for name in ['preview-identity.sql','journey-readings.sql','preview-credits.sql']:
    if migrate(ROOT/'supabase'/name):
        release_changed=True
migrate(ROOT/'supabase'/'journey-compatibility.sql', force=release_changed)
sql("notify pgrst,'reload schema';")
restenv=dict(os.environ,PGRST_DB_URI='postgres://authenticator:'+keys['authenticator']+'@127.0.0.1:55232/postgres',
    PGRST_DB_SCHEMAS='public',PGRST_DB_ANON_ROLE='anon',PGRST_JWT_SECRET=keys['jwt'],PGRST_SERVER_HOST='127.0.0.1',PGRST_SERVER_PORT='55233')
start('rest',[shutil.which('postgrest')],restenv)
ready('http://127.0.0.1:55233/')
web_env=dict(os.environ,SUPABASE_ANON_KEY=jwt('anon'),SUPABASE_SERVICE_ROLE_KEY=jwt('service_role'))
if not web_env.get('OPENAI_API_KEY'):
    keypath=ROOT.parent/'trinorya/.env.local'
    for line in (keypath.read_text().splitlines() if keypath.exists() else []):
        name,sep,value=line.strip().partition('=')
        if sep and name.removeprefix('export ').strip()=='OPENAI_API_KEY':
            web_env['OPENAI_API_KEY']=value.strip().strip(chr(34)+chr(39))
if not web_env.get('OPENAI_API_KEY'): sys.exit("Provide OPENAI_API_KEY to the preview process.")
start('site',[shutil.which('node'),str(ROOT/'tools/preview/server.mjs')],web_env,ROOT,restart=True)
ready(ORIGIN+'/auth-config.js')
print("Journey preview", ORIGIN, "· confirmation inbox http://127.0.0.1:55236")
