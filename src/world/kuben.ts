import * as THREE from 'three';
import { frame, Kit, type P2 } from './kit';
import { Foliage, leafMaterial } from './plants';
import { carGeometry } from './nature';

/** Kuben Senter, aligned to OSM way 300732964 and the eastern street façade. */
export function buildKuben(K: Kit) {
  const F = frame([-128.6, -476], [-.28, .96]);
  const footprint: P2[] = [[-216.2,-348.1],[-219.8,-352.6],[-219.7,-375.2],[-205.3,-424.1],[-185.3,-492.3],[-182.4,-493.9],[-130.2,-478.6],[-128.6,-476],[-174.3,-316.6],[-176.8,-316.1],[-200.6,-328.7]];
  const base = 77.5, eave = 87.1, deck = 92.1;
  // The mall's lower storeys stop at the eaves. A separate inset roof slab
  // leaves space for the pitched perimeter roof instead of intersecting it.
  K.block(footprint, base, eave, 'plain', '#a9a6a0', null);
  const roofOutline: P2[] = [[0,8],[163.5,8],[159,26],[146,48],[122,57],[0,57]];
  const roofPoints = roofOutline.map(([u,v]) => F(u,v,0).slice(0,2) as P2);
  K.block(roofPoints,eave,deck,'plain','#8f999c','plain','#686e70');
  const colors = ['#ad303d','#c49b3e','#a62d3b','#c49b3e','#ad3540','#c59b40','#a62d3b','#c69b43'];
  const widths = [27,16,18,19,19,21,20,24];
  let u = 0;
  for (const [i, width] of widths.entries()) {
    const end = Math.min(164, u + width), w = end - u;
    const a = F(u, -.82, 0), b = F(end, -.82, 0);
    K.wall([a[0],a[1]], [b[0]-a[0],b[1]-a[1]], [[0,base],[w,base],[w,eave],[0,eave]], (g,h0) => {
      g.rect(0,0,w,eave-base,colors[i]);
      g.rect(0,0,w,3.9,'#a6a19a');
      for (let x=1.1; x<w-2; x+=4.5) {
        g.win(x,1.65,3.5,2.15,{frame:'#a9aba8',cols:3,rows:1,glass:'#37484d',lit:.95});
        g.win(x+.6,5.15,1.6,2.3,{frame:'#c7c9c7',cols:2,rows:1,glass:'#586b73'});
      }
      g.rect(0,eave-h0-.2,w,.2,'#c8c9c6');
    },24);
    // Individual standing-seam roofs rise from the colourful shop façades.
    K.quad('seam',F(u,-.95,eave),F(end,-.95,eave),F(end,8,deck),F(u,8,deck),'#91a5b3');
    if (i>0) K.quad('plain',F(u-.16,-.95,eave+.045),F(u+.16,-.95,eave+.045),F(u+.16,8,deck+.045),F(u-.16,8,deck+.045),'#52616a');
    K.bx(F,u,end,-1,.18,eave-.32,eave,'plain','#a1acb1');
    for (let x=u+1; x<end; x+=2.5) K.tube(F(x,-.15,eave+.47),F(x,1.2,eave+1.22),.045,'#d7dcdd');
    u=end;
  }
  // Hipped metal return along the wide southern end of the building.
  K.quad('seam',F(-2,2.2,eave),F(-2,56.6,eave),F(7,56.6,deck),F(7,8,deck),'#aab7bf');
  K.tri('seam',F(-2,2.2,eave),F(7,8,deck),F(0,-.95,eave),new THREE.Color('#aab7bf'));
  K.quad('plain',F(0,-.82,base),F(-2,2.2,base),F(-2,2.2,eave),F(0,-.82,eave),'#a62d3b');
  for(const [v0,v1,color] of [[2.2,23,'#ad303d'],[23,40,'#c49b3e'],[40,56.6,'#ad303d']] as const) {
    const a=F(-2.25,v1,0),b=F(-2.25,v0,0),w=v1-v0;
    K.wall([a[0],a[1]],[b[0]-a[0],b[1]-a[1]],[[0,base],[w,base],[w,eave],[0,eave]],g=>{
      g.rect(0,0,w,eave-base,color);g.rect(0,0,w,3.7,'#a6a19a');
      for(let x=1;x<w-2;x+=4.5){g.win(x,1.6,3.2,2.1,{frame:'#a9aba8',cols:3,rows:1});g.win(x+.6,5.15,1.65,2.25,{frame:'#c7c9c7',cols:2,rows:1});}
    },20);
  }
  // Main entrance and the four red squares of Kuben's tower logo.
  const entrance=75;
  K.bx(F,entrance,entrance+7,-1.24,2.1,base,89.8,'plain','#e1e2df','plain','#a5aaa9');
  K.bx(F,entrance,entrance+7,2.2,9,deck-3.4,deck+3.8,'plain','#d9dddf','plain','#717d82');
  const p=F(entrance,-1.3,0), q=F(entrance+7,-1.3,0);
  K.wall([p[0],p[1]],[q[0]-p[0],q[1]-p[1]],[[0,base],[7,base],[7,89.8],[0,89.8]],g=>{
    g.rect(0,0,7,12.3,'#e1e2df'); g.win(.7,1.2,5.6,3.2,{frame:'#414b4e',cols:4,rows:1,glass:'#253d45',lit:1});
    g.text('KUBEN',3.5,6.6,.95,'#233940',6); g.text('KJØPESENTER',3.5,5.85,.4,'#33454d');
    g.circle(3.5,8.45,.83,'#324a43'); g.circle(3.5,8.45,.47,'#e1e2df');
  },30);
  for(const [x,y] of [[1.2,0.65],[3.65,.65],[1.2,3.1],[3.65,3.1]]) K.bx(F,entrance+x,entrance+x+1.95,2.14,2.2,deck-2+y,deck-2+y+1.95,'plain','#bb283a',null);
  // Rooftop residential courtyard, surrounded by glazed galleries and sloping metal walls.
  K.bx(F,9,72,10,42,deck,deck+.12,'plain','#aaa399');
  for(const [u0,u1,v0,v1] of [[9,15,10,36],[9,72,36,42],[66,72,10,36]]) {
    K.bx(F,u0,u1,v0,v1,deck,deck+6,'plain','#8b9ba3','plain','#6c777b');
    const a=F(u0,v0-.04,0),b=F(u1,v0-.04,0),w=u1-u0;
    K.wall([a[0],a[1]],[b[0]-a[0],b[1]-a[1]],[[0,deck],[w,deck],[w,deck+6],[0,deck+6]],g=>{
      g.rect(0,0,w,6,'#9ba5a8'); for(let x=.5;x<w-1;x+=3.2)for(const y of [.55,3.4])g.win(x,y,2.1,2.1,{frame:'#cbd2d3',cols:2,rows:1,glass:'#42575d'});
    },15);
  }
  // Inner courtyard galleries and silver-clad sloping end walls.
  for(const [u0,u1] of [[9,15],[66,72]]) {
    K.quad('seam',F(u0,7.8,deck+.15),F(u1,7.8,deck+.15),F(u1,10,deck+6),F(u0,10,deck+6),'#9aadb7');
    K.rail([F(u0,10,deck+6),F(u1,10,deck+6)],.92,1.8,'#a2aaad');
  }
  K.bx(F,15,66,34.7,36,deck+3.05,deck+3.23,'plain','#aeb8b9');
  K.rail([F(15,34.72,deck+3.23),F(66,34.72,deck+3.23)],1,2.6,'#a0acb2');
  for(let u=16;u<66;u+=5.5) K.tube(F(u,35,deck+.12),F(u,35,deck+3.1),.055,'#aeb7bc');
  for(let i=0;i<13;i++) K.bx(F,25,26.65,28+i*.47,28+(i+1)*.47,deck+.12+i*.23,deck+.23+i*.23,'plain','#a4adb0');
  K.rail([F(25,28,deck+.22),F(25,34.1,deck+3.2)],.9,1.75,'#a2aeb4');
  K.rail([F(26.65,28,deck+.22),F(26.65,34.1,deck+3.2)],.9,1.75,'#a2aeb4');
  K.rail([F(15,10,deck+.12),F(66,10,deck+.12)],1.05,2.5,'#8f999f');
  const plants = new Foliage();
  for(const [x,v] of [[23,20],[51,29],[60,18]]) {
    K.bx(F,x-2.2,x+2.2,v-1.4,v+1.4,deck+.12,deck+.5,'plain','#81796b','plain','#71804f');
    const [e,n] = F(x,v,0); plants.tree(e,deck+.5,-n,3.1,1.3,350,{leaf:'#839465',clusters:12,card:.26});
  }
  const foliage = new THREE.Mesh(plants.geometry(),leafMaterial()); foliage.castShadow=true; K.group.add(foliage);
  // Roof parking and mechanical services behind the northern street-facing shops.
  K.bx(F,84,150,13,40,deck,deck+.16,'plain','#747a7c');
  for(let x=88;x<145;x+=5)K.quad('plain',F(x,15,deck+.18),F(x+.12,15,deck+.18),F(x+.12,21,deck+.18),F(x,21,deck+.18),'#d9d9d3');
  for(const [x,v,w,d] of [[92,27,13,8],[116,27,14,9],[137,24,9,9]])K.bx(F,x,x+w,v,v+d,deck+.16,deck+2.7,'plain','#a9b0b4','seam','#858d91');
  for(const [u,v] of [[91,10],[105,10],[117,10],[133,10]]) {
    K.bx(F,u,u+5,v,v+2.2,deck+.16,deck+1.05,'plain','#a3aeb1','plain','#d3d9d8');
    for(let i=0;i<4;i++) K.bx(F,u+.3+i*1.12,u+.98+i*1.12,v+.3,v+1.9,deck+1.05,deck+1.12,'plain','#556369');
  }
  const cars = new THREE.InstancedMesh(carGeometry(),new THREE.MeshPhongMaterial({vertexColors:true}),9);
  for(let i=0;i<9;i++){const [x,n]=F(89+i*5.3,18,0);cars.setMatrixAt(i,new THREE.Matrix4().makeRotationY(Math.PI-.284).setPosition(x,deck+.22,-n));cars.setColorAt(i,new THREE.Color(['#c1c4c5','#2e3035','#7c8185'][i%3]));} cars.castShadow=true; K.group.add(cars);
  K.rail([F(84,13,deck+.2),F(150,13,deck+.2)],1,2.5,'#a4aaad');
}
