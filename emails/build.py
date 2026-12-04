#!/usr/bin/env python3
"""Builds the Divine Trinity sign-in e-mails for Supabase Auth.

Run:  python3 emails/build.py
Writes emails/supabase/*.html (paste into Supabase > Authentication > Emails)
and emails/preview.html (open in a browser to see every e-mail in every language),
plus emails/demo/<name>-<lang>.html, shown by the site's e-mail preview (demo.js).

Each template holds all four site languages (en, th, zh, zht). Supabase picks the
one matching the user's saved language (user_metadata.lang, set by auth.js);
anyone without a saved language gets English.
"""
import html, json, pathlib

ROOT = pathlib.Path(__file__).resolve().parent
SITE = "https://lallunia.github.io/divine-trinity/"
LOGO = SITE + "brand/email-logo.png"
LANGS = ["en", "th", "zh", "zht"]
FONT = {
    "en": "'Helvetica Neue',Helvetica,Arial,sans-serif",
    "th": "'Noto Sans Thai','Thonburi','Leelawadee UI',Tahoma,sans-serif",
    "zh": "'PingFang SC','Microsoft YaHei','Noto Sans SC',sans-serif",
    "zht": "'PingFang TC','Microsoft JhengHei','Noto Sans TC',sans-serif",
}

COMMON = {
    "en":  {"ignore": "Did not ask for this? You can safely ignore this e-mail. Nothing changes until the link is opened.",
            "fallback": "If the button does not work, copy this link into your browser:",
            "valid": "For your safety the link works once and expires after 1 hour.",
            "foot": "Divine Trinity · Astrology, tarot and your three cards", "visit": "Visit Divine Trinity"},
    "th":  {"ignore": "หากคุณไม่ได้ขอสิ่งนี้ ไม่ต้องทำอะไร ไม่มีอะไรเปลี่ยนแปลงจนกว่าจะเปิดลิงก์",
            "fallback": "หากปุ่มใช้ไม่ได้ ให้คัดลอกลิงก์นี้ไปวางในเบราว์เซอร์:",
            "valid": "เพื่อความปลอดภัย ลิงก์ใช้ได้ครั้งเดียวและหมดอายุใน 1 ชั่วโมง",
            "foot": "Divine Trinity · โหราศาสตร์ ไพ่ทาโรต์ และไพ่สามใบของคุณ", "visit": "ไปที่ Divine Trinity"},
    "zh":  {"ignore": "如果这不是你的操作，请忽略此邮件。在打开链接之前，一切都不会改变。",
            "fallback": "如果按钮无法使用，请将此链接复制到浏览器：",
            "valid": "为了安全，此链接只能使用一次，并在 1 小时后失效。",
            "foot": "Divine Trinity · 占星、塔罗与你的三张牌", "visit": "访问 Divine Trinity"},
    "zht": {"ignore": "如果這不是你的操作，請忽略此郵件。在開啟連結之前，一切都不會改變。",
            "fallback": "如果按鈕無法使用，請將此連結複製到瀏覽器：",
            "valid": "為了安全，此連結只能使用一次，並在 1 小時後失效。",
            "foot": "Divine Trinity · 占星、塔羅與你的三張牌", "visit": "前往 Divine Trinity"},
}

