(()=> {
const $=s=>document.querySelector(s);
const esc=s=>String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sectorMap={cafe:{label:'Kafe / restoran',filter:'amenity~"cafe|restaurant|fast_food|bar"'},beauty:{label:'Güzellik salonu',filter:'shop~"beauty|hairdresser|cosmetics"'},car:{label:'Oto yıkama / detailing',filter:'amenity~"car_wash"'},hotel:{label:'Otel / pansiyon',filter:'tourism~"hotel|guest_house|hostel"'},shop:{label:'Mağaza',filter:'shop~".+"'},dentist:{label:'Diş kliniği',filter:'healthcare~"dentist|clinic"'},photographer:{label:'Fotoğrafçı',filter:'shop~"photo|photographer"'}};
function makeMessage(b){return 'Merhaba '+b.name+'! 👋\n\n'+b.city+' bölgesindeki '+b.sector.toLocaleLowerCase('tr')+' işletmenizi incelerken size ulaşmak istedim. İşletmenizin internette daha profesyonel görünmesi ve müşterilerin size daha kolay ulaşabilmesi için mobil uyumlu, size özel bir web sitesi hazırlayabiliriz.\n\nDilerseniz işletmenize özel ücretsiz bir demo taslağı hazırlayıp gösterebilirim. İlginizi çeker mi?\n\nİyi çalışmalar,\nWEB CİZİM · @webcizim.ai'}
async function findBusinesses(){
 const city=$('#findCity').value.trim(),sector=$('#findSector').value,box=$('#foundBusinesses'),status=$('#findStatus');
 if(!city){status.textContent='Lütfen şehir gir.';return}
 box.innerHTML='';status.textContent='İşletmeler aranıyor…';$('#findBusinesses').disabled=true;
 try{
  const geo=await fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q='+encodeURIComponent(city+', Türkiye')).then(r=>{if(!r.ok)throw Error('Şehir araması başarısız');return r.json()});
  if(!geo.length)throw Error('Şehir bulunamadı. İl adını kontrol et.');
  const [south,north,west,east]=geo[0].boundingbox.map(Number),f=sectorMap[sector].filter;
  const query='[out:json][timeout:25];(node['+f+'][name]('+south+','+west+','+north+','+east+');way['+f+'][name]('+south+','+west+','+north+','+east+');relation['+f+'][name]('+south+','+west+','+north+','+east+'););out center tags 100;';
  const result=await fetch('https://overpass-api.de/api/interpreter',{method:'POST',headers:{'Content-Type':'text/plain'},body:query}).then(r=>{if(!r.ok)throw Error('Harita veri servisi şu an yanıt vermiyor. Biraz sonra tekrar dene.');return r.json()});
  const seen=new Set(),items=result.elements.filter(x=>x.tags?.name&&!seen.has(x.tags.name.toLocaleLowerCase('tr'))&&seen.add(x.tags.name.toLocaleLowerCase('tr'))).map(x=>{
   const t=x.tags,website=t.website||t['contact:website']||'',instagram=t['contact:instagram']||t.instagram||'';
   return {name:t.name,sector:sectorMap[sector].label,city,website:website?(website.startsWith('http')?website:'https://'+website):'',instagram:instagram?(instagram.startsWith('http')?instagram:'https://instagram.com/'+instagram.replace(/^@/,'')):'',address:[t['addr:street'],t['addr:housenumber'],t['addr:suburb']].filter(Boolean).join(' '),osm:'https://www.openstreetmap.org/'+x.type+'/'+x.id};
  }).filter(b=>!b.website);
  if(!items.length){status.textContent='Bu şehir ve sektörde web sitesi kaydı olmayan işletme bulunamadı. Başka şehir veya sektör dene.';return}
  box.innerHTML=items.map((b,i)=>'<article class="draftcard prospect"><div><b>'+esc(b.name)+'</b><p>'+esc(b.sector)+' · '+esc(b.city)+'</p><p><b>Web sitesi:</b> <span class="status">Harita kaydında bulunamadı</span></p><p><b>Instagram:</b> '+(b.instagram?'<a target="_blank" rel="noopener" href="'+esc(b.instagram)+'">Profili aç ↗</a>':'<a target="_blank" rel="noopener" href="https://www.google.com/search?q='+encodeURIComponent('site:instagram.com "'+b.name+'" "'+b.city+'"')+'">Instagram hesabını ara ↗</a>')+'</p><p class="muted">'+esc(b.address||'Adres kaydı yok')+' · <a target="_blank" rel="noopener" href="'+esc(b.osm)+'">Harita kaydı</a></p></div><button class="primary" data-message="'+i+'">Kişiye özel mesaj hazırla</button><div class="message-area" id="message-'+i+'" hidden><textarea readonly rows="7">'+esc(makeMessage(b))+'</textarea><button class="ghost" data-copy="'+i+'">Mesajı kopyala</button></div></article>').join('');
  window._prospects=items;
  status.textContent=items.length+' işletme bulundu. Web sitesi bilgisi yalnızca OpenStreetMap kaydına göredir; kayıtta olmaması kesinlikle sitesi olmadığı anlamına gelmez.';
 }catch(err){status.textContent='Arama hatası: '+err.message}
 finally{$('#findBusinesses').disabled=false}
}
$('#findBusinesses').addEventListener('click',findBusinesses);
document.addEventListener('click',async e=>{
 const m=e.target.closest('[data-message]');if(m){const i=Number(m.dataset.message),area=$('#message-'+i);area.hidden=!area.hidden;return}
 const c=e.target.closest('[data-copy]');if(c){const i=Number(c.dataset.copy);try{await navigator.clipboard.writeText(makeMessage(window._prospects[i]));c.textContent='Kopyalandı ✓'}catch{const ta=$('#message-'+i+' textarea');ta.select();c.textContent='Metni seçip kopyala'} }
});
})();