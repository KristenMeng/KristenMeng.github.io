{
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const KIND=['摘要截止','正稿截止','Workshop 截止','结果通知','Camera-ready','会议','其他'],REL=['官方','暂定','估计','自定'],TZ=['没写明','AoE','其他'];
const TYPE=['主会','Workshop','期刊'],PRIO=['P1','P2','P3','P4'],PNAME={P1:'P1 核心目标',P2:'P2 很适合',P3:'P3 备选、转投',P4:'P4 持续关注'};
const STAT=['等公布','想法','已选目标','写作中','内部审阅','待提交','已提交','审稿中','录用','Camera-ready','被拒','准备转投','不投'];
const STEP={'想法':1,'已选目标':2,'写作中':3,'内部审阅':4,'待提交':5,'已提交':6,'审稿中':6,'录用':7,'Camera-ready':7,'被拒':7,'准备转投':7};
const PREP=['已选目标','写作中','内部审阅','待提交'],WAIT=['已提交','审稿中'],WIN=['录用','Camera-ready'],DONE=[...WIN,'被拒','不投'],LATE=[...DONE,...WAIT,'准备转投'];
const COLS=[['等公布','--line',['等公布']],['想法','--line',['想法']],['已选目标','--orange',['已选目标']],['写作中','--blue',['写作中']],['内部审阅','--blue',['内部审阅']],['待提交','--orange',['待提交']],['已提交、审稿中','--purple',WAIT],['有结果','--green',['录用','Camera-ready','被拒','准备转投']]];
const DIM=[['fit','契合度',30],['ready','完成度',25],['value','学术价值',20],['time','时间',15],['cost','成本便利',10]];
const PLAN=[[42,'确认选题、贡献点和论文框架'],[30,'完成主要实验和数据收集'],[21,'完成核心图表和结果分析'],[14,'完成第一版全文'],[10,'交给导师和合作者审阅'],[7,'修改论文、补充实验'],[3,'检查排版、匿名和参考文献'],[1,'正式提交并确认回执'],[0,'官方截止，留作应急']];
const CHECK=['确认投稿资格和 Track','注册投稿系统账户','确认作者信息和顺序','完成摘要注册','完成论文初稿','完成合作者审阅','检查图表和参考文献','检查匿名和格式要求','上传并复查最终 PDF','保存投稿编号和确认邮件'];
const KIT=['论文模板','作者信息','图表素材','参考文献','邮件模板','投稿规则'];
const VIEWS=['overview','strategy','board','timeline','papers','toolkit'];
const T={venues:new Map(),dates:new Map(),papers:new Map(),kit:new Map(),meta:new Map()},V=T.venues,D=T.dates,P=T.papers,rowEls=new Map(),got=new Set();
let db=null,sel=null,edit=null,toastT,saving=Promise.resolve(),view='overview';
// ---- dates: plain YYYY-MM-DD strings, always local calendar days
const pad=n=>String(n).padStart(2,'0'),iso=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const today=()=>iso(new Date()),utc=s=>{const[a,b,c]=String(s).split('-');return Date.UTC(a,b-1,c)};
const add=(s,n)=>new Date(utc(s)+n*864e5).toISOString().slice(0,10); // UTC in, UTC out: stays on the calendar day
const diff=s=>Math.round((utc(s)-utc(today()))/864e5),md=s=>`${+s.slice(5,7)}月${+s.slice(8,10)}日`,wk=s=>'日一二三四五六'[new Date(utc(s)).getUTCDay()];
const rel=s=>{const n=diff(s);return n===0?'今天':n===1?'明天':n>0?`还有 ${n} 天`:`已过 ${-n} 天`},good=s=>/^\d{4}-\d\d-\d\d$/.test(s||'');
// AoE is UTC-12, so 23:59 AoE is 11:59 UTC on the next day
const local=d=>d.tz==='AoE'?`AoE，亚特兰大 ${new Intl.DateTimeFormat('zh-CN',{timeZone:'America/New_York',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(utc(d.start)+864e5+(11*60+59)*6e4))}`:'';
let month=today().slice(0,7),only=false;
const isDl=d=>/截止$/.test(d.kind),est=d=>d.rel==='估计'||d.rel==='暂定';
const dropped=d=>(d.venues||[]).length>0&&d.venues.every(i=>V.get(i)?.status==='不投');
const sentOff=d=>(d.venues||[]).length>0&&d.venues.every(i=>LATE.includes(V.get(i)?.status));
const all=()=>[...D].map(([id,d])=>({id,...d})).filter(d=>good(d.start)).sort((a,b)=>a.start.localeCompare(b.start)||String(a.title).localeCompare(String(b.title)));
const mine=()=>[...V].filter(([,v])=>good(v.pdl)&&!LATE.includes(v.status)).map(([id,v])=>({v:id,title:'个人截止：'+v.name,start:v.pdl,kind:'个人'}));
const vis=()=>[...all().filter(d=>!dropped(d)&&(!only||isDl(d))),...mine()];
const coming=()=>all().filter(d=>isDl(d)&&!dropped(d)&&!sentOff(d)&&d.start>=today());
const ddl=(id,ks)=>all().filter(d=>(d.venues||[]).includes(id)&&ks.includes(d.kind));
const nextOf=id=>all().find(d=>(d.venues||[]).includes(id)&&isDl(d)&&d.start>=today())?.start||'9999';
const paperDl=id=>ddl(id,['正稿截止','Workshop 截止']).find(d=>d.start>=today());
const pname=v=>P.get(v.paper)?.title||'';
const byPrio=(a,b)=>PRIO.indexOf(a.prio)-PRIO.indexOf(b.prio);
const opts=(a,v,n)=>[...new Set(v&&!a.includes(v)?[v,...a]:a)].map(x=>`<option value="${esc(x)}"${x===v?' selected':''}>${esc(n?.[x]||x)}</option>`).join('');
const link=u=>/^https:\/\//.test(u||'')?u:'';
const a=(u,t)=>link(u)?`<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>`:'';
const badge=v=>`<span class="pr ${PRIO.includes(v.prio)?v.prio:''}">${esc(v.prio)}</span>`;
const store=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch{return null}};
function put(e,h){if(e._h!==h){e._h=h;e.innerHTML=h;return true}}
const inside=e=>e.contains(document.activeElement)&&document.activeElement.matches('input,select,textarea');