# Supabase template name -> per-language texts. {new} is replaced by the new address.
EMAILS = {
    "confirm-signup": {
        "supabase": "Confirm sign up", "link": "{{ .ConfirmationURL }}",
        "subject": "Divine Trinity · Confirm your e-mail / ยืนยันอีเมล / 确认邮箱",
        "en":  ("Your sky is waiting", "Welcome to Divine Trinity", "Confirm your e-mail address to open your account. Your birth chart, readings and cards will be saved there, on every device.", "Confirm my e-mail"),
        "th":  ("ท้องฟ้าของคุณรออยู่", "ยินดีต้อนรับสู่ Divine Trinity", "ยืนยันอีเมลของคุณเพื่อเปิดใช้งานบัญชี ผังดวง คำทำนาย และไพ่ของคุณจะถูกบันทึกไว้ที่นั่น ใช้ได้ทุกอุปกรณ์", "ยืนยันอีเมล"),
        "zh":  ("你的星空在等你", "欢迎来到 Divine Trinity", "确认你的邮箱以启用账户。你的星盘、解读和牌都会保存在那里，所有设备都能使用。", "确认邮箱"),
        "zht": ("你的星空在等你", "歡迎來到 Divine Trinity", "確認你的電子郵件以啟用帳戶。你的星盤、解讀和牌都會保存在那裡，所有裝置都能使用。", "確認電子郵件"),
    },
    "reset-password": {
        "supabase": "Reset password", "link": "{{ .ConfirmationURL }}",
        "subject": "Divine Trinity · New password / รหัสผ่านใหม่ / 新密码",
        "en":  ("Password", "Choose a new password", "Someone (hopefully you) asked to reset the password for your Divine Trinity account. Open the link to choose a new one.", "Choose new password"),
        "th":  ("รหัสผ่าน", "ตั้งรหัสผ่านใหม่", "มีคำขอตั้งรหัสผ่านใหม่สำหรับบัญชี Divine Trinity ของคุณ เปิดลิงก์เพื่อเลือกรหัสผ่านใหม่", "ตั้งรหัสผ่านใหม่"),
        "zh":  ("密码", "设置新密码", "有人（希望是你）请求重置你的 Divine Trinity 账户密码。打开链接即可设置新密码。", "设置新密码"),
        "zht": ("密碼", "設定新密碼", "有人（希望是你）請求重設你的 Divine Trinity 帳戶密碼。開啟連結即可設定新密碼。", "設定新密碼"),
    },
    "magic-link": {
        "supabase": "Magic link", "link": "{{ .ConfirmationURL }}",
        "subject": "Divine Trinity · Your sign-in link / ลิงก์เข้าสู่ระบบ / 登录链接",
        "en":  ("Sign in", "Your sign-in link", "Open the link to sign in to Divine Trinity. No password needed.", "Sign in"),
        "th":  ("เข้าสู่ระบบ", "ลิงก์เข้าสู่ระบบของคุณ", "เปิดลิงก์เพื่อเข้าสู่ Divine Trinity โดยไม่ต้องใช้รหัสผ่าน", "เข้าสู่ระบบ"),
        "zh":  ("登录", "你的登录链接", "打开链接即可登录 Divine Trinity，无需密码。", "登录"),
        "zht": ("登入", "你的登入連結", "開啟連結即可登入 Divine Trinity，不需密碼。", "登入"),
    },
    "change-email": {
        "supabase": "Change email address", "link": "{{ .ConfirmationURL }}",
        "subject": "Divine Trinity · Confirm new e-mail / ยืนยันอีเมลใหม่ / 确认新邮箱",
        "en":  ("Account", "Confirm your new e-mail", "You asked to use {new} for your Divine Trinity account. Confirm the change to keep everything in your sky.", "Confirm new e-mail"),
        "th":  ("บัญชี", "ยืนยันอีเมลใหม่", "คุณขอเปลี่ยนไปใช้ {new} สำหรับบัญชี Divine Trinity ยืนยันการเปลี่ยนแปลงเพื่อเก็บทุกอย่างไว้ในท้องฟ้าของคุณ", "ยืนยันอีเมลใหม่"),
        "zh":  ("账户", "确认新邮箱", "你请求将 Divine Trinity 账户邮箱改为 {new}。请确认此更改。", "确认新邮箱"),
        "zht": ("帳戶", "確認新電子郵件", "你請求將 Divine Trinity 帳戶電子郵件改為 {new}。請確認此變更。", "確認新電子郵件"),
    },
    "invite": {
        "supabase": "Invite user", "link": "{{ .ConfirmationURL }}",
        "subject": "Divine Trinity · You are invited / คำเชิญ / 邀请",
        "en":  ("Invitation", "You are invited to Divine Trinity", "Accept the invitation to create your account and start your own sky: birth chart, tarot and your three cards.", "Accept invitation"),
        "th":  ("คำเชิญ", "คุณได้รับเชิญสู่ Divine Trinity", "ตอบรับคำเชิญเพื่อสร้างบัญชีและเริ่มท้องฟ้าของคุณเอง ทั้งผังดวง ไพ่ทาโรต์ และไพ่สามใบของคุณ", "ตอบรับคำเชิญ"),
        "zh":  ("邀请", "你受邀加入 Divine Trinity", "接受邀请以创建账户，开启你自己的星空：星盘、塔罗和你的三张牌。", "接受邀请"),
        "zht": ("邀請", "你受邀加入 Divine Trinity", "接受邀請以建立帳戶，開啟你自己的星空：星盤、塔羅和你的三張牌。", "接受邀請"),
    },
}

