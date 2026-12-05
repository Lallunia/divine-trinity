/* Celestial Genesis · Personal Trinity preview model. The product rules are approved;
   the evidence weights, theme mappings and overlap thresholds below are pilot choices.
   Source rows: Knowledge.json / tarot_correspondences / by_card_id, Liber LXXVIII (1912).
   Goal tags: review_themes in Personal_Trinity_Correspondences_v0.1.csv (draft).
   No ranking inputs come from artwork, rarity, purchase, name or demographic data. */
(function(root){
  "use strict";
  // [canonical identity, correspondence family, historical arguments, printed row, optional goal tags]
  const catalogue = [
    ["MA00","element",["air"],57,["learning"]],
    ["MA01","planet",["mercury"],58,["creativity"]],
    ["MA02","planet",["moon"],59,["learning"]],
    ["MA03","planet",["venus"],60,["creativity","connection"]],
    ["MA04","sign",[0],61,["stability"]],
    ["MA05","sign",[1],62,["learning"]],
    ["MA06","sign",[2],63,["connection"]],
    ["MA07","sign",[3],64,[]],
    ["MA08","sign",[4],65,["connection"]],
    ["MA09","sign",[5],66,["learning"]],
    ["MA10","planet",["jupiter"],67,[]],
    ["MA11","sign",[6],68,["learning","stability"]],
    ["MA12","element",["water"],69,[]],
    ["MA13","sign",[7],70,[]],
    ["MA14","sign",[8],71,["stability"]],
    ["MA15","sign",[9],72,[]],
    ["MA16","planet",["mars"],73,["learning"]],
    ["MA17","sign",[10],74,[]],
    ["MA18","sign",[11],75,["creativity"]],
    ["MA19","planet",["sun"],76,["creativity"]],
    ["MA20","element",["fire"],77,[]],
    ["MA21","planet",["saturn"],78,[]],
    ["CU01","ace",["water"],2,["creativity","connection"]],
    ["CU02","decan",[3,1,"venus"],54,["connection"]],
    ["CU03","decan",[3,2,"mercury"],55,["connection"]],
    ["CU04","decan",[3,3,"moon"],56,[]],
    ["CU05","decan",[7,1,"mars"],30,[]],
    ["CU06","decan",[7,2,"sun"],31,["connection"]],
    ["CU07","decan",[7,3,"venus"],32,["creativity","learning"]],
    ["CU08","decan",[11,1,"saturn"],42,[]],
    ["CU09","decan",[11,2,"jupiter"],43,[]],
    ["CU10","decan",[11,3,"mars"],44,["connection"]],
    ["CU11","page",["water"],12,["creativity","learning"]],
    ["CU12","court",["water","fire",320,350],9,[]],
    ["CU13","court",["water","water",80,110],10,[]],
    ["CU14","court",["water","air",200,230],11,["connection"]],
    ["WA01","ace",["fire"],1,[]],
    ["WA02","decan",[0,1,"mars"],45,[]],
    ["WA03","decan",[0,2,"sun"],46,["learning"]],
    ["WA04","decan",[0,3,"venus"],47,["connection"]],
    ["WA05","decan",[4,1,"saturn"],21,[]],
    ["WA06","decan",[4,2,"jupiter"],22,[]],
    ["WA07","decan",[4,3,"mars"],23,[]],
    ["WA08","decan",[8,1,"mercury"],33,[]],
    ["WA09","decan",[8,2,"moon"],34,[]],
    ["WA10","decan",[8,3,"saturn"],35,["stability"]],
    ["WA11","page",["fire"],8,["learning"]],
    ["WA12","court",["fire","fire",230,260],5,["learning"]],
    ["WA13","court",["fire","water",350,20],6,["creativity"]],
    ["WA14","court",["fire","air",110,140],7,[]],
    ["SW01","ace",["air"],3,[]],
    ["SW02","decan",[6,1,"moon"],27,[]],
    ["SW03","decan",[6,2,"saturn"],28,[]],
    ["SW04","decan",[6,3,"jupiter"],29,[]],
    ["SW05","decan",[10,1,"venus"],39,[]],
    ["SW06","decan",[10,2,"mercury"],40,[]],
    ["SW07","decan",[10,3,"moon"],41,["learning"]],
    ["SW08","decan",[2,1,"jupiter"],51,[]],
    ["SW09","decan",[2,2,"mars"],52,[]],
    ["SW10","decan",[2,3,"sun"],53,[]],
    ["SW11","page",["air"],16,["learning"]],
    ["SW12","court",["air","fire",50,80],13,[]],
    ["SW13","court",["air","water",170,200],14,["learning"]],
    ["SW14","court",["air","air",290,320],15,[]],
    ["PE01","ace",["earth"],4,["stability"]],
    ["PE02","decan",[9,1,"jupiter"],36,["stability"]],
    ["PE03","decan",[9,2,"mars"],37,["creativity","connection"]],
    ["PE04","decan",[9,3,"sun"],38,["stability"]],
    ["PE05","decan",[1,1,"mercury"],48,[]],
    ["PE06","decan",[1,2,"moon"],49,["connection","stability"]],
    ["PE07","decan",[1,3,"saturn"],50,["learning","stability"]],
    ["PE08","decan",[5,1,"sun"],24,["creativity","learning"]],
    ["PE09","decan",[5,2,"venus"],25,["stability"]],
    ["PE10","decan",[5,3,"mercury"],26,["connection","stability"]],
    ["PE11","page",["earth"],20,["learning"]],
    ["PE12","court",["earth","fire",140,170],17,["learning","stability"]],
    ["PE13","court",["earth","water",260,290],18,["stability"]],
    ["PE14","court",["earth","air",20,50],19,["stability"]]
  ];
  const method = "preview-whole-sign-v2";
  const bodies = ["sun","moon","mercury","venus","mars","jupiter","saturn","uranus","neptune","pluto"];
  const elements = ["fire","earth","air","water"];
  const rulers = ["mars","venus","mercury","moon","sun","mercury","venus","mars","jupiter","saturn","saturn","jupiter"];
  const primary = [["sun","moon","asc"],["mercury","mars","sun","saturn","mc"],["venus","jupiter","moon","dsc"]];
  const houses = [[1,4],[2,3,5,6,10],[2,5,7,8,11]];
  const majorAspects = [0,60,90,120,180];
  const goals = new Set(["creativity","learning","connection","stability"]);
  const norm = n => (n % 360 + 360) % 360;
  const distance = (a,b) => Math.abs(norm(a-b+180)-180);
  const stable = n => Math.round(n * 1000) / 1000;
  const byStrength = (a,b) => b.strength-a.strength || a.order-b.order;
  const byScore = (a,b) => b.score-a.score || b.natalScore-a.natalScore || a.id.localeCompare(b.id);
  const validLongitude = n => typeof n === "number" && Number.isFinite(n);

  // Approximate times have no supplied error interval. Retain only stable date-level sectors.
  // An exact instant permits body degrees. Angles additionally require a verified location.
  function chartFacts(chart, birth){
    if(!chart?.lon) return [];
    const exact = chart.timeKnown === true && !chart.approxTime;
    const anchored = exact && chart.hasPlace && validLongitude(chart.asc);
    if(!exact && !birth?.date) return [];
    let options=null;
    if(!exact){
      try{ options=root.DTChart.dateSectorOptions(birth.date,chart.tz); }
      catch{ return []; }
    }
    const facts = [];
    function add(key, raw){
      if(!validLongitude(raw)) return;
      const longitude = norm(raw), sign = Math.floor(longitude/30);
      const sectors=exact ? [Math.floor(longitude/10)] : (options[key] || []);
      if(!sectors.length || sectors.some(index=>Math.floor(index/3)!==sign)) return;
      facts.push({key,sign,sectors,element:elements[sign%4],lon:exact ? longitude : null,
        house:anchored ? (sign-Math.floor(norm(chart.asc)/30)+12)%12+1 : null, order:facts.length});
    }
    for(const body of bodies) add(body, chart.lon[body]);
    if(exact) add("node", chart.lon.node); // one mean nodal axis, via its north endpoint
    if(anchored){
      add("asc", chart.asc); add("dsc", chart.asc+180);
      add("mc", chart.mc);
    }
    return facts;
  }
  function roleFacts(facts, role){
    const asc = facts.find(p=>p.key==="asc");
    // One point per angular axis. The other end of the horizon must never vote twice.
    const available = facts.filter(p=>p.key!== (role===2 ? "asc":"dsc"));
    const positions = available.filter(p=>bodies.includes(p.key));
    return available.map(p=>{
      let angle=null, aspect=null;
      if(p.lon!=null && bodies.includes(p.key)){
        for(const target of facts.filter(f=>["asc","mc"].includes(f.key))){
          const d = distance(p.lon,target.lon), orb = Math.min(d,180-d);
          if(orb<7 && (!angle || orb<angle.orb)) angle={key:d<=90 ? target.key : (target.key==="asc"?"dsc":"ic"),orb};
        }
        for(const q of positions){
          if(q===p || q.lon==null) continue;
          const d = distance(p.lon,q.lon);
          for(const a of majorAspects){
            const orb = Math.abs(d-a);
            if(orb<3 && (!aspect || orb<aspect.orb)) aspect={key:q.key,type:a,orb};
          }
        }
      }
      const main = primary[role].includes(p.key);
      const chartRuler = role===0 && asc && rulers[asc.sign]===p.key;
      const relevantHouse = bodies.includes(p.key) && houses[role].includes(p.house);
      const ownSign = rulers[p.sign]===p.key;
      const strength = 1 + (main ? 1.15:0) + (chartRuler ? .55:0) + (relevantHouse ? .45:0)
        + (angle ? .8*(1-angle.orb/7):0) + (aspect ? .4*(1-aspect.orb/3):0)
        + (ownSign ? .35:0) - (p.key==="node" ? .2:0);
      return {...p,main,ownSign,chartRuler:!!chartRuler,angle,aspect,strength};
    }).sort(byStrength);
  }
  function aggregate(facts, weights){
    return weights.reduce((sum,w,i)=>sum+w*(facts[i]?.strength || 0),0);
  }
  const inSpan = (lon,start,end) => norm(lon-start)<norm(end-start);
  function support(id,family,args,facts){
    let matched=[], extra=[], value=0, pattern=family;
    if(family==="sign"){
      matched=facts.filter(p=>p.sign===args[0]);
      value=aggregate(matched,[1,.53,.27,.12]);
    } else if(family==="decan"){
      const [sign,decan,planet]=args;
      matched=facts.filter(p=>p.sign===sign && p.sectors.length===1 && p.sectors[0]%3+1===decan);
      if(matched.length){
        const ruler=facts.find(p=>p.key===planet);
        value=aggregate(matched,[1,.64,.26]);
        if(ruler && matched.includes(ruler)) value+=1.55;
        else if(ruler && ruler.sign===sign){ value+=.75; extra=[ruler]; }
        else if(ruler && matched.some(p=>p.aspect?.key===planet)){ value+=.7; extra=[ruler]; }
      }
    } else if(family==="court"){
      const [suit,rank,start,end]=args;
      matched=facts.filter(p=>p.sectors.every(index=>inSpan(index*10+5,start,end)));
      if(matched.length){
        const secondary=facts.find(p=>p.element===rank && !matched.includes(p));
        value=aggregate(matched,[.84,.52,.24])+(secondary ? secondary.strength*.33 : 0);
        if(secondary) extra=[secondary];
        if(new Set(matched.map(p=>p.sign)).size>1) value+=.5;
      }
    } else if(family==="planet"){
      const p=facts.find(f=>f.key===args[0]);
      if(p){
        matched=[p];
        value=p.strength*.82+(p.angle ? 1.45*(1-p.angle.orb/7):0)+(p.ownSign ? 1.0:0)
          +(p.aspect ? .64*(1-p.aspect.orb/3):0);
      }
    } else {
      const element=args[0];
      matched=facts.filter(p=>p.element===element);
      if(family==="ace"){
        value=aggregate(matched,[.34,.34,.33,.31,.25,.19,.14]);
        if(new Set(matched.map(p=>p.sign)).size===3) value+=1.0;
      } else if(family==="page"){
        const earth=facts.filter(p=>p.element==="earth" && p!==matched[0]);
        if(matched.length && earth.length){
          value=matched[0].strength*.70 + earth[0].strength*.68;
          if(earth[0].house && [2,6,10].includes(earth[0].house)) value+=.7;
          if(matched[0].key!==earth[0].key && matched[0].aspect?.key===earth[0].key) value+=.65;
          extra=[earth[0]]; matched=matched.slice(0,1);
        } else matched=[];
      } else if(family==="element"){
        const lead=matched[0];
        if(lead) value=aggregate(matched,[.84,.30,.15])+(lead.angle ? .9*(1-lead.angle.orb/7):0)
          +(lead.aspect ? .7*(1-lead.aspect.orb/3):0);
      }
    }
    // Preserve independently contributing facts and the specific card-family route.
    const contributors = [...new Set([...matched.slice(0,3),...extra])];
    return {value, contributors, pattern};
  }
  function factRecord(p){
    return {key:p.key, sign:p.sign, decan:p.sectors.length===1 ? p.sectors[0]%3+1 : null, degree:p.lon==null ? null : Math.floor(p.lon%30*100)/100, house:p.house,
      angle:p.angle?.key || null, aspect:p.aspect ? {key:p.aspect.key,type:p.aspect.type}:null,
      domicile:p.ownSign, chartRuler:p.chartRuler, main:p.main};
  }
  function rank(chart, options={}){
    const base=chartFacts(chart,options.birth);
    const exact=chart?.timeKnown===true && !chart.approxTime;
    const factors=[0,1,2].map(role=>roleFacts(base,role));
    return factors.map((facts,role)=>{
      const rows=catalogue.map(([id,family,args,sourceRow,tags])=>{
        const route=support(id,family,args,facts);
        // The World also carries Earth in the historical table. Either route can explain it.
        if(id==="MA21"){
          const earth=support(id,"element",["earth"],facts);
          if(earth.value>route.value) Object.assign(route,earth);
        }
        const natalScore=stable(route.value);
        const qualifies=role>0 && goals.has(options.goal) && tags.includes(options.goal);
        return {id,role,method,how:"chart_v2",pattern:route.pattern,sourceRow,
          natalScore,score:natalScore,precision:exact?"exact":"limited",goal:qualifies ? options.goal:null,goalUsed:false,
          evidence:route.contributors.map(factRecord)};
      });
      const top=Math.max(...rows.map(r=>r.natalScore));
      const close=rows.filter(row=>row.natalScore>0 && top-row.natalScore<=.20);
      for(const row of close){
        // A self-reported goal only breaks near ties between chart-supported candidates.
        if(row.goal && close.length>1){
          row.score=stable(row.natalScore+.20); row.goalUsed=true;
        }
      }
      return rows.sort(byScore);
    });
  }
  const signature = row => row.evidence.filter(e=>e.main).map(e=>e.key);
  function canRepeat(a,b){
    if(a.precision!=="exact" || b.precision!=="exact" || Math.min(a.natalScore,b.natalScore)<4.4) return false;
    const x=signature(a), y=signature(b);
    return a.evidence.length>=2 && b.evidence.length>=2 && x.some(k=>!y.includes(k)) && y.some(k=>!x.includes(k));
  }
  function trio(chart, options={}){
    const rows=rank(chart,options);
    if(!rows[0][0]?.natalScore) return [];
    const original=options.anchorId && rows[0].find(r=>r.id===options.anchorId);
    const who=original || rows[0][0];
    let best=null, repeating=null;
    for(const create of rows[1]){
      if(!create.natalScore) break;
      for(const attract of rows[2]){
        if(!attract.natalScore) break;
        const score=stable(create.score+attract.score);
        if(best && score<best.score) break;
        const pairs=[[who,create],[who,attract],[create,attract]].filter(([a,b])=>a.id===b.id);
        const plan={score,create,attract};
        if(!pairs.length){
          if(!best || score>best.score) best=plan;
        } else if(pairs.length===1 && !(original && pairs[0].includes(who)) && canRepeat(...pairs[0]) && (!repeating || score>repeating.score)) repeating=plan;
      }
    }
    const selected=repeating && (!best || repeating.score>=best.score+.8) ? repeating : best;
    return selected ? [who,selected.create,selected.attract] : [];
  }
  function describe(row,lang,title,P){
    const definition=catalogue.find(([id])=>id===row.id);
    if(!definition || !row.evidence?.length) return "";
    const [,family,args]=definition, mode=row.pattern || family;
    const en=lang==="en", th=lang==="th";
    const word=(a,b,c)=>en?a:th?b:c;
    const names={...P.names,dsc:word("Descendant","จุดตกฟากฝั่งตะวันตก","下降点"),ic:word("Lower Midheaven","จุดก้นฟ้า","天底")};
    const element=k=>P.elements[k];
    const placement=p=>{
      const degree=p.degree!=null ? " "+p.degree+"°" : "";
      const house=p.house ? word(" (Whole Sign house "+p.house+")"," (เรือนราศีเต็มที่ "+p.house+")","（整宫制第"+p.house+"宫）") : "";
      return names[p.key]+word(" in "," อยู่ในราศี","位于")+P.signs[p.sign]+degree+house;
    };
    const join=word(", "," · ","、");
    let link="";
    if(mode==="sign") link=P.signs[args[0]];
    if(mode==="planet") link=names[args[0]];
    if(mode==="decan") link=names[args[2]]+word(" ruling "," ครองช่วง ","守护")+(args[1]-1)*10+"°–"+args[1]*10+"° "+P.signs[args[0]];
    if(mode==="court"){
      const endpoint=n=>n%30+"° "+P.signs[Math.floor(n/30)%12];
      link=endpoint(args[2])+" – "+endpoint(args[3])+word(", with "," และ ","，")+element(args[1])+" / "+element(args[0]);
    }
    if(mode==="page") link=element("earth")+word(" of "," ของ ","之")+element(args[0]);
    if(mode==="ace" || mode==="element") link=element(row.id==="MA21" ? "earth" : args[0]);
    const lead=row.evidence[0];
    const facts=row.evidence.slice(0,3).map(placement).join(join);
    const opening=word("For “"+["Who I am","What I create","What I attract"][row.role]+"”, "+title+" is associated with "+link+". ",
      "สำหรับบทบาท “"+P.why.roles[row.role]+"” ไพ่ "+title+" เชื่อมโยงกับ"+link+" ",
      "在“"+P.why.roles[row.role]+"”这一角色中，"+title+"与"+link+"相对应。");
    let reason=opening+word("Your supporting placements include "+facts+".","ตำแหน่งที่สนับสนุนในผังของคุณคือ "+facts,"你的星盘依据包括"+facts+"。");
    const theme=P.theme[lead.key] || (lead.key==="dsc" ? word("how you relate to others","วิธีที่คุณสร้างความสัมพันธ์กับผู้อื่น","你与人建立关系的方式") : null);
    if(theme) reason+=word(" In this reading, "+names[lead.key]+" points to "+theme+"."," ในการอ่านครั้งนี้ "+names[lead.key]+" เชื่อมโยงกับ"+theme," 在这次解读中，"+names[lead.key]+"对应"+theme+"。");
    if(lead.angle) reason+=word(" "+names[lead.key]+" is close to your "+names[lead.angle]+"."," "+names[lead.key]+" อยู่ใกล้"+names[lead.angle]," "+names[lead.key]+"接近"+names[lead.angle]+"。");
    else if(lead.aspect) reason+=word(" "+names[lead.key]+" makes a close "+lead.aspect.type+"° aspect to "+names[lead.aspect.key]+".",
      " "+names[lead.key]+" ทำมุมใกล้ "+lead.aspect.type+"° กับ"+names[lead.aspect.key]," "+names[lead.key]+"与"+names[lead.aspect.key]+"接近"+lead.aspect.type+"°相位。");
    if(row.goalUsed){
      const labels={creativity:word("creativity","ความคิดสร้างสรรค์","创造"),learning:word("learning","การเรียนรู้","学习"),connection:word("connection","ความสัมพันธ์","联结"),stability:word("stability","ความมั่นคง","稳定")};
      reason+=word(" Your chosen focus on "+labels[row.goal]+" also contributed among close matches.",
        " เป้าหมายที่คุณเลือกเรื่อง"+labels[row.goal]+" ช่วยจัดลำดับไพ่ที่ได้ผลใกล้กัน","你选择关注的“"+labels[row.goal]+"”也参与了接近候选牌的排序。");
    }
    if(row.precision==="limited") reason+=word(" Only placements stable across the possible birth date were used. An exact birth time and place can add more detail.",
      " ใช้เฉพาะราศีที่คงเดิมตลอดช่วงวันที่เป็นไปได้ เวลาและสถานที่เกิดที่แน่นอนจะช่วยเพิ่มรายละเอียด","只采用在可能出生时段内保持稳定的位置。准确的出生时间和地点可补充更多细节。");
    return reason;
  }
  root.DTPersonalTrinity={method,rank,trio,describe};
})(typeof window!=="undefined" ? window : globalThis);
