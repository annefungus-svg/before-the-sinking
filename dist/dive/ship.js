// Metres. Longitudinal axis Z, sea floor at Y=0.
function wornStone(T,seed){
 const g=new T.SphereGeometry(1,18,13),p=g.attributes.position;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  const r=1+.13*Math.sin(2.3*x+seed)*Math.cos(3*y-z)+.08*Math.sin(4*z+1.3*y+seed);
  p.setXYZ(i,x*r+.09*y,y*r,z*r-.12*x*y)
 }
 g.computeVertexNormals();return g
}
function buildShip(T,wood,normal){
 const root=new T.Group(), solids=[];
 let seed=75;
 const rand=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
 const material=(name,color,roughness,wooden=false)=>Object.assign(new T.MeshStandardMaterial({color,roughness,map:wooden?wood:null,normalMap:wooden?normal:null,side:T.DoubleSide}),{name});
 const woods=['#655541','#705e4c','#837056','#584e40','#807361'].map((c,i)=>material('Waterlogged timber '+i,c,.89,true));
 const glaze=material('Celadon glaze','#a1cbbb',.22), clay=material('Exposed biscuit','#bd9f76',.88), jar=material('Stoneware','#80654c',.64),iron=material('Iron concretion','#695d4c',.92);
 const cube=new T.BoxGeometry(1,1,1);
 function add(name,geo,mat,x,y,z){
  const m=new T.Mesh(geo,mat);m.name=name;m.position.set(x,y,z);root.add(m);return m;
 }
 function beam(name,a,b,w,h,mat,collide=true){
  const A=new T.Vector3(...a),B=new T.Vector3(...b),v=B.clone().sub(A);
  const m=add(name,cube,mat,...A.clone().lerp(B,.5).toArray());
  m.scale.set(w,h,v.length()+.025);m.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),v.normalize());
  if(collide) solids.push(m);return m;
 }
 // Broad midships and a rounded, damaged stern (+Z).
 const W=z=>1.35+3.49*Math.pow(Math.max(0,1-(z/11.8)**2),z>0?.45:.72);
 function point(z,level,sign){return [sign*W(z)*(.55+.45*level),.35+level*(2.95+.8*(z/11.5)**4),z]}
 for(let s of [-1,1]){
  for(let k=0;k<8;k++)for(let z=-11.5;z<11.4;z+=2.3){
   if(s===1 && Math.abs(z)<.01 && k>=2 && k<=3){
    // Most of the damaged strake survives. Only a staggered slit remains.
    beam('Splintered side',point(.42+(k-2)*.09,k/7,s),point(z+2.3,k/7,s),.18,.43,woods[k]);
    continue;
   }
   if(k>5&&rand()<.17)continue;
   beam('Hull strake',point(z,k/7,s),point(z+2.3,k/7,s),.18,.43,woods[Math.floor(rand()*5)]);
  }
  for(let i=-11;i<=11;i++){
   if(s===1&&i===0)continue;
   const a=point(i,0,s),b=point(i,.47,s),c=point(i,1+rand()*.12,s);
   for(let v of [a,b,c])v[0]-=s*.2;
   beam('Floor timber',a,b,.32,.32,woods[0]);beam('Raised frame',b,c,.28,.3,woods[1]);
  }
 }
 for(let z=-11;z<=11;z+=.42)beam('Hold sole',[-W(z)*.57,.36,z],[W(z)*.57,.36,z],.39,.13,woods[Math.floor(rand()*5)],false);
 for(let z of [-8,-4,3,7])for(let k=0;k<6;k++){
  const half=W(z)*(.58+k*.065);
  for(let s of [-1,1])beam('Partition', [s*.98,.68+k*.35,z],[s*half,.68+k*.35,z],.24,.34,woods[k%5]);
 }
 for(let z of [-10,-8,-5,4,7,9])beam('Deck beam',point(z,1,-1),point(z,1,1),.27,.26,woods[3]);
 for(let s of [-1,1])for(let i=0;i<5;i++)for(let z of [-9,-6,6,8]){
  const x=s*(1.7+i*.31);beam('Surviving deck',[x,3.46,z-1],[x,3.48,z+1.1+rand()*.45],.29,.12,woods[i]);
 }
 beam('Broken mast',[-.7,.5,-4],[-1.5,6.6,-5.2],.52,.48,woods[0]);
 function turn(profile){return new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),48)}
 const bowl=turn([[.01,.035],[.13,.035],[.14,.07],[.22,.1],[.32,.17],[.4,.26],[.44,.34],[.43,.355],[.408,.33],[.37,.25],[.29,.18],[.17,.125],[.01,.12]]);
 const lip=new T.TorusGeometry(.434,.012,8,48);
 // A sheltered ledge runs behind the fractured side. Cargo retains human scale.
 for(let z=-.7;z<2.8;z+=.17)beam('Cargo ledge',[1.2,1.16,z],[3.75,1.16,z],.17,.09,woods[2]);
 for(let k=0;k<7;k++)beam('Collapsed inner lining',[2.91,1.22+k*.14,-.62],[2.91,1.22+k*.14,.54],.09,.15,woods[k%5]);
 for(let n=0;n<8;n++)beam('Overhead planks',[1.18,2.2,-.64+n*.44],[3.9,2.16,-.64+n*.44],.44,.11,woods[n%5]);
 for(let n=0;n<13;n++){
  const z=.94+(n%4)*.12,y=1.24+Math.floor(n/4)*.065;
  beam('Slipped packing timber',[2.06,y,z],[2.48,y+.03,z+.05],.12,.058,woods[n%5]);
 }
 for(let j=0;j<3;j++){
  const y=1.21+j*.005;add('Qingbai bowl',bowl,glaze,1.94,y,2.12).scale.setScalar(.036);
  const rim=add('Unglazed rim',lip,clay,1.94,y+.0125,2.12);rim.rotation.x=Math.PI/2;rim.scale.setScalar(.036)
 }
 const pot=turn([[.02,0],[.23,0],[.36,.15],[.46,.5],[.44,.74],[.27,.92],[.18,1],[.2,1.08],[.16,1.09],[.14,1],[.24,.88],[.39,.69],[.4,.48],[.32,.19],[.19,.08],[.012,.08]]);
 for(let i=0;i<2;i++){
  const vessel=add('Storage jar',pot,jar,2.32+i*.14,1.215,.62-i*.025);vessel.scale.setScalar(.105-i*.02);solids.push(vessel)
 }
 const dirt=material('Marine silt','#776a54',.99), gravel=material('Shell gravel','#968673',.92);
 const lump=wornStone(T,.8),chip=wornStone(T,2);
 function drift(x,y,z,w,h,d){const m=add('Sediment bank',lump,dirt,x,y,z);m.scale.set(w,h,d);return m}
 drift(2.38,1.206,.61,.29,.056,.18);
 for(let i=0;i<100;i++){
  const z=-10+rand()*20,x=(rand()-.5)*W(z)*1.1;
  drift(x,.42,z,.13+rand()*.6,.025+rand()*.13,.22+rand()*.8)
 }
 for(let i=0;i<46;i++){
  const x=1.28+rand()*.42,z=-.49+rand()*3.08;
  drift(x,1.202,z,.08+rand()*.18,.013+rand()*.035,.1+rand()*.24);
  const g=add('Shell fragments',chip,gravel,x+.15,1.24,z);g.scale.set(.018,.008,.024)
 }
 for(let i=0;i<18;i++){
  const z=-.42+rand()*2.86,x=1.27+rand()*.22;
  beam('Broken dunnage',[x,1.232,z],[x+.12+rand()*.24,1.247,z+.15+rand()*.22],.045,.025,woods[i%5])
 }
 beam('Detached bulkhead plank',[1.94,1.26,2.44],[2.25,1.29,2.47],.11,.094,woods[2]);

 const bronze=material('Oxidised bronze','#605d42',.94),gold=material('Marked gold leaf','#b29a5b',.56);
 function cargo(name,geo,mat,x,y,z,sx,sy,sz){
  const m=add(name,geo,mat,x,y,z);m.scale.set(sx,sy,sz);return m
 }
 const disc=new T.CylinderGeometry(1,1,1,36);
 cargo('Inscribed silver ingot',chip,iron,2.03,1.246,1.66,.054,.033,.105);
 for(let i=0;i<5;i++)cargo('Stamped gold leaf',cube,gold,1.99+i*.009,1.232+i*.003,1.62,.082,.004,.11).rotation.y=i*.17;
 for(let i=0;i<5;i++)cargo('Nested weighing weights',disc,bronze,2.11,1.226+i*.009,1.62,.041-i*.005,.009,.041-i*.005);
 cargo('Dehua powder box',disc,glaze,1.67,1.233,2.53,.045,.045,.045);
 cargo('Displaced box lid',disc,glaze,1.73,1.219,2.53,.046,.013,.046);
 cargo('Inscribed utensil',cube,woods[2],1.66,1.224,2.61,.15,.02,.046);
 cargo('Navigation dial',disc,bronze,1.79,1.241,2.46,.066,.025,.066);
 cargo('Corroded needle',cube,iron,1.79,1.257,2.46,.098,.008,.009).rotation.y=-.75;
 cargo('Bearing observation post',cube,woods[3],1.54,1.42,-.41,.13,.44,.17);
 cargo('Survey bearing reference',disc,bronze,1.54,1.65,-.41,.088,.022,.088);
 cargo('Spice concretion',chip,iron,2.22,1.237,.63,.065,.036,.052);
 for(let n=0;n<30;n++){
  const m=add('Concretion',chip,iron,-2+rand()*3,.46,5+rand()*3);m.scale.set(.18+rand()*.25,.12+rand()*.15,.18+rand()*.3)
 }
 for(let k=0;k<7;k++){const w=W(11.5)*(.55+k*.067);beam('Stern planking',[-w,.45+k*.44,11.5],[w,.45+k*.44,11.5],.21,.43,woods[k%5]);}
 cargo('Route reference vessel',pot,jar,1.65,1.35,-.36,.108,.108,.108);
 cargo('Second observation shelf',cube,woods[1],1.64,1.32,-.36,.29,.06,.18);
 // Reconstruct a broken rack at two heights, with a clear approach from port.
 function rack(x,y,z,width,depth){
  beam('Rack shelf',[x-width/2,y,z],[x+width/2,y,z],depth,.055,woods[1]);
  for(const side of [-1,1])beam('Rack upright',[x+side*width*.43,1.17,z+depth*.38],[x+side*width*.43,y+.06,z+depth*.38],.055,.055,woods[3])
 }
 rack(2.05,1.79,1.65,.55,.33);rack(1.68,1.50,2.55,.38,.32);
 beam('Loose shutter',[1.50,1.42,2.38],[1.73,1.60,2.40],.045,.10,woods[0]);
 for(const m of root.children){
  if(['Stamped gold leaf','Inscribed silver ingot','Nested weighing weights'].includes(m.name))m.position.y+=.60;
  if(['Dehua powder box','Displaced box lid','Inscribed utensil'].includes(m.name))m.position.y+=.32;
  if(['Qingbai bowl','Unglazed rim'].includes(m.name)){m.position.x-=.88;m.position.y-=.052}
 }
 // Low, continuous deposits. Ripples taper into exposed planking, with deeper lee edges.
 function deposit(x0,x1,z0,z1,base,thickness){
  const g=new T.PlaneGeometry(x1-x0,z1-z0,46,58);g.rotateX(-Math.PI/2);
  const p=g.attributes.position,color=[],tint=new T.Color();
  for(let i=0;i<p.count;i++){
   const x=(x0+x1)/2+p.getX(i),z=(z0+z1)/2+p.getZ(i);
   const edge=Math.min(1,(x-x0)*18,(x1-x)*18,(z-z0)*18,(z1-z)*18);
   const ripple=.5+.5*Math.sin(37*z+4*Math.sin(x*3+z));
   const bank=Math.exp(-5*(x-x0))+.55*Math.exp(-7*(z1-z));
   p.setXYZ(i,x,base+Math.max(0,edge)*thickness*(.15+bank+.23*ripple+.14*Math.sin(x*4+z*3)),z);
   tint.setRGB(.89+ripple*.08,.86+ripple*.09,.80+ripple*.1);color.push(tint.r,tint.g,tint.b)
  }
  g.computeVertexNormals();g.setAttribute('color',new T.Float32BufferAttribute(color,3));
  const mat=dirt.clone();mat.vertexColors=true;add('Current-laid silt',g,mat,0,0,0)
 }
 deposit(1.20,3.74,-.74,2.81,1.2055,.038);
 deposit(1.79,2.31,1.50,1.80,1.818,.008);deposit(1.50,1.86,2.40,2.70,1.528,.004);
 // Salvaged rigging hangs between surviving beams, away from the swim lane.
 const hemp=material('Silted hemp','#504536',1);
 for(const [x,z] of [[1.23,.13],[2.68,2.05],[-1.8,-3.0]]){
  const curve=new T.CatmullRomCurve3([new T.Vector3(x,2.19,z),new T.Vector3(x+.08,1.86,z+.18),new T.Vector3(x+.14,1.78,z+.32),new T.Vector3(x+.20,2.15,z+.56)]);
  add('Slack rigging',new T.TubeGeometry(curve,24,.012,7,false),hemp,0,0,0);
  // Short per-segment collision volumes leave the inside of the rope loop open.
  for(let i=0;i<8;i++){const a=curve.getPoint(i/8),b=curve.getPoint((i+1)/8);const segment=beam('Rope fibre',a.toArray(),b.toArray(),.014,.014,hemp);segment.visible=false}
 }
 root.scale.set(10,10,9.48);root.updateMatrixWorld(true);return {root,solids};
}