# Demo-only e-mails: shown in the site's e-mail preview, never pasted into Supabase and never sent.
# Real sending needs a company, a sender address and an SMTP service (see README).
DEMO_EMAILS = {
    "receipt": {
        "name": "Credit receipt (demo)", "link": SITE + "index.html#account",
        "en":  ("Receipt · demo", "Thank you for your order", "Order DT-DEMO-0001 · 300 credits. This is how a receipt will look once payments open. During the beta nothing is charged and no credits are added.", "See my credits",
                "Seller details, VAT and the right of withdrawal are added here when the company is registered.", "Questions about an order? Reply to this e-mail once the contact address is added."),
        "th":  ("ใบเสร็จ · ตัวอย่าง", "ขอบคุณสำหรับคำสั่งซื้อ", "คำสั่งซื้อ DT-DEMO-0001 · 300 เครดิต นี่คือหน้าตาของใบเสร็จเมื่อเปิดการชำระเงิน ระหว่างช่วงเบต้าไม่มีการเรียกเก็บเงินและไม่มีการเพิ่มเครดิต", "ดูเครดิตของฉัน",
                "ข้อมูลผู้ขาย ภาษีมูลค่าเพิ่ม และสิทธิ์การยกเลิก จะเพิ่มที่นี่เมื่อจดทะเบียนบริษัทแล้ว", "มีคำถามเกี่ยวกับคำสั่งซื้อ ตอบกลับอีเมลนี้ได้เมื่อมีที่อยู่ติดต่อแล้ว"),
        "zh":  ("收据 · 演示", "感谢你的订单", "订单 DT-DEMO-0001 · 300 积分。这是开放付款后收据的样子。测试期间不会扣款，也不会增加积分。", "查看我的积分",
                "公司注册后，这里会加上卖方信息、增值税和退货权说明。", "对订单有疑问？添加联系地址后可直接回复此邮件。"),
        "zht": ("收據 · 示範", "感謝你的訂單", "訂單 DT-DEMO-0001 · 300 積分。這是開放付款後收據的樣子。測試期間不會扣款，也不會增加積分。", "查看我的積分",
                "公司註冊後，這裡會加上賣方資訊、增值稅和退貨權說明。", "對訂單有疑問？新增聯絡地址後可直接回覆此郵件。"),
    },
}

def block(lang, texts, link, new_email):
    eyebrow, title, body, button = (html.escape(x) for x in texts[:4])
    body = body.replace("{new}", '<span style="color:#EEF2F7;font-weight:600">' + new_email + "</span>")
    c = {k: html.escape(v) for k, v in COMMON[lang].items()}
    if len(texts) > 4: c["valid"], c["ignore"] = html.escape(texts[4]), html.escape(texts[5])
    f = FONT[lang]
    ls = "0" if lang != "en" else ".3em"
    return f"""
<tr><td align="center" style="padding:6px 36px 0 36px;font-family:{f};font-size:11px;letter-spacing:{ls};text-transform:uppercase;color:#B7A7DA">{eyebrow}</td></tr>
<tr><td align="center" style="padding:12px 36px 0 36px;font-family:Georgia,'Times New Roman',{f};font-size:26px;line-height:1.3;color:#F3F6FA">{title}</td></tr>
<tr><td align="center" style="padding:18px 40px 0 40px;font-family:{f};font-size:15px;line-height:1.65;color:#C8D1DC">{body}</td></tr>
<tr><td align="center" style="padding:30px 36px 0 36px">
  <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
    <td align="center" bgcolor="#DCD5FF" style="border-radius:999px;background:#DCD5FF;background-image:linear-gradient(90deg,#E3C0DF,#DCD5FF 50%,#A8B8FF)">
      <a href="{link}" target="_blank" style="display:inline-block;padding:15px 34px;font-family:{f};font-size:15px;font-weight:600;color:#20182B;text-decoration:none;border-radius:999px">{button}</a>
    </td></tr></table>
</td></tr>
<tr><td align="center" style="padding:18px 40px 0 40px;font-family:{f};font-size:12.5px;line-height:1.6;color:#7E8B9C">{c['valid']}</td></tr>
<tr><td style="padding:26px 40px 0 40px"><div style="height:1px;line-height:1px;background:#393345">&nbsp;</div></td></tr>
<tr><td style="padding:18px 40px 0 40px;font-family:{f};font-size:12px;line-height:1.6;color:#7E8B9C">{c['fallback']}<br>
  <a href="{link}" style="color:#A8B8FF;word-break:break-all;text-decoration:underline">{link}</a></td></tr>
<tr><td style="padding:12px 40px 0 40px;font-family:{f};font-size:12px;line-height:1.6;color:#7E8B9C">{c['ignore']}</td></tr>
<!--FOOT:{c['foot']}|{c['visit']}-->"""

def page(lang_html, title):
    return f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark"><meta name="supported-color-schemes" content="dark"><title>{title}</title></head>
