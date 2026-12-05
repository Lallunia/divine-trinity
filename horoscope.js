/* Divine Trinity · readings written from real transits (needs natal.js)
   Every sentence below is assembled from the actual chart: which planet, which aspect, how tight, which house.
   Nothing is random and nothing is canned per zodiac sign. Languages: en, th, zh (zht is converted by the page). */
(function(root){
  "use strict";
  const C = () => root.DTChart;
  const L = {
    en:{
      names:{sun:"Sun",moon:"Moon",mercury:"Mercury",venus:"Venus",mars:"Mars",jupiter:"Jupiter",saturn:"Saturn",uranus:"Uranus",neptune:"Neptune",pluto:"Pluto",node:"North Node",asc:"Ascendant",mc:"Midheaven"},
      signs:["Aries","Taurus","Gemini","Cancer","Leo","Virgo","Libra","Scorpio","Sagittarius","Capricorn","Aquarius","Pisces"],
      signAdj:["bold, direct and quick","steady, sensual and patient","curious, chatty and restless","tender, protective and home-loving","warm, proud and playful","practical, helpful and precise","sociable, fair and harmony-seeking","deep, private and intense","free, honest and adventurous","serious, focused and committed","independent, friendly and inventive","dreamy, gentle and intuitive"],
      houses:["","self and first impressions","money and self-worth","communication and your daily surroundings","home and family","romance, creativity and joy","work routines and health","partnerships","intimacy and shared resources","travel, learning and beliefs","career and reputation","friends, networks and hopes","rest, retreat and the inner life"],
      ord:n => n + (n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th"),
      theme:{sun:"your core self and sense of purpose",moon:"your feelings and need for safety",mercury:"the way you think and speak",venus:"how you love and what you value",mars:"your drive and courage",jupiter:"your faith and hunger for growth",saturn:"your sense of duty and the structures you build",uranus:"your need for freedom",neptune:"your dreams and intuition",pluto:"your inner power and capacity to renew",asc:"the way you meet the world",mc:"your direction and public role"},
      effect:{sun:["puts the spotlight on",""],moon:["stirs feelings around",""],mercury:["brings news, talks and ideas to",""],venus:["brings warmth, charm and pleasure to",""],mars:["adds heat, drive and urgency to",""],jupiter:["expands and blesses",""],saturn:["tests and gives shape to",""],uranus:["shakes up and awakens",""],neptune:["softens the edges of",""],pluto:["slowly and deeply transforms",""]},
      asp:{conjunction:"joins",sextile:"forms a helpful sextile to",square:"squares",trine:"flows in a trine with",opposition:"opposes"},
      line:(T, A, N, eff) => `${T} ${A} your natal ${N}. It ${eff}.`,
      advice:{
        sun:["Step forward; people notice you more easily now.","Ego friction is likely. Choose the goal over being right.","A personal new beginning: set one clear intention."],
        moon:["Trust your gut and look after your comfort.","Moods may swing. Eat, rest and wait before you react.","Feelings are close to the surface. Name them gently."],
        mercury:["Good timing for talks, writing, plans and paperwork.","Misunderstandings come easily. Double-check messages and details.","Your mind is busy. Write ideas down before they fly away."],
        venus:["Lean into kindness, beauty and connection; small gestures go far.","Watch for overspending, or keeping the peace at your own cost.","A sweet, magnetic moment: enjoy what you love and let yourself be seen."],
        mars:["Energy is on your side. Start, push, train, finish.","Tempers run hot. Move your body before you make a hard decision.","A surge of drive: aim it at one clear target."],
        jupiter:["Say yes to opportunities; luck favours an open door.","Don't overpromise or overdo it. Bigger isn't always better.","A growth chapter opens here. Think long term and generous."],
        saturn:["Steady effort now builds something that lasts.","Pressure shows what needs a stronger foundation. Be patient with yourself.","A season of commitment: simplify, focus and take responsibility."],
        uranus:["Welcome fresh ideas and small experiments.","Expect the unexpected. Stay flexible instead of holding tight.","Something wants to break free. Make room for change on your own terms."],
        neptune:["Inspiration and compassion flow. Create, meditate, dream.","Things may feel foggy. Check facts and protect your energy.","Your sensitivity is heightened. Choose what you absorb with care."],
        pluto:["You can make deep, lasting improvements now.","Old fears or power games may surface. Let go of what no longer fits.","A profound turning point. Release the old so the new can grow."]},
      inHouse:(h, a) => `It plays out in your ${h} house of ${a}.`,
      peak:d => `Strongest around ${d}.`,
      tone:["The overall current is supportive.","A mixed sky: some doors open, others ask for patience.","A demanding stretch that rewards patience and clear priorities."],
      topic:{love:"Love",career:"Career",abundance:"Abundance",wealth:"Wealth",opportunities:"Opportunities",home:"Home & family",growth:"Growth"},
      moonDay:(s, adj, h, a) => `The Moon is in ${s} today, so the mood is ${adj}.` + (h ? ` It moves through your ${h} house, putting ${a} in focus.` : ""),
      newMoon:(s, d, h, a) => `New Moon in ${s} on ${d}` + (h ? `, in your ${h} house of ${a}` : "") + ": a good moment to begin something.",
      fullMoon:(s, d, h, a) => `Full Moon in ${s} on ${d}` + (h ? `, in your ${h} house of ${a}` : "") + ": a time to harvest, finish and release.",
      sunMonth:(s, h, a) => `The Sun travels through ${s}` + (h ? ` and lights up your ${h} house of ${a}` : "") + " this month.",
      jupYear:(h1, a1, h2, a2) => h1 === h2 ? `Jupiter, the planet of growth, stays in your ${h1} house of ${a1} this year: that is where life expands.` : `Jupiter, the planet of growth, moves from your ${h1} house of ${a1} into your ${h2} house of ${a2} this year.`,
      jupYearSign:(s1, s2) => s1 === s2 ? `Jupiter, the planet of growth, spends this year in ${s1}.` : `Jupiter, the planet of growth, moves from ${s1} into ${s2} this year.`,
      satYear:(h, a) => `Saturn asks for patience and structure in your ${h} house of ${a}.`,
      solarReturn:d => `Your solar return, your personal new year, falls on ${d}.`,
      quiet:"No major transit touches this topic in this period. A quiet sky is a good time to tend what you already have.",
      general:"General reading for today's sky. Add your birth details to get a reading from your own chart.",
      skyPlanet:(p, s, adj, topic) => `${p} is in ${s}: ${topic} takes a ${adj} tone.`,
      skyTopic:{love:"love",career:"work",abundance:"money and resources",wealth:"money and resources",opportunities:"new openings",home:"home life",growth:"personal growth"},
      // natal report
      big3:{sun:(s, adj) => `Your Sun is in ${s}: at heart you are ${adj}.`, moon:(s, adj) => `Your Moon is in ${s}: emotionally you are ${adj}, and that is how you find safety.`,
        asc:(s, adj) => `Your Ascendant is ${s}: you meet the world in a ${adj} way.`, noAsc:"Your birth time is unknown, so your Ascendant and houses cannot be calculated. Add a time in My account to see them.",
        moonApprox:"Without a birth time the Moon's degree is approximate (it moves about 13° a day)."},
      planetLine:(p, s, adj, h, a, retro) => `${p} in ${s}` + (h ? `, ${h} house` : "") + `: ${adj}` + (a ? `, expressed through ${a}` : "") + (retro ? " (retrograde at birth)" : "") + ".",
      elements:{fire:"Fire",earth:"Earth",air:"Air",water:"Water"},
      elemLine:(top, low) => `Your chart leans most on ${top}` + (low ? ` and has least ${low}` : "") + ".",
      elemDesc:{fire:"enthusiasm and courage",earth:"practical sense and patience",air:"ideas and connection",water:"feeling and intuition"},
      domLine:p => `Your most emphasised planet is ${p}.`,
      aspLine:(a, b, n, orb) => `${a} ${n} ${b} (orb ${orb}°).`,
      aspName:{conjunction:"conjunct",sextile:"sextile",square:"square",trine:"trine",opposition:"opposite"},
      // cards
      why:{
        sign:(role, b, s, card) => `Your ${b} is in ${s}. In the classic Golden Dawn tarot correspondences ${s} belongs to ${card}, so ${card} is your card for ${role}.`,
        planet:(role, b, card, s) => `Your ${b} is in ${s}, whose card already holds another role. ${card} is ${b}'s own card, so it becomes your card for ${role}.`,
        ruler:(role, sign, planet, card) => `Your Ascendant is in ${sign}. The card for that sign already holds another role. The original matching method used ${planet} as the ruler of ${sign} and assigned its corresponding card, ${card}, to ${role}.`,
        tie:card => `The other two roles already used the sign and planet matches. The original matching method chose ${card} as the first unused card in its list. There is no individual chart evidence for this choice.`,
        roles:["who you are","what you create","what you attract"],
        basis:["Sun","Ascendant","Venus"], basisNoTime:["Sun","Mars","Venus"]}
    },
    th:{
      names:{sun:"ดวงอาทิตย์",moon:"ดวงจันทร์",mercury:"ดาวพุธ",venus:"ดาวศุกร์",mars:"ดาวอังคาร",jupiter:"ดาวพฤหัสบดี",saturn:"ดาวเสาร์",uranus:"ดาวยูเรนัส",neptune:"ดาวเนปจูน",pluto:"ดาวพลูโต",node:"จุดโหนดเหนือ (ราหู)",asc:"ลัคนา",mc:"จุดกลางฟ้า (MC)"},
      signs:["เมษ","พฤษภ","เมถุน","กรกฎ","สิงห์","กันย์","ตุลย์","พิจิก","ธนู","มังกร","กุมภ์","มีน"],
      signAdj:["กล้าหาญ ตรงไปตรงมา และว่องไว","มั่นคง รักความสบาย และอดทน","ช่างสงสัย ช่างพูด และอยู่นิ่งไม่ได้","อ่อนโยน ปกป้อง และรักบ้าน","อบอุ่น ภาคภูมิ และขี้เล่น","ใช้ได้จริง ชอบช่วยเหลือ และละเอียด","เข้าสังคมเก่ง ยุติธรรม และรักความกลมกลืน","ลึกซึ้ง เก็บตัว และเข้มข้น","รักอิสระ จริงใจ และชอบผจญภัย","จริงจัง มุ่งมั่น และรับผิดชอบ","เป็นตัวของตัวเอง เป็นมิตร และช่างคิดค้น","ช่างฝัน อ่อนโยน และมีญาณหยั่งรู้"],
      houses:["","ตัวตนและภาพลักษณ์แรกพบ","การเงินและคุณค่าในตัวเอง","การสื่อสารและเรื่องรอบตัว","บ้านและครอบครัว","ความรัก ความคิดสร้างสรรค์ และความสุข","งานประจำและสุขภาพ","คู่ครองและหุ้นส่วน","ความใกล้ชิดและทรัพย์สินร่วม","การเดินทาง การเรียนรู้ และความเชื่อ","การงานและชื่อเสียง","เพื่อน เครือข่าย และความหวัง","การพักผ่อนและโลกภายใน"],
      ord:n => "ที่ " + n,
      theme:{sun:"ตัวตนแท้และเป้าหมายชีวิตของคุณ",moon:"ความรู้สึกและความต้องการความมั่นคงทางใจของคุณ",mercury:"วิธีคิดและวิธีพูดของคุณ",venus:"วิธีรักและสิ่งที่คุณให้คุณค่า",mars:"แรงขับและความกล้าของคุณ",jupiter:"ศรัทธาและความอยากเติบโตของคุณ",saturn:"ความรับผิดชอบและโครงสร้างที่คุณสร้าง",uranus:"ความต้องการอิสระของคุณ",neptune:"ความฝันและสัญชาตญาณของคุณ",pluto:"พลังภายในและการเกิดใหม่ของคุณ",asc:"วิธีที่คุณพบปะโลก",mc:"ทิศทางชีวิตและบทบาทต่อสังคมของคุณ"},
      effect:{sun:["ส่องแสงไปที่",""],moon:["กระตุ้นความรู้สึกเกี่ยวกับ",""],mercury:["นำข่าวสาร การพูดคุย และความคิดใหม่มาสู่",""],venus:["นำความอบอุ่น เสน่ห์ และความสุขมาสู่",""],mars:["เติมพลัง ความร้อนแรง และความเร่งรีบให้กับ",""],jupiter:["ขยายและอวยพร",""],saturn:["ทดสอบและจัดรูปร่างให้",""],uranus:["เขย่าและปลุก",""],neptune:["ทำให้ขอบเขตรอบ","อ่อนลง"],pluto:["ค่อย ๆ เปลี่ยนแปลง","อย่างลึกซึ้ง"]},
      asp:{conjunction:"ทำมุมกุมกับ",sextile:"ทำมุมโยคกับ",square:"ทำมุมจตุโกณกับ",trine:"ทำมุมตรีโกณกับ",opposition:"ทำมุมเล็งกับ"},
      line:(T, A, N, eff) => `${T}จร${A}${N}กำเนิดของคุณ ซึ่ง${eff}`,
      advice:{
        sun:["ก้าวออกมาข้างหน้า ช่วงนี้ผู้คนมองเห็นคุณได้ง่าย","อาจมีการปะทะทางอัตตา เลือกเป้าหมายมากกว่าการเป็นฝ่ายถูก","การเริ่มต้นใหม่ของตัวเอง ตั้งเจตนาที่ชัดเจนหนึ่งข้อ"],
        moon:["เชื่อสัญชาตญาณและดูแลความสบายใจของตัวเอง","อารมณ์อาจแกว่ง กิน พัก และรอก่อนตอบโต้","ความรู้สึกอยู่ใกล้ผิว ค่อย ๆ บอกชื่อมันอย่างอ่อนโยน"],
        mercury:["จังหวะดีสำหรับการพูดคุย การเขียน การวางแผน และเอกสาร","เข้าใจผิดกันได้ง่าย ตรวจข้อความและรายละเอียดซ้ำ","ความคิดพลุ่งพล่าน จดไอเดียไว้ก่อนที่จะหลุดหาย"],
        venus:["เปิดรับความใจดี ความงาม และความผูกพัน สิ่งเล็ก ๆ มีความหมายมาก","ระวังการใช้จ่ายเกินตัว หรือยอมเพื่อความสงบจนเสียตัวเอง","ช่วงเวลาหวานและมีเสน่ห์ เพลิดเพลินกับสิ่งที่รักและให้ผู้อื่นได้เห็นคุณ"],
        mars:["พลังอยู่ข้างคุณ เริ่ม ผลักดัน ฝึกฝน และทำให้เสร็จ","อารมณ์ร้อนง่าย ขยับร่างกายก่อนตัดสินใจเรื่องยาก","พลังพุ่งสูง เล็งไปที่เป้าหมายเดียวที่ชัดเจน"],
        jupiter:["ตอบรับโอกาส โชคเข้าข้างประตูที่เปิดอยู่","อย่าสัญญาเกินตัวหรือทำมากเกินไป ใหญ่กว่าไม่ได้ดีกว่าเสมอ","บทใหม่แห่งการเติบโตเริ่มที่นี่ คิดระยะยาวและใจกว้าง"],
        saturn:["ความพยายามอย่างสม่ำเสมอตอนนี้สร้างสิ่งที่ยั่งยืน","แรงกดดันชี้ให้เห็นว่าส่วนไหนต้องการรากฐานที่แข็งแรงขึ้น อดทนกับตัวเอง","ฤดูแห่งความมุ่งมั่น ทำให้เรียบง่าย โฟกัส และรับผิดชอบ"],
        uranus:["ต้อนรับความคิดใหม่และการทดลองเล็ก ๆ","คาดหวังสิ่งที่ไม่คาดคิด ยืดหยุ่นแทนการยึดแน่น","บางสิ่งอยากหลุดพ้น เปิดพื้นที่ให้การเปลี่ยนแปลงในแบบของคุณ"],
        neptune:["แรงบันดาลใจและความเมตตาไหลลื่น สร้างสรรค์ ทำสมาธิ และฝัน","ทุกอย่างอาจดูพร่ามัว ตรวจสอบข้อเท็จจริงและปกป้องพลังของคุณ","ความอ่อนไหวสูงขึ้น เลือกสิ่งที่รับเข้ามาอย่างระมัดระวัง"],
        pluto:["คุณสามารถปรับปรุงสิ่งต่าง ๆ อย่างลึกซึ้งและยั่งยืนได้ตอนนี้","ความกลัวเก่าหรือเกมอำนาจอาจโผล่มา ปล่อยสิ่งที่ไม่เหมาะแล้ว","จุดเปลี่ยนสำคัญ ปล่อยสิ่งเก่าเพื่อให้สิ่งใหม่เติบโต"]},
      inHouse:(h, a) => `เกิดขึ้นในเรือน${h} เรื่อง${a}`,
      peak:d => `ชัดที่สุดราว ${d}`,
      tone:["กระแสโดยรวมเป็นใจ","ฟ้าผสมผสาน บางประตูเปิด บางเรื่องต้องอดทน","ช่วงที่ท้าทาย ให้รางวัลกับความอดทนและการจัดลำดับความสำคัญ"],
      topic:{love:"ความรัก",career:"การงาน",abundance:"ความอุดมสมบูรณ์",wealth:"การเงิน",opportunities:"โอกาส",home:"บ้านและครอบครัว",growth:"การเติบโต"},
      moonDay:(s, adj, h, a) => `วันนี้ดวงจันทร์อยู่ราศี${s} บรรยากาศจึง${adj}` + (h ? ` และโคจรผ่านเรือน${h} ของคุณ เน้นเรื่อง${a}` : ""),
      newMoon:(s, d, h, a) => `จันทร์ดับในราศี${s} วันที่ ${d}` + (h ? ` ในเรือน${h} เรื่อง${a}` : "") + " เป็นจังหวะดีสำหรับการเริ่มต้น",
      fullMoon:(s, d, h, a) => `จันทร์เต็มดวงในราศี${s} วันที่ ${d}` + (h ? ` ในเรือน${h} เรื่อง${a}` : "") + " เป็นเวลาเก็บเกี่ยว ปิดงาน และปล่อยวาง",
      sunMonth:(s, h, a) => `เดือนนี้ดวงอาทิตย์โคจรผ่านราศี${s}` + (h ? ` ส่องสว่างเรือน${h} เรื่อง${a}` : ""),
      jupYear:(h1, a1, h2, a2) => h1 === h2 ? `ปีนี้ดาวพฤหัสบดี ดาวแห่งการเติบโต อยู่ในเรือน${h1} เรื่อง${a1} ชีวิตจะขยายตัวตรงนี้` : `ปีนี้ดาวพฤหัสบดี ดาวแห่งการเติบโต ย้ายจากเรือน${h1} เรื่อง${a1} ไปเรือน${h2} เรื่อง${a2}`,
      jupYearSign:(s1, s2) => s1 === s2 ? `ปีนี้ดาวพฤหัสบดีอยู่ในราศี${s1}` : `ปีนี้ดาวพฤหัสบดีย้ายจากราศี${s1} ไปราศี${s2}`,
      satYear:(h, a) => `ดาวเสาร์ขอความอดทนและโครงสร้างในเรือน${h} เรื่อง${a}`,
      solarReturn:d => `วันคืนสู่ดวงอาทิตย์ หรือปีใหม่ส่วนตัวของคุณ ตรงกับ ${d}`,
      quiet:"ช่วงนี้ไม่มีดาวจรสำคัญแตะเรื่องนี้ ฟ้าที่สงบเหมาะกับการดูแลสิ่งที่มีอยู่แล้ว",
      general:"คำทำนายทั่วไปจากท้องฟ้าวันนี้ เพิ่มข้อมูลวันเกิดเพื่อรับคำทำนายจากผังดวงของคุณเอง",
      skyPlanet:(p, s, adj, topic) => `${p}อยู่ราศี${s} เรื่อง${topic}จึง${adj}`,
      skyTopic:{love:"ความรัก",career:"การงาน",abundance:"เงินและทรัพยากร",wealth:"เงินและทรัพยากร",opportunities:"โอกาสใหม่",home:"ชีวิตในบ้าน",growth:"การเติบโตของตัวเอง"},
      big3:{sun:(s, adj) => `ดวงอาทิตย์ของคุณอยู่ราศี${s} โดยแก่นแท้คุณ${adj}`, moon:(s, adj) => `ดวงจันทร์ของคุณอยู่ราศี${s} ทางอารมณ์คุณ${adj} และนั่นคือวิธีที่คุณรู้สึกปลอดภัย`,
        asc:(s, adj) => `ลัคนาของคุณอยู่ราศี${s} คุณพบปะโลกอย่าง${adj}`, noAsc:"ไม่ทราบเวลาเกิด จึงคำนวณลัคนาและเรือนไม่ได้ เพิ่มเวลาเกิดในบัญชีของฉันเพื่อดู",
        moonApprox:"เมื่อไม่มีเวลาเกิด องศาของดวงจันทร์เป็นค่าประมาณ (ดวงจันทร์เคลื่อนราว 13° ต่อวัน)"},
      planetLine:(p, s, adj, h, a, retro) => `${p}ราศี${s}` + (h ? ` เรือน${h}` : "") + ` ${adj}` + (a ? ` แสดงออกผ่านเรื่อง${a}` : "") + (retro ? " (พักร์ขณะเกิด)" : ""),
      elements:{fire:"ธาตุไฟ",earth:"ธาตุดิน",air:"ธาตุลม",water:"ธาตุน้ำ"},
      elemLine:(top, low) => `ผังของคุณเด่นที่สุดใน${top}` + (low ? ` และมี${low}น้อยที่สุด` : ""),
      elemDesc:{fire:"ความกระตือรือร้นและความกล้า",earth:"ความเป็นจริงและความอดทน",air:"ความคิดและการเชื่อมโยง",water:"ความรู้สึกและญาณหยั่งรู้"},
      domLine:p => `ดาวที่เด่นที่สุดในผังของคุณคือ${p}`,
      aspLine:(a, b, n, orb) => `${a}${n}${b} (ห่าง ${orb}°)`,
      aspName:{conjunction:"กุม",sextile:"โยค",square:"จตุโกณ",trine:"ตรีโกณ",opposition:"เล็ง"},
      why:{
        sign:(role, b, s, card) => `${b}ของคุณอยู่ราศี${s} ตามระบบไพ่ทาโรต์ Golden Dawn ราศี${s}คู่กับ ${card} ไพ่ ${card} จึงเป็นไพ่ประจำบทบาท “${role}” ของคุณ`,
        planet:(role, b, card, s) => `${b}ของคุณอยู่ราศี${s} ซึ่งไพ่ของราศีนี้อยู่ในบทบาทอื่นแล้ว ${card} คือไพ่ของ${b}เอง จึงเป็นไพ่ประจำบทบาท “${role}” ของคุณ`,
        ruler:(role, sign, planet, card) => `ลัคนาของคุณอยู่ในราศี${sign} ไพ่ประจำราศีนี้ถูกใช้ในบทบาทอื่นแล้ว วิธีจับคู่เดิมใช้${planet}เป็นดาวเจ้าเรือนของราศี${sign} จึงเลือกไพ่ที่ตรงกับดาวดวงนี้ คือ ${card} สำหรับบทบาท “${role}”`,
        tie:card => `ไพ่ที่ตรงกับราศีและดาวถูกใช้ในอีกสองบทบาทแล้ว วิธีจับคู่เดิมจึงเลือก ${card} ซึ่งเป็นไพ่ใบแรกในรายการที่ยังไม่ได้ใช้ การเลือกใบนี้ไม่มีหลักฐานเฉพาะจากดวงกำเนิดของคุณ`,
        roles:["ฉันคือใคร","ฉันสร้างอะไร","ฉันดึงดูดอะไร"],
        basis:["ดวงอาทิตย์","ลัคนา","ดาวศุกร์"], basisNoTime:["ดวงอาทิตย์","ดาวอังคาร","ดาวศุกร์"]}
    },
    zh:{
      names:{sun:"太阳",moon:"月亮",mercury:"水星",venus:"金星",mars:"火星",jupiter:"木星",saturn:"土星",uranus:"天王星",neptune:"海王星",pluto:"冥王星",node:"北交点",asc:"上升点",mc:"天顶"},
      signs:["白羊座","金牛座","双子座","巨蟹座","狮子座","处女座","天秤座","天蝎座","射手座","摩羯座","水瓶座","双鱼座"],
      signAdj:["勇敢、直接而迅速","稳定、感性而耐心","好奇、健谈而好动","温柔、护家而顾念他人","温暖、自信而爱玩","务实、乐于助人而细致","善于交际、公正而追求和谐","深沉、内敛而强烈","自由、坦率而爱冒险","认真、专注而有担当","独立、友善而富有创意","爱梦想、温和而直觉敏锐"],
      houses:["","自我与第一印象","金钱与自我价值","沟通与日常环境","家庭与归属","恋爱、创造与快乐","工作日常与健康","伴侣与合作","亲密关系与共同资源","旅行、学习与信念","事业与名声","朋友、人脉与愿望","休息、独处与内在世界"],
      ord:n => "第" + n,
      theme:{sun:"你的核心自我与人生目标",moon:"你的情绪与安全感需求",mercury:"你的思考与表达方式",venus:"你的爱的方式与价值观",mars:"你的行动力与勇气",jupiter:"你的信念与成长渴望",saturn:"你的责任感与长期结构",uranus:"你对自由的需求",neptune:"你的梦想与直觉",pluto:"你的内在力量与重生能力",asc:"你面对世界的方式",mc:"你的人生方向与社会角色"},
      effect:{sun:["照亮了",""],moon:["牵动了",""],mercury:["为","带来消息、交流与新想法"],venus:["为","带来温暖、魅力与愉悦"],mars:["为","注入热度、动力与紧迫感"],jupiter:["扩展并祝福了",""],saturn:["考验并塑造了",""],uranus:["唤醒并震动了",""],neptune:["柔化了","的边界"],pluto:["深刻而缓慢地转化了",""]},
      asp:{conjunction:"合相",sextile:"六合",square:"刑相",trine:"三合",opposition:"冲相"},
      line:(T, A, N, eff) => `行运${T}与你的本命${N}形成${A}，${eff}。`,
      advice:{
        sun:["大胆向前，现在别人更容易看见你。","容易产生自我冲突。选择目标，而不是争输赢。","个人的新开始：定下一个清晰的意图。"],
        moon:["相信直觉，照顾好自己的舒适感。","情绪可能起伏。先吃饭、休息，再回应。","情绪浮在表面，温柔地说出它们。"],
        mercury:["适合沟通、写作、计划和处理文件。","容易误会。仔细核对信息和细节。","思绪活跃，先把想法记下来。"],
        venus:["多一点善意、美与连接，小小的举动意义很大。","小心冲动消费，或为了和平而委屈自己。","甜美而有吸引力的时刻：享受所爱，让自己被看见。"],
        mars:["能量站在你这边。开始、推进、锻炼、完成。","容易上火。做重大决定前先活动身体。","动力高涨：把它对准一个明确的目标。"],
        jupiter:["对机会说是，幸运眷顾敞开的门。","别过度承诺或过度投入，更大不一定更好。","成长的新篇章由此展开。想得长远，待人慷慨。"],
        saturn:["现在稳定的努力会建立长久的成果。","压力让你看见哪里需要更稳固的基础。对自己耐心一点。","承诺的季节：简化、专注、承担责任。"],
        uranus:["欢迎新想法和小小的尝试。","预料之外的事会发生。保持弹性，不要抓得太紧。","有些东西想要挣脱。按你自己的方式为改变腾出空间。"],
        neptune:["灵感与慈悲流动。创作、冥想、做梦。","事情可能模糊不清。核实事实，保护你的能量。","你的敏感度提高，谨慎选择你吸收的东西。"],
        pluto:["现在可以做出深刻而持久的改善。","旧的恐惧或权力之争可能浮现。放下不再适合的。","深刻的转折点。放下旧的，让新的成长。"]},
      inHouse:(h, a) => `它发生在你的${h}宫，关乎${a}。`,
      peak:d => `在${d}前后最强。`,
      tone:["整体气流是支持你的。","星象有喜有忧：有些门打开，有些需要耐心。","这是一段考验期，耐心与明确的优先次序会带来回报。"],
      topic:{love:"爱情",career:"事业",abundance:"丰盛",wealth:"财富",opportunities:"机遇",home:"家庭",growth:"成长"},
      moonDay:(s, adj, h, a) => `今天月亮在${s}，气氛${adj}。` + (h ? `它经过你的${h}宫，聚焦于${a}。` : ""),
      newMoon:(s, d, h, a) => `${d}新月在${s}` + (h ? `，落在你的${h}宫（${a}）` : "") + "：适合开始新事物。",
      fullMoon:(s, d, h, a) => `${d}满月在${s}` + (h ? `，落在你的${h}宫（${a}）` : "") + "：适合收获、完成与放下。",
      sunMonth:(s, h, a) => `本月太阳行经${s}` + (h ? `，照亮你的${h}宫（${a}）` : "") + "。",
      jupYear:(h1, a1, h2, a2) => h1 === h2 ? `今年成长之星木星停留在你的${h1}宫（${a1}），生活将在这里扩展。` : `今年成长之星木星从你的${h1}宫（${a1}）进入${h2}宫（${a2}）。`,
      jupYearSign:(s1, s2) => s1 === s2 ? `今年木星停留在${s1}。` : `今年木星从${s1}进入${s2}。`,
      satYear:(h, a) => `土星要求你在${h}宫（${a}）保持耐心并建立结构。`,
      solarReturn:d => `你的太阳回归日，也就是个人新年，是${d}。`,
      quiet:"这段时间没有重要行运触及这个主题。平静的天空适合照顾你已拥有的。",
      general:"这是根据今日星空的一般解读。添加出生资料，即可获得基于你自己星盘的解读。",
      skyPlanet:(p, s, adj, topic) => `${p}在${s}：${topic}带有${adj}的色彩。`,
      skyTopic:{love:"爱情",career:"工作",abundance:"金钱与资源",wealth:"金钱与资源",opportunities:"新机会",home:"家庭生活",growth:"个人成长"},
      big3:{sun:(s, adj) => `你的太阳在${s}：本质上你${adj}。`, moon:(s, adj) => `你的月亮在${s}：情感上你${adj}，这是你获得安全感的方式。`,
        asc:(s, adj) => `你的上升在${s}：你以${adj}的方式面对世界。`, noAsc:"出生时间未知，无法计算上升点和宫位。在我的账户中添加时间即可查看。",
        moonApprox:"没有出生时间时，月亮的度数是近似值（月亮每天移动约13°）。"},
      planetLine:(p, s, adj, h, a, retro) => `${p}在${s}` + (h ? `，${h}宫` : "") + `：${adj}` + (a ? `，通过${a}表达` : "") + (retro ? "（出生时逆行）" : "") + "。",
      elements:{fire:"火象",earth:"土象",air:"风象",water:"水象"},
      elemLine:(top, low) => `你的星盘最偏重${top}` + (low ? `，最少的是${low}` : "") + "。",
      elemDesc:{fire:"热情与勇气",earth:"务实与耐心",air:"思想与连接",water:"感受与直觉"},
      domLine:p => `你星盘中最突出的行星是${p}。`,
      aspLine:(a, b, n, orb) => `${a}${n}${b}（容许度 ${orb}°）。`,
      aspName:{conjunction:"合",sextile:"六合",square:"刑",trine:"三合",opposition:"冲"},
      why:{
        sign:(role, b, s, card) => `你的${b}在${s}。按照经典的黄金黎明塔罗对应，${s}对应${card}，所以${card}是你「${role}」的牌。`,
        planet:(role, b, card, s) => `你的${b}在${s}，这个星座的牌已经承担了另一个角色。${card}是${b}本身的牌，因此成为你「${role}」的牌。`,
        ruler:(role, sign, planet, card) => `你的上升点位于${sign}。这个星座对应的牌已用于另一个角色。原匹配方式采用${planet}作为${sign}的守护星，因此为「${role}」选取了与${planet}对应的牌 ${card}。`,
        tie:card => `与星座和行星对应的牌已用于另外两个角色。原匹配方式选取了列表中第一张尚未使用的牌，即 ${card}。你的个人星盘没有为这次选择提供依据。`,
        roles:["我是谁","我创造什么","我吸引什么"],
        basis:["太阳","上升点","金星"], basisNoTime:["太阳","火星","金星"]}
    }
  };
  let trad = null; // set by the page: simplified → traditional converter
  const LOCALE = {en:"en-GB", th:"th-TH", zh:"zh-CN", zht:"zh-TW"};
  function pack(lang){ return L[lang === "zht" ? "zh" : lang] || L.en; }
  const out = (lang, s) => lang === "zht" && trad ? trad(s) : s;
  const fmtD = (d, lang) => d.toLocaleDateString(LOCALE[lang] || "en-GB", {day:"numeric", month:"long"});
  const signOf = lon => Math.floor((((lon % 360) + 360) % 360) / 30);

  /* ---------- scoring ---------- */
  const TOPIC = {
    love:{p:["venus","moon","mars"], n:["venus","moon","mars"], h:[5,7,8]},
    career:{p:["sun","saturn","mars","mercury","jupiter"], n:["sun","saturn","mc","mars"], h:[10,6,2]},
    abundance:{p:["jupiter","venus","sun"], n:["jupiter","venus","sun"], h:[2,8,11]},
    wealth:{p:["jupiter","venus","saturn"], n:["jupiter","venus","saturn"], h:[2,8,10]},
    opportunities:{p:["jupiter","uranus","sun","mercury"], n:["jupiter","sun","asc","mc"], h:[9,11,1,3]},
    home:{p:["moon","saturn","venus"], n:["moon","saturn","venus"], h:[4]},
    growth:{p:["jupiter","saturn","sun","pluto"], n:["sun","jupiter","saturn","asc"], h:[9,12,1]}};
  const PW = [ // per period: weight of each transiting planet
    {moon:1.2, sun:.9, mercury:.9, venus:1, mars:1, jupiter:.7, saturn:.7, uranus:.5, neptune:.5, pluto:.5},
    {sun:1, mercury:1, venus:1, mars:1, jupiter:.9, saturn:.9, uranus:.6, neptune:.6, pluto:.6},
    {sun:.8, mercury:.7, venus:.9, mars:1, jupiter:1, saturn:1, uranus:.8, neptune:.8, pluto:.8},
    {jupiter:1, saturn:1, uranus:.9, neptune:.9, pluto:.9}];
  const BODIES_P = [null, ["sun","mercury","venus","mars","jupiter","saturn","uranus","neptune","pluto"], ["sun","mercury","venus","mars","jupiter","saturn","uranus","neptune","pluto"], ["jupiter","saturn","uranus","neptune","pluto"]];
  const tone = x => x.ang === 0 ? 2 : (x.ang === 60 || x.ang === 120) ? 0 : 1; // advice index: 0 easy, 1 hard, 2 conjunction
  function score(x, ch, topic, period){
    const T = TOPIC[topic] || TOPIC.growth; const w = (PW[period] || PW[0])[x.tp] || 0;
    const rel = (T.p.includes(x.tp) ? 1 : 0) + (T.n.includes(x.np) ? 1.2 : 0) + (x.house && T.h.includes(x.house) ? .8 : 0) + (ch.cusps && T.h.includes(ch.house(x.np)) ? .6 : 0);
    const ang = x.np === "asc" || x.np === "mc" ? 1.15 : 1;
    return w * ang * (1 - x.orb / 6) * (1 + 1.1 * rel) * (x.ang === 0 || x.ang === 180 || x.ang === 90 ? 1.1 : 1);
  }

  /* ---------- one transit, in words ---------- */
  function transitText(x, ch, lang, withPeak){
    const P = pack(lang), N = P.names;
    const eff = P.effect[x.tp], sp = lang === "en" ? " " : "";
    let s = P.line(N[x.tp], P.asp[x.name], N[x.np], eff[0] + sp + P.theme[x.np] + eff[1]);
    const J = lang === "zh" || lang === "zht" ? "" : " ";
    if(x.house) s += J + P.inHouse(P.ord(x.house), P.houses[x.house]);
    s += J + P.advice[x.tp][tone(x)];
    if(withPeak && x.date) s += J + P.peak(fmtD(x.date, lang));
    return out(lang, s.trim());
  }

  /* ---------- readings ---------- */
  // period: 0 daily · 1 weekly · 2 monthly · 3 yearly. Returns {head, paras[], basis}
  function reading(ch, o){
    const lang = o.lang || "en", P = pack(lang), period = o.period || 0, topic = o.topic || "growth";
    const date = o.date ? new Date(o.date) : new Date(); const day0 = new Date(date); day0.setHours(12, 0, 0, 0);
    if(!ch) return generalReading(topic, lang, day0);
    let list;
    if(period === 0) list = C().transitsAt(ch, day0).list.map(x => Object.assign({date:day0}, x));
    else if(period === 1) list = C().transitWindow(ch, day0, 7, BODIES_P[1], 1);
    else if(period === 2) list = C().transitWindow(ch, day0, 30, BODIES_P[2], 1);
    else list = C().transitWindow(ch, day0, 365, BODIES_P[3], 4);
    list.forEach(x => x.s = score(x, ch, topic, period));
    list = list.filter(x => x.s > 0).sort((a, b) => b.s - a.s);
    const relevant = list.filter(x => { const T = TOPIC[topic]; return T.p.includes(x.tp) || T.n.includes(x.np) || (x.house && T.h.includes(x.house)); });
    const pick = (relevant.length ? relevant : list).slice(0, period === 0 ? 2 : 3);
    const paras = [];
    // tone of the period
    const easy = list.slice(0, 6).reduce((a, x) => a + (tone(x) === 0 ? x.s : 0), 0), hard = list.slice(0, 6).reduce((a, x) => a + (tone(x) === 1 ? x.s : 0), 0);
    const tIdx = easy > hard * 1.4 ? 0 : hard > easy * 1.4 ? 2 : 1;
    if(period === 0){ const ml = C().positions(day0).lon.moon, ms = signOf(ml); const h = C().houseOf(ml, ch.cusps);
      paras.push(out(lang, P.moonDay(P.signs[ms], P.signAdj[ms], h ? (P.ord(h)) : null, h ? P.houses[h] : null))); }
    pick.forEach(x => paras.push(transitText(x, ch, lang, period > 0)));
    if(!pick.length) paras.push(out(lang, P.quiet));
    if(period === 1 || period === 2) lunations(ch, day0, period === 1 ? 7 : 30, lang).forEach(s => paras.push(s));
    if(period === 2){ const sl = C().positions(new Date(day0.getTime() + 15 * 864e5)).lon.sun, h = C().houseOf(sl, ch.cusps); paras.unshift(out(lang, P.sunMonth(P.signs[signOf(sl)], h ? (P.ord(h)) : null, h ? P.houses[h] : null))); }
    if(period === 3) yearly(ch, day0, lang).forEach(s => paras.push(s));
    return {head:out(lang, P.tone[tIdx]), paras, basis:"personal", transits:pick};
  }
  function lunations(ch, from, days, lang){
    const A = root.Astronomy, P = pack(lang), res = []; if(!A) return res;
    let mq = A.SearchMoonQuarter(from); const end = from.getTime() + days * 864e5;
    while(mq.time.date.getTime() < end){
      if(mq.quarter === 0 || mq.quarter === 2){ const d = mq.time.date, l = A.EclipticGeoMoon(d).lon, h = C().houseOf(l, ch && ch.cusps);
        const fn = mq.quarter === 0 ? P.newMoon : P.fullMoon; res.push(out(lang, fn(P.signs[signOf(l)], fmtD(d, lang), h ? (P.ord(h)) : null, h ? P.houses[h] : null))); }
      mq = A.NextMoonQuarter(mq);
    }
    return res;
  }
  function yearly(ch, from, lang){
    const P = pack(lang), res = [], end = new Date(from.getTime() + 364 * 864e5);
    const j1 = C().positions(from).lon.jupiter, j2 = C().positions(end).lon.jupiter;
    if(ch.cusps){ const h1 = C().houseOf(j1, ch.cusps), h2 = C().houseOf(j2, ch.cusps); res.push(out(lang, P.jupYear(P.ord(h1), P.houses[h1], P.ord(h2), P.houses[h2])));
      const s1 = C().houseOf(C().positions(from).lon.saturn, ch.cusps); res.push(out(lang, P.satYear(P.ord(s1), P.houses[s1]))); }
    else res.push(out(lang, P.jupYearSign(P.signs[signOf(j1)], P.signs[signOf(j2)])));
    try{ // solar return: next time the Sun returns to its natal longitude
      const tm = root.Astronomy.SearchSunLongitude(ch.lon.sun, from, 370); if(tm) res.push(out(lang, P.solarReturn(fmtD(tm.date, lang))));
    }catch(e){}
    return res;
  }
  function generalReading(topic, lang, day){
    const P = pack(lang), pos = C().positions(day).lon;
    const key = {love:"venus", career:"mars", abundance:"jupiter", wealth:"jupiter", opportunities:"jupiter", home:"moon", growth:"sun"}[topic] || "sun";
    const s = signOf(pos[key]), ms = signOf(pos.moon);
    const paras = [out(lang, P.skyPlanet(P.names[key], P.signs[s], P.signAdj[s], P.skyTopic[topic] || P.skyTopic.growth))];
    if(key !== "moon") paras.push(out(lang, P.moonDay(P.signs[ms], P.signAdj[ms])));
    return {head:out(lang, P.general), paras, basis:"general", transits:[]};
  }
  /* short guidance line for Home (today, one topic) */
  function guidance(ch, topic, lang, date){
    const r = reading(ch, {period:0, topic, lang, date});
    if(r.basis === "general") return r.paras[0];
    return r.transits.length ? transitText(r.transits[0], ch, lang, false) : r.paras[0];
  }

  /* ---------- natal report ---------- */
  function natalReport(ch, lang){
    const P = pack(lang), N = P.names, r = {big3:[], planets:[], extra:[]};
    const ss = signOf(ch.lon.sun), ms = signOf(ch.lon.moon);
    r.big3.push(out(lang, P.big3.sun(P.signs[ss], P.signAdj[ss])));
    r.big3.push(out(lang, P.big3.moon(P.signs[ms], P.signAdj[ms]) + (ch.timeKnown ? "" : " " + P.big3.moonApprox)));
    if(ch.asc != null){ const as = signOf(ch.asc); r.big3.push(out(lang, P.big3.asc(P.signs[as], P.signAdj[as]))); } else r.big3.push(out(lang, P.big3.noAsc));
    C().BODIES.forEach(k => { const s = signOf(ch.lon[k]), h = ch.cusps ? ch.house(k) : null;
      r.planets.push({k, text:out(lang, P.planetLine(N[k], P.signs[s], P.signAdj[s], h ? (P.ord(h)) : null, h ? P.houses[h] : null, ch.retro[k] && k !== "sun" && k !== "moon"))}); });
    const el = Object.entries(ch.elements.el).sort((a, b) => b[1] - a[1]);
    const zhp = lang === "zh" || lang === "zht";
    r.extra.push(out(lang, P.elemLine(P.elements[el[0][0]] + (zhp ? "（" : " (") + P.elemDesc[el[0][0]] + (zhp ? "）" : ")"), el[3][1] < el[0][1] / 3 ? P.elements[el[3][0]] : null)));
    r.extra.push(out(lang, P.domLine(N[ch.dominant[0]])));
    ch.aspects.filter(a => a.p !== "node" && a.q !== "node").slice(0, 5).forEach(a => r.extra.push(out(lang, P.aspLine(N[a.p], N[a.q], P.aspName[a.name], a.orb.toFixed(1)))));
    return r;
  }

  /* ---------- your three cards, from the chart ---------- */
  const SIGN_CARD = ["MA04","MA05","MA06","MA07","MA08","MA09","MA11","MA13","MA14","MA15","MA17","MA18"];
  const PLANET_CARD = {sun:"MA19", moon:"MA02", mercury:"MA01", venus:"MA03", mars:"MA16", jupiter:"MA10", saturn:"MA21", uranus:"MA00", neptune:"MA12", pluto:"MA20"};
  function legacyTrio(ch){
    const basis = [["sun", ch.lon.sun], ch.asc != null ? ["asc", ch.asc] : ["mars", ch.lon.mars], ["venus", ch.lon.venus]];
    const used = new Set(), res = [];
    basis.forEach(([k, lon], i) => {
      const s = signOf(lon); let id = SIGN_CARD[s], how = "sign";
      if(used.has(id)){ id = PLANET_CARD[k === "asc" ? RULER(s) : k]; how = "planet"; }
      if(used.has(id)){ id = SIGN_CARD.concat(Object.values(PLANET_CARD)).find(x => !used.has(x)); how = "first_unused"; }
      used.add(id); res.push({id, k, s, how, role:i});
    });
    return res;
  }
  const RULER = s => C().RULER[s];
  function trioWhy(item, lang, cardTitle){
    const P = pack(lang), W = P.why;
    if(item.how === "chart_v2") return out(lang, root.DTPersonalTrinity?.describe(item, lang, cardTitle, P) || "");
    if(item.how === "first_unused") return out(lang, W.tie(cardTitle));
    if(item.k === "asc" && item.how === "planet"){
      return out(lang, W.ruler(W.roles[item.role], P.signs[item.s], P.names[RULER(item.s)], cardTitle));
    }
    const b = item.k === "asc" ? P.names.asc : P.names[item.k];
    const s = W[item.how === "sign" ? "sign" : "planet"];
    return out(lang, item.how === "sign" ? s(W.roles[item.role], b, P.signs[item.s], cardTitle) : s(W.roles[item.role], b, cardTitle, P.signs[item.s]));
  }

  const trio = (chart, options) => root.DTPersonalTrinity?.trio(chart, options) || [];
  root.DTRead = {reading, guidance, natalReport, trio, legacyTrio, trioWhy, transitText, setTrad:fn => trad = fn, names:lang => pack(lang).names, TOPIC};
})(typeof window !== "undefined" ? window : globalThis);