// ---- saving: ops are [path, data or null]
function say(t,undo){const e=$('toast');e.hidden=false;e.firstElementChild.textContent=t;const b=e.lastElementChild;b.hidden=!undo;b.onclick=()=>{e.hidden=true;undo?.()};clearTimeout(toastT);toastT=setTimeout(()=>e.hidden=true,undo?8000:3500)}
const keepLocal=ops=>ops.forEach(([p,x])=>{const[c,i]=p.split('/');x===null?T[c].delete(i):T[c].set(i,x)});
// queued counts saves not yet finished; local changes show at once and are put back if a save fails
let queued=0,stale=false;
const settle=()=>{if(!queued&&stale&&db){stale=false;fill()}};
function write(ops,done,undoable=true){
 if(!db){say('现在不能保存，请稍后再试');return Promise.resolve(false)}
 const back=ops.map(([p])=>{const[c,i]=p.split('/');return[p,T[c].get(i)??null]});keepLocal(ops);queued++;draw();
 return saving=saving.then(async()=>{let good=true;
  try{if(!db)throw{code:'bad_key'};if(await db.save(ops))stale=true;if(done)say(done,undoable?()=>write(back,'已撤销',false):null)}
  catch(e){good=false;keepLocal(back);stale=true;say('没有保存。'+why(e));draw()}
  queued--;settle();return good})}
const patch=(id,ch)=>V.has(id)&&write([['venues/'+id,{...V.get(id),...ch}]],'已保存');

// ---- overview
const shift=(m,n)=>{const[y,k]=m.split('-').map(Number);return iso(new Date(y,k-1+n,1)).slice(0,7)};
// a paper that is already further along skips the early steps
const phase=id=>{const d=paperDl(id),st=V.get(id).status,cap={'写作中':21,'内部审阅':10,'待提交':3}[st]||42;if(!d||diff(d.start)>cap)return'';const p=PLAN.filter(([n])=>diff(d.start)<=n).at(-1);return p?p[1]:''};
function drawTop(){
 const vs=[...V.values()],n=f=>vs.filter(v=>f.includes(v.status)).length,soon=coming().filter(d=>diff(d.start)<=7).length;
 put($('stats'),[[soon,'7 天内截止','--red'],[n(PREP),'正在准备','--blue'],[n(WAIT),'等待审稿','--purple'],[n(WIN),'已录用','--green']].map(([x,t,c])=>`<div><b style="color:${x?`var(${c})`:'var(--soft)'}">${x}</b>${t}</div>`).join(''));
 const seen=new Set(),F=[...V].filter(([,v])=>['P1','P2'].includes(v.prio)&&!LATE.includes(v.status)&&v.status!=='等公布').sort(([i,x],[j,y])=>nextOf(i).localeCompare(nextOf(j))||byPrio(x,y)).filter(([,v])=>!v.paper||!seen.has(v.paper)&&seen.add(v.paper)).slice(0,3);
 put($('focus'),F.map(([id,v])=>{const s=nextOf(id),ph=phase(id);return`<button data-v="${esc(id)}"><span>${badge(v)} <b>${esc(v.name)}</b></span><p>${esc(v.next||'写下下一步')}</p><small>${s==='9999'?'没有截止日期':`${md(s)}截止，${rel(s)}`}${ph?`。按倒推计划，现在该：${esc(ph)}`:''}</small></button>`}).join('')||'<p class="hint">把投稿标为 P1 或 P2，这里就会显示最该做的三件事。</p>');
 const nx=coming()[0],b=$('next');b.hidden=!nx;if(nx){const k=diff(nx.start);b.className=k<=7?'now':'';b.innerHTML=`<b>${k?k+' 天':'今天'}</b><span>${esc(nx.title)}<small>${md(nx.start)}，周${wk(nx.start)}</small></span>`;b.dataset.e=nx.id}}
