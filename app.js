/* Minik Aile — Supabase-backed two-parent baby simulator */
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const cfg = window.MINIK_AILE_CONFIG || {};
  const hasConfig = Boolean(cfg.supabaseUrl && cfg.supabaseAnonKey && window.supabase);
  const client = hasConfig ? window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, {auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}}) : null;
  let family = null, baby = null, memories = [], inventory = [], channel = null, soundOn = false, refreshTimer = null, birthdayNotice = null;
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
    const eyes = mood==="sleep"
      ? '<path d="M54 84 Q66 93 78 84 M102 84 Q114 93 126 84" fill="none" stroke="#5b4037" stroke-width="4" stroke-linecap="round"/>'
      : '<ellipse cx="66" cy="82" rx="11" ry="14" fill="#fff"/><ellipse cx="114" cy="82" rx="11" ry="14" fill="#fff"/><ellipse cx="68" cy="83" rx="7" ry="10" fill="#65a85d"/><ellipse cx="112" cy="83" rx="7" ry="10" fill="#65a85d"/><ellipse cx="69" cy="84" rx="3.5" ry="7" fill="#263b2c"/><ellipse cx="111" cy="84" rx="3.5" ry="7" fill="#263b2c"/>';
    const mouth = mood==="happy" ? '<path d="M77 113 Q90 132 103 113" fill="none" stroke="#a94f58" stroke-width="5" stroke-linecap="round"/>'
      : mood==="cry" ? '<ellipse cx="90" cy="120" rx="9" ry="12" fill="#9f4d57"/>'
      : '<path d="M80 119 Q90 110 100 119" fill="none" stroke="#a65e65" stroke-width="4" stroke-linecap="round"/>';
    const tears = mood==="cry" ? '<path d="M53 94 Q45 108 53 116 Q62 108 53 94Z M127 94 Q119 108 127 116 Q135 108 127 94Z" fill="#79c9ed"/>' : '';
    return `<svg class="baby-face" viewBox="0 0 180 180" role="img" aria-label="Sarı saçlı yeşil gözlü kız bebek">
      <defs><radialGradient id="skin" cx="45%" cy="35%"><stop offset="0" stop-color="#ffe2c5"/><stop offset="1" stop-color="#efb88e"/></radialGradient><linearGradient id="hair" x2="0" y2="1"><stop stop-color="#f6d18a"/><stop offset="1" stop-color="#c58a4e"/></linearGradient></defs>
      <path d="M35 79 Q20 28 58 29 Q80 3 112 23 Q154 18 146 79 L139 117 Q129 155 90 157 Q51 155 41 117Z" fill="url(#skin)" stroke="#d99e7d" stroke-width="2"/>
      <path d="M35 72 Q22 22 64 23 Q88 3 111 22 Q151 14 147 74 Q130 48 111 43 Q81 55 35 72Z" fill="url(#hair)"/>
      <path d="M42 44 Q23 15 49 12 Q66 10 70 30 Q53 28 42 44 M138 44 Q158 15 132 12 Q115 10 110 30 Q127 28 138 44" fill="url(#hair)"/>
      <path d="M79 22 Q63 5 76 3 Q88 0 91 14 Q102 0 114 7 Q121 18 103 25Z" fill="#f4a8bb" stroke="#df879e" stroke-width="2"/>
      <circle cx="38" cy="99" r="11" fill="url(#skin)"/><circle cx="142" cy="99" r="11" fill="url(#skin)"/>
      <ellipse cx="56" cy="106" rx="13" ry="8" fill="#f39da9" opacity=".65"/><ellipse cx="124" cy="106" rx="13" ry="8" fill="#f39da9" opacity=".65"/>
      ${eyes}${mouth}${tears}
    </svg>`;
  }
  const shopItems=[
    {key:"toy_teddy",name:"Peluş ayıcık",emoji:"🧸",price:12,category:"Oyuncak",description:"Minik arkadaşınla oyun zamanı."},
    {key:"toy_rattle",name:"Renkli çıngırak",emoji:"🪇",price:8,category:"Oyuncak",description:"Neşeli sesler çıkarsın."},
    {key:"bed_cloud",name:"Bulut yatak",emoji:"🛏️",price:25,category:"Yatak",description:"Tatlı rüyalar için yumuşacık."},
    {key:"dress_pink",name:"Pembe tulum",emoji:"👗",price:18,category:"Kıyafet",description:"Minik bebeğe sevimli bir tarz."},
    {key:"decor_star",name:"Yıldız lambası",emoji:"🌟",price:10,category:"Oda süsü",description:"Odaya sıcacık bir ışık."},
    {key:"decor_flower",name:"Çiçek süsü",emoji:"🌸",price:14,category:"Oda süsü",description:"Odaya renk katsın."}
  ];
  function renderRoom(){
    const room=baby?.room_items||{};
    const slots=[["bed","Yatak"],["toy","Oyuncak"],["clothes","Kıyafet"],["decor","Oda süsü"]];
    $("room-items").innerHTML="";
    slots.forEach(([key,label])=>{
      const item=room[key];const el=document.createElement("div");el.className="room-slot";
      el.innerHTML='<span class="room-slot-icon">'+(item?.emoji||"＋")+'</span><b>'+label+'</b><small>'+(item?.name||"Henüz boş")+'</small>';
      $("room-items").append(el);
    });
    const props=$("nursery-props");
    if(props){
      props.innerHTML="";
      const placements=[["bed","room-bed"],["toy","room-toy"],["decor","room-decor"]];
      placements.forEach(([key,cls])=>{const item=room[key];if(!item)return;const el=document.createElement("span");el.className="room-prop "+cls;el.textContent=item.emoji||"✨";el.title=item.name||"Oda eşyası";props.append(el);});
    }
    const outfit=$("baby-outfit");
    if(outfit){const clothes=room.clothes;outfit.textContent=clothes?.emoji||"";outfit.title=clothes?.name||"Başlangıç kıyafeti";outfit.classList.toggle("has-outfit",Boolean(clothes));}
  }
  function renderShop(){
    const grid=$("shop-items");if(!grid)return;grid.innerHTML="";
    shopItems.forEach(item=>{
      const owned=inventory.some(x=>x.item_key===item.key);
      const equipped=Object.entries(baby.room_items||{}).find(([category,value])=>value?.key===item.key)?.[0]||null;
      const card=document.createElement("article");card.className="shop-item"+(equipped?" is-equipped":"");
      const icon=document.createElement("div");icon.className="shop-item-icon";icon.textContent=item.emoji;
      const title=document.createElement("b");title.textContent=item.name;
      const desc=document.createElement("p");desc.textContent=item.description;
      const meta=document.createElement("small");meta.textContent=item.category+" · ✦ "+item.price+(equipped?" · Odada":"");
      const btn=document.createElement("button");btn.className="shop-btn";btn.type="button";
      btn.textContent=equipped?"Odadan kaldır":owned?"Odaya yerleştir":"Satın al · ✦ "+item.price;
      btn.addEventListener("click",()=>equipped?removeItem(equipped):owned?placeItem(item):buyItem(item));
      card.append(icon,title,desc,meta,btn);grid.append(card);
    });
  }
  async function loadInventory(){
    if(!baby)return;
    const {data,error}=await client.from("baby_inventory").select("item_key,purchased_at").eq("baby_id",baby.id);
    if(error)throw error;inventory=data||[];
  }
  async function buyItem(item){
    const btn=Array.from(document.querySelectorAll(".shop-item")).find(card=>card.querySelector("b")?.textContent===item.name)?.querySelector(".shop-btn");
    if(btn)btn.disabled=true;
    try{
      const {data,error}=await client.rpc("buy_baby_item",{p_item_key:item.key});if(error)throw error;
      baby=data.baby;await loadInventory();render();toast(item.emoji+" "+item.name+" satın alındı!");
    }catch(e){toast(e.message||"Satın alma başarısız.");if(btn)btn.disabled=false;}
  }
  async function placeItem(item){
    try{
      const {data,error}=await client.rpc("place_baby_item",{p_item_key:item.key});if(error)throw error;
      baby=data.baby;render();toast("✨ "+(data.message||"Eşya odaya yerleştirildi."));
    }catch(e){toast(e.message||"Eşya yerleştirilemedi.");}
  }
  async function removeItem(category){
    try{
      const {data,error}=await client.rpc("remove_baby_item",{p_category:category});if(error)throw error;
      baby=data.baby;render();toast("Eşya odadan kaldırıldı; envanterinde duruyor. ♡");
    }catch(e){toast(e.message||"Eşya kaldırılamadı.");}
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
    renderRoom();renderShop();
    // Keep the Babylon.js room synchronized with the same authoritative baby state.
    window.MINIK_AILE_CURRENT_STATE={
      babyId:baby.id,roomItems:baby.room_items||{},stats:moodStats,
      mood:{icon:mood.icon,message:mood.message,face:moodFace}
    };
    window.dispatchEvent(new CustomEvent("minik-aile:state",{detail:window.MINIK_AILE_CURRENT_STATE}));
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
    // Önce aile kaydını yükle; arka plan ihtiyaç/gelişim görevleri aile oluşturmayı engellemesin.
    const {data,error}=await client.rpc("get_my_baby_family");
    if(error)throw error;
    if(!data){showWelcome();setConnection(true,"Bağlandı");return;}
    family=data.family;baby=data.baby;memories=data.memories||[];
    try{await loadInventory();}catch(invError){console.warn("Envanter yüklenemedi:",invError);}
    showGame();render();setConnection(true,"Canlı bağlantı");
    if(channel)await client.removeChannel(channel);
    channel=client.channel("family-"+family.id)
      .on("postgres_changes",{event:"*",schema:"public",table:"babies",filter:"family_id=eq."+family.id},()=>refreshFamily())
      .on("postgres_changes",{event:"*",schema:"public",table:"baby_memories",filter:"family_id=eq."+family.id},()=>refreshFamily())
      .subscribe();
    // Bakım ve büyüme sayaçları ayrı çalışır; hataları aile ekranını kapatmaz.
    Promise.all(["tick_baby_needs","tick_baby_toilet","record_baby_growth_milestones","check_baby_birthday"].map(fn=>client.rpc(fn)))
      .then(results=>{results.forEach((r,i)=>{if(r.error)console.warn("Arka plan işlemi başarısız:",r.error);if(i===3&&r.data?.celebrated&&r.data.reward>0)toast("🎂 Doğum günü kutlu olsun! +"+r.data.reward+" yıldız kazandınız.");});})
      .catch(err=>console.warn("Arka plan işlemleri:",err));
  }
  async function refreshFamily(){if(!family||!client)return;try{const tick=await client.rpc("tick_baby_needs");if(tick.error)throw tick.error;const toiletTick=await client.rpc("tick_baby_toilet");if(toiletTick.error)throw toiletTick.error;const growth=await client.rpc("record_baby_growth_milestones");if(growth.error)throw growth.error;const birthday=await client.rpc("check_baby_birthday");if(birthday.error)throw birthday.error;if(birthday.data?.celebrated){const isNewCelebration=!birthdayNotice;birthdayNotice=birthday.data;if(isNewCelebration&&birthdayNotice.reward>0)toast("🎂 Doğum günü kutlu olsun! +"+birthdayNotice.reward+" yıldız kazandınız.");}const {data,error}=await client.rpc("get_my_baby_family");if(error)throw error;if(data){family=data.family;baby=data.baby;memories=data.memories||[];await loadInventory();render();}}catch(e){console.error(e);}}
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
    try{const {data,error}=action==="toilet"?await client.rpc("use_baby_toilet"):await client.rpc("apply_baby_action",{p_action:action});if(error)throw error;baby=data.baby;memories=data.memories||memories;family.member_count=data.member_count||family.member_count;render();window.dispatchEvent(new CustomEvent("minik-aile:care-action",{detail:{action,stats:baby.stats||{}}}));$("action-message").textContent=data.message||"Bebeğiniz mutlu! ♡";if(soundOn)beep();toast(actionNames[action]+" tamamlandı · +"+(data.coins_earned||0)+" yıldız");}
    catch(e){console.error("Bakım işlemi hatası:",e);toast((action==="toilet"?"Bez değişimi yapılamadı: ":"İşlem yapılamadı: ")+(e.message||"Bilinmeyen hata"));}finally{if(button)button.disabled=false;}
  }
  function beep(){try{const C=window.AudioContext||window.webkitAudioContext;const c=new C(),o=c.createOscillator(),g=c.createGain();o.connect(g);g.connect(c.destination);o.frequency.value=660;g.gain.setValueAtTime(.05,c.currentTime);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+.12);o.start();o.stop(c.currentTime+.12);}catch(_){}}
  const babyReactions=[
    {face:"happy",message:"Hihihi! 💗",sound:740},
    {face:"happy",message:"Bana mı dokundun? 🥰",sound:880},
    {face:"happy",message:"Çok gülüyorum! ✨",sound:660},
    {face:"sleep",message:"Birazcık esnedim… 😴",sound:520}
  ];
  let reactionIndex=0,reactionTimer=null;
  function reactToBaby(){
    const reaction=babyReactions[reactionIndex++%babyReactions.length];
    const avatar=$("baby-avatar");
    avatar.innerHTML=babyFace(reaction.face);
    avatar.dataset.mood=reaction.face;
    avatar.classList.remove("baby-tap");
    void avatar.offsetWidth;
    avatar.classList.add("baby-tap");
    $("mood-bubble").textContent=reaction.message;
    $("action-message").textContent="Minik bebeğin dokunuşuna karşılık verdi. ♡";
    if(soundOn)playGiggle(reaction.sound);
    clearTimeout(reactionTimer);
    reactionTimer=setTimeout(()=>{if(baby)render();},2600);
  }
  window.MINIK_AILE_REACT=reactToBaby;
  function playGiggle(frequency){
    try{const C=window.AudioContext||window.webkitAudioContext;const c=new C();[0,.13,.27].forEach((t,i)=>{const o=c.createOscillator(),g=c.createGain();o.connect(g);g.connect(c.destination);o.type="sine";o.frequency.value=frequency+(i%2?150:0);g.gain.setValueAtTime(.0001,c.currentTime+t);g.gain.exponentialRampToValueAtTime(.045,c.currentTime+t+.025);g.gain.exponentialRampToValueAtTime(.0001,c.currentTime+t+.12);o.start(c.currentTime+t);o.stop(c.currentTime+t+.13);});setTimeout(()=>c.close(),650);}catch(_){}
  }
  $("baby-avatar").addEventListener("click",reactToBaby);
  $("baby-avatar").addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();reactToBaby();}});
  $("create-family").addEventListener("click",createFamily);$("join-family").addEventListener("click",joinFamily);
  $("baby-name").addEventListener("keydown",e=>{if(e.key==="Enter")createFamily();});$("invite-code").addEventListener("input",e=>e.target.value=e.target.value.toUpperCase().replace(/[^A-F0-9]/g,"").slice(0,8));
  document.querySelectorAll("[data-action]").forEach(btn=>btn.addEventListener("click",()=>doAction(btn.dataset.action)));
  $("copy-invite").addEventListener("click",async()=>{try{await navigator.clipboard.writeText(family.invite_code);toast("Davet kodu kopyalandı!");}catch(_){toast("Kod: "+family.invite_code);}});
  $("leave-family").addEventListener("click",async()=>{if(channel)await client.removeChannel(channel);await client.auth.signOut();family=null;baby=null;memories=[];inventory=[];showWelcome();setConnection(false,"Çıkış yapıldı");});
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