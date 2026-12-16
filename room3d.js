/* Minik Aile — fixed-camera 3D nursery, live room state and baby reactions */
(()=>{"use strict";
 const canvas=document.getElementById("nursery-3d");
 const showFallback=message=>{
  if(!canvas)return;
  const host=canvas.parentNode;host.classList.add("scene-failed");
  canvas.hidden=true;
  let hint=host.querySelector(".scene-fallback");
  if(!hint){hint=document.createElement("div");hint.className="scene-fallback";host.append(hint);}
  hint.textContent=message||"3D oda bu cihazda açılamadı. Klasik oda görünümü gösteriliyor.";
 };
 if(!canvas)return;
 if(!window.BABYLON){showFallback("3D motoru yüklenemedi. Klasik oda görünümü gösteriliyor.");return;}
 const B=window.BABYLON;
 if(B.Engine.isSupported&&!B.Engine.isSupported()){showFallback();return;}
 let engine;
 try{engine=new B.Engine(canvas,true,{antialias:true,stencil:true,preserveDrawingBuffer:false,adaptToDeviceRatio:true,powerPreference:"high-performance"});}
 catch(error){console.warn("Babylon.js başlatılamadı:",error);showFallback();return;}
 const scene=new B.Scene(engine);scene.clearColor=new B.Color4(.96,.91,.92,1);
 // Camera is deliberately placed on the open/front side of the room. No user camera input.
 const camera=new B.ArcRotateCamera("fixedNurseryCamera",Math.PI/2,1.18,9.6,new B.Vector3(0,1.45,0),scene);
 camera.inputs.clear();camera.lowerRadiusLimit=camera.upperRadiusLimit=9.6;camera.lowerAlphaLimit=camera.upperAlphaLimit=Math.PI/2;
 camera.lowerBetaLimit=camera.upperBetaLimit=1.18;camera.fov=.78;camera.minZ=.1;camera.maxZ=100;camera.attachControl(canvas,false);
 const hemi=new B.HemisphericLight("softAmbient",new B.Vector3(0,1,0),scene);hemi.intensity=.9;
 const key=new B.DirectionalLight("warmWindowLight",new B.Vector3(-.45,-1,-.55),scene);key.position=new B.Vector3(-4,8,6);key.intensity=1.15;
 const fill=new B.PointLight("warmLamp",new B.Vector3(3,3,1),scene);fill.intensity=.35;fill.diffuse=new B.Color3(1,.77,.68);
 const material=(name,color,rough=.82)=>{const m=new B.StandardMaterial(name,scene);m.diffuseColor=B.Color3.FromHexString(color);m.specularColor=new B.Color3(.12,.12,.12);m.roughness=rough;return m;};
 const M={
  wall:material("wall","#f4dce2"),side:material("side wall","#eacbd5"),floor:material("warm oak","#c99570"),
  ivory:material("ivory","#fff4e8"),wood:material("honey wood","#b98163"),pink:material("soft pink","#e5a0b3"),
  rose:material("deep rose","#cf8198"),rug:material("rose rug","#e9bdca"),skin:material("baby skin","#f4c6a7"),
  hair:material("honey hair","#c68c4e"),dress:material("pink dress","#df8da8"),green:material("leaf green","#789b76"),
  glass:material("window glass","#a8d9e9",.25),white:material("eye white","#fffdf9"),iris:material("green eyes","#4c865d"),
  pupil:material("pupil","#24332b"),dark:material("smile","#9d5663"),gold:material("gold","#e6bd75")
 };
 const box=(name,w,h,d,x,y,z,mat,parent=null)=>{const o=B.MeshBuilder.CreateBox(name,{width:w,height:h,depth:d},scene);o.position.set(x,y,z);o.material=mat;if(parent)o.parent=parent;return o;};
 const ball=(name,diam,x,y,z,mat,parent=null)=>{const o=B.MeshBuilder.CreateSphere(name,{diameter:diam,segments:24},scene);o.position.set(x,y,z);o.material=mat;if(parent)o.parent=parent;return o;};
 // Room shell: open front, warm wall and floor.
 box("back wall",10,5.4,.18,0,2.7,-2.5,M.wall);box("left return wall",.18,5.4,5,-5,2.7,0,M.side);box("right return wall",.18,5.4,5,5,2.7,0,M.side);
 box("wood floor",10,.16,5.2,0,-.08,0,M.floor);
 for(let i=0;i<9;i++)box("floor plank seam",.012,.008,5.1,-4.4+i*1.1,.006,0,material("plank seam "+i,"#b98361"));
 // Window, curtains and sun.
 box("window frame",2.15,2.25,.12,-3.25,3.25,-2.36,M.ivory);box("window pane",1.9,2,.04,-3.25,3.25,-2.27,M.glass);
 box("window mullion",.07,2,.07,-3.25,3.25,-2.21,M.ivory);box("window crossbar",1.9,.07,.07,-3.25,3.25,-2.21,M.ivory);
 box("left curtain",.38,2.5,.16,-4.5,3.15,-2.2,M.pink);box("right curtain",.38,2.5,.16,-2,3.15,-2.2,M.pink);
 ball("sun outside",.42,-3.75,3.85,-2.1,M.gold);
 // Wall pictures and shelf.
 box("picture frame",.95,1.05,.1,1.8,3.65,-2.34,M.ivory);box("picture canvas",.76,.85,.04,1.8,3.65,-2.27,M.pink);
 ball("picture flower center",.15,1.8,3.7,-2.23,M.gold);for(let i=0;i<5;i++){const a=i*Math.PI*2/5;ball("picture petal",.18,1.8+Math.cos(a)*.23,3.7+Math.sin(a)*.23,-2.22,M.ivory);}
 box("wall shelf",2.7,.13,.48,3.25,2.55,-2.05,M.wood);
 // Rug with soft border.
 const rug=B.MeshBuilder.CreateCylinder("oval nursery rug",{diameter:4.7,height:.07,tessellation:64},scene);rug.position.set(.1,.03,.15);rug.scaling.z=.67;rug.material=M.rug;
 const rugInner=B.MeshBuilder.CreateCylinder("rug inner",{diameter:3.9,height:.075,tessellation:64},scene);rugInner.position.set(.1,.07,.15);rugInner.scaling.z=.67;rugInner.material=M.ivory;
 // Crib left.
 box("crib mattress",1.75,.18,1.35,-3.25,.43,.2,M.ivory);box("crib headboard",1.9,.85,.13,-3.25,.82,-.5,M.pink);box("crib footboard",1.9,.85,.13,-3.25,.82,.9,M.pink);
 for(let i=0;i<7;i++)box("crib rail "+i,.055,.75,.08,-4.05+i*.27,.82,.15,M.ivory);
 // Wardrobe and handles.
 box("wardrobe body",1.35,2.5,.75,4,1.25,-1.15,M.ivory);box("wardrobe left door",.62,2.28,.05,3.66,1.25,-.75,M.pink);box("wardrobe right door",.62,2.28,.05,4.34,1.25,-.75,M.pink);
 ball("wardrobe knob left",.07,3.91,1.25,-.68,M.gold);ball("wardrobe knob right",.07,4.08,1.25,-.68,M.gold);
 // Teddy bear on shelf.
 ball("teddy body",.48,2.7,2.9,-1.8,M.wood);ball("teddy head",.4,2.7,3.28,-1.8,M.wood);ball("teddy ear left",.17,2.48,3.48,-1.8,M.wood);ball("teddy ear right",.17,2.92,3.48,-1.8,M.wood);
 ball("teddy muzzle",.15,2.7,3.2,-1.57,M.ivory);ball("teddy nose",.07,2.7,3.23,-1.48,M.dark);
 // Plant on right floor.
 const pot=B.MeshBuilder.CreateCylinder("flower pot",{height:.48,diameterTop:.5,diameterBottom:.34},scene);pot.position.set(4.25,.28,.5);pot.material=M.pink;
 for(let i=0;i<6;i++){const leaf=ball("plant leaf",.38,4.25+Math.cos(i)*.22,.78+Math.sin(i*.8)*.16,.5+Math.sin(i)*.14,M.green);leaf.scaling.set(.55,1.35,.42);}
 // Baby character parent node, facing the open front/camera.
 const baby=new B.TransformNode("baby character",scene);baby.position.set(.05,.08,.48);
 const part=(o,x,y,z)=>{o.parent=baby;o.position.set(x,y,z);return o;};
 const body=part(ball("baby torso",1,0,.83,0,M.dress),0,.83,0);body.scaling.set(.84,1.05,.66);
 const head=part(ball("baby head",1.42,0,1.92,0,M.skin),0,1.98,0);head.scaling.set(1,.98,.86);
 for(const x of [-.69,.69])part(ball("baby ear",.28,x,1.96,0,M.skin),x,1.96,0);
 // eyes sit on the front (+Z) side
 const eyeParts=[];
 for(const x of [-.34,.34]){
  const ew=part(ball("eye white",.22,x,2.04,.59,M.white),x,2.04,.59);ew.scaling.set(.85,1.2,.38);eyeParts.push(ew);
  const ir=part(ball("green iris",.13,x,2.04,.68,M.iris),x,2.04,.68);ir.scaling.set(.8,1.15,.35);
  part(ball("pupil",.065,x,2.04,.72,M.pupil),x,2.04,.72);
  part(ball("eye glint",.035,x-.025,2.09,.75,M.white),x-.025,2.09,.75);
 }
 const hairCap=part(ball("hair cap",1.46,0,2.4,-.05,M.hair),0,2.4,-.05);hairCap.scaling.set(1,.42,.84);
 for(let i=0;i<4;i++)part(ball("hair fringe",.29,-.42+i*.28,2.48,.35,M.hair),-.42+i*.28,2.48,.35);
 // pink bow with two loops and a knot
 const bowL=part(ball("bow left",.3,-.17,2.7,.28,M.pink),-.17,2.7,.28);bowL.scaling.set(1,.7,.4);
 const bowR=part(ball("bow right",.3,.17,2.7,.28,M.pink),.17,2.7,.28);bowR.scaling.set(1,.7,.4);
 part(ball("bow knot",.13,0,2.7,.35,M.rose),0,2.7,.35);
 // cheeks and mouth.
 for(const x of [-.52,.52]){const c=part(ball("baby cheek",.2,x,1.78,.58,M.pink),x,1.78,.58);c.scaling.set(1,.55,.25);}
 const nose=part(B.MeshBuilder.CreateSphere("tiny baby nose",{diameter:.105,segments:16},scene),0,1.88,.72);nose.scaling.set(1,.72,.55);nose.material=M.skin;
 const brows=[];
 for(const x of [-.34,.34]){const brow=part(B.MeshBuilder.CreateTorus("soft eyebrow",{diameter:.2,thickness:.025,tessellation:20},scene),x,2.25,.61);brow.scaling.set(1,.28,.22);brow.rotation.z=x<0?-.08:.08;brow.material=M.hair;brows.push(brow);}
 const mouth=part(B.MeshBuilder.CreateTorus("baby smile",{diameter:.22,thickness:.035,tessellation:24},scene),0,1.68,.67);mouth.scaling.set(1,.5,.3);mouth.material=M.dark;
 const lowerLip=part(B.MeshBuilder.CreateSphere("lower lip",{diameter:.12,segments:16},scene),0,1.61,.665);lowerLip.scaling.set(1,.42,.3);lowerLip.material=M.pink;
 const bib=part(B.MeshBuilder.CreateSphere("soft baby bib",{diameter:.48,segments:24},scene),0,1.12,.48);bib.scaling.set(1,.72,.18);bib.material=M.ivory;
 const bibHeart=part(B.MeshBuilder.CreateSphere("bib heart",{diameter:.12,segments:16},scene),0,1.12,.56);bibHeart.scaling.set(1,.8,.25);bibHeart.material=M.pink;
 // Arms, hands and feet.
 const arms=[],hands=[];
 for(const x of [-.62,.62]){const arm=part(B.MeshBuilder.CreateCapsule("baby arm",{height:.78,radius:.14},scene),x,.95,.02);arm.rotation.z=x<0?-.55:.55;arm.material=M.skin;arms.push(arm);hands.push(part(ball("baby hand",.23,x*1.25,.58,.2,M.skin),x*1.25,.58,.2));}
 for(const x of [-.32,.32]){const foot=part(ball("baby foot",.4,x,.27,.32,M.skin),x,.27,.32);foot.scaling.set(1,.65,1.2);}
 for(let i=0;i<5;i++){const curl=part(ball("baby hair curl",.13,-.48+i*.24,2.55,.18,M.hair),-.48+i*.24,2.55,.18);curl.scaling.set(1,.8,.8);}
 // Real character pipeline: load the textured CC0 GLB asset when it is present.
 // The procedural baby remains as a safe fallback until the real model loads successfully.
 let realisticBaby=null;
 const REAL_BABY_URL="https://cdn.mint.gg/owned-artifacts/4234688ceb87f78d5dc12d8f8166ae783be99b8afbf6711187c35e76065612c4";
 B.SceneLoader.ImportMeshAsync("", "", REAL_BABY_URL, scene, undefined, ".glb").then(result=>{
  const meshes=result.meshes.filter(m=>m!==result.meshes[0]&&m.getTotalVertices?.()>0);
  if(!meshes.length)throw new Error("GLB file contained no renderable meshes");
  realisticBaby=new B.TransformNode("realistic baby model",scene);
  meshes.forEach(m=>{m.parent=realisticBaby;});
  realisticBaby.position.set(.05,.08,.48);
  realisticBaby.scaling.setAll(.46);
  meshes.forEach(m=>m.computeWorldMatrix(true));
  const bounds=meshes.reduce((acc,m)=>{const b=m.getBoundingInfo().boundingBox;acc.min=B.Vector3.Minimize(acc.min,b.minimumWorld);acc.max=B.Vector3.Maximize(acc.max,b.maximumWorld);return acc;},{min:new B.Vector3(Infinity,Infinity,Infinity),max:new B.Vector3(-Infinity,-Infinity,-Infinity)});
  const center=bounds.min.add(bounds.max).scale(.5);
  realisticBaby.position.x-=center.x;
  realisticBaby.position.z-=center.z;
  realisticBaby.position.y+=Math.max(0,-bounds.min.y*.46);
  baby.setEnabled(false);
  window.MINIK_AILE_3D.realisticBaby=realisticBaby;
  console.info("Minik Aile: textured realistic GLB baby loaded.",REAL_BABY_URL);
 }).catch(error=>console.warn("Realistic baby model could not be loaded; procedural fallback remains active.",error));
 // Wearable outfit: visible 3D mesh, toggled from the shared Supabase room state.
 const outfitRoot=new B.TransformNode("wearable outfit group",scene);outfitRoot.parent=baby;outfitRoot.setEnabled(false);
 const outfit=B.MeshBuilder.CreateCylinder("wearable pink dress",{height:.92,diameterTop:.76,diameterBottom:1.08,tessellation:48},scene);outfit.parent=outfitRoot;outfit.position.set(0,.78,.025);outfit.material=M.rose;
 const skirtHem=B.MeshBuilder.CreateTorus("dress scalloped hem",{diameter:1.02,thickness:.075,tessellation:48},scene);skirtHem.parent=outfitRoot;skirtHem.position.set(0,.34,.025);skirtHem.scaling.z=.9;skirtHem.material=M.pink;
 const collar=B.MeshBuilder.CreateTorus("dress collar",{diameter:.55,thickness:.055,tessellation:40},scene);collar.parent=outfitRoot;collar.position.set(0,1.19,.045);collar.scaling.z=.72;collar.material=M.ivory;
 const outfitSleeves=[];
 for(const x of [-.48,.48]){const sleeve=B.MeshBuilder.CreateSphere("puff sleeve",{diameter:.34,segments:20},scene);sleeve.parent=outfitRoot;sleeve.position.set(x,1.04,.02);sleeve.scaling.set(1,.8,.8);sleeve.material=M.pink;outfitSleeves.push(sleeve);}
 const outfitButtons=[];
 for(let i=0;i<3;i++){const button=ball("dress button",.075,0,.98-i*.19,.43,M.gold,outfitRoot);outfitButtons.push(button);}
 const outfitBow=ball("dress bow",.24,0,1.18,.43,M.pink,outfitRoot);outfitBow.scaling.set(1,.7,.45);
 // Room item display points. Bought items appear as actual 3D objects after placement.
 const placed=new Map();
 function createRoomItem(key){
  const root=new B.TransformNode("placed "+key,scene);
  if(key==="toy_teddy"){ball("placed teddy body",.42,2.3,.35,.5,M.wood,root);ball("placed teddy head",.34,2.3,.68,.5,M.wood,root);}
  else if(key==="toy_rattle"){const stick=B.MeshBuilder.CreateCylinder("rattle handle",{height:.55,diameter:.09},scene);stick.parent=root;stick.position.set(2.25,.28,.52);stick.material=M.gold;ball("rattle top",.38,2.25,.62,.52,M.pink,root);}
  else if(key==="bed_cloud"){box("placed cloud bed",1.65,.45,1.1,-3.1,.38,.2,M.ivory,root);box("cloud bed head",1.7,.45,.12,-3.1,.72,-.34,M.pink,root);}
  else if(key==="decor_star"){const star=B.MeshBuilder.CreatePolyhedron("star lamp",{type:2,size:.45},scene);star.parent=root;star.position.set(3.25,3.05,-1.9);star.material=M.gold;}
  else if(key==="decor_flower"){ball("flower center",.2,3.25,2.9,-1.8,M.gold,root);for(let i=0;i<5;i++){const a=i*Math.PI*2/5;ball("flower petal",.22,3.25+Math.cos(a)*.25,2.9+Math.sin(a)*.25,-1.8,M.pink,root);}}
  return root;
 }
 function syncState(state){
  if(!state)return;engine.resize();const room=state.roomItems||{};const clothes=room.clothes;
  outfitRoot.setEnabled(Boolean(clothes));
  if(clothes){
   const palette=clothes.key==="dress_pink"?{main:M.rose,trim:M.pink}:{main:M.dress,trim:M.ivory};
   outfit.material=palette.main;skirtHem.material=palette.trim;collar.material=palette.trim;
   outfitSleeves.forEach(s=>s.material=palette.trim);outfitButtons.forEach(b=>b.material=M.gold);
  }
  const desired=new Set(["toy","bed","decor"].map(k=>room[k]?.key).filter(Boolean));
  for(const [key,node] of placed){if(!desired.has(key)){node.getChildMeshes().forEach(m=>m.dispose());node.dispose();placed.delete(key);}}
  desired.forEach(key=>{if(!placed.has(key))placed.set(key,createRoomItem(key));});
  if(state.mood){const m=state.mood;const bubble=document.getElementById("mood-bubble");if(bubble&&m.message)bubble.textContent=(m.icon||"😊")+" "+m.message;}
 }
 let tapStarted=0,blinkAt=performance.now()+2200,blinkUntil=0;
 scene.onPointerObservable.add(info=>{
  if(info.type!==B.PointerEventTypes.POINTERPICK||!info.pickInfo?.hit)return;
  const mesh=info.pickInfo.pickedMesh;if(mesh&&(mesh===baby||mesh.parent===baby||mesh.isDescendantOf?.(baby)||mesh===realisticBaby||mesh.parent===realisticBaby||mesh.isDescendantOf?.(realisticBaby))){
   tapStarted=performance.now();const bubble=document.getElementById("mood-bubble");
   if(bubble)bubble.textContent=["Hihihi! 💗","Bana mı dokundun? 🥰","Çok mutluyum! ✨"][Math.floor(Math.random()*3)];
   if(typeof window.MINIK_AILE_REACT==="function")window.MINIK_AILE_REACT();
  }
 });
 let careMotionUntil=0,careMotion="idle";
 window.addEventListener("minik-aile:care-action",event=>{
  careMotion=event.detail?.action||"play";careMotionUntil=performance.now()+1500;
  const bubble=document.getElementById("mood-bubble");
  const reactions={feed:"Mmm, çok lezzetli! 🍼",sleep:"Tatlı rüyalar… 😴",bath:"Mis gibi oldum! 🫧",play:"Yaşasın, oyun zamanı! 🧸",doctor:"Kontrolüm tamam! 💗",toilet:"Oh, şimdi rahatım! ✨"};
  if(bubble&&reactions[careMotion])bubble.textContent=reactions[careMotion];
 });
 scene.registerBeforeRender(()=>{
  const t=performance.now(),p=Math.min(1,(t-tapStarted)/520),bounce=tapStarted&&p<1?Math.sin(p*Math.PI)*.22:0;
  baby.position.y=.08+Math.sin(t*.0016)*.025+bounce+(t<careMotionUntil&&careMotion==="sleep"?-.035:0);baby.rotation.z=Math.sin(t*.0011)*.018+(t<careMotionUntil&&careMotion==="play"?Math.sin(t*.012)*.045:0);baby.rotation.y=tapStarted&&p<1?Math.sin(p*Math.PI)*.12:0;if(realisticBaby){realisticBaby.position.y=.08+Math.sin(t*.0016)*.025+bounce+(t<careMotionUntil&&careMotion==="sleep"?-.035:0);realisticBaby.rotation.z=Math.sin(t*.0011)*.018+(t<careMotionUntil&&careMotion==="play"?Math.sin(t*.012)*.045:0);realisticBaby.rotation.y=tapStarted&&p<1?Math.sin(p*Math.PI)*.12:0;}
  arms.forEach((arm,i)=>{const base=i===0?-.55:.55;arm.rotation.z=base+(t<careMotionUntil?(careMotion==="feed"?.22:careMotion==="play"?Math.sin(t*.012)*.3:careMotion==="bath"?.12:0):0);});
  if(t>blinkAt){blinkUntil=t+130;blinkAt=t+2600+Math.random()*1800;}
  eyeParts.forEach(e=>{e.scaling.y=t<blinkUntil?.12:1.2;});
 });
 engine.runRenderLoop(()=>{if(!document.hidden)scene.render();});
 window.addEventListener("resize",()=>engine.resize());
 window.addEventListener("minik-aile:state",e=>syncState(e.detail));
 window.MINIK_AILE_3D={scene,engine,baby,syncState};
 engine.resize();
 if(window.MINIK_AILE_CURRENT_STATE)syncState(window.MINIK_AILE_CURRENT_STATE);
})();