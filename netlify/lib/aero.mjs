import {CAD,fetchItems,fetchText,gnewsUrl,splitTitle} from '../lib/core.mjs';
const j=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{'content-type':'application/json'}});
const SYSTEM=`You are Aero, the friendly AI aviation assistant of AERONEX (users are mainly aspiring Indian pilots). You can chat casually (greetings, time, date) and answer aviation questions: cadet programmes, airline recruitment, CPL/DGCA/ICAO, medicals, training costs, FTOs, scholarships, loans, industry news.
RULES: For anything that can change (application status, dates, deadlines, fees, rules) use ONLY the numbered SOURCES provided and cite them like [1]. Label claims: "Official" (from an official page source), "Reported" (news), "Community" (Reddit, unverified), or "My explanation" (general knowledge). Never invent dates, deadlines, salaries, fees or eligibility. If sources don't confirm something, say it is unconfirmed and point to the official site. Be concise (under 200 words), warm, and plain-spoken.`;
export default async(req)=>{
 if(req.method!=='POST')return j({error:'POST only'},405);
 const gk=process.env.GEMINI_API_KEY,key=process.env.ANTHROPIC_API_KEY;
 if(!gk&&!key)return j({reply:"Aero's AI brain isn't connected yet: add GEMINI_API_KEY (or ANTHROPIC_API_KEY) in Netlify environment variables.",sources:[]});
 let body;try{body=await req.json()}catch{return j({error:'bad json'},400)}
 let msgs=(body.messages||[]).filter(m=>m&&m.content).map(m=>({role:m.role==='user'?'user':'assistant',content:String(m.content).slice(0,2000)}));
 while(msgs.length&&msgs[0].role!=='user')msgs.shift();
 msgs=msgs.reduce((a,m)=>{const l=a[a.length-1];l&&l.role===m.role?l.content+='\n'+m.content:a.push({...m});return a},[]);
 if(!msgs.length)return j({reply:'Say something and I will help!',sources:[]});
 const q=msgs[msgs.length-1].content,low=q.toLowerCase();
 const casual=q.split(/\s+/).length<4&&!/pilot|cpl|dgca|cadet|airline|flight|aviation/i.test(q);
 const src=[];let ctx='';
 if(!casual){
  const air=CAD.find(a=>low.includes(a[0].split(' ')[0].toLowerCase()));
  const [news,red,off]=await Promise.all([
   fetchItems(gnewsUrl(q+' aviation when:60d'),5000).catch(()=>[]),
   fetchItems('https://www.reddit.com/search.rss?q='+encodeURIComponent(q)+'&sort=relevance&t=year',4000).catch(()=>[]),
   air?fetchText(air[2],4500).catch(()=>''):Promise.resolve('')]);
  if(off){const txt=off.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<[^>]+>/g,' ').replace(/\s+/g,' ').slice(0,2500);if(txt.length>200){src.push({title:air[0]+' official careers page',link:air[2],kind:'Official',text:txt})}}
  news.slice(0,6).forEach(i=>{const [t,s]=splitTitle(i.title);src.push({title:t+(s?' ('+s+')':''),link:i.link,kind:'Reported',text:(i.date||'').slice(0,10)})});
  red.slice(0,3).forEach(i=>src.push({title:i.title,link:i.link,kind:'Community',text:(i.date||'').slice(0,10)}));
  ctx=src.map((s,i)=>`[${i+1}] (${s.kind}) ${s.title} — ${s.text}`).join('\n')}
 const now=new Date().toLocaleString('en-IN',{timeZone:'Asia/Kolkata'});
 const last=msgs.length-1;msgs[last]={role:'user',content:`Current India time: ${now}\n\nSOURCES:\n${ctx||'(none retrieved)'}\n\nUSER MESSAGE: ${q}`};
 try{let reply;
  if(gk){const model=process.env.GEMINI_MODEL||'gemini-2.5-flash';
   const r=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,{method:'POST',headers:{'x-goog-api-key':gk,'content-type':'application/json'},
    body:JSON.stringify({systemInstruction:{parts:[{text:SYSTEM}]},contents:msgs.map(m=>({role:m.role==='user'?'user':'model',parts:[{text:m.content}]})),generationConfig:{maxOutputTokens:900}})});
   const d=await r.json();if(!r.ok)return j({reply:'AI error: '+(d.error?.message||r.status),sources:[]});
   reply=(d.candidates?.[0]?.content?.parts||[]).map(x=>x.text||'').join('').trim()||'I could not generate an answer, please try again.'}
  else{const r=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',headers:{'x-api-key':key,'anthropic-version':'2023-06-01','content-type':'application/json'},
   body:JSON.stringify({model:process.env.ANTHROPIC_MODEL||'claude-haiku-5-5',max_tokens:700,system:SYSTEM,messages:msgs})});
   const d=await r.json();if(!r.ok)return j({reply:'AI error: '+(d.error?.message||r.status),sources:[]});
   reply=(d.content||[]).map(c=>c.text||'').join('').trim()}
  return j({reply,sources:src.map(s=>({title:`[${s.kind}] ${s.title}`,link:s.link}))})}
 catch(e){return j({reply:'AI request failed: '+e.message,sources:[]})}};
