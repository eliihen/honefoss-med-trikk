import * as THREE from 'three';
import { frame, Kit, type P2 } from './kit';
import { Foliage, leafMaterial } from './plants';
import { carGeometry, carPaint } from './nature';
import { BEND, CORNER, CUT0, CUT1, D, DECK, NOTCH, O, PIER, PORCH, RED0, RED1, SEAM } from './kubenplan'; import { kubenNorth } from './kubennorth'; import { kubenRear } from './kubenrear';

/** Kuben Senter, aligned to OSM way 300732964 and the eastern street façade. The sides towards the west are in kubenrear.ts. h is the ground (x, north). */
export function buildKuben(K: Kit, h: (x: number, n: number) => number) {
  const F = frame(O, D), xy = (p: P2) => F(p[0], p[1], 0).slice(0, 2) as P2;
  const footprint: P2[] = [RED0, RED1, CORNER, ...NOTCH, BEND, ...SEAM, CUT0, CUT1, [-2, 2.3], [0, 0], ...PORCH].map(p => xy(p as P2));
  const base = 77.5, eave = 87.1, deck = 92.1;
  // The mall's lower storeys stop at the eaves. A separate inset roof slab
  // leaves space for the pitched perimeter roof instead of intersecting it.
  K.block(footprint, base, eave, 'plain', '#a9a6a0', null);
  // Only the front north of u = 61; the rest of the roof is higher (kubenrear.ts).
  const roofOutline: P2[] = [[61,8],[130.8,8],[130.8,14],[138,14],[138,21],[61,21]];
  const roofPoints = roofOutline.map(([u,v]) => F(u,v,0).slice(0,2) as P2);
  K.block(roofPoints,eave,deck,'plain','#8f999c','plain','#686e70');
  const colors = ['#ad303d','#c49b3e','#a62d3b','#c49b3e','#ad3540','#c59b40','#a62d3b','#c69b43'];
  const widths = [27,16,18,19,19,21,20,24];
  let u = 0;
  for (const [i, width] of widths.entries()) {
    if (u >= PIER[0]) break;   // the corner by Kong Rings gate is in kubennorth.ts
    const end = Math.min(PIER[0], u + width), w = end - u;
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
    const top = end <= 61 ? DECK : deck;
    // Individual standing-seam roofs rise from the colourful shop façades.
    K.quad('seam',F(u,-.95,eave),F(end,-.95,eave),F(end,8,top),F(u,8,top),'#91a5b3');
    if (end === 61) K.tri('seam',F(end,-.95,eave),F(end,8,deck),F(end,8,top),new THREE.Color('#91a5b3'));   // the side of the higher roof
    if (i>0) K.quad('plain',F(u-.16,-.95,eave+.045),F(u+.16,-.95,eave+.045),F(u+.16,8,top+.045),F(u-.16,8,top+.045),'#52616a');
    K.bx(F,u,end,-1,.18,eave-.32,eave,'plain','#a1acb1');
    for (let x=u+1; x<end; x+=2.5) K.tube(F(x,-.15,eave+.47),F(x,1.2,eave+1.22),.045,'#d7dcdd');
    u=end;
  }
  // Hipped metal return along the wide southern end of the building.
  K.quad('seam',F(-2,2.2,eave),F(-2,47.5,eave),F(7,47.5,DECK),F(7,8,DECK),'#aab7bf');
  K.tri('seam',F(-2,2.2,eave),F(7,8,DECK),F(0,-.95,eave),new THREE.Color('#aab7bf'));
  K.quad('plain',F(0,-.82,base),F(-2,2.2,base),F(-2,2.2,eave),F(0,-.82,eave),'#a62d3b');
  for(const [v0,v1,color] of [[2.2,20,'#ad303d'],[20,33,'#c49b3e']] as const) {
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
  // Courtyard between the flats.
  K.bx(F,19,49.5,10,41,DECK,DECK+.12,'plain','#aaa399');
  K.rail([F(8,9.6,DECK),F(61,9.6,DECK)],1.05,2.5,'#8f999f');
  const plants = new Foliage();
  for(const [x,v] of [[25,20],[43,30],[38,17]]) {
    K.bx(F,x-2.2,x+2.2,v-1.4,v+1.4,DECK+.12,DECK+.5,'plain','#81796b','plain','#71804f');
    const [e,n] = F(x,v,0); plants.tree(e,DECK+.5,-n,3.1,1.3,350,{leaf:'#839465',clusters:12,card:.26});
  }
  const foliage = new THREE.Mesh(plants.geometry(),leafMaterial()); foliage.castShadow=true; K.group.add(foliage);
  // Roof parking and mechanical services behind the northern street-facing shops.
  K.bx(F,84,130.5,13,20.9,deck,deck+.16,'plain','#747a7c');
  for(let x=88;x<130;x+=5)K.quad('plain',F(x,15,deck+.18),F(x+.12,15,deck+.18),F(x+.12,21,deck+.18),F(x,21,deck+.18),'#d9d9d3');
  for(const [u,v] of [[91,10],[105,10],[117,10]]) {
    K.bx(F,u,u+5,v,v+2.2,deck+.16,deck+1.05,'plain','#a3aeb1','plain','#d3d9d8');
    for(let i=0;i<4;i++) K.bx(F,u+.3+i*1.12,u+.98+i*1.12,v+.3,v+1.9,deck+1.05,deck+1.12,'plain','#556369');
  }
  const cars = new THREE.InstancedMesh(carGeometry(), carPaint(),8);
  for(let i=0;i<8;i++){const [x,n]=F(89+i*5.3,18,0);cars.setMatrixAt(i,new THREE.Matrix4().makeRotationY(Math.PI-.284).setPosition(x,deck+.22,-n));cars.setColorAt(i,new THREE.Color(['#c1c4c5','#2e3035','#7c8185'][i%3]));} cars.castShadow=true; K.group.add(cars);
  K.rail([F(84,13,deck+.2),F(130.5,13,deck+.2)],1,2.5,'#a4aaad');
  kubenRear(K, F, h); kubenNorth(K, F, h);
}