function drawCal(){
 const ev=vis(),[y,m]=month.split('-').map(Number);$('mt').textContent=`${y} 年 ${m} 月`;
 let a0=today().slice(0,7);if(month<a0)a0=month;const ms=Array.from({length:9},(_,i)=>shift(a0,i));if(month>ms[8])ms.push(month);
 const act=document.activeElement?.dataset?.m;
 $('months').innerHTML=ms.map(x=>{const n=all().filter(d=>isDl(d)&&!dropped(d)&&d.start.startsWith(x)).length;return`<button data-m="${x}" aria-pressed="${x===month}">${x.endsWith('-01')?x.slice(0,4)+' 年 ':''}${+x.slice(5)} 月<small>${n?n+' 个截止':'无截止'}</small></button>`}).join('');
 if(act)$('months').querySelector(`[data-m="${act}"]`)?.focus();
 const off=(new Date(y,m-1,1).getDay()+6)%7,cells=Math.ceil((off+new Date(y,m,0).getDate())/7)*7;
 let h=[...'一二三四五六日'].map(w=>`<div class="wd">周${w}</div>`).join('');
 for(let i=0;i<cells;i++){const s=iso(new Date(y,m-1,1-off+i)),es=ev.filter(d=>d.start<=s&&(good(d.end)&&d.end>d.start?d.end:d.start)>=s);
  h+=`<div class="day${s.startsWith(month)?'':' out'}${s===today()?' today':''}${s===sel?' sel':''}" data-d="${s}"><button class="num" aria-label="${md(s)}，${es.length} 项">${+s.slice(8)}</button>${es.map(d=>{const c=isDl(d)?' dl'+(diff(d.start)>=0&&diff(d.start)<=7?' now':''):d.v?' mine':d.kind==='结果通知'?' res':'';return`<button class="chip${c}${est(d)?' est':''}" ${d.v?`data-v="${esc(d.v)}"`:`data-e="${esc(d.id)}"`}>${esc(d.title)}</button>`}).join('')}</div>`}
 $('grid').innerHTML=h;
 const L=sel?ev.filter(d=>d.start<=sel&&(good(d.end)?d.end:d.start)>=sel):coming().slice(0,7);
 $('lt').textContent=sel?`${md(sel)}（周${wk(sel)}）`:'接下来的截止日';
 $('list').innerHTML=L.map(d=>`<li><button ${d.v?`data-v="${esc(d.v)}"`:`data-e="${esc(d.id)}"`}><time datetime="${d.start}">${+d.start.slice(5,7)}/${+d.start.slice(8)}</time><span><b>${esc(d.title)}</b><small>${[rel(d.start),d.rel&&d.rel!=='官方'?d.rel:'',local(d),d.note].filter(Boolean).map(esc).join(' · ')}</small></span></button></li>`).join('')||`<li class="hint" style="padding:10px 0">${sel?'这天没有安排。':'还没有截止日期。'}</li>`;
 $('addD').textContent=sel?`＋ 在 ${md(sel)} 添加`:'＋ 添加日期'}
// table rows are patched in place, so a field being typed in is never rebuilt
const show=v=>{const f=$('fs').value,p=$('fp').value;return(!p||v.paper===p)&&(f==='all'||(f==='live'?!DONE.includes(v.status):f==='work'?PREP.includes(v.status):DONE.includes(v.status)))};
const stepCls=s=>WAIT.includes(s)?' wait':WIN.includes(s)?' good':['被拒','准备转投'].includes(s)?' bad':'';
function drawRows(){
 const tb=$('rows'),ids=[...V].filter(([,v])=>show(v)).sort(([i,x],[j,y])=>(x.status==='不投')-(y.status==='不投')||nextOf(i).localeCompare(nextOf(j))||byPrio(x,y)||String(x.name).localeCompare(String(y.name))).map(x=>x[0]);
 for(const[id,r]of rowEls)if(!ids.includes(id)){r.remove();rowEls.delete(id)}
 for(const id of ids){const v=V.get(id);let r=rowEls.get(id);
  if(!r){r=document.createElement('tr');r.dataset.id=id;r.innerHTML='<td></td><td data-l="正稿截止"></td><td data-l="Workshop 截止"></td><td data-l="个人截止"><input type="date" aria-label="个人截止"><div class="meta"></div></td><td data-l="我的进度"><select aria-label="我的进度"></select><div aria-hidden="true"></div></td><td data-l="下一步"><textarea aria-label="下一步" rows="2"></textarea></td>';rowEls.set(id,r)}
  const c=r.cells,dates=(ks,on)=>ddl(id,ks).map(d=>`<button class="ddl${diff(d.start)>=0&&diff(d.start)<=30&&!LATE.includes(v.status)?' soon'+(diff(d.start)<=7?' now':''):''}" data-e="${esc(d.id)}"><b>${md(d.start)}</b><small>${ks.length>1?esc(d.kind.replace('截止',''))+' · ':''}${rel(d.start)}${d.rel&&d.rel!=='官方'?' · '+esc(d.rel):''}</small></button>`).join('')||(on?`<div class="none">${esc(v.nodate||'还没有日期')}</div><button class="add" data-new="${ks.at(-1)}">＋ 日期</button>`:'<span class="none">—</span>');
  r.className=v.status==='不投'?'off':'';
  put(c[0],`<button class="name" data-v="${esc(id)}">${esc(v.name)}</button><div class="meta">${badge(v)} ${esc(v.type)}${link(v.url)?' · '+a(v.url,'官网'):''}</div><div class="meta">${esc(pname(v))}</div>`);
  put(c[1],dates(['摘要截止','正稿截止'],v.type!=='Workshop'));put(c[2],dates(['Workshop 截止'],v.type==='Workshop'));
  const p=c[3].firstElementChild,s=c[4].firstElementChild,t=c[5].firstElementChild,pd=paperDl(id);
  if(p!==document.activeElement)p.value=good(v.pdl)?v.pdl:'';c[3].lastElementChild.textContent=good(v.pdl)?LATE.includes(v.status)?'':rel(v.pdl):pd&&!LATE.includes(v.status)?`建议 ${md(add(pd.start,-1))}`:'';
  if(s!==document.activeElement||!s.options.length)put(s,opts(STAT));s.value=v.status;
  c[4].lastElementChild.className='steps'+stepCls(v.status);put(c[4].lastElementChild,Array.from({length:7},(_,i)=>`<i${i<(STEP[v.status]||0)?' class="on"':''}></i>`).join(''));
  if(t!==document.activeElement)t.value=v.next||''}
 if(!tb.contains(document.activeElement)){if([...tb.children].map(r=>r.dataset.id).join()!==ids.join())ids.forEach(i=>tb.append(rowEls.get(i)))}else ids.forEach(i=>rowEls.get(i).isConnected||tb.append(rowEls.get(i)));
 $('empty').hidden=!(got.has('venues')&&!ids.length)}