<body style="margin:0;padding:0;background:#07080F" bgcolor="#07080F">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#07080F" style="background:#07080F;background-image:radial-gradient(ellipse at 50% 0%,#1D1830 0%,#07080F 60%)">
<tr><td align="center" style="padding:36px 14px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;background:#100E1B;border:1px solid #2C2840;border-radius:22px" bgcolor="#100E1B">
<tr><td align="center" style="padding:38px 36px 6px 36px">
  <img src="{LOGO}" width="64" height="64" alt="Divine Trinity" style="display:block;border:0;width:64px;height:64px">
  <div style="padding-top:12px;font-family:Georgia,'Times New Roman',serif;font-size:12px;letter-spacing:.34em;color:#C8D1DC">DIVINE TRINITY</div>
</td></tr>
{lang_html}
<tr><td style="padding:30px 0 0 0;font-size:0;line-height:0">&nbsp;</td></tr>
</table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px">
<tr><td align="center" style="padding:22px 20px 0 20px;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:11.5px;line-height:1.7;color:#5F6878">
  @@FOOT@@<br><a href="{SITE}" style="color:#9786BD;text-decoration:none">lallunia.github.io/divine-trinity</a>
</td></tr></table>
</td></tr></table>
</body></html>
"""

def foot_of(block_html):
    marker = block_html.rsplit("<!--FOOT:", 1)[1].split("-->")[0]
    return marker.split("|")[0], block_html.split("<!--FOOT:")[0]

def build():
    out = ROOT / "supabase"; out.mkdir(exist_ok=True)
    demo = ROOT / "demo"; demo.mkdir(exist_ok=True)  # one file per e-mail and language, for the site's preview
    previews, subjects = [], {}
    for key, e in EMAILS.items():
        blocks = {l: block(l, e[l], e["link"], "{{ .NewEmail }}") for l in LANGS}
        # Supabase template: one language chosen at send time from user_metadata.lang.
        # printf turns a missing value into "<nil>", so eq never compares against nil.
        parts, foots = [], []
        for i, l in enumerate(LANGS[1:]):
            foot, body = foot_of(blocks[l])
            parts.append(("{{ if" if i == 0 else "{{ else if") + f' eq $lang "{l}" }}}}' + body)
            foots.append(("{{ if" if i == 0 else "{{ else if") + f' eq $lang "{l}" }}}}' + html.escape(foot))
        en_foot, en_body = foot_of(blocks["en"])
        lang_html = '{{ $lang := printf "%v" .Data.lang }}' + "".join(parts) + "{{ else }}" + en_body + "{{ end }}"
        foot_html = "".join(foots) + "{{ else }}" + en_foot + "{{ end }}"
        tpl = page(lang_html, "Divine Trinity").replace("@@FOOT@@", foot_html)
        (out / f"{key}.html").write_text(tpl, encoding="utf-8")
        subjects[e["supabase"]] = {"file": f"supabase/{key}.html", "subject": e["subject"]}
        # Previews with sample values filled in
        for l in LANGS:
            foot, body = foot_of(blocks[l])
            p = page(body, e["supabase"]).replace("@@FOOT@@", foot)
            p = p.replace("{{ .ConfirmationURL }}", SITE + "login.html#example").replace("{{ .NewEmail }}", "new@example.com")
            previews.append((e["supabase"], l, p))
            (demo / f"{key}-{l}.html").write_text(p.replace(LOGO, "../../brand/email-logo.png"), encoding="utf-8")
    for key, e in DEMO_EMAILS.items():
        for l in LANGS:
            foot, body = foot_of(block(l, e[l], e["link"], ""))
            p = page(body, e["name"]).replace("@@FOOT@@", foot)
            previews.append((e["name"], l, p))
            (demo / f"{key}-{l}.html").write_text(p.replace(LOGO, "../../brand/email-logo.png"), encoding="utf-8")
    (ROOT / "subjects.json").write_text(json.dumps(subjects, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    frames = "\n".join(
        f'<section><h2>{html.escape(name)} · {l.upper()}</h2><iframe loading="lazy" srcdoc="{html.escape(p, quote=True)}"></iframe></section>'
        for name, l, p in previews)
    (ROOT / "preview.html").write_text(f"""<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Divine Trinity e-mails</title>
<style>body{{margin:0;padding:24px 16px;background:#05060B;color:#C8D1DC;font-family:system-ui,sans-serif}}
h1{{font-weight:500;letter-spacing:.1em;text-align:center}} main{{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,420px),1fr));gap:22px}}
h2{{font-size:13px;font-weight:500;color:#B7A7DA;margin:0 0 8px}} iframe{{width:100%;height:760px;border:1px solid #2C2840;border-radius:14px;background:#07080F}}</style></head>
<body><h1>Divine Trinity · e-mails</h1><main>{frames}</main></body></html>
""", encoding="utf-8")

if __name__ == "__main__":
    build()
    print("built", len(EMAILS), "templates")
