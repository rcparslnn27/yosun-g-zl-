(()=>{'use strict';
const $=s=>document.querySelector(s);
const STORE='webcizim_verified_leads_v2';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>String(s||'').trim().toLocaleLowerCase('tr');
let leads=[];
try{leads=JSON.parse(localStorage.getItem(STORE)||'[]');if(!Array.isArray(leads))leads=[]}catch{leads=[]}
function profileUrl(value){
 let v=String(value||'').trim().replace(/^@/,'');
 if(/^[a-zA-Z0-9._]{1,30}$/.test(v))return 'https://www.instagram.com/'+v+'/';
 try{const u=new URL(/^https?:\/\//i.test(v)?v:'https://'+v);if(!/(^|\.)instagram\.com$/i.test(u.hostname))return '';const p=u.pathname.split('/').filter(Boolean);if(!p.length||['p','reel','reels','stories','explore'].includes(p[0].toLowerCase()))return '';return 'https://www.instagram.com/'+p[0]+'/'}catch{return ''}
}
function message(b){
 const details=b.detail?(' Özellikle '+b.detail+' hizmetlerinizi de web sitenizde öne çıkarabiliriz.'):'';
 const place=b.city?' '+b.city+' bölgesindeki':'';
 return 'Merhaba '+b.name+',\n\n'+
 'Biz WEB CİZİM olarak '+b.sector.toLocaleLowerCase('tr')+' işletmelerine özel, modern ve mobil uyumlu web siteleri tasarlıyoruz.\n\n'+
 'Instagram üzerinden işletmenizi inceledik. İşletmenizin hizmetlerini daha kapsamlı tanıtabileceğiniz, Google üzerinden size ulaşmak isteyen müşterilere güven verecek ve WhatsApp iletişimini kolaylaştıracak profesyonel bir web sitesiyle dijital görünürlüğünüzü güçlendirebiliriz.'+details+'\n\n'+
 'İşletmenize özel bir demo tasarım hazırlayalım. Herhangi bir ücret veya taahhüt olmadan örnek tasarımı inceleyip karar verebilirsiniz.\n\n'+
 'Sizin için ücretsiz bir demo hazırlamamızı ister misiniz?\n\n'+
 'İyi çalışmalar dileriz.\nWEB CİZİM';
}
function save(){try{localStorage.setItem(STORE,JSON.stringify(leads))}catch{$('#listInfo').textContent='Tarayıcı depolaması dolu olabilir; kayıtlar kalıcı saklanamadı.'}}
function render(){
 const q=norm($('#filter').value);
 const rows=leads.map((b,i)=>({...b,_i:i})).filter(b=>!q||norm([b.name,b.sector,b.city,b.instagram].join(' ')).includes(q));
 $('#leadCount').textContent=leads.length;
 $('#leadList').innerHTML=rows.map(b=>'<article class="prospect-card"><div class="prospect-top"><div><h3>'+esc(b.name)+'</h3><div class="sector-tag">'+esc(b.sector)+(b.city?' · '+esc(b.city):'')+'</div></div><span class="no-site">SİTE YOK · KONTROL EDİLDİ</span></div><div class="prospect-address">'+esc(b.instagram)+'</div>'+(b.detail?'<div class="lead-signals"><span>'+esc(b.detail)+'</span></div>':'')+'<div class="prospect-actions"><a class="action-button" href="'+esc(b.profile)+'" target="_blank" rel="noopener">Instagram profilini aç ↗</a><button class="action-button" data-copy="'+b._i+'">Mesajı kopyala</button><button class="action-button" data-edit="'+b._i+'">Mesajı düzenle</button><button class="action-button" data-delete="'+b._i+'">Adayı sil</button></div><div class="message-box" id="message-'+b._i+'" hidden><textarea rows="9">'+esc(b.message||message(b))+'</textarea><button class="action-button" data-copy-edited="'+b._i+'">Düzenlenmiş mesajı kopyala</button></div><div class="lead-signals">'+(b.contacted?'<span>Mesaj gönderildi</span>':'<span>Henüz mesaj gönderilmedi</span>')+'</div><div class="prospect-actions"><button class="action-button" data-status="'+b._i+'">'+(b.contacted?'Gönderildi işaretini kaldır':'Mesaj gönderildi olarak işaretle')+'</button></div></article>').join('')||'<div class="prospect-card">'+(leads.length?'Aramana uygun aday bulunamadı.':'Henüz aday eklemedin. Instagram’da bulduğun ilk işletmeyi yukarıdaki formdan ekleyebilirsin.')+'</div>';
}
$('#leadForm').addEventListener('submit',e=>{
 e.preventDefault();
 const name=$('#businessName').value.trim(),raw=$('#instagram').value.trim(),profile=profileUrl(raw);
 if(!profile){$('#instagram').setCustomValidity('Geçerli bir Instagram kullanıcı adı veya profil bağlantısı gir.');$('#instagram').reportValidity();return}
 $('#instagram').setCustomValidity('');
 const b={id:Date.now().toString(36)+Math.random().toString(36).slice(2,7),name,instagram:raw.startsWith('@')?raw:'@'+profile.split('/').filter(Boolean).pop(),profile,sector:$('#sector').value,city:$('#city').value.trim(),phone:$('#phone').value.trim(),detail:$('#detail').value.trim(),active:true,noWebsite:true,createdAt:new Date().toISOString(),contacted:false};
 if(leads.some(x=>x.profile===profile)){alert('Bu Instagram hesabı zaten listende var.');return}
 b.message=message(b);leads.unshift(b);save();render();e.target.reset();$('#leads').scrollIntoView({behavior:'smooth'});const card=$('#leadList .prospect-card');if(card){const box=card.querySelector('.message-box');if(box)box.hidden=false}
});
$('#filter').addEventListener('input',render);
document.addEventListener('click',async e=>{
 const copy=e.target.closest('[data-copy]');
 if(copy){const b=leads[Number(copy.dataset.copy)];await copyText(b.message||message(b),copy);return}
 const edit=e.target.closest('[data-edit]');
 if(edit){const box=$('#message-'+edit.dataset.edit);box.hidden=!box.hidden;return}
 const edited=e.target.closest('[data-copy-edited]');
 if(edited){const i=Number(edited.dataset.copyEdited),box=$('#message-'+i),txt=box.querySelector('textarea').value;leads[i].message=txt;save();await copyText(txt,edited);return}
 const del=e.target.closest('[data-delete]');
 if(del){const i=Number(del.dataset.delete);if(confirm(leads[i].name+' adayını silmek istiyor musun?')){leads.splice(i,1);save();render()}return}
 const status=e.target.closest('[data-status]');
 if(status){const i=Number(status.dataset.status);leads[i].contacted=!leads[i].contacted;save();render()}
});
async function copyText(value,button){
 try{await navigator.clipboard.writeText(value);button.textContent='Kopyalandı ✓';setTimeout(()=>{if(button.isConnected)button.textContent=button.hasAttribute('data-copy-edited')?'Düzenlenmiş mesajı kopyala':'Mesajı kopyala'},1400)}
 catch{alert('Otomatik kopyalama başarısız. Mesajı düzenle bölümünden metni seçip kopyalayabilirsin.')}
}
$('#exportCsv').addEventListener('click',()=>{
 if(!leads.length){alert('Önce aday eklemelisin.');return}
 const cell=v=>'"'+String(v||'').replace(/"/g,'""')+'"';
 const rows=[['İşletme','Sektör','Şehir','Instagram','Profil','Telefon','Öne çıkan hizmet','Mesaj gönderildi','Hazır mesaj'],...leads.map(b=>[b.name,b.sector,b.city,b.instagram,b.profile,b.phone,b.detail,b.contacted?'Evet':'Hayır',b.message||message(b)])];
 const csv='\uFEFF'+rows.map(r=>r.map(cell).join(';')).join('\r\n'),url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='webcizim-instagram-adaylari.csv';a.click();URL.revokeObjectURL(url);
});
render();
})();