// ---- strategy, board, timeline, papers, toolkit
const W=()=>{const w=T.meta.get('weights')||{};return DIM.map(([k,,d])=>Number.isFinite(+w[k])&&w[k]!==''&&w[k]!=null?+w[k]:d)};
const score=v=>{const w=W(),s=v.score||{};let n=0,t=0;DIM.forEach(([k],i)=>{if(+s[k]){n+=w[i]*s[k];t+=w[i]}});return t?n/t:0};
function drawStrategy(){
 const w=W(),sum=w.reduce((x,y)=>x+y,0);if(!inside($('weights')))put($('weights'),DIM.map(([k,t],i)=>`<label>${t}<input type="number" min="0" max="100" id="w-${k}" value="${w[i]}"></label>`).join(''));$('wsum').textContent=sum===100?'':`现在合计 ${sum}%，会按比例换算。`;
 if(inside($('ranks')))return;
 put($('ranks'),[...V].filter(([,v])=>!DONE.includes(v.status)).sort(([,x],[,y])=>score(y)-score(x)).map(([id,v])=>`<div class="rank" data-id="${esc(id)}"><div><button class="name" data-v="${esc(id)}">${esc(v.name)}</button><div class="meta">${esc(pname(v))}</div><select data-k="prio" aria-label="优先级" style="margin-top:8px">${opts(PRIO,v.prio,PNAME)}</select></div><div><span class="big">${score(v)?score(v).toFixed(1):'—'}</span><div class="mbar"><i style="width:${score(v)*20}%"></i></div></div><div class="sc">${DIM.map(([k,t])=>`<label>${t}<select data-s="${k}">${opts(['','1','2','3','4','5'],String(v.score?.[k]??''),{'':'—'})}</select></label>`).join('')}</div><label class="meta" style="margin:0">为什么投这里<textarea data-k="why" rows="2">${esc(v.why)}</textarea></label></div>`).join(''))}
function drawBoard(){
 if(inside($('cols')))document.activeElement.blur();
 put($('cols'),COLS.map(([t,k,st],i)=>{const L=[...V].filter(([,v])=>st.includes(v.status)).sort(([x,p],[y,q])=>nextOf(x).localeCompare(nextOf(y))||byPrio(p,q));return`<div class="col" data-c="${i}" style="--k:var(${k})"><h3>${t}<span>${L.length}</span></h3>${L.map(([id,v])=>{const s=nextOf(id);return`<div class="card" draggable="true" data-id="${esc(id)}"><button class="name" data-v="${esc(id)}">${esc(pname(v)||'还没选论文')}</button><p>${badge(v)} ${esc(v.name)}</p>${s!=='9999'?`<p><b>${md(s)}</b> ${LATE.includes(v.status)?'':rel(s)}</p>`:v.nodate?`<p class="none">${esc(v.nodate)}</p>`:''}${v.next?`<p>下一步：${esc(v.next)}</p>`:''}${v.ok?`<p class="none">合作者：${esc(v.ok)}</p>`:''}<select aria-label="阶段">${opts(STAT,v.status)}</select></div>`}).join('')}</div>`}).join(''))}
