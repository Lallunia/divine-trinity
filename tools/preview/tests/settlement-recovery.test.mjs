import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {handle} from '../../../supabase/functions/trinorya-journey/handler.ts';
import {AGENT_ID} from '../../../supabase/functions/trinorya-journey/agent-session.ts';

test('lost provider stream followed by a lost settlement acknowledgement returns one charged receipt',async t=>{
  const kb = await readFile(new URL('../../../trinorya/knowledge-v1.21.0.json',import.meta.url));
  const env = {OPENAI_API_KEY:'fixture',TRINORYA_KNOWLEDGE_URL:'https://fixture.invalid/kb',
    TRINORYA_KNOWLEDGE_SHA256:createHash('sha256').update(kb).digest('hex')};
  const user='member-fixture',session='sess_recovery',turn='turn_recovery',agent={id:AGENT_ID,model:'fixture'};
  const stage={ready:false,upstreamPosts:0,holds:0,inserts:0,finishAttempts:0,session:null,turn:null,receipt:null};
  const input={request_id:'bec6e85d-1470-43eb-8dea-4ff47613b8a3',q:'What can I reflect on?',methods:['tarot'],
    lang:'en',depth:'quick',approved_cost:1,approved_daily:0};
  t.mock.method(globalThis,'fetch',async(url,opts={})=>{
    if(url===env.TRINORYA_KNOWLEDGE_URL) return new Response(kb);
    const path=new URL(url).pathname.replace('/v1/agents/sessions','');
    if(opts.method==='POST'){
      assert.equal(path,'');stage.upstreamPosts++;
      const events=[{type:'agent.session.created',session:{id:session,agent}},
        {type:'agent.session.turn.created',turn:{id:turn,subagent_id:null}}];
      return new Response(events.map(e=>'data: '+JSON.stringify(e)+'\n\n').join(''),{headers:{'content-type':'text/event-stream'}});
    }
    if(path==='/'+session) return Response.json({agent,metadata:{dt_owner:user,dt_app:'divine-trinity'}});
    if(path.endsWith('/'+turn)) return Response.json({id:turn,status:stage.ready?'completed':'in_progress',usage:{input_tokens:4,output_tokens:5}});
    if(path.endsWith('/items')) return Response.json({data:[{role:'assistant',turn_id:turn,phase:'final_answer',content:[{type:'output_text',
      text:JSON.stringify({answer:'Your saved answer.',follow_up_questions:[],team_request_id:null})}]}],has_more:false});
    throw Error('Unhandled fixture URL');
  });
  const services={currentUser:async()=>user,birthData:async()=>null,rpc:async(_env,fn,args)=>{
    if(fn==='dt_journey_begin'){
      if(stage.receipt) return {ok:true,replay:stage.receipt};
      if(stage.holds) return {ok:false,reason:'pending',session_id:stage.session,turn_id:stage.turn,usage:1,cost:1};
      stage.holds++;return {ok:true,usage:1,cost:1};
    }
    if(fn==='dt_journey_checkpoint'){stage.session=args.p_session;stage.turn=args.p_turn||null;return {ok:true};}
    if(fn==='dt_journey_finish'){
      stage.finishAttempts++;
      assert.ok(args.p_record,'An uncertain response must not be finalized as a failure');
      if(!stage.receipt){
        stage.inserts++;
        stage.receipt={...args.p_record.response,receipt:{cost:1,request_id:input.request_id}};
        throw Error('Connection interrupted after simulated DB commit');
      }
      return {ok:true,response:stage.receipt};
    }
    throw Error('Unhandled fixture RPC '+fn);
  }};
  const submit=()=>handle(new Request('https://fixture.invalid/ask',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(input)}),env,services);
  const lost=await submit();assert.equal(lost.status,409);assert.equal((await lost.json()).error,'pending');
  assert.equal(stage.finishAttempts,0);
  stage.ready=true;
  const recovered=await submit();assert.equal(recovered.status,200);assert.deepEqual(await recovered.json(),stage.receipt);
  const duplicate=await submit();assert.deepEqual(await duplicate.json(),stage.receipt);
  assert.equal(stage.receipt.session_id,session);
  assert.equal(stage.receipt.answer.overview,'Your saved answer.');
  assert.equal(stage.receipt.receipt.cost,1);
  assert.equal(stage.upstreamPosts,1);assert.equal(stage.holds,1);assert.equal(stage.inserts,1);assert.equal(stage.finishAttempts,2);
});
