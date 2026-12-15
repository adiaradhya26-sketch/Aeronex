export const CAD=[['IndiGo','India','https://www.goindigo.in/careers.html'],['Air India','India','https://www.airindia.com/in/en/careers.html'],['Emirates','UAE','https://www.emirates.com/english/careers/'],['Qatar Airways','Qatar','https://careers.qatarairways.com/'],['Etihad Airways','UAE','https://www.etihad.com/en/careers'],['Singapore Airlines','Singapore','https://www.singaporeair.com/en_UK/careers/'],['Cathay Pacific','Hong Kong','https://careers.cathaypacific.com/'],['British Airways','UK','https://careers.ba.com/'],['Lufthansa','Germany','https://www.lufthansa-aviation-training.com/'],['Qantas','Australia','https://www.qantas.com/au/en/about-us/careers.html'],['Air New Zealand','New Zealand','https://careers.airnewzealand.co.nz/'],['Turkish Airlines','Turkey','https://www.turkishairlines.com/en-int/careers/'],['Japan Airlines','Japan','https://www.jal.com/en/recruit/']];
const UA='Mozilla/5.0 (compatible; AERONEX/1.0)';
export async function fetchText(url,ms=5000){const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);
 try{const r=await fetch(url,{signal:c.signal,headers:{'user-agent':UA,'accept-language':'en'}});if(!r.ok)throw new Error('HTTP '+r.status);return await r.text()}finally{clearTimeout(t)}}
const un=s=>s.replace(/<!\[CDATA\[|\]\]>/g,'').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&amp;/g,'&').trim();
export function parseRss(x){const out=[];
 for(const m of x.matchAll(/<item>([\s\S]*?)<\/item>|<entry>([\s\S]*?)<\/entry>/g)){const b=m[1]||m[2];
  const g=t=>{const r=b.match(new RegExp('<'+t+'[^>]*>([\\s\\S]*?)</'+t+'>'));return r?un(r[1]):''};
  let link=g('link');if(!link){const l=b.match(/<link[^>]*href="([^"]+)"/);link=l?l[1]:''}
  const d=g('pubDate')||g('updated')||g('published');let iso='';try{iso=new Date(d).toISOString()}catch{}
  out.push({title:g('title'),link,date:iso,desc:g('description').replace(/<[^>]+>/g,'').slice(0,200)})}
 return out}
export const gnewsUrl=q=>'https://news.google.com/rss/search?q='+encodeURIComponent(q)+'&hl=en-IN&gl=IN&ceid=IN:en';
export const fetchItems=async(url,ms)=>parseRss(await fetchText(url,ms));
export const splitTitle=t=>{const i=t.lastIndexOf(' - ');return i>0?[t.slice(0,i),t.slice(i+3)]:[t,'']};
const RX_OPEN=/(applications?\s+(are\s+)?(now\s+)?open|now\s+open|opens?\s+applications?|invites?\s+applications?|accepting\s+applications?|apply\s+(now|by|before)|registrations?\s+open|recruitment\s+drive)/i,
 RX_SOON=/(will\s+open|to\s+open|opening\s+soon|applications?\s+to\s+open|announces?\s+(new\s+)?cadet)/i,
 RX_CLOSED=/(applications?\s+closed|closes?|closing|ended|deadline\s+(passed|extended))/i;
export function classify(items,name){const w=name.split(' ')[0].toLowerCase();
 const rel=items.filter(i=>i.title.toLowerCase().includes(w)&&/cadet|pilot|programme|program|recruit/i.test(i.title)).sort((a,b)=>(b.date||'').localeCompare(a.date||''));
 for(const i of rel){const t=splitTitle(i.title)[0];
  if(RX_SOON.test(t))return{s:'soon',link:i.link,title:t};
  if(RX_OPEN.test(t)&&!RX_CLOSED.test(t))return{s:'open',link:i.link,title:t};
  if(RX_CLOSED.test(t))return{s:'no',link:i.link,title:t}}
 return{s:'no',link:rel[0]?.link||'',title:rel[0]?splitTitle(rel[0].title)[0]:''}}
export async function computeStatuses(){const data={};
 await Promise.all(CAD.map(async([n])=>{try{data[n]=classify(await fetchItems(gnewsUrl(`"${n}" cadet pilot programme applications when:90d`)),n)}catch(e){}}));return data}
export async function sendEmail(subject,html){const k=process.env.RESEND_API_KEY,to=process.env.ALERT_EMAIL;if(!k||!to)return false;
 const r=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+k,'content-type':'application/json'},body:JSON.stringify({from:'AERONEX <onboarding@resend.dev>',to:[to],subject,html})});return r.ok}