const planned=()=>[...V].filter(([id,v])=>!LATE.includes(v.status)&&paperDl(id)).sort(([i],[j])=>paperDl(i).start.localeCompare(paperDl(j).start));
function drawTimeline(){
 const L=planned(),from=today().slice(0,8)+'01',lastD=L.length?paperDl(L.at(-1)[0]).start:add(from,150),to=add(lastD,16),span=utc(to)-utc(from),x=s=>Math.max(0,Math.min(100,(utc(s)-utc(from))/span*100));
 const ms=[];for(let m=from.slice(0,7);m+'-01'<to;m=shift(m,1))ms.push(m);const gl=n=>ms.map(m=>`<span class="gl" style="left:${x(m+'-01')}%">${n?+m.slice(5)+'月':''}</span>`).join(''),now=`<span class="td" style="left:${x(today())}%"></span>`;
 put($('tl'),L.length?`<div class="tr" style="min-height:30px"><span></span><div class="lane" style="height:28px">${gl(1)}</div></div>`+L.map(([id,v])=>{const d=paperDl(id),s=add(d.start,-42);return`<div class="tr"><button class="name" data-v="${esc(id)}">${esc(v.name)}</button><div class="lane">${gl()}<button class="tb${est(d)?' e':''}" data-plan="${esc(id)}" aria-label="${esc(v.name)} 准备期 ${md(s)} 到 ${md(d.start)}" style="left:${x(s)}%;width:${x(d.start)-x(s)}%"></button><span class="dd" style="left:${x(d.start)}%"></span>${now}</div></div>`}).join(''):'<p class="hint">还没有带正稿或 workshop 截止日的投稿。</p>');
 const ps=$('ps'),cur=ps.value;if(put(ps,L.map(([id,v])=>`<option value="${esc(id)}">${esc(v.name)}</option>`).join('')))ps.value=L.some(([i])=>i===cur)?cur:(L.find(([,v])=>v.prio==='P1')||L[0])?.[0]||'';
 const d=ps.value&&paperDl(ps.value),k=d?PLAN.findLastIndex(([n])=>add(d.start,-n)<=today()):-1;
 put($('plan'),d?PLAN.map(([n,t],i)=>{const s=add(d.start,-n);return`<li class="${i===k?'cur':i<k?'past':''}"><b>${md(s)}，周${wk(s)}${i===k?'（现在）':''}</b>${n?`截止前 ${n} 天：`:''}${t}</li>`}).join(''):'')}
function drawPapers(){
 put($('plist'),[...P].sort((x,y)=>(x[1].order??99)-(y[1].order??99)).map(([id,p])=>{const L=[...V].filter(([,v])=>v.paper===id);return`<article><button class="name" data-p="${esc(id)}" style="font-size:18px">${esc(p.title)}</button>${[['现状',p.state],['核心贡献',p.angle],['还差什么',p.missing],['合作者',p.team]].filter(x=>x[1]).map(([t,x])=>`<p><small>${t}</small>\n${esc(x)}</p>`).join('')}<p><small>投稿去向</small></p>${L.map(([i,v])=>`<div class="item"><button class="name" data-v="${esc(i)}">${esc(v.name)}</button> <small>${esc(v.status)}</small></div>`).join('')||'<small>还没有。</small>'}</article>`}).join('')||'<p class="hint">还没有论文。点「添加论文」开始。</p>');
 const it=[...T.kit],g=[...new Set([...KIT,...it.map(([,k])=>k.group)])].filter(Boolean),rv=[...V].filter(([,v])=>v.review||v.lessons),ac=[...V].filter(([,v])=>WIN.includes(v.status));
 put($('kit'),g.map(t=>`<article><h3>${esc(t)}</h3>${it.filter(([,k])=>k.group===t).map(([id,k])=>`<div class="item"><button class="name" data-k="${esc(id)}">${esc(k.title)}</button>${link(k.url)?`<div class="meta">${a(k.url,k.url.replace('https://',''))}</div>`:''}${k.text?`<p>${esc(k.text)}</p><button class="add" data-copy="${esc(id)}">复制文字</button>`:''}</div>`).join('')||`<button class="add" data-kit="${esc(t)}">＋ 添加${esc(t)}</button>`}</article>`).join('')
 +`<article><h3>审稿意见</h3>${rv.map(([i,v])=>`<div class="item"><button class="name" data-v="${esc(i)}">${esc(v.name)}</button><p>${esc([v.review,v.lessons].filter(Boolean).join('\n'))}</p></div>`).join('')||'<p class="hint">在投稿档案里填写审稿意见后，会汇总到这里。</p>'}</article><article><h3>已录用论文</h3>${ac.map(([i,v])=>`<div class="item"><button class="name" data-v="${esc(i)}">${esc(pname(v)||v.name)}</button><div class="meta">${esc(v.name)}</div></div>`).join('')||'<p class="hint">进度改为「录用」后，会出现在这里。</p>'}</article>`)}
function draw(){
 const p=$('fp'),cur=p.value;if(put(p,'<option value="">所有论文</option>'+[...P].map(([i,x])=>`<option value="${esc(i)}">${esc(x.title)}</option>`).join('')))p.value=P.has(cur)?cur:'';
 drawTop();drawCal();drawRows();drawStrategy();drawBoard();drawTimeline();drawPapers()}

