import {getStore} from '@netlify/blobs';
import {computeStatuses,fetchItems} from '../lib/core.mjs';
const j=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{'content-type':'application/json','cache-control':'no-store'}});
export default async(req)=>{const u=new URL(req.url),t=u.searchParams.get('type');
 if(t==='rss'){let h;try{h=new URL(u.searchParams.get('url')).hostname}catch{return j({items:[]},400)}
  if(!/(^|\.)(news\.google\.com|reddit\.com)$/.test(h))return j({error:'host not allowed'},403);
  try{return j({items:await fetchItems(u.searchParams.get('url'),7000)})}catch(e){return j({items:[],error:String(e)},502)}}
 if(t==='cadet'){let st=null,cur=null;try{st=getStore('aeronex');cur=await st.get('status',{type:'json'})}catch(e){}
  if(!cur||u.searchParams.get('fresh')||Date.now()-cur.checked>3*36e5){const data=await computeStatuses();cur={checked:Date.now(),data:{...(cur?.data||{}),...data}};try{await st.setJSON('status',cur)}catch(e){}}
  return j(cur)}
 if(t==='history'){try{return j(await getStore('aeronex').get('history',{type:'json'})||[])}catch(e){return j([])}}
 return j({error:'unknown type'},400)};
