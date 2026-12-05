import test from 'node:test';
import assert from 'node:assert/strict';
import {AGENT_ID, askAgent, recoverAgent, UnsettledTurn} from '../../../supabase/functions/trinorya-journey/agent-session.ts';

const id='c42a4095-251b-41fd-a229-91f60df2266c', session='sess_fixture', turn='turn_fixture';
const agent={id:AGENT_ID,model:'fixture'}, metadata={dt_app:'divine-trinity',dt_owner:'member-a'};
const message={role:'assistant',phase:'final_answer',turn_id:turn,content:[{type:'output_text',text:JSON.stringify({answer:'Remembered Nine of Swords',follow_up_questions:[],team_request_id:null})}]};
const json=x=>new Response(JSON.stringify(x));
const sse=events=>new Response(events.map(e=>'data: '+JSON.stringify(e)+'\n\n').join(''),{headers:{'content-type':'text/event-stream'}});
const routes=(t,handle)=>{
 const requests=[];
 t.mock.method(globalThis,'fetch',async(url,opts={})=>{
   const path=new URL(url).pathname.replace('/v1/agents/sessions','');
   requests.push({path,method:opts.method||'GET',body:opts.body&&JSON.parse(opts.body),headers:opts.headers});
   return handle(path,opts,url);
 });
 return requests;
};

test('a stream that closes after turn creation recovers saved reply and usage with one submission',async t=>{
 const reqs=routes(t,(p)=>{
   if(!p) return sse([{type:'agent.session.created',session:{id:session,agent}},
     {type:'agent.session.turn.created',turn:{id:turn,subagent_id:null}}]);
   if(p==='/'+session) return json({agent,metadata});
   if(p.endsWith('/'+turn)) return json({id:turn,status:'completed',usage:{output_tokens:7}});
   if(p.endsWith('/items')) return json({data:[message],has_more:false});
   throw Error('unexpected path '+p);
 });
 const checkpoints=[];
 const result=await askAgent('test','member-a',null,'remember a card',id,async(s,t)=>{checkpoints.push([s,t]);});
 assert.equal(result.reply.answer,'Remembered Nine of Swords');
 assert.equal(result.usage.output_tokens,7);
 assert.deepEqual(checkpoints,[[session,null],[session,turn]]);
 assert.equal(reqs.filter(r=>r.method==='POST').length,1);
 assert.equal(reqs[0].headers['Idempotency-Key'],id);
 assert.ok(reqs[0].body.input.startsWith('Site consultation request '+id+'\n'));
});

test('retry without a recorded turn matches exact tagged input and retrieves only its own saved response',async t=>{
 const reqs=routes(t,(p,_opts,url)=>{
   if(p==='/'+session) return json({agent,metadata});
   if(p==='/'+session+'/items') return json({data:[
     {role:'user',turn_id:'turn_unrelated',content:[{type:'input_text',text:'not the authorized request'}]},
     {role:'user',turn_id:turn,content:[{type:'input_text',text:'Site consultation request '+id+'\nquestion'}]}
   ]});
   if(p.endsWith('/'+turn)) return json({id:turn,status:'completed'});
   if(p.endsWith('/items') && !new URL(url).searchParams.has('after')) return json({data:[],has_more:true,last_id:'cursor'});
   if(p.endsWith('/items')) return json({data:[message],has_more:false});
   throw Error(p);
 });
 assert.equal((await recoverAgent('test','member-a',session,null,id)).result.turnId,turn);
 assert.ok(reqs.every(r=>r.method==='GET'));
 assert.ok(reqs.every(r=>!r.path.includes('turn_unrelated')));
});

test('ambiguous input delivery is kept pending, while known terminal failure is distinguishable',async t=>{
 const reqs=routes(t,(p,opts)=>{
   if(p==='/'+session) return json({agent,metadata,status:'idle'});
   if(p.endsWith('/events') && opts.body) throw Error('connection lost after write');
   if(p.endsWith('/events')) return sse([]);
   if(p.endsWith('/items')) return json({data:[]});
   if(p.endsWith('/'+turn)) return json({id:turn,status:'failed'});
   throw Error(p);
 });
 await assert.rejects(askAgent('test','member-a',session,'question',id,async()=>{}),UnsettledTurn);
 assert.equal(reqs.filter(r=>r.method==='POST').length,1);
 assert.equal((await recoverAgent('test','member-a',session,turn,id)).state,'failed');
 await assert.rejects(recoverAgent('test','member-b',session,turn,id),/invalid_conversation/);
});
