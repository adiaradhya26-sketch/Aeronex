import {getStore} from '@netlify/blobs';
import {CAD,computeStatuses,sendEmail} from '../lib/core.mjs';
export default async()=>{const st=getStore('aeronex');
 const prev=await st.get('status',{type:'json'}).catch(()=>null);const fresh=await computeStatuses();const data={...(prev?.data||{}),...fresh};
 const changes=[];
 for(const [n,,url] of CAD){const p=prev?.data?.[n],v=fresh[n];if(p&&v&&p.s!==v.s&&(v.s==='open'||v.s==='soon'))changes.push({n,to:v.s,link:v.link,title:v.title,url,at:Date.now()})}
 await st.setJSON('status',{checked:Date.now(),data});
 if(changes.length){const h=(await st.get('history',{type:'json'}).catch(()=>null))||[];await st.setJSON('history',[...changes,...h].slice(0,100));
  await sendEmail('AERONEX alert: cadet programme update',`<h3>AERONEX detected changes</h3>${changes.map(c=>`<p><b>${c.n}</b>: ${c.to==='open'?'applications reported OPEN':'applications reported UPCOMING'}<br>Report: <a href="${c.link}">${c.title}</a><br>Official page (confirm here): <a href="${c.url}">${c.url}</a><br><i>Unconfirmed until you verify on the official site.</i></p>`).join('')}`)}
 return new Response('ok')};
export const config={schedule:'@hourly'};
