(()=>{'use strict';
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sectors={
 moving:{label:'Evden eve nakliyat',filter:'moving'},
 cafe:{label:'Kafe / restoran',filter:'amenity~"cafe|restaurant|fast_food|bar|ice_cream"'},
 beauty:{label:'Güzellik / kuaför',filter:'shop~"beauty|hairdresser|cosmetics"'},
 car:{label:'Oto yıkama / detailing',filter:'amenity~"car_wash"'},
 hotel:{label:'Otel / pansiyon',filter:'tourism~"hotel|guest_house|hostel|motel"'},
 retail:{label:'Mağaza / perakende',filter:'shop~"clothes|shoes|furniture|electronics|gift|jewelry|mobile_phone|supermarket"'},
 dentist:{label:'Diş / sağlık kliniği',filter:'healthcare~"dentist|clinic"'},
 photo:{label:'Fotoğrafçı / organizasyon',filter:'shop~"photo|photographer"'},
 fitness:{label:'Spor salonu / fitness',filter:'leisure~"fitness_centre|sports_centre"'},
 realestate:{label:'Emlak ofisi',filter:'office~"estate_agent"'},
 education:{label:'Kurs / eğitim merkezi',filter:'amenity~"language_school|driving_school|college|school"'},
 vet:{label:'Veteriner kliniği',filter:'amenity~"veterinary"'}
};
let prospects=[];
let session={active:false,queue:[],index:0,sent:0,deadline:0,timer:null};
const endpoints=['https://overpass-api.de/api/interpreter','https://overpass.kumi.systems/api/interpreter','https://overpass.nchc.org.tw/api/interpreter'];
const norm=s=>String(s||'').trim().toLocaleLowerCase('tr').replace(/\s+/g,' ');
function searchLinks(b){
 const name=String(b.name||'').trim(),city=String(b.city||'').trim();
 const base=[name,city].filter(Boolean).join(' ');
 return {
  instagram:'https://www.google.com/search?q='+encodeURIComponent('site:instagram.com '+base),
  instagramAlt:'https://www.bing.com/search?q='+encodeURIComponent('site:instagram.com '+base),
  instagramBroad:'https://www.google.com/search?q='+encodeURIComponent(base+' Instagram'),
  instagramApp:'https://www.instagram.com/explore/search/keyword/?q='+encodeURIComponent(base),
  maps:'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(base),
  website:'https://www.google.com/search?q='+encodeURIComponent(base+' resmi web sitesi')
 };
}
function normalizeInstagram(raw){
 if(!raw)return '';
 let value=String(raw).trim().replace(/^@/,'');
 const lower=value.toLowerCase();
 if(lower.startsWith('http://')||lower.startsWith('https://')||lower.startsWith('www.instagram.com/')||lower.startsWith('instagram.com/')){
  if(!lower.startsWith('http://')&&!lower.startsWith('https://'))value='https://'+value;
  try{
   const u=new URL(value);
   if(!u.hostname.toLowerCase().endsWith('instagram.com'))return '';
   const parts=u.pathname.split('/').filter(Boolean);
   if(!parts.length||['p','reel','reels','stories','explore','accounts'].includes(parts[0].toLowerCase()))return '';
   return 'https://www.instagram.com/'+decodeURIComponent(parts[0])+'/';
  }catch{return ''}
 }
 if(/^[a-zA-Z0-9._]{1,30}$/.test(value)&&!['p','reel','reels','stories','explore','accounts'].includes(value.toLowerCase()))
  return 'https://www.instagram.com/'+value+'/';
 return '';
}
function makeMessage(b){
 const sector=String(b.sector||'işletmeniz').toLocaleLowerCase('tr');
 return 'Merhaba '+b.name+',\n\n'+
 'Biz WEB CİZİM olarak '+sector+' işletmelerine özel, modern ve mobil uyumlu web siteleri tasarlıyoruz.\n\n'+
 'İşletmenizin hizmetlerini ve öne çıkan özelliklerini profesyonel şekilde tanıtabileceğiniz, müşterilerinizin size WhatsApp üzerinden kolayca ulaşabileceği bir web sitesiyle internet üzerindeki görünürlüğünüzü güçlendirmenize yardımcı olabiliriz.\n\n'+
 'Size özel bir demo tasarım hazırlayalım. İşletmenizin adına ve faaliyet alanına uygun bu örneği ücretsiz inceleyebilir, web sitenizin nasıl görünebileceğini önceden görebilirsiniz.\n\n'+
 'Demo tasarımı sizin için hazırlamamızı ister misiniz?\n\n'+
 'İyi çalışmalar dileriz.\nWEB CİZİM';
}
async function fetchJson(url,opts={},timeout=25000){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeout);
 try{const r=await fetch(url,{...opts,signal:controller.signal});if(!r.ok)throw Error('HTTP '+r.status);return await r.json()}finally{clearTimeout(timer)}
}
async function getArea(city){
 if(['türkiye geneli','turkiye geneli','türkiye','turkiye'].includes(norm(city)))return {countrywide:true};
 const url='https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&countrycodes=tr&q='+encodeURIComponent(city+', Türkiye');
 const rows=await fetchJson(url,{},15000);
 if(!rows.length)throw Error('Şehir veya ilçe bulunamadı. İsmi kontrol edip tekrar dene.');
 return rows.find(x=>x.class==='boundary'||x.type==='administrative')||rows[0];
}
async function overpass(query){
 let last;
 for(const endpoint of endpoints){
  try{return await fetchJson(endpoint,{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:query},90000)}
  catch(e){last=e}
 }
 throw Error('İşletme veri servisleri şu an yanıt vermiyor. Birkaç dakika sonra tekrar dene. '+(last?.name==='AbortError'?'Arama zaman aşımına uğradı.':''));
}
function mapElement(x,city,sector){
 const t=x.tags||{},website=t.website||t['contact:website']||t.url||'';
 const rawInsta=t['contact:instagram']||t.instagram||'';
 const instagram=normalizeInstagram(rawInsta);
 return {name:t.name,sector:sector.label,phone:t['contact:phone']||t.phone||'',city:(t['addr:city']||t['addr:town']||t['addr:province']||city),website:website?(/^https?:\/\//i.test(website)?website:'https://'+website):'',instagram,address:[t['addr:city'],t['addr:suburb'],t['addr:quarter'],t['addr:street'],t['addr:housenumber']].filter(Boolean).join(', '),osm:'https://www.openstreetmap.org/'+x.type+'/'+x.id};
}
const copiedProspects=new Set();
const copiedBusinessKeys=new Set((()=>{try{return JSON.parse(localStorage.getItem('webcizim_copied_businesses')||'[]')}catch{return []}})());
function businessKey(b){return norm(b.name)+'|'+norm(b.city)}
function saveCopiedBusiness(key){copiedBusinessKeys.add(key);try{localStorage.setItem('webcizim_copied_businesses',JSON.stringify([...copiedBusinessKeys]))}catch{}}

function card(b,i){
 const msg=makeMessage(b),copied=copiedProspects.has(i);
 return '<article class="prospect-card'+(copied?' prospect-copied':'')+'" data-card="'+i+'"><div class="prospect-top"><div><h3>'+esc(b.name)+'</h3><div class="sector-tag">'+esc(b.sector)+' · '+esc(b.city)+'</div></div><span class="no-site">WEB SİTESİ KAYDI YOK</span></div><div class="prospect-address">'+esc(b.address||'Adres bilgisi harita kaydında yok')+'</div><div class="lead-signals">'+(b.instagram?'<span>Instagram kayıtlı</span>':'<span>Instagram hesabı ayrıca bulunacak</span>')+(b.phone?'<span>Telefon kayıtlı</span>':'')+(b.address?'<span>Adres bilgisi var</span>':'')+'</div><div class="prospect-actions"><button class="action-button copy-business-name" data-copy-name="'+i+'">'+(copied?'✓ İşletme adı kopyalandı':'İşletme adını kopyala')+'</button><button class="action-button" data-instagram-search="'+i+'">Instagram\'da ara ↗</button>'+'<button class="action-button" data-toggle="'+i+'">Mesajı hazırla ↓</button></div><div class="message-box" id="msg-'+i+'" hidden><textarea rows="7" readonly>'+esc(msg)+'</textarea><button class="action-button" data-copy="'+i+'">Mesajı kopyala</button></div></article>';
}
function render(){
 const q=norm($('#filterResults').value);
 const filtered=prospects.map((b,i)=>({...b,_i:i})).filter(b=>!copiedBusinessKeys.has(businessKey(b))&&(!q||norm([b.name,b.city,b.sector,b.address].join(' ')).includes(q)));
 $('#results').innerHTML=filtered.map(b=>card(b,b._i)).join('')||'<div class="prospect-card">Aramana uygun sonuç bulunamadı.</div>';
 $('#resultCount').textContent=filtered.length;
}
async function runSearch(){
 const city=$('#city').value.trim(),key=$('#sector').value,limit=Number($('#limit').value),sector=sectors[key];
 if(!city){$('#city').focus();return}
 const btn=$('#searchBtn'),progress=$('#progress'),section=$('#resultsSection');
 btn.disabled=true;progress.hidden=false;section.hidden=true;$('#progressText').textContent='Bölge belirleniyor…';
 try{
  const area=await getArea(city);$('#progressText').textContent='Açık işletme kayıtları taranıyor…';
  let query;
  if(area.countrywide){
   query='[out:json][timeout:90];area["ISO3166-1"="TR"][admin_level=2]->.tr;(nwr["craft"="moving_company"](area.tr);nwr["office"="moving_company"](area.tr);nwr["office"="logistics"]["name"~"nakliyat|nakliye|evden eve|taşımacılık|tasimacilik|ev taşıma|ev tasima",i](area.tr);nwr["office"="company"]["name"~"nakliyat|nakliye|evden eve|taşımacılık|tasimacilik|ev taşıma|ev tasima",i](area.tr); );out center tags;';
  }else{
   const bb=(area.boundingbox||[]).map(Number);
   if(bb.length!==4||bb.some(n=>!Number.isFinite(n)))throw Error('Bu bölge için harita sınırları alınamadı.');
   const [south,north,west,east]=bb,box='('+south+','+west+','+north+','+east+')';
   if(key==='moving'){
    query='[out:json][timeout:45];(nwr["craft"="moving_company"][name]'+box+';nwr["office"="moving_company"][name]'+box+';nwr["office"="logistics"]["name"~"nakliyat|nakliye|evden eve|taşımacılık|tasimacilik|ev taşıma|ev tasima",i]'+box+';nwr["office"="company"]["name"~"nakliyat|nakliye|evden eve|taşımacılık|tasimacilik|ev taşıma|ev tasima",i]'+box+';);out center tags;';
   }else{
    const filter=sector.filter;
    query='[out:json][timeout:30];(node['+filter+'][name]'+box+';way['+filter+'][name]'+box+';relation['+filter+'][name]'+box+');out center tags;';
   }
  }
  const data=await overpass(query),seen=new Set(),all=[];
  for(const x of (data.elements||[])){
   const b=mapElement(x,area.countrywide?'Türkiye':city,sector);
   const k=norm(b.name)+'|'+norm(b.city);
   if(!b.name||b.website||seen.has(k)||['aras','yurtiçi','yurtici','mng','dhl','ups','fedex','sürat kargo','surat kargo','ptt kargo'].some(v=>norm(b.name).includes(v)))continue;
   seen.add(k);b.osm='https://www.openstreetmap.org/'+x.type+'/'+x.id;all.push(b);
  }
  all.sort((a,b)=>(Number(Boolean(b.instagram))*3+Number(Boolean(b.phone))*2+Number(Boolean(b.address)))-(Number(Boolean(a.instagram))*3+Number(Boolean(a.phone))*2+Number(Boolean(a.address))));
  prospects=(all.filter(b=>b.instagram).length?all.filter(b=>b.instagram):all).filter(b=>!copiedBusinessKeys.has(businessKey(b))).slice(0,limit);
  if(!prospects.length){$('#progressText').textContent='Web sitesi kaydı olmayan işletme bulunamadı. Başka şehir/arama deneyebilirsin.';section.hidden=false;$('#resultSummary').textContent='Sonuç bulunamadı.';$('#results').innerHTML='';$('#resultCount').textContent='0';return}
  $('#resultSummary').textContent=(area.countrywide?'Türkiye geneli':city)+' · '+sector.label+' · '+prospects.length+' işletme'+(prospects.some(b=>b.instagram)?' · Instagram kaydı olanlar öncelikli':' · Instagram hesabı ayrıca bulunacak');
  $('#sourceInfo').textContent='Kaynak: OpenStreetMap · '+all.length+' web sitesi kaydı olmayan işletme tarandı · Instagram bilgisi kayıtlı olanlar önce listelenir; diğerleri Instagram aramasıyla kontrol edilir'+(area.countrywide?' · Türkiye geneli arama':'');
  section.hidden=false;render();section.scrollIntoView({behavior:'smooth',block:'start'});$('#quickSession').hidden=false;resetSession();
  $('#progressText').textContent='Tamamlandı · '+prospects.length+' işletme listelendi.';
 }catch(e){$('#progressText').textContent='Arama tamamlanamadı: '+(e.name==='AbortError'?'İstek zaman aşımına uğradı.':e.message);section.hidden=false;$('#resultSummary').textContent='Arama sırasında hata oluştu.'}
 finally{btn.disabled=false;setTimeout(()=>{progress.hidden=true},1800)}
}
$('#searchBtn').addEventListener('click',runSearch);
$('#startSession').addEventListener('click',startSession);
$('#stopSession').addEventListener('click',()=>{stopSessionTimer();session.active=false;$('#startSession').hidden=false;$('#stopSession').hidden=true});
document.addEventListener('click',async e=>{
 if(e.target.id==='copyAndOpen'){
  const idx=session.queue[session.index],b=prospects[idx];
  const ok=await copyQuickMessage();
  if(b.instagram){
   const username=new URL(b.instagram).pathname.split('/').filter(Boolean)[0];
   const fallback='https://www.instagram.com/'+username+'/';
   window.location.href='intent://instagram.com/_u/'+encodeURIComponent(username)+'/#Intent;package=com.instagram.android;scheme=https;end';
   setTimeout(()=>{window.location.href=fallback},1200);
  }else{
   window.location.href=searchLinks(b).instagram;
  }
  e.target.textContent=ok?'Mesaj kopyalandı · Instagram açılıyor ✓':'Kopyalanamadı · Instagram açılıyor';
  return;
 }
 if(e.target.id==='markSent'){advanceSession(true);return}
 if(e.target.id==='skipProspect'){advanceSession(false);return}
});

$('#filterResults').addEventListener('input',render);
document.addEventListener('click',async e=>{
 const nameCopy=e.target.closest('[data-copy-name]');
 if(nameCopy){
  const i=Number(nameCopy.dataset.copyName),b=prospects[i];
  try{await navigator.clipboard.writeText(b.name)}catch{
   const ta=document.createElement('textarea');ta.value=b.name;document.body.appendChild(ta);ta.select();document.execCommand('copy');ta.remove();
  }
  copiedProspects.add(i);
  saveCopiedBusiness(businessKey(b));
  nameCopy.textContent='✓ İşletme adı kopyalandı';
  nameCopy.classList.add('copied');
  return;
 }
 const instaSearch=e.target.closest('[data-instagram-search]');
 if(instaSearch){const b=prospects[Number(instaSearch.dataset.instagramSearch)];window.open(searchLinks(b).instagram,'_blank','noopener');return}
 const toggle=e.target.closest('[data-toggle]');
 if(toggle){const box=$('#msg-'+toggle.dataset.toggle);box.hidden=!box.hidden;toggle.textContent=box.hidden?'Mesajı hazırla ↓':'Mesajı gizle ↑';return}
 const copy=e.target.closest('[data-copy]');
 if(copy){const b=prospects[Number(copy.dataset.copy)];try{await navigator.clipboard.writeText(makeMessage(b));copy.textContent='Kopyalandı ✓'}catch{const ta=$('#msg-'+copy.dataset.copy+' textarea');ta.focus();ta.select();copy.textContent='Metni seçip kopyala'}return}
});
function resetSession(){
 stopSessionTimer();session={active:false,queue:prospects.map((_,i)=>i),index:0,sent:0,deadline:0,timer:null};
 $('#sessionDone').textContent='0';$('#sessionLeft').textContent=prospects.length;$('#sessionTarget').textContent='30';
 $('#sessionProgressText').textContent='0 / 30';$('#sessionProgressBar').style.width='0%';$('#sessionClock').textContent='10:00';
 $('#startSession').hidden=!prospects.length;$('#startSession').disabled=!prospects.length;
 $('#stopSession').hidden=true;renderCurrent();
}
function stopSessionTimer(){if(session.timer){clearInterval(session.timer);session.timer=null}}
function renderCurrent(){
 const area=$('#currentProspect');
 const remaining=session.queue.length-session.index;
 $('#sessionDone').textContent=session.sent;$('#sessionLeft').textContent=Math.max(0,remaining);
 $('#sessionProgressText').textContent=session.sent+' / 30';
 $('#sessionProgressBar').style.width=Math.min(100,session.sent/30*100)+'%';
 if(!prospects.length){area.innerHTML='<div class="current-empty">Önce müşteri araması yap.</div>';return}
 if(session.index>=session.queue.length){area.innerHTML='<div class="current-empty">Bu listedeki tüm adayları tamamladın. Harika iş! Yeni bir şehir veya sektör arayabilirsin.</div>';return}
 const i=session.queue[session.index],b=prospects[i],links=searchLinks(b),profile=b.instagram||links.instagram;
 area.innerHTML='<div class="current-kicker">ŞİMDİ SIRADAKİ MÜŞTERİ</div><div class="current-title"><div><h3>'+esc(b.name)+'</h3><p>'+esc(b.sector)+' · '+esc(b.city)+' · '+esc(b.address||'Adres bilgisi yok')+'</p></div><span class="queue-number">'+(session.index+1)+' / '+session.queue.length+'</span></div><div class="current-actions"><button class="primary" id="copyAndOpen">✉ Mesajı kopyala + Instagram\'ı aç</button></div><textarea id="quickMessage" rows="6">'+esc(makeMessage(b))+'</textarea><div class="current-actions bottom-actions"><button class="sent-button" id="markSent">✓ Gönderildi · Sıradaki müşteri</button><button class="secondary" id="skipProspect">Atla</button></div>';
}
function updateClock(){
 const left=Math.max(0,Math.ceil((session.deadline-Date.now())/1000));
 $('#sessionClock').textContent=String(Math.floor(left/60)).padStart(2,'0')+':'+String(left%60).padStart(2,'0');
 if(left<=0){stopSessionTimer();session.active=false;$('#startSession').hidden=false;$('#stopSession').hidden=true;$('#currentProspect').insertAdjacentHTML('afterbegin','<div class="session-finished">10 dakika doldu. Gönderdiğin mesaj sayısı: '+session.sent+'.</div>')}
}
function startSession(){
 if(!prospects.length)return;
 session.active=true;session.deadline=Date.now()+10*60*1000;
 $('#startSession').hidden=true;$('#stopSession').hidden=false;updateClock();
 session.timer=setInterval(updateClock,1000);
}
async function copyQuickMessage(){
 const ta=$('#quickMessage');if(!ta)return false;
 try{await navigator.clipboard.writeText(ta.value);return true}
 catch{ta.focus();ta.select();return false}
}
function advanceSession(sent){
 if(sent)session.sent++;
 session.index++;
 renderCurrent();
 if(session.index>=session.queue.length){stopSessionTimer();session.active=false;$('#startSession').hidden=false;$('#stopSession').hidden=true}
}
function csvCell(v){return '"'+String(v||'').replace(/"/g,'""')+'"'}
$('#exportCsv').addEventListener('click',()=>{
 if(!prospects.length)return;
 const rows=[['İşletme','Sektör','Şehir','Web sitesi durumu','Instagram','Telefon','Adres','Harita kaydı','Instagram arama','Hazır mesaj'],...prospects.map(b=>[b.name,b.sector,b.city,'OpenStreetMap kaydında web sitesi yok',b.instagram||'',b.phone||'',b.address,b.osm,searchLinks(b).instagram,makeMessage(b)])];
 const csv='\uFEFF'+rows.map(r=>r.map(csvCell).join(';')).join('\r\n');
 const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='webcizim-musteri-adaylari.csv';a.click();URL.revokeObjectURL(url);
});
$('#copyAll').addEventListener('click',async()=>{
 if(!prospects.length)return;
 const txt=prospects.map((b,i)=>(i+1)+'. '+b.name+' | '+b.sector+' | '+b.city+'\nInstagram: '+(b.instagram||searchLinks(b).instagram)+'\nHarita: '+b.osm).join('\n\n');
 try{await navigator.clipboard.writeText(txt);$('#copyAll').textContent='Kopyalandı ✓';setTimeout(()=>$('#copyAll').textContent='Listeyi kopyala',1500)}catch{$('#copyAll').textContent='Kopyalama desteklenmiyor'}
});
})();