/* Minik Aile — Supabase-backed two-parent baby simulator */
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const cfg = window.MINIK_AILE_CONFIG || {};
  const hasConfig = Boolean(cfg.supabaseUrl && cfg.supabaseAnonKey && window.supabase);
  const client = hasConfig ? window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, {auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}}) : null;
  let family = null, baby = null, memories = [], channel = null, soundOn = false, refreshTimer = null, birthdayNotice = null;
  const actionNames = {feed:"Besleme",sleep:"Uyku",bath:"Banyo",play:"Oyun",doctor:"Sağlık kontrolü",toilet:"Bez değişimi"};
  const growthStages = [
    {day:0,name:"Yenidoğan",avatar:"👶🏻",note:"Minik yolculuğunuz başladı."},
    {day:30,name:"Bebek",avatar:"👶🏼",note:"Artık ilk ayınızı geride bıraktınız."},
    {day:180,name:"Minik kaşif",avatar:"🧸",note:"Dünyayı keşfetme zamanı."},
    {day:365,name:"Yürümeye başlayan",avatar:"🧒🏻",note:"Yeni maceralar sizi bekliyor."},
    {day:1095,name:"Çocuk",avatar:"🧒🏼",note:"Her gün yeni bir şey öğreniyor."},
    {day:2190,name:"Büyüyen yıldız",avatar:"🌟",note:"Kocaman bir yolculuk, nice güzel anılar."}
  ];
  function growthForAge(days){
    let index=0;
    for(let i=0;i<growthStages.length;i++){if(days>=growthStages[i].day)index=i;else break;}
    const current=growthStages[index],next=growthStages[index+1]||null;
    const progress=next?Math.max(0,Math.min(100,((days-current.day)/(next.day-current.day))*100)):100;
    return {current,next,progress};
  }
  function setConnection(online, text){const el=$("connection");el.classList.toggle("online",online);el.lastChild.textContent=" "+text;}
  function toast(message){const el=$("toast");el.textContent=message;el.classList.add("show");clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove("show"),2600);}
  function showError(message){$("welcome-error").textContent=message||"";}
  function showWelcome(){ $("welcome").classList.remove("hidden"); $("game").classList.add("hidden"); }
  function showGame(){ $("welcome").classList.add("hidden"); $("game").classList.remove("hidden"); }
  function clamp(n){return Math.max(0,Math.min(100,Number(n)||0));}
  function babyFace(mood){
    const eyes = mood==="sleep" ? '<path d="M57 83 Q68 91 79 83" /><path d="M101 83 Q112 91 123 83" />' :
      mood==="cry" ? '<path d="M57 82 Q67 72 78 82" /><path d="M102 82 Q112 72 123 82" />' :
      mood==="sick" ? '<path d="M57 84 Q67 78 78 84" /><path d="M102 84 Q112 78 123 84" />' :
      '<ellipse cx="68" cy="82" rx="6" ry="9" fill="#49343a" stroke="none"/><ellipse cx="112" cy="82" rx="6" ry="9" fill="#49343a" stroke="none"/><circle cx="70" cy="79" r="2" fill="white" stroke="none"/><circle cx="114" cy="79" r="2" fill="white" stroke="none"/>';
    const mouth = mood==="happy" ? '<path d="M78 112 Q90 130 102 112" />' :
      mood==="cry" ? '<ellipse cx="90" cy="119" rx="9" ry="12" />' :
      mood==="sleep" ? '<path d="M82 116 Q90 120 98 116" />' :
      mood==="sick" ? '<path d="M80 119 Q90 110 100 119" />' :
      '<path d="M80 118 Q90 108 100 118" />';
    const tears = mood==="cry" ? '<path d="M57 91 Q49 105 57 111 Q65 105 57 91Z M123 91 Q115 105 123 111 Q131 105 123 91Z" fill="#79c9ed" stroke="none"/>' : '';
    const blush = mood==="sick" ? '#e9a1a1' : '#f3a6ad';
    return `<svg class="baby-face" viewBox="0 0 180 180" role="img" aria-label="${({happy:"Mutlu",cry:"Ağlıyor",sleep:"Uyuyor",sick:"Hasta",sad:"Üzgün",dirty:"Rahatsız"}[mood]||"Bebek")} yüz ifadesi">
      <path d="M34 76 Q25 22 90 20 Q155 22 146 76 L139 113 Q129 151 90 154 Q51 151 41 113Z" fill="#f4c99f" stroke="#d99e7d" stroke-width="3"/>
      <path d="M38 64 Q34 18 90 18 Q146 18 142 64 Q128 44 112 42 Q79 55 38 64Z" fill="#8b5945"/>
      <circle cx="38" cy="96" r="12" fill="#f4c99f" stroke="#d99e7d" stroke-width="3"/><circle cx="142" cy="96" r="12" fill="#f4c99f" stroke="#d99e7d" stroke-width="3"/>
      <ellipse cx="58" cy="103" rx="12" ry="7" fill="${blush}" opacity=".55" stroke="none"/><ellipse cx="122" cy="103" rx="12" ry="7" fill="${blush}" opacity=".55" stroke="none"/>
      <g fill="none" stroke="#49343a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">${eyes}${mouth}</g>${tears}
      ${mood==="sleep" ? '<text x="137" y="37" font-size="17" fill="#9874b8" font-weight="bold">Zz</text>' : ''}
      ${mood==="sick" ? '<path d="M84 58 Q90 52 96 58" stroke="#d88787" stroke-width="3" fill="none"/>' : ''}
    </svg>`;
  }
  function render(){
    if(!baby||!family)return;
    const stats=baby.stats||{};
    $("baby-title").textContent=baby.name;
    $("greeting").textContent=baby.name+" ile güzel bir gün!";
    $("baby-age").textContent="Ailenizin "+Math.max(1,Math.floor((Date.now()-new Date(baby.created_at).getTime())/86400000)+1)+". günü";
    const days=Math.max(0,Math.floor((Date.now()-new Date(baby.created_at).getTime())/86400000));
    const growth=growthForAge(days);
    $("stage").textContent=growth.current.name;
    const moodStats={hunger:clamp(stats.hunger??80),energy:clamp(stats.energy??80),hygiene:clamp(stats.hygiene??80),happiness:clamp(stats.happiness??90),health:clamp(stats.health??100),toilet:clamp(stats.toilet??95)};
    let mood={icon:"😊",message:"Çok mutluyum!",face:"happy"};
    if(moodStats.health<25)mood={icon:"🥺",message:"Bir sağlık kontrolüne ihtiyacım var."};
    else if(moodStats.hunger<25)mood={icon:"😭",message:"Acıktım, beni besler misin?",face:"cry"};
    else if(moodStats.energy<20)mood={icon:"😴",message:"Uykum geldi, beni uyutur musun?",face:"sleep"};
    else if(moodStats.toilet<20)mood={icon:"🥺",message:"Bezimi değiştirebilir misin?",face:"dirty"};
    else if(moodStats.hygiene<25)mood={icon:"🫧",message:"Biraz temizlenmek istiyorum.",face:"dirty"};
    else if(moodStats.happiness<25)mood={icon:"😟",message:"Biraz oyun oynayalım mı?",face:"sad"};
    else if(moodStats.hunger<50||moodStats.energy<45||moodStats.toilet<45||moodStats.hygiene<45||moodStats.happiness<45)mood={icon:"🥰",message:"Biraz ilgiye ihtiyacım var."};
    const moodFace=moodStats.health<25?"sick":moodStats.hunger<25?"cry":moodStats.energy<20?"sleep":moodStats.toilet<20?"dirty":moodStats.hygiene<25?"dirty":moodStats.happiness<25?"sad":(moodStats.hunger<50||moodStats.energy<45||moodStats.toilet<45||moodStats.hygiene<45||moodStats.happiness<45)?"sad":"happy";
    $("baby-avatar").innerHTML=babyFace(moodFace);
    $("baby-avatar").dataset.mood=moodFace;
    $("mood-bubble").textContent=mood.icon+" "+mood.message;
    $("mood-bubble").dataset.mood=mood.icon;
    $("growth-note").textContent=growth.current.note;
    $("growth-progress").style.width=growth.progress+"%";
    $("growth-progress-label").textContent=growth.next
      ? Math.max(0,growth.next.day-days)+" gün sonra: "+growth.next.name
      : "Tüm gelişim aşamalarını tamamladı!";
    $("coins").textContent=baby.coins||0;
    const birthdayBanner=$("birthday-banner");
    birthdayBanner.classList.toggle("hidden",!birthdayNotice);
    if(birthdayNotice){$("birthday-title").textContent=birthdayNotice.title;$("birthday-message").textContent=birthdayNotice.message;}
    const labels={hunger:"Tokluk",energy:"Enerji",hygiene:"Temizlik",happiness:"Mutluluk",health:"Sağlık",toilet:"Bez temizliği"};
    Object.keys(labels).forEach(k=>{const v=clamp(stats[k]??(k==="toilet"?95:80));$(k+"-value").textContent=v+"%";$(k+"-bar").style.width=v+"%";});
    $("invite-display").textContent=family.invite_code||"--------";
    $("parent-count").textContent=(family.member_count||1)+" ebeveyn bağlı";
    $("partner-status").textContent=(family.member_count||1)>=2?"♡ İkiniz de aynı bebeğe bağlısınız!":"İkinci ebeveyn bekleniyor…";
    const list=$("memories-list");list.innerHTML="";
    if(!memories.length){const empty=document.createElement("div");empty.className="empty-memory";empty.textContent="İlk anınız burada yer alacak. Bebeğinizle ilgilenmeye başlayın! ✨";list.append(empty);}
    else [...memories].sort((a,b)=>new Date(b.created_at||0)-new Date(a.created_at||0)).slice(0,6).forEach(m=>{const item=document.createElement("div");item.className="memory-item";const head=document.createElement("div");head.className="memory-item-head";const b=document.createElement("b");b.textContent=m.title;const time=document.createElement("time");time.className="memory-time";time.dateTime=m.created_at||"";time.textContent=m.created_at?new Intl.DateTimeFormat("tr-TR",{day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit"}).format(new Date(m.created_at)):"";head.append(b,time);const p=document.createElement("span");p.textContent=m.description;item.append(head,p);list.append(item);});
  }
  async function ensureSession(){
    if(!client)throw new Error("Önce Supabase bağlantısı kurulmalı. README dosyasındaki kurulum adımlarını tamamlayın.");
    let {data:{session},error}=await client.auth.getSession();if(error)throw error;
    if(!session){const res=await client.auth.signInAnonymously();if(res.error)throw res.error;session=res.data.session;}
    return session;
  }
  async function loadFamily(){
    await ensureSession();
    const tick = await client.rpc("tick_baby_needs"); if(tick.error) throw tick.error;
    const toiletTick = await client.rpc("tick_baby_toilet"); if(toiletTick.error) throw toiletTick.error;
    const growth = await client.rpc("record_baby_growth_milestones"); if(growth.error) throw growth.error;
    const birthday = await client.rpc("check_baby_birthday"); if(birthday.error) throw birthday.error;
    birthdayNotice = birthday.data?.celebrated ? birthday.data : null;
    const {data,error}=await client.rpc("get_my_baby_family");
    if(birthdayNotice?.reward>0) toast("🎂 Doğum günü kutlu olsun! +"+birthdayNotice.reward+" yıldız kazandınız.");if(error)throw error;
    if(!data){showWelcome();setConnection(true,"Bağlandı");return;}
    family=data.family;baby=data.baby;memories=data.memories||[];showGame();render();setConnection(true,"Canlı bağlantı");
    if(channel)await client.removeChannel(channel);
    channel=client.channel("family-"+family.id).on("postgres_changes",{event:"*",schema:"public",table:"babies",filter:"family_id=eq."+family.id},()=>refreshFamily()).on("postgres_changes",{event:"*",schema:"public",table:"baby_memories",filter:"family_id=eq."+family.id},()=>refreshFamily()).subscribe();
  }
  async function refreshFamily(){if(!family||!client)return;try{const tick=await client.rpc("tick_baby_needs");if(tick.error)throw tick.error;const toiletTick=await client.rpc("tick_baby_toilet");if(toiletTick.error)throw toiletTick.error;const growth=await client.rpc("record_baby_growth_milestones");if(growth.error)throw growth.error;const birthday=await client.rpc("check_baby_birthday");if(birthday.error)throw birthday.error;if(birthday.data?.celebrated){const isNewCelebration=!birthdayNotice;birthdayNotice=birthday.data;if(isNewCelebration&&birthdayNotice.reward>0)toast("🎂 Doğum günü kutlu olsun! +"+birthdayNotice.reward+" yıldız kazandınız.");}const {data,error}=await client.rpc("get_my_baby_family");if(error)throw error;if(data){family=data.family;baby=data.baby;memories=data.memories||[];render();}}catch(e){console.error(e);}}
  async function createFamily(){
    showError("");const name=$("baby-name").value.trim();if(!name){showError("Bebeğinize bir isim verin. ♡");return;}
    try{$("create-family").disabled=true;await ensureSession();const {data,error}=await client.rpc("create_baby_family",{p_baby_name:name});if(error)throw error;await loadFamily();toast("Aileniz kuruldu! İlk anınız kutlu olsun. ♡");}
    catch(e){showError(e.message||"Aile oluşturulamadı.");}finally{$("create-family").disabled=false;}
  }
  async function joinFamily(){
    showError("");const code=$("invite-code").value.trim().toUpperCase();if(!/^[A-F0-9]{8}$/.test(code)){showError("8 karakterli davet kodunu kontrol edin.");return;}
    try{$("join-family").disabled=true;await ensureSession();const {error}=await client.rpc("join_baby_family",{p_invite_code:code});if(error)throw error;await loadFamily();toast("Aileye katıldın! Hoş geldin. ♡");}
    catch(e){showError(e.message||"Aileye katılınamadı.");}finally{$("join-family").disabled=false;}
  }
  async function doAction(action){
    const button=document.querySelector('[data-action="'+action+'"]');if(button)button.disabled=true;
    try{const {data,error}=action==="toilet"?await client.rpc("use_baby_toilet"):await client.rpc("apply_baby_action",{p_action:action});if(error)throw error;baby=data.baby;memories=data.memories||memories;family.member_count=data.member_count||family.member_count;render();$("action-message").textContent=data.message||"Bebeğiniz mutlu! ♡";if(soundOn)beep();toast(actionNames[action]+" tamamlandı · +"+(data.coins_earned||0)+" yıldız");}
    catch(e){console.error("Bakım işlemi hatası:",e);toast((action==="toilet"?"Bez değişimi yapılamadı: ":"İşlem yapılamadı: ")+(e.message||"Bilinmeyen hata"));}finally{if(button)button.disabled=false;}
  }
  function beep(){try{const C=window.AudioContext||window.webkitAudioContext;const c=new C(),o=c.createOscillator(),g=c.createGain();o.connect(g);g.connect(c.destination);o.frequency.value=660;g.gain.setValueAtTime(.05,c.currentTime);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+.12);o.start();o.stop(c.currentTime+.12);}catch(_){}}
  $("create-family").addEventListener("click",createFamily);$("join-family").addEventListener("click",joinFamily);
  $("baby-name").addEventListener("keydown",e=>{if(e.key==="Enter")createFamily();});$("invite-code").addEventListener("input",e=>e.target.value=e.target.value.toUpperCase().replace(/[^A-F0-9]/g,"").slice(0,8));
  document.querySelectorAll("[data-action]").forEach(btn=>btn.addEventListener("click",()=>doAction(btn.dataset.action)));
  $("copy-invite").addEventListener("click",async()=>{try{await navigator.clipboard.writeText(family.invite_code);toast("Davet kodu kopyalandı!");}catch(_){toast("Kod: "+family.invite_code);}});
  $("leave-family").addEventListener("click",async()=>{if(channel)await client.removeChannel(channel);await client.auth.signOut();family=null;baby=null;memories=[];showWelcome();setConnection(false,"Çıkış yapıldı");});
  $("sound-toggle").addEventListener("click",()=>{soundOn=!soundOn;$("sound-toggle").textContent=soundOn?"♫":"♪";toast(soundOn?"Ses açıldı":"Ses kapatıldı");});
  const moodSamples=[
    {icon:"😭",message:"Acıktım, beni besler misin?",face:"cry"},
    {icon:"😴",message:"Uykum geldi, beni uyutur musun?",face:"sleep"},
    {icon:"🫧",message:"Biraz temizlenmek istiyorum.",face:"dirty"},
    {icon:"😟",message:"Biraz oyun oynayalım mı?",face:"sad"},
    {icon:"🥺",message:"Bezimi değiştirebilir misin?",face:"dirty"},
    {icon:"🤒",message:"Bir sağlık kontrolüne ihtiyacım var.",face:"sick"},
    {icon:"😊",message:"Çok mutluyum!",face:"happy"}
  ];
  let moodSampleIndex=0;
  $("mood-preview").addEventListener("click",()=>{
    const sample=moodSamples[moodSampleIndex];
    const face=sample.face||"happy";$("baby-avatar").innerHTML=babyFace(face);$("baby-avatar").dataset.mood=face;
    $("mood-bubble").textContent=sample.icon+" "+sample.message;
    $("mood-bubble").dataset.preview="true";
    moodSampleIndex=(moodSampleIndex+1)%moodSamples.length;
    $("mood-preview").textContent=moodSampleIndex===0?"↻ Tepkileri tekrar dene":"♡ Sonraki tepkiyi gör";
  });
  if(refreshTimer)clearInterval(refreshTimer);
  refreshTimer=setInterval(()=>{if(!document.hidden)refreshFamily();},60000);
  document.addEventListener("visibilitychange",()=>{if(!document.hidden&&family)refreshFamily();});
  if(!hasConfig){setConnection(false,"Kurulum gerekli");$("welcome-error").textContent="Oyunu etkinleştirmek için README dosyasındaki ücretsiz Supabase kurulumunu tamamlayın.";}
  else loadFamily().catch(e=>{console.error(e);setConnection(false,"Bağlantı hatası");showError(e.message||"Bağlantı kurulamadı.");});
})();