// ---- one form for everything
const F={
 v:{c:'venues',n:'投稿',must:'name',g:[
  ['基本信息',1,[['name','会议或期刊','',1],['type','类型',TYPE],['paper','对应论文','paper'],['prio','优先级',PRIO],['status','我的进度',STAT],['pdl','个人截止','date'],['ok','合作者、需要谁同意'],['next','下一步','area',1],['note','备注','area',1]]],
  ['快速链接',0,[['url','官网','url'],['cfp','征稿页面（CFP）','url'],['portal','投稿入口','url'],['tpl','论文模板','url'],['past','往届论文集','url'],['overleaf','我的 Overleaf','url']]],
  ['研究契合',0,[['area','会议关注什么','area',1],['why','我的论文为什么适合这里','area',1],['track','最适合的 Track'],['similar','往届相似论文']]],
  ['投稿要求',0,[['format','篇幅和格式','area',1],['anon','匿名审稿'],['cite','引用格式'],['supp','补充材料'],['arch','出版和存档'],['policy','重复投稿政策'],['loc','会议地点'],['cost','注册费和预计成本'],['nodate','没有日期时显示']]],
  ['我的投稿计划',0,[['wtitle','暂定标题','',1],['rq','研究问题','area',1],['contrib','主要贡献','area',1],['method','方法','area',1],['expect','预期结果','area'],['miss','还缺的实验','area'],['backup','备选会议','',1]]],
  ['投稿检查清单',0,CHECK.map((t,i)=>['c'+i,t,'ck',1])],
  ['结果和反思',0,[['sid','投稿编号'],['decision','结果'],['review','审稿意见','area',1],['lessons','学到什么','area',1],['after','下一步投稿计划','area',1]]]]},
 d:{c:'dates',n:'日期',must:'title',g:[['',1,[['title','事项','',1],['start','日期','date'],['end','结束日期（可不填）','date'],['kind','类型',KIND],['rel','可靠度',REL],['tz','时区',TZ],['src','来源链接','url'],['venues','属于哪个投稿','venues',1],['note','备注','',1]]]]},
 p:{c:'papers',n:'论文',must:'title',g:[['',1,[['title','论文或方向','',1],['angle','核心贡献','area',1],['state','现状','area',1],['missing','还差什么','area',1],['team','合作者','',1]]]]},
 k:{c:'kit',n:'资源',must:'title',g:[['',1,[['title','名称','',1],['group','分类',KIT],['url','链接','url'],['text','内容','area',1]]]]}};
const fieldsOf=t=>F[t].g.flatMap(g=>g[2]);
function field(t,[k,l,ty,wide],o){const id='f-'+k,v=o[k]??'',w=wide?' class="w"':'';
 if(ty==='ck')return`<label class="ck w"><input type="checkbox" id="${id}"${v===true?' checked':''}><span>${l}</span></label>`;
 if(ty==='venues')return`<fieldset class="w"><legend>${l}</legend><div id="${id}">${[...V].sort((x,y)=>String(x[1].name).localeCompare(String(y[1].name))).map(([i,x])=>`<label><input type="checkbox" id="fv-${esc(i)}" value="${esc(i)}"${(v||[]).includes(i)?' checked':''}>${esc(x.name)}</label>`).join('')}</div></fieldset>`;
 if(ty==='paper')return`<label${w}>${l}<select id="${id}"><option value="">还没选</option>${[...P].map(([i,x])=>`<option value="${esc(i)}"${i===v?' selected':''}>${esc(x.title)}</option>`).join('')}</select></label>`;
 if(Array.isArray(ty))return`<label${w}>${l}<select id="${id}">${opts(ty,v||ty[0],k==='prio'?PNAME:null)}</select></label>`;
 if(ty==='area')return`<label${w}>${l}<textarea id="${id}" rows="3">${esc(v)}</textarea></label>`;
 return`<label${w}>${l}<input id="${id}" type="${ty||'text'}"${ty==='url'?' placeholder="https://"':''} value="${esc(v)}" autocomplete="off"></label>`}
const read=t=>{const o={};for(const[k,,ty]of fieldsOf(t)){const e=$('f-'+k);o[k]=ty==='ck'?e.checked:ty==='venues'?[...e.querySelectorAll(':checked')].map(i=>i.value):e.value.trim()}return o};
function open(t,id,pre={}){
 const f=F[t],o=id?T[f.c].get(id):{...(t==='v'?{type:'主会',prio:'P3',status:'想法'}:t==='d'?{kind:'正稿截止',rel:'官方',start:sel||'',venues:[]}:{}),...pre};if(!o)return;
 let info='';if(t==='v'&&id){const L=all().filter(d=>(d.venues||[]).includes(id));info=`<div class="info">${L.map(d=>`${md(d.start)}　${esc(d.title)}${d.rel!=='官方'?`（${esc(d.rel)}）`:''}${d.tz==='AoE'?`，${local(d)}`:''}`).join('<br>')||esc(o.nodate||'还没有日期')}</div>`}
 $('form').innerHTML=`<h3 class="w">${id?'修改':'添加'}${f.n}</h3>${info}${f.g.map(([n,op,fs])=>n?`<details${op?' open':''}><summary>${n}</summary><div>${fs.map(x=>field(t,x,o)).join('')}</div></details>`:fs.map(x=>field(t,x,o)).join('')).join('')}<p class="w" id="ferr" role="alert" style="color:var(--bad)"></p><div class="act w">${id?'<button type="button" class="del" id="fdel">删除</button>':''}${t==='v'&&id?'<button type="button" id="fre">复制为转投</button>':''}<button type="button" id="fx">取消</button><button class="main">保存</button></div>`;
 edit={t,id,base:read(t),pre:id?null:pre};$('fx').onclick=()=>$('dlg').close();if(id)$('fdel').onclick=remove;
 if($('fre'))$('fre').onclick=()=>{const x=V.get(id),name=x.name;$('dlg').close();open('v',null,{paper:x.paper,prio:'P3',status:'想法',ok:x.ok,wtitle:x.wtitle,rq:x.rq,contrib:x.contrib,method:x.method,note:`从 ${name} 转投`})};
 $('dlg').showModal();$('dlg').scrollTop=0}
