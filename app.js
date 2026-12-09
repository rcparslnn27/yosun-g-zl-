(() => {
  const $ = id => document.getElementById(id);
  const questions = [
    {q:"En sevdiğim mevsim hangisi?",a:["İlkbahar","Yaz","Sonbahar","Kış"]},
    {q:"Birlikte en çok ne yapmayı severim?",a:["Film/dizi izlemek","Gezmek","Yemek yemek","Evde takılmak"]},
    {q:"Beni en hızlı ne mutlu eder?",a:["Güzel bir mesaj","Sarılmak","Küçük bir sürpriz","Birlikte vakit geçirmek"]},
    {q:"En çok hangi özelliğimle gurur duyarım?",a:["Sabırlı olmam","Komik olmam","Dürüst olmam","Yardımsever olmam"]},
    {q:"Hayalimdeki tatil hangisi?",a:["Deniz kenarı","Doğa içinde","Büyük bir şehir","Romantik bir kaçamak"]},
    {q:"Canım sıkkın olduğunda ne isterim?",a:["Konuşmak","Sarılmak","Biraz yalnız kalmak","Dikkatimin dağılması"]},
    {q:"En sevdiğim hediye türü hangisi?",a:["El yazısı not","Takı/aksesuar","Birlikte deneyim","Beklenmedik sürpriz"]},
    {q:"Hangisi beni daha iyi anlatır?",a:["Duygusal","Eğlenceli","Sakin","Heyecanlı"]},
    {q:"Bir gün boş olsam ne yaparım?",a:["Uyurum","Dışarı çıkarım","Oyun oynarım","Sevdiklerimle vakit geçiririm"]},
    {q:"İlişkimizde en sevdiğim şey ne?",a:["Güven","Eğlence","İlgi","Birbirimizi anlamak"]},
    {q:"En çok hangi mesajı almayı severim?",a:["Seni özledim","Günaydın aşkım","Yanındayım","Seni seviyorum"]},
    {q:"Tartışınca ilk ne yaparım?",a:["Hemen konuşurum","Biraz sakinleşirim","İçime atarım","Barışmak için adım atarım"]},
    {q:"En sevdiğim buluşma hangisi?",a:["Romantik akşam yemeği","Sahil yürüyüşü","Kahve ve sohbet","Evde film gecesi"]},
    {q:"Beni en çok ne güldürür?",a:["Saçma şakalar","Komik videolar","Taklitler","Seninle yaşadıklarımız"]},
    {q:"İleride birlikte en çok ne yapmak isterim?",a:["Seyahat etmek","Bir ev kurmak","Yeni şeyler denemek","Bol bol anı biriktirmek"]}
  ];
  const surprises=["İyi ki yollarımız kesişmiş. En güzel tesadüfüm sensin. 💗","Bazen tek bir mesajın bile bütün günümü güzelleştirebilir. 💌","Birlikte güldüğümüz her an, favori anılarımdan biri. ✨","Seni tanımak, her gün yeni bir güzellik keşfetmek gibi. 🌷","Cevaplarımız farklı olsa da aynı takımdayız: biz. ❤️"];
  let client=null, room=null, playerId=null, channel=null, state=null, busy=false;
  const show = id => { ["setup","lobby","game","result"].forEach(x=>$(x).classList.toggle("hidden",x!==id)); };
  const err = (id,msg) => $(id).textContent=msg||"";
  const configured = () => window.SUPABASE_URL && window.SUPABASE_ANON_KEY && !window.SUPABASE_URL.includes("SUPABASE_") && !window.SUPABASE_ANON_KEY.includes("SUPABASE_");
  function initClient(){
    if(!configured()) throw new Error("Önce config.js dosyasına Supabase URL ve anon key bilgilerini eklemelisin.");
    if(!client) client=window.supabase.createClient(window.SUPABASE_URL,window.SUPABASE_ANON_KEY);
    return client;
  }
  const code = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), n => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[n % 32]).join("");
  const cleanName = n => n.trim().slice(0,18);
  function renderLobby(){
    $("roomCodeDisplay").textContent=room.room_code;
    $("lobbyP1").textContent=room.state.players[0]?.name||"Oyuncu 1";
    $("lobbyP2").textContent=room.state.players[1]?.name||"Bekleniyor…";
    $("lobbyStatus").textContent=room.state.players.length===2?"İkiniz de hazırsınız. Oyunu başlatabilirsiniz!":"Sevgilinin katılması bekleniyor…";
    $("startBtn").disabled=room.state.players.length!==2 || room.state.host!==playerId;
    $("startBtn").textContent=room.state.host===playerId?"Oyuna başla ♥":"Oda sahibinin başlatması bekleniyor…";
  }
  function renderGame(){
    state=room.state;
    const p=state.players, turn=state.turn, q=questions[state.index];
    if(!q || !Array.isArray(p) || p.length!==2){ err("gameError","Oyun verisi geçersiz. Yeni bir oda oluşturup tekrar deneyin."); return; }
    $("scoreName1").textContent=p[0].name; $("scoreName2").textContent=p[1].name;
    $("score1").textContent=state.scores[0]; $("score2").textContent=state.scores[1];
    $("roundNo").textContent=state.index+1; $("roundTotal").textContent=questions.length;
    const isOwner=state.phase==="owner" ? playerId===p[turn].id : playerId===p[1-turn].id;
    $("roundTitle").textContent=state.phase==="owner"
      ? (isOwner?"Sıra sende!":"Sevgilinin cevabı bekleniyor…")
      : (isOwner?"Tahmin sırası sende!":"Sevgilinin tahmini bekleniyor…");
    $("turnLabel").textContent=state.phase==="owner" ? p[turn].name.toLocaleUpperCase("tr")+" CEVAPLIYOR" : p[turn].name.toLocaleUpperCase("tr")+" İÇİN TAHMİN";
    $("questionText").textContent=q.q;
    $("questionHelp").textContent=state.phase==="owner"?"Önce kendin için doğru cevabı seç.":"Sence partnerinin cevabı hangisi?";
    const choices=$("choices"); choices.innerHTML="";
    const already=state.phase==="owner" ? state.answers[turn]!==null : state.guesses[1-turn]!==null;
    q.a.forEach((answer,i)=>{
      const b=document.createElement("button"); b.className="choice"; b.textContent=answer;
      b.disabled=!isOwner||already||busy;
      b.addEventListener("click",()=>submitAnswer(i));
      choices.appendChild(b);
    });
    $("gameNotice").classList.toggle("hidden",!already || isOwner);
    $("gameNotice").textContent=state.phase==="owner"?"Cevap kaydedildi. Diğer oyuncu bekleniyor.":"Tahminin kaydedildi. Sonuç bekleniyor…";
  }
  function renderResult(){
    const p=room.state.players,s=room.state.scores;
    $("finalName1").textContent=p[0].name; $("finalName2").textContent=p[1].name;
    $("final1").textContent=s[0]; $("final2").textContent=s[1];
    $("resultTitle").textContent=s[0]===s[1]?"Birbirinize çok yakınsınız! 💞":(s[0]>s[1]?p[0].name:p[1].name)+" bugün biraz daha iyi tanıyor! 💗";
    $("resultMessage").textContent=questions.length+" soruda "+(s[0]+s[1])+" puan topladınız. En güzeli, birbirinizi tanımaya devam etmeniz.";
    $("surpriseText").textContent=surprises[Math.floor(Math.random()*surprises.length)];
  }
  function applyRoom(data){
    if(!data || !data.state) return;
    const incoming=Number(data.state.revision||0);
    const current=Number(room?.state?.revision||0);
    // Gecikmiş Realtime olaylarının daha yeni oyun durumunu geri almasını engelle.
    if(room && incoming<current) return;
    room=data;
    if(room.state.status==="waiting"){show("lobby");renderLobby();}
    else if(room.state.status==="playing"){show("game");renderGame();}
    else if(room.state.status==="finished"){show("result");renderResult();}
    else throw new Error("Bilinmeyen oyun durumu.");
  }
  async function refresh(){
    const {data,error}=await client.from("game_rooms").select("*").eq("room_code",room.room_code).single();
    if(error) throw error;
    if(!data || !data.state) throw new Error("Oda verisi alınamadı.");
    applyRoom(data);
  }
  function subscribe(){
    if(channel) client.removeChannel(channel);
    channel=client.channel("room-"+room.room_code)
      .on("postgres_changes",{event:"UPDATE",schema:"public",table:"game_rooms",filter:"room_code=eq."+room.room_code},payload=>{
        if(!payload.new || !payload.new.state) return;
        applyRoom(payload.new);
      })
      .subscribe(status=>{
        if(status==="CHANNEL_ERROR" || status==="TIMED_OUT") {
          const target=$("game").classList.contains("hidden") ? "lobbyError" : "gameError";
          err(target,"Canlı bağlantı kesildi. İnternetini kontrol edip sayfayı yenile.");
        }
      });
  }
  async function saveState(next){
    const expected=Number(room.state.revision||0);
    next.revision=expected+1;
    // Sadece beklenen eski sürüm hâlâ veritabanındaysa yaz: çift tıklama /
    // gecikmiş cihaz güncellemesi diğer oyuncunun ilerlemesini ezemez.
    const {data,error}=await client.from("game_rooms")
      .update({state:next})
      .eq("room_code",room.room_code)
      .filter("state->>revision","eq",String(expected))
      .select()
      .maybeSingle();
    if(error) throw error;
    if(!data){
      await refresh();
      return;
    }
    applyRoom(data);
    await refresh();
  }
  async function createRoom(){
    try{
      err("setupError","");
      const name=cleanName($("playerName").value); if(!name) throw new Error("Lütfen adını yaz.");
      initClient(); playerId=crypto.randomUUID(); const roomCode=code();
      const initial={revision:0,host:playerId,players:[{id:playerId,name}],status:"waiting",index:0,turn:0,phase:"owner",answers:[null,null],guesses:[null,null],scores:[0,0]};
      const {data,error}=await client.from("game_rooms").insert({room_code:roomCode,state:initial}).select().single();
      if(error) throw error; room=data; subscribe(); show("lobby"); renderLobby();
    }catch(e){err("setupError",e.message||"Oda oluşturulamadı.");}
  }
  async function joinRoom(){
    try{
      err("setupError","");
      const name=cleanName($("playerName").value), roomCode=$("roomCode").value.trim().toUpperCase();
      if(!name||!roomCode) throw new Error("Adını ve oda kodunu gir.");
      initClient(); playerId=crypto.randomUUID();
      const {data,error}=await client.from("game_rooms").select("*").eq("room_code",roomCode).single();
      if(error||!data) throw new Error("Bu oda bulunamadı. Kodu kontrol et.");
      if(data.state.status!=="waiting") throw new Error("Bu oyuna artık katılınamıyor.");
      if(data.state.players.length>=2) throw new Error("Bu oda dolu.");
      room=data; const next={...data.state,players:[...data.state.players,{id:playerId,name}]};
      await saveState(next); subscribe(); show("lobby"); renderLobby();
    }catch(e){err("setupError",e.message||"Odaya katılınamadı.");}
  }
  async function startGame(){
    try{
      const next={...room.state,status:"playing",index:0,turn:0,phase:"owner",answers:[null,null],guesses:[null,null],scores:[0,0]};
      await saveState(next);
    }catch(e){err("lobbyError",e.message);}
  }
  async function submitAnswer(index){
    if(busy)return; busy=true;
    try{
      const s={...room.state,answers:[...room.state.answers],guesses:[...room.state.guesses],scores:[...room.state.scores]};
      if(s.phase==="owner"){
        if(playerId!==s.players[s.turn].id||s.answers[s.turn]!==null)return;
        s.answers[s.turn]=index; s.phase="guess";
      }else{
        const guesser=1-s.turn;
        if(playerId!==s.players[guesser].id||s.guesses[guesser]!==null)return;
        s.guesses[guesser]=index;
        if(index===s.answers[s.turn]) s.scores[guesser]+=1;
        // Her sorudan sonra sıradaki oyuncuya geç ve yeni soruyu aç.
        s.index+=1;
        s.turn=1-s.turn;
        s.phase="owner";
        s.answers=[null,null];
        s.guesses=[null,null];
        if(s.index>=questions.length)s.status="finished";
      }
      await saveState(s);
    }catch(e){err("gameError",e.message||"Cevap kaydedilemedi.");}
    finally{busy=false;}
  }
  $("createBtn").addEventListener("click",createRoom);
  $("joinBtn").addEventListener("click",joinRoom);
  $("startBtn").addEventListener("click",startGame);
  $("copyCode").addEventListener("click",async()=>{try{await navigator.clipboard.writeText(room.room_code);$("copyCode").textContent="Kopyalandı!";}catch{$("copyCode").textContent=room.room_code;}});
  $("playAgain").addEventListener("click",()=>{location.reload();});
})();