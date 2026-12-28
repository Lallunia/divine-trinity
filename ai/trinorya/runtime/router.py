"""Pure reference planner; does not execute tools, models, draws, or charges.
Use trusted server-side consent and budget fields, not model-generated booleans.
"""
import json
import re
import sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
REG = json.loads((ROOT / 'registry.json').read_text(encoding='utf-8'))
ALIASES = {
    'tarot': ('tarot', 'ไพ่ทาโรต์', 'ไพ่ยิปซี'),
    'oracle': ('oracle card', 'oracle cards', 'oracle deck', 'celestial oracle', 'orakelkort', 'ไพ่ออราเคิล', '神谕卡', '神諭卡'),
    'lenormand': ('lenormand', 'ไพ่เลอนอร์มองด์', '雷诺曼', '雷諾曼'),
    'western-astrology': ('western astrology', 'natal chart', 'birth chart', 'birthchart', 'födelsehoroskop', 'födelsekarta'),
    'predictive-astrology': ('transits', 'solar return', 'secondary progressions'),
    'relationship-astrology': ('synastry', 'composite chart', 'synastri'),
    'bazi': ('bazi', 'ba zi', 'four pillars', '八字', 'ปาจื้อ'),
    'zi-wei': ('zi wei dou shu', 'zi wei', 'ziwei', 'purple star astrology', '紫微斗數', '紫微斗数'),
    'vedic': ('vedic astrology', 'jyotish', 'nakshatra', 'vimshottari'),
    'thai-astrology': ('thai astrology', 'seven numbers nine bases', 'เลข 7 ตัว 9 ฐาน', 'โหราศาสตร์ไทย'),
    'numerology': ('numerology', 'life path number', 'personal year number', 'destiny matrix', 'livsvägstal', 'numerologi', 'เลขศาสตร์'),
    'feng-shui': ('feng shui', 'fengshui', 'ฮวงจุ้ย'),
    'i-ching': ('i ching', 'i-ching', 'yijing', 'yi jing', 'book of changes', 'förändringarnas bok', 'hexagram', '易經', '易经', 'อี้จิง'),
    'runes': ('rune reading', 'runes', 'rune', 'elder futhark', '卢恩符文', '盧恩符文', 'runor', 'runorakel', 'อักษรรูน', 'หินรูน'),
    'astronomy-time': ('astronomy', 'ephemeris', 'ephemerides', 'moon phases', 'astronomi'),
}
MODES = {'reading','education','calculation','followup','comparison','personal-trinity','daily-card'}

def detect(text):
    text = text.casefold() if isinstance(text, str) else ''
    found = [m for m, aliases in ALIASES.items() if any(re.search(r'(?<!\w)'+re.escape(a.casefold())+r'(?!\w)',text) if a.isascii() else a.casefold() in text for a in aliases)]
    # These are subtypes of Western astrology, not separate traditions.
    if ('predictive-astrology' in found or 'relationship-astrology' in found) and 'western-astrology' in found:
        found.remove('western-astrology')
    return found

def tradition(m):
    return 'western-astrology' if m in ('predictive-astrology','relationship-astrology') else m

def positive_int(n):
    return n if type(n) is int and n>0 else 0

def plan(req):
    if not isinstance(req, dict):
        raise TypeError('Expected request object')
    mode=req.get('mode','reading')
    if 'methods' in req:
        raw=req['methods']
        methods=list(dict.fromkeys(raw)) if isinstance(raw,list) and all(isinstance(m,str) for m in raw) else ['invalid']
    else:
        methods=detect(req.get('text',''))
    base=list(REG['always'])
    p={'status':'ready','skills':base,'methods':methods,'subagents':[],'limitations':[],'registry_version':REG['version']}
    def stop(status):
        p['status']=status
        return p
    def add(*ids):
        for id in ids:
            if id not in base: base.append(id)
    if req.get('high_stakes') is True: return stop('grounded_support_only')
    if not isinstance(mode, str) or mode not in MODES: return stop('unsupported_mode')
    if any(m not in REG['methods'] for m in methods): return stop('unsupported_method')
    if (req.get('extra_draw_requested') is True and req.get('extra_draw_consent') is not True) or (req.get('charge_required') is True and req.get('charge_consent') is not True): return stop('needs_scope_consent')
    if mode=='personal-trinity':
        if any(m not in ('tarot','western-astrology') for m in methods): return stop('unsupported_method')
        methods=['tarot','western-astrology']; p['methods']=methods
        add('trinorya-personal-trinity')
    elif mode=='daily-card':
        if any(m!='tarot' for m in methods): return stop('unsupported_method')
        methods=['tarot']; p['methods']=methods
        add('trinorya-daily-card')
    elif not methods: return stop('needs_method')
    elif len({tradition(m) for m in methods})>1 and mode!='comparison':
        if req.get('combined_consent') is not True: return stop('needs_combination_consent')
        add('trinorya-cross-system')
    for m in methods: add(REG['methods'][m])
    if any(m in ('predictive-astrology','relationship-astrology') for m in methods): add('trinorya-western-astrology')
    if any(m in REG['method_calculation'] for m in methods):
        add('trinorya-astronomy-time','trinorya-calculation-validator')
        if req.get('birth_time_known') is False and any(m in ('western-astrology','predictive-astrology','relationship-astrology','bazi','vedic','zi-wei','thai-astrology') for m in methods):
            p['limitations'].append('birth_time_dependent_features_unavailable')
    if req.get('image_present') is True: add('trinorya-card-vision')
    if mode=='followup': add('trinorya-continuation','trinorya-reading-memory')
    if req.get('complexity')=='high' and req.get('subagents_allowed') is True:
        cap=min(positive_int(req.get('max_subagents')),positive_int(req.get('delegation_budget')))
        candidates=[{'role':m+'-specialist','method':m,'skill':REG['methods'][m]} for m in methods]
        if any(m in REG['method_calculation'] for m in methods): candidates.append({'role':'calculation-verifier','skill':'trinorya-calculation-validator'})
        candidates.append({'role':'evidence-auditor','skill':'trinorya-reading-audit'})
        if cap:
            add('trinorya-subagent-orchestration')
            p['subagents']=candidates[:cap]
    return p

if __name__=='__main__':
    req=json.load(sys.stdin)
    print(json.dumps(plan(req),indent=2,ensure_ascii=False))