$('form').onsubmit=async e=>{e.preventDefault();const{t,id,base}=edit,f=F[t],x=read(t);
 const er=!x[f.must]?'请填写名称':t==='d'&&!good(x.start)?'请选择日期':t==='d'&&x.end&&x.end<x.start?'结束日期不能早于开始日期':fieldsOf(t).some(([k,,ty])=>ty==='url'&&x[k]&&!link(x[k]))?'链接要以 https:// 开头':'';$('ferr').textContent=er;if(er)return;
 // only the fields changed here are written over the latest copy
 const o={...(id?T[f.c].get(id):{})};for(const k in x)if(!id||JSON.stringify(x[k])!==JSON.stringify(base[k]))o[k]=x[k];
 const nid=id||'x'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
 if(await write([[f.c+'/'+nid,o]],'已保存')){if(t==='v'&&!show(o)){$('fs').value='all';$('fp').value='';drawRows()}$('dlg').close()}else if($('ferr'))$('ferr').textContent='没有保存成功，内容还在，请重试。'};
async function remove(){const{t,id}=edit,f=F[t];let ops=[[f.c+'/'+id,null]];
 if(t==='v')ops=[...[...D].filter(([,d])=>(d.venues||[]).includes(id)).map(([i,d])=>['dates/'+i,d.venues.length>1?{...d,venues:d.venues.filter(q=>q!==id)}:null]),...ops];
 if(await write(ops,t==='v'?'已删除投稿和它的日期':'已删除'))$('dlg').close();else $('ferr').textContent='没有删除成功，请重试。'}

// ---- events
const go=m=>{month=m;sel=null;drawCal()};
$('prev').onclick=()=>go(shift(month,-1));$('nxt').onclick=()=>go(shift(month,1));$('now').onclick=()=>go(today().slice(0,7));
$('months').onclick=e=>{const b=e.target.closest('[data-m]');b&&go(b.dataset.m)};
$('only').onchange=e=>{only=e.target.checked;store('only',only?'1':'');drawCal()};
document.querySelector('main').onclick=async e=>{const q=s=>e.target.closest(s);let x;
 if(x=q('[data-v]'))return open('v',x.dataset.v);if(x=q('[data-p]'))return open('p',x.dataset.p);if(x=q('[data-k].name'))return open('k',x.dataset.k);if(x=q('[data-kit]'))return open('k',null,{group:x.dataset.kit});if(x=q('[data-open]'))return open(x.dataset.open);
 if(x=q('[data-new]')){const id=q('tr').dataset.id;return open('d',null,{kind:x.dataset.new,venues:[id],title:V.get(id).name+' '+x.dataset.new,start:''})}
 if(x=q('[data-plan]')){$('ps').value=x.dataset.plan;return drawTimeline()}
 if(x=q('[data-copy]')){try{await navigator.clipboard.writeText(T.kit.get(x.dataset.copy).text);say('已复制')}catch{say('没有复制成功，请手动选中文字')}return}
 if(x=q('button[data-e]'))return open('d',x.dataset.e);
 if(x=q('#grid [data-d]')){const s=x.dataset.d;sel=sel===s?null:s;drawCal();$('grid').querySelector(`[data-d="${s}"] .num`)?.focus({preventScroll:true})}};
