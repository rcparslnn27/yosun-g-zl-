/* Minik Aile — Babylon.js 3D nursery prototype */
(()=>{"use strict";
 const canvas=document.getElementById("nursery-3d"); if(!canvas||!window.BABYLON)return;
 const engine=new BABYLON.Engine(canvas,true,{preserveDrawingBuffer:false,stencil:true,antialias:true});
 const scene=new BABYLON.Scene(engine);scene.clearColor=new BABYLON.Color4(.91,.84,.86,1);
 const camera=new BABYLON.ArcRotateCamera("roomCamera",-Math.PI/2,1.28,7.2,new BABYLON.Vector3(0,1.25,0),scene);
 // Sabit kadraj: kamera kullanıcı girdisi almaz; yalnızca sahnedeki bebek etkileşimlidir.
 camera.inputs.clear();camera.lowerRadiusLimit=7.2;camera.upperRadiusLimit=7.2;camera.lowerBetaLimit=1.28;camera.upperBetaLimit=1.28;camera.fov=.82;camera.minZ=.05;camera.maxZ=100;
 camera.position=new BABYLON.Vector3(0,5.8,4.4);camera.setTarget(new BABYLON.Vector3(0,1.25,0));
 const hemi=new BABYLON.HemisphericLight("softLight",new BABYLON.Vector3(0,1,0),scene);hemi.intensity=.95;
 const key=new BABYLON.DirectionalLight("windowLight",new BABYLON.Vector3(-.6,-1,-.4),scene);key.position=new BABYLON.Vector3(-4,7,5);key.intensity=1.05;
 const mat=(name,color,rough=.85)=>{const m=new BABYLON.StandardMaterial(name,scene);m.diffuseColor=BABYLON.Color3.FromHexString(color);m.specularColor=new BABYLON.Color3(.12,.12,.12);m.roughness=rough;return m};
 const wall=mat("warm blush","#f4dce0"),side=mat("side wall","#edcfd7"),floor=mat("oak floor","#c89572"),cream=mat("ivory","#fff0df"),pink=mat("rose","#d994a6"),wood=mat("wood","#b98265"),white=mat("white","#fff9f3"),green=mat("plant green","#7a9e78"),skin=mat("baby skin","#f4c7a8"),hair=mat("honey hair","#bd854c"),dress=mat("baby pink outfit","#e58ca7"),eye=mat("eyes","#4e7654");
 const box=(name,w,h,d,x,y,z,material)=>{const m=BABYLON.MeshBuilder.CreateBox(name,{width:w,height:h,depth:d},scene);m.position.set(x,y,z);m.material=material;return m};
 box("back wall",10,5,.18,0,2.5,-2.3,wall);box("left wall",.18,5,4.7,-5,2.5,0,side);box("floor",10,.18,5,0,-.08,0,floor);
 // window with trim and daylight panes
 box("window frame",2.25,2.35,.12,-3.05,3.05,-2.17,white);box("window glass",2.02,2.12,.05,-3.05,3.05,-2.08,mat("sky glass","#a8d7e4",.3));
 box("window cross",.07,2.1,.08,-3.05,3.05,-2,white);box("window crossbar",2.05,.07,.08,-3.05,3.05,-2,white);
 // wall art and floating shelf
 box("picture frame",1.05,1.15,.09,2.9,3.55,-2.16,cream);box("picture art",.83,.92,.04,2.9,3.55,-2.08,pink);
 box("shelf",2.5,.12,.42,2.65,2.5,-1.95,wood);
 // rug
 const rug=BABYLON.MeshBuilder.CreateCylinder("round rug",{diameter:4.4,height:.07,tessellation:64},scene);rug.position.set(0,.04,.2);rug.scaling.z=.68;rug.material=mat("rug","#f2cbd4");
 // crib left
 box("crib mattress",1.8,.2,1.25,-3.2,.45,.1,cream);box("crib head",1.9,.85,.12,-3.2,.82,-.55,pink);box("crib foot",1.9,.85,.12,-3.2,.82,.75,pink);
 for(let i=0;i<6;i++)box("crib rail "+i,.07,.85,.1,-4.05+i*.34,.82,.12,white);
 // wardrobe right
 box("wardrobe",1.45,2.65,.85,3.75,1.32,-.95,cream);box("wardrobe door",.64,2.35,.06,3.38,1.32,-.49,white);box("wardrobe door",.64,2.35,.06,4.08,1.32,-.49,white);
 // teddy on shelf
 const sphere=(n,d,x,y,z,m)=>{const o=BABYLON.MeshBuilder.CreateSphere(n,{diameter:d,segments:24},scene);o.position.set(x,y,z);o.material=m;return o};
 sphere("teddy head",.48,2.1,2.9,-1.7,wood);sphere("teddy body",.58,2.1,2.48,-1.7,wood);sphere("teddy ear",.2,1.9,3.1,-1.7,wood);sphere("teddy ear",.2,2.3,3.1,-1.7,wood);
 // potted plant
 const pot=BABYLON.MeshBuilder.CreateCylinder("plant pot",{height:.48,diameterTop:.55,diameterBottom:.38},scene);pot.position.set(4.25,.3,.4);pot.material=pink;
 for(let i=0;i<5;i++){const leaf=BABYLON.MeshBuilder.CreateSphere("leaf",{diameter:.55},scene);leaf.scaling.set(.55,1.5,.4);leaf.position.set(4.25+Math.cos(i*1.25)*.25,.9+Math.sin(i)*.12,.4+Math.sin(i*1.25)*.18);leaf.material=green;}
 // stylized 3D baby seated on rug: rounded body, head, ears, hair, bow, eyes and limbs
 const baby=new BABYLON.TransformNode("baby character",scene);baby.position.set(.15,.1,.15);
 const part=(mesh,x,y,z)=>{mesh.parent=baby;mesh.position.set(x,y,z);return mesh};
 const body=BABYLON.MeshBuilder.CreateSphere("baby body",{diameter:1,segments:32},scene);body.scaling.set(.82,.92,.62);part(body,0,.78,0);body.material=dress;
 const head=sphere("baby face",1.38,0,1.92,0,skin);head.parent=baby;head.position.set(0,1.92,0);
 for(const x of [-.68,.68]){const ear=sphere("ear",.3,x,1.9,0,skin);ear.parent=baby;const eyeWhite=sphere("eye white",.19,x*.48,2.02,.59,white);eyeWhite.parent=baby;eyeWhite.scaling.set(.8,1.25,.35);const iris=sphere("green iris",.115,x*.48,2.02,.66,eye);iris.parent=baby;iris.scaling.set(.8,1.15,.3);const pupil=sphere("pupil",.055,x*.48,2.02,.69,mat("pupil","#24342b"));pupil.parent=baby;}
 const fringe=sphere("hair cap",1.42,0,2.35,-.04,hair);fringe.parent=baby;fringe.scaling.set(1,.42,.8);
 for(let i=0;i<3;i++){const curl=sphere("hair curl",.34,-.38+i*.38,2.52,.2,hair);curl.parent=baby;}
 const bow=sphere("pink bow",.28,.18,2.66,.15,pink);bow.parent=baby;bow.scaling.set(1,.65,.4);
 const mouth=BABYLON.MeshBuilder.CreateTorus("smile",{diameter:.22,thickness:.035,tessellation:24},scene);mouth.parent=baby;mouth.position.set(0,1.68,.64);mouth.scaling.set(1,.45,.25);mouth.material=mat("mouth","#a85d66");
 for(const x of [-.32,.32]){const blush=sphere("cheek",.2,x,1.78,.55,pink);blush.parent=baby;blush.scaling.set(1,.5,.2);}
 // tiny hands and feet
 for(const x of [-.57,.57]){const arm=BABYLON.MeshBuilder.CreateCapsule("arm",{height:.85,radius:.16},scene);arm.parent=baby;arm.position.set(x,.92,.03);arm.rotation.z=x<0?-.7:.7;arm.material=skin;const hand=sphere("hand",.25,x*1.35,.55,.1,skin);hand.parent=baby;}
 for(const x of [-.32,.32]){const foot=sphere("baby foot",.42,x,.28,.35,skin);foot.parent=baby;}
 // small interaction response
 const meshes=scene.meshes.filter(m=>m.name.startsWith("baby ")||["baby face","hair cap","pink bow"].includes(m.name));
 let tap=0,tapStarted=0;scene.onPointerObservable.add(info=>{if(info.type===BABYLON.PointerEventTypes.POINTERPICK&&info.pickInfo?.hit){const picked=info.pickInfo.pickedMesh;if(picked&&picked.isDescendantOf(baby)){tap++;tapStarted=performance.now();const bubble=document.getElementById("mood-bubble");if(bubble)bubble.textContent=["Hihihi! 💗","Bana mı dokundun? 🥰","Çok mutluyum! ✨"][tap%3];}}});
 let blinkAt=performance.now()+2600;
 scene.registerBeforeRender(()=>{const t=performance.now();const tapProgress=Math.min(1,(t-tapStarted)/520);const tapBounce=tapStarted&&tapProgress<1?Math.sin(tapProgress*Math.PI)*.3:0;baby.rotation.z=Math.sin(t*.0012)*.018;baby.rotation.y=tapStarted&&tapProgress<1?Math.sin(tapProgress*Math.PI)*.18:0;baby.position.y=.1+Math.sin(t*.0017)*.025+tapBounce;if(t>blinkAt){const eyes=scene.meshes.filter(m=>m.name==="eye white");eyes.forEach(e=>{e.scaling.y=.15});setTimeout(()=>eyes.forEach(e=>e.scaling.y=1.25),130);blinkAt=t+2600+Math.random()*2200;}});
 engine.runRenderLoop(()=>scene.render());window.addEventListener("resize",()=>engine.resize());
 window.MINIK_AILE_3D={scene,engine,baby};
})();