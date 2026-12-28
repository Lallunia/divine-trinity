import json, sys, unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'runtime'))
from router import plan

class RoutingTests(unittest.TestCase):
    def test_tarot_default(self):
        p=plan({'methods':['tarot'],'mode':'reading'})
        self.assertIn('trinorya-tarot',p['skills']); self.assertNotIn('trinorya-bazi',p['skills']); self.assertEqual(p['status'],'ready')
    def test_combination_requires_explicit_consent(self):
        p=plan({'methods':['tarot','bazi'],'mode':'reading'})
        self.assertEqual(p['status'],'needs_combination_consent'); self.assertEqual(p['subagents'],[])
    def test_authorized_complex_can_delegate(self):
        p=plan({'methods':['tarot','bazi'],'mode':'reading','combined_consent':True,'complexity':'high','subagents_allowed':True,'max_subagents':2,'delegation_budget':2})
        self.assertIn('trinorya-cross-system',p['skills']); self.assertEqual(len(p['subagents']),2)
    def test_simple_does_not_delegate(self):
        p=plan({'methods':['tarot'],'mode':'reading','subagents_allowed':True,'max_subagents':3,'delegation_budget':3})
        self.assertEqual(p['subagents'],[])
    def test_no_budget_no_delegation(self):
        p=plan({'methods':['western-astrology'],'complexity':'high','subagents_allowed':True,'max_subagents':3,'delegation_budget':0})
        self.assertEqual(p['subagents'],[])
    def test_no_unapproved_extra_draw_or_charge(self):
        for extra in ({'extra_draw_requested':True},{'charge_required':True}):
            p=plan({'methods':['tarot'],**extra}); self.assertEqual(p['status'],'needs_scope_consent'); self.assertEqual(p['subagents'],[])
    def test_personal_trinity_is_defined_exception(self):
        p=plan({'mode':'personal-trinity','methods':['tarot','western-astrology']})
        self.assertEqual(p['status'],'ready'); self.assertIn('trinorya-personal-trinity',p['skills']); self.assertNotIn('trinorya-cross-system',p['skills'])
    def test_unsupported_method(self):
        self.assertEqual(plan({'methods':['invented']})['status'],'unsupported_method')
    def test_unknown_birth_time_requires_validation(self):
        p=plan({'methods':['western-astrology'],'birth_time_known':False}); self.assertIn('trinorya-astronomy-time',p['skills']); self.assertIn('birth_time_dependent_features_unavailable',p['limitations'])
    def test_photo_and_followup(self):
        p=plan({'methods':['oracle'],'image_present':True,'mode':'followup'}); self.assertIn('trinorya-card-vision',p['skills']); self.assertIn('trinorya-continuation',p['skills'])
    def test_high_stakes_bypass(self):
        p=plan({'methods':['tarot'],'high_stakes':True,'complexity':'high','subagents_allowed':True,'max_subagents':4,'delegation_budget':4}); self.assertEqual(p['status'],'grounded_support_only'); self.assertEqual(p['subagents'],[])
    def test_comparison_is_not_combination(self):
        p=plan({'methods':['tarot','bazi'],'mode':'comparison'}); self.assertEqual(p['status'],'ready'); self.assertNotIn('trinorya-cross-system',p['skills'])
    def test_string_false_does_not_authorize(self):
        p=plan({'methods':['tarot','bazi'],'combined_consent':'false'}); self.assertEqual(p['status'],'needs_combination_consent')
    def test_registry_and_paths(self):
        r=json.loads((ROOT/'registry.json').read_text()); ids={x['id'] for x in r['skills']}; self.assertEqual(len(ids),len(r['skills']))
        for x in r['skills']:
            path=ROOT/x['path']; self.assertTrue(path.is_file()); self.assertIn('name: '+x['id']+'\n',path.read_text()); self.assertIn('description: Use when',path.read_text())
        self.assertTrue(set(r['methods'].values())<=ids)
    def test_invalid_budget_values(self):
        p=plan({'methods':['tarot'],'complexity':'high','subagents_allowed':True,'max_subagents':True,'delegation_budget':'5'}); self.assertEqual(p['subagents'],[])
    def test_auto_routes_from_explicit_method_words(self):
        p=plan({'text':'Please read my tarot cards'}); self.assertEqual(p['status'],'ready'); self.assertIn('trinorya-tarot',p['skills'])
    def test_ambiguous_request_does_not_guess(self):
        self.assertEqual(plan({'text':'What does my future look like?'})['status'],'needs_method')
    def test_approved_extra_draw_separate_from_credit(self):
        p=plan({'methods':['tarot'],'extra_draw_requested':True,'extra_draw_consent':True,'charge_required':True}); self.assertEqual(p['status'],'needs_scope_consent')
    def test_invalid_mode_returns_status(self):
        self.assertEqual(plan({'mode':[], 'methods':['tarot']})['status'],'unsupported_mode')
    def test_related_western_techniques_are_not_cross_system(self):
        p=plan({'methods':['western-astrology','predictive-astrology']}); self.assertEqual(p['status'],'ready'); self.assertNotIn('trinorya-cross-system',p['skills'])
    def test_v110_divination_aliases(self):
        for text,skill in (('What does hexagram 29 mean?','trinorya-i-ching'),('Läs Förändringarnas bok för mig','trinorya-i-ching'),('I drew one rune today','trinorya-runes'),('Kan du tolka mina runor?','trinorya-runes'),('Read my zi wei chart','trinorya-zi-wei'),('ziwei palaces','trinorya-zi-wei'),('ช่วยดูอักษรรูน','trinorya-runes')):
            p=plan({'text':text}); self.assertEqual(p['status'],'ready',text); self.assertIn(skill,p['skills'])
    def test_v110_no_false_rune_match(self):
        self.assertEqual(plan({'text':'Will my fortune improve this year?'})['status'],'needs_method')
    def test_v110_skill_versions(self):
        r=json.loads((ROOT/'registry.json').read_text())
        v={x['id']:x['version'] for x in r['skills']}
        for s in ('trinorya-i-ching','trinorya-runes','trinorya-zi-wei'): self.assertGreaterEqual(tuple(map(int,v[s].split('.'))),(1,1,0))
    def test_v120_site_cast_handoff(self):
        for text,skill in (('My Runes · Elder Futhark cast: Past fehu, Present isaz, Future berkanan (merkstave). What does it say to me?','trinorya-runes'),
                           ('My I Ching · 易經 cast: 29 The Abysmal · Changing lines: 3, 5. What does it say to me? My question was: "Will the move work out?"','trinorya-i-ching'),
                           ('ไพ่ของฉัน รูน · Elder Futhark: fehu','trinorya-runes'),('我的卢恩符文: fehu','trinorya-runes')):
            p=plan({'text':text}); self.assertEqual(p['status'],'ready',text); self.assertIn(skill,p['skills']); self.assertNotIn('trinorya-cross-system',p['skills'])
    def test_v120_skill_versions(self):
        r=json.loads((ROOT/'registry.json').read_text()); v={x['id']:x['version'] for x in r['skills']}
        self.assertGreaterEqual(tuple(map(int,r['version'].split('.'))),(1,2,0))
        for s,ver in (('trinorya-tarot','1.1.0'),('trinorya-i-ching','1.2.0'),('trinorya-runes','1.2.0'),('trinorya-daily-card','1.1.0')): self.assertGreaterEqual(tuple(map(int,v[s].split('.'))),tuple(map(int,ver.split('.'))))
    def test_v130_site_decks(self):
        for text,skill in (('I drew Comet from the Celestial Oracle','trinorya-oracle'),('What do my oracle cards say?','trinorya-oracle'),('我抽到的神谕卡','trinorya-oracle'),
                           ('ช่วยอ่านไพ่เลอนอร์มองด์ให้หน่อย','trinorya-lenormand'),('雷诺曼: Rider + Ring','trinorya-lenormand')):
            p=plan({'text':text}); self.assertEqual(p['status'],'ready',text); self.assertIn(skill,p['skills'])
    def test_v130_site_deck_lists(self):
        o=(ROOT/'skills/trinorya-oracle/SKILL.md').read_text(encoding='utf-8'); l=(ROOT/'skills/trinorya-lenormand/SKILL.md').read_text(encoding='utf-8')
        self.assertIn('36. ',o); self.assertIn('1 Rider',l); self.assertIn('36 Cross',l)
    def test_v140_numerology_examples_match_site_math(self):
        def red(n,keep):
            while n>9 and not(keep and n in (11,22,33)): n=sum(map(int,str(n)))
            return n
        life=lambda y,m,d: red(red(y,True)+red(m,True)+red(d,True),True)
        self.assertEqual(life(1994,3,14),4); self.assertEqual(life(1980,1,1),11)
        self.assertEqual(red(red(3,False)+red(14,False)+red(2026,False),False),9)
        t=(ROOT/'skills/trinorya-numerology/SKILL.md').read_text(encoding='utf-8')
        self.assertIn('13 → 4',t); self.assertIn('1 Jan 1980 gives 11',t); self.assertIn('3 + 5 + 1 = 9',t)
    def test_v140_numerology_words(self):
        for text in ('What is my life path number?','Kan du räkna ut min numerologi?','เลขศาสตร์ของฉัน','Read my Destiny Matrix','Vad betyder mitt livsvägstal?'):
            p=plan({'text':text}); self.assertEqual(p['status'],'ready',text); self.assertIn('trinorya-numerology',p['skills'])
if __name__=='__main__': unittest.main()