$('next').onclick=()=>{const d=D.get($('next').dataset.e);if(!d)return;location.hash='overview';route('overview');month=d.start.slice(0,7);sel=d.start;drawCal();$('months').scrollIntoView({block:'start'})};
$('addD').onclick=()=>open('d');$('addV').onclick=()=>open('v');$('fs').onchange=()=>{store('fs2',$('fs').value);drawRows()};$('fp').onchange=drawRows;$('ps').onchange=drawTimeline;
$('rows').onchange=e=>{const id=e.target.closest('tr').dataset.id,k=e.target.matches('select')?'status':e.target.matches('input')?'pdl':'next',v=e.target.value.trim();if((V.get(id)?.[k]||'')!==v)patch(id,{[k]:v})};
$('rows').addEventListener('focusout',()=>setTimeout(()=>{if(!$('rows').contains(document.activeElement))drawRows()},0));
$('ranks').onchange=e=>{const id=e.target.closest('.rank').dataset.id,t=e.target,v=V.get(id),keep=t.dataset.s||t.dataset.k;const p=t.dataset.s?{score:{...v.score,[t.dataset.s]:+t.value||0}}:{[t.dataset.k]:t.value.trim()};if(t.matches('select')){t.blur();patch(id,p);[...$('ranks').children].find(r=>r.dataset.id===id)?.querySelector(`[data-s="${keep}"],[data-k="${keep}"]`)?.focus()}else patch(id,p)};
$('ranks').addEventListener('focusout',()=>setTimeout(()=>inside($('ranks'))||drawStrategy(),0));
$('weights').onchange=()=>write([['meta/weights',Object.fromEntries(DIM.map(([k])=>[k,Math.max(0,+$('w-'+k).value||0)]))]],'已保存权重');
$('cols').onchange=e=>patch(e.target.closest('.card').dataset.id,{status:e.target.value});
let drag=null;$('cols').ondragstart=e=>{const c=e.target.closest?.('.card');if(c){drag=c.dataset.id;e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',drag)}};
const over=c=>document.querySelectorAll('.col').forEach(x=>x.classList.toggle('over',x===c));
$('cols').ondragover=e=>{const c=e.target.closest('.col');if(drag&&c){e.preventDefault();over(c)}};$('cols').ondragend=()=>{drag=null;over()};
$('cols').ondrop=e=>{const c=e.target.closest('.col');if(!drag||!c)return;e.preventDefault();const st=COLS[c.dataset.c][2],id=drag;drag=null;over();if(!st.includes(V.get(id).status))patch(id,{status:st[0]})};
function route(h){view=VIEWS.includes(h)?h:'overview';for(const v of VIEWS)$('v-'+v).hidden=v!==view;document.querySelectorAll('#nav a').forEach(l=>l.hash==='#'+view?l.setAttribute('aria-current','page'):l.removeAttribute('aria-current'))}
addEventListener('hashchange',()=>route(location.hash.slice(1)));
$('nav').onclick=e=>{const l=e.target.closest('a');if(l){e.preventDefault();location.hash=l.hash;route(l.hash.slice(1))}};
let day=today();setInterval(()=>{if(day!==today()){day=today();draw()}},60000);

// ---- header: a street of gable fronts, each drawn from the same few rules
{let r=7;const R=()=>(r=(r*16807)%2147483647)/2147483647;let x=6,p='';while(x<1196){const w=34+Math.round(R()*22),h=46+R()*26,t=108-h,k=Math.floor(R()*4),c=x+w/2,g=16+R()*12;
 p+=`M${x} 108V${t}`+(k===0?`l${w*.17} 0v${-g/3}h${w*.17}v${-g/3}h${w*.1}v${-g/3}h${w*.12}v${g/3}h${w*.1}v${g/3}h${w*.17}v${g/3}H${x+w}`:k===1?`Q${x+w*.3} ${t} ${x+w*.32} ${t-g*.7}Q${c} ${t-g*1.5} ${x+w*.68} ${t-g*.7}Q${x+w*.7} ${t} ${x+w} ${t}`:k===2?`L${c-4} ${t-g}h8L${x+w} ${t}`:`h${w*.24}v${-g}h${w*.52}v${g}H${x+w}`)+'V108';
 const n=w>44?3:2,q=(w-8)/n;for(let y=t+5,f=0;y<92;y+=17,f++)for(let i=0;i<n;i++){const a0=x+4+i*q+2;p+=`M${a0} ${y}h${q-4}v11h${4-q}zM${a0+(q-4)/2} ${y}v11`}x+=w}
 $('art').innerHTML=`<path d="${p}"/>`}

// ---- start: ask for the key once per browser, then load the data
if(['live','all','work','done'].includes(store('fs2')))$('fs').value=store('fs2');
only=store('only')==='1';$('only').checked=only;route(location.hash.slice(1));

const WHY={bad_key:'钥匙不对，或者已经过期。请生成一把新的。',not_found:'这把钥匙打不开数据仓库。生成时要选中 submission-tracker 这个仓库。',no_write:'这把钥匙只能看，不能保存。生成时 Contents 要选 Read and write。',offline:'连不上 GitHub，请检查网络后再试。',busy:'GitHub 请求太多，请过几分钟再试。',bad_file:'数据文件 data.json 的格式坏了。可以在 GitHub 上恢复到上一个版本。',conflict:'别的设备刚刚也在保存，请再试一次。',server:'GitHub 暂时出错，请稍后再试。'};
const why=e=>WHY[e?.code]||WHY.server;
function fill(){db.each((c,rows)=>{got.add(c);T[c].clear();rows.forEach(([i,x])=>T[c].set(i,x))});draw();$('msg').hidden=V.size>0;if(!V.size)$('msg').textContent='还没有投稿。点「添加投稿目标」开始。'}
function gate(text){db=null;document.body.classList.add('locked');$('gate').hidden=false;$('gerr').textContent=text||'';$('gerr').hidden=!text;$('msg').hidden=true}
async function connect(key,typed){
 $('gate').hidden=true;$('msg').hidden=false;$('msg').textContent='正在读取数据……';
 try{db=await openStore(key)}catch(e){
  if(!typed&&!['bad_key','not_found'].includes(e?.code)){$('msg').innerHTML=esc(why(e))+' <button id="again">重试</button>';$('again').onclick=()=>connect(key);return}
  return gate(why(e))}
 if(typed&&!savedKey.set(key))say('这个浏览器不让保存钥匙，下次要重新粘贴');
 $('key').value='';document.body.classList.remove('locked');fill()}
$('gform').onsubmit=e=>{e.preventDefault();const k=$('key').value.trim();if(k)connect(k,true);else{$('gerr').textContent='请先粘贴钥匙。';$('gerr').hidden=false}};
$('leave').onclick=()=>{if(queued){say('还在保存，请等几秒再断开');return}savedKey.clear();for(const c in T)T[c].clear();draw();gate()};

// Pick up changes made on another device when this tab comes back.
let checked=Date.now();
document.addEventListener('visibilitychange',()=>{
 if(document.hidden||!db||queued||$('dlg').open||Date.now()-checked<60000)return;checked=Date.now();
 saving=saving.then(async()=>{if(!db||queued)return;try{if(await db.refresh())stale=true}catch(e){if(e?.code==='bad_key')gate(why(e))}settle()})});
addEventListener('beforeunload',e=>{if(queued)e.preventDefault()});

document.body.classList.add('locked');
savedKey.get()?connect(savedKey.get()):gate();
}
