import * as THREE from 'three';
import { frame, type Kit, type P2, type P3 } from './kit';
import { Bodies, type Look, stand } from '../actors/figure';
import * as T from '../sim/torget';
import { Foliage, leafMaterial } from './plants';
import type { Ground } from './terrain';

// OSM pedestrian area 557144585 and the surveyed building outlines, in local metres.
const square: P2[] = [[-102,-215.7],[-83.6,-262.4],[-81.2,-261.9],[-79.3,-267],[-79.5,-268.4],[-80.5,-274.8],[-76.1,-286.6],[-68.7,-297.2],[-95.3,-309.1],[-100.7,-311.9],[-106.8,-300.5],[-107.8,-300.9],[-108.2,-300.2],[-108.3,-300],[-115.7,-286.4],[-119.1,-285.2],[-122.7,-281.1],[-125.4,-277.6],[-126.5,-275.4],[-123.2,-273.7],[-129.4,-261.8],[-137,-247.1],[-136.5,-246.8],[-139.2,-241.3],[-135.6,-238.8],[-132.1,-232.4],[-128.8,-233]];
export const TORV_BUILDINGS = [708180073,708180076,708180079,708180071,708180080,708180081,1041652174];
const yellow: P2[] = [[-119.1,-285.3],[-128.5,-290.7],[-122.8,-301.6],[-131.1,-305.6],[-130.8,-306.2],[-131.8,-306.9],[-129,-312.1],[-119.5,-307.2],[-120,-306.2],[-108.3,-300.2],[-115.7,-286.4]];
const red: P2[] = [[-119.5,-307.2],[-139.1,-316.9],[-134.1,-327.1],[-121.1,-320.7],[-118,-327],[-99,-318.1],[-104.3,-306.8],[-104.7,-307],[-105,-306.5],[-104,-305.9],[-106.9,-300.5],[-107.8,-301],[-108.2,-300.2],[-120,-306.2]];
const grey: P2[] = [[-68.6,-297.2],[-89.6,-307.9],[-81.5,-337.2],[-69.4,-333.2],[-73.8,-317.6],[-66.7,-314.1],[-66.1,-315.1],[-63.8,-313.7]];
const bank: P2[] = [[-129.5,-261.8],[-162.9,-279.2],[-165.7,-273.8],[-169.2,-275.7],[-167.5,-278.8],[-176.5,-283.6],[-175.4,-285.8],[-173.5,-284.8],[-166.9,-297],[-156.5,-291.4],[-155.4,-293.4],[-125.4,-277.6],[-126.6,-275.4],[-123.2,-273.6]];
const brick: P2[] = [[-94,-231.3],[-83.7,-259.6],[-84.4,-259.9],[-83.4,-262.3],[-81,-261.7],[-79.2,-266.8],[-58.9,-261.4],[-58.6,-256],[-61.1,-255.9],[-60.9,-252.2],[-61.8,-252.1],[-61.7,-250.4],[-73.9,-249.9],[-75.1,-246.8],[-74.6,-246.5],[-80.6,-231.5]];
const cream: P2[] = [[-77,-200.9],[-96.1,-199.9],[-98.7,-214.9],[-98,-221.2],[-94.5,-231.3],[-76.5,-231.5],[-76.5,-228.5],[-76.9,-228.5],[-71,-203.4]];
const northWest: P2[] = [[-146.8,-211.5],[-132.1,-232.4],[-128.8,-233],[-113.5,-221.7],[-113.7,-218.3],[-122.3,-207.1],[-125.1,-209.5],[-123.4,-211.8],[-123.6,-214.4],[-128.9,-218.3],[-138.3,-205.3]];
const inside = (p: P2, polygon: P2[]) => {
  let result = false;
  for (let i=0,j=polygon.length-1;i<polygon.length;j=i++) {
    const a=polygon[i],b=polygon[j];
    if ((a[1]>p[1]) !== (b[1]>p[1]) && p[0] < (b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0]) result=!result;
  }
  return result;
};
export const torvClear = (x: number,z: number) => inside([x,-z],square);
const ccw = (p:P2[]) => p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-a[1]*b[0];},0)>0?p:[...p].reverse();
const delta = (a:P2,b:P2):P2 => [b[0]-a[0],b[1]-a[1]];

type Style = 'yellow'|'red'|'grey'|'cream'|'bank'|'brick';
function elevations(K:Kit, outline:P2[], ground:number, eave:number, style:Style) {
  const wood = style==='yellow'||style==='red', historic=style==='grey'||style==='cream';
  const color = {yellow:'#d19a3e',red:'#a44c3e',grey:'#8d989d',cream:'#e4dfcf',bank:'#b7b3a7',brick:'#a76551'}[style];
  const trim = wood?'#eee5d3':'#e9e5d9';
  const p=ccw(outline), base=ground-1.3, h=eave-ground;
  for (let i=0;i<p.length;i++) {
    const a=p[i],b=p[(i+1)%p.length],d=delta(a,b),L=Math.hypot(...d),F=frame(a,d);
    K.wall(a,d,[[0,base],[L,base],[L,eave],[0,eave]],g=>{
      const y=ground-base;
      if(style==='brick')g.brick(color);else g.rect(0,0,L,eave-base,color);
      g.rect(0,0,L,y+.3,'#8c8980');
      if(wood){
        for(let u=.08;u<L;u+=.15)g.rect(u,y+.3,.018,h-.3,'rgba(58,37,25,.22)');
        g.rect(0,y+3.1,L,.12,'#8d6945');
        const count=Math.max(1,Math.round(L/2.25)), bay=L/count;
        for(let j=0;j<count;j++){
          const u=(j+.5)*bay, w=Math.min(1.12,bay*.68);
          g.win(u-w/2,y+3.65,w,1.65,{frame:trim,fw:.10,sill:true,cols:2,rows:3,glass:'#5e6d70',bar:trim});
          if(style==='yellow')g.poly([[u,y+h-.25],[u+.17,y+h-.51],[u,y+h-.77],[u-.17,y+h-.51]],trim);
          if(bay>1.1)g.win(j*bay+.15,y+.46,bay-.3,2.22,{frame:trim,fw:.09,cols:2,rows:2,glass:'#414f52',bar:trim});
        }
        if(L>12 && style==='yellow') g.text('Interoptik',L*.5,y+2.96,.38,'#292825');
        if(L>6)g.rect(0,y+h-.13,L,.13,trim);
      }else if(historic){
        const floor=h/3, count=Math.max(1,Math.round(L/2.75)),bay=L/count;
        for(let level=0;level<3;level++){
          for(let j=0;j<count;j++){
            const w=Math.min(level===0?1.8:1.15,bay*.68),u=(j+.5)*bay;
            g.win(u-w/2,y+level*floor+.6,w,floor-1.1,{frame:trim,fw:.12,cols:2,rows:3,sill:true,glass:'#6c7f87',bar:trim});
            if(level>0)g.poly([[u-w*.65,y+(level+1)*floor-.38],[u,y+(level+1)*floor-.15],[u+w*.65,y+(level+1)*floor-.38]],trim);
          }
          if(level>0)g.rect(0,y+level*floor+.08,L,.12,trim);
        }
        g.rect(0,y+h-.36,L,.36,trim);
      }else{
        const floors=style==='bank'?4:5,floor=h/floors;
        for(let level=0;level<floors;level++){
          const start=y+level*floor+.35;
          g.rect(.08,start,Math.max(0,L-.16),level===0?floor-.6:floor*.46,'#37383a');
          const count=Math.max(1,Math.round(L/1.55)),bay=L/count;
          if(L>.9)for(let j=0;j<count;j++)g.win(j*bay+.1,start+.1,Math.max(.1,bay-.2),(level===0?floor-.8:floor*.46-.18),{frame:'#4e4c49',fw:.035,cols:1,rows:1,glass:style==='bank'?'#5c5d59':'#526875'});
          g.rect(0,y+(level+1)*floor-.13,L,.13,style==='bank'?'#d3cec0':'#787471');
        }
        if(style==='bank'&&L>10&&a[0]>-160)g.text('SpareBank 1',L*.5,y+floor-.13,.53,'#f5f3e9',L-1);
      }
    },24);
    if(L>2&&historic)K.bx(F,0,L,-.12,0,eave-.35,eave,'plain',trim);
    if(L>2&&style==='bank')for(let j=1;j<=4;j++)K.bx(F,0,L,-.22,0,ground+j*h/4-.28,ground+j*h/4,'plain','#c4c0b5');
  }
}

// Piecewise planar roof over the surveyed polygon. Each roof slope is clipped to
// its actual footprint, including the recessed rear sections and party walls.
function pitched(K:Kit, outline:P2[], a:P2,b:P2,eave:number,rise:number,wall:string,mansard=false) {
  const d=delta(a,b),L=Math.hypot(...d),u: P2=[d[0]/L,d[1]/L],v:P2=[-u[1],u[0]],F=frame(a,d);
  const local=(p:P2):P2=>[(p[0]-a[0])*u[0]+(p[1]-a[1])*u[1],(p[0]-a[0])*v[0]+(p[1]-a[1])*v[1]];
  const p=ccw(outline).map(local), minU=Math.min(...p.map(q=>q[0])),maxU=Math.max(...p.map(q=>q[0])),minV=Math.min(...p.map(q=>q[1])),maxV=Math.max(...p.map(q=>q[1]));
  const half=(maxV-minV)/2, end=Math.min(half,(maxU-minU)/2);
  const planes=[(q:P2)=>rise*(q[1]-minV)/half,(q:P2)=>rise*(maxV-q[1])/half,(q:P2)=>rise*(q[0]-minU)/end,(q:P2)=>rise*(maxU-q[0])/end];
  if(mansard){
    // The dark mansard has a steeper lower skirt and a shallow upper roof.
    const lower=planes.map(fn=>(q:P2)=>fn(q)*2.8);
    for(let i=0;i<4;i++){const fn=planes[i]; planes[i]=(q:P2)=>rise*.68+fn(q)*.32;}
    planes.push(...lower);
  }
  const height=(q:P2)=>eave+Math.min(...planes.map(fn=>fn(q)));
  const clip=(poly:P2[],f:(p:P2)=>number)=>{
    const result:P2[]=[];
    poly.forEach((q,i)=>{
      const r=poly[(i+1)%poly.length],x=f(q),y=f(r);
      if(x>=-1e-7)result.push(q);
      if((x<0&&y>0)||(x>0&&y<0)){const t=x/(x-y);result.push([q[0]+(r[0]-q[0])*t,q[1]+(r[1]-q[1])*t]);}
    });return result;
  };
  const roofColor='#514d4a';
  for(const triangle of THREE.ShapeUtils.triangulateShape(p.map(q=>new THREE.Vector2(...q)),[])){
    for(let i=0;i<planes.length;i++){
      let poly=triangle.map(j=>p[j]);
      for(let j=0;j<planes.length&&poly.length>=3;j++)if(i!==j)poly=clip(poly,q=>planes[j](q)-planes[i](q));
      for(let j=1;j+1<poly.length;j++){
        const Q=(q:P2)=>F(q[0],q[1],eave+planes[i](q));
        const triangle = ccw([poly[0],poly[j],poly[j+1]]);
        K.tri('slate',Q(triangle[0]),Q(triangle[1]),Q(triangle[2]),new THREE.Color(roofColor));
      }
    }
  }
  // Close wall triangles below slopes on irregular side and rear boundaries.
  for(let i=0;i<p.length;i++){
    const q=p[i],r=p[(i+1)%p.length],cuts=[0,1];
    for(let j=0;j<planes.length;j++)for(let k=j+1;k<planes.length;k++){
      const x=planes[j](q)-planes[k](q),y=planes[j](r)-planes[k](r);
      if(x*y<0)cuts.push(x/(x-y));
    }
    cuts.sort((x,y)=>x-y);
    for(let j=1;j<cuts.length;j++){
      const at=(t:number):P2=>[q[0]+(r[0]-q[0])*t,q[1]+(r[1]-q[1])*t],A=at(cuts[j-1]),B=at(cuts[j]);
      if(Math.max(height(A),height(B))-eave>.01)K.quad('plain',F(...A,eave),F(...B,eave),F(...B,height(B)),F(...A,height(A)),mansard?'#49494a':wall);
    }
  }
  if(mansard){
    const count=Math.round(L/4.1);
    for(let i=0;i<count;i++){
      const x=(i+.5)*L/count, y=eave+.52;
      K.bx(F,x-.8,x+.8,-.42,2.3,y,y+1.9,'plain','#c8c5be','slate','#383b3c');
      const o=F(x-.79,-.44,0);
      K.wall([o[0],o[1]],d,[[0,y],[1.58,y],[1.58,y+1.65],[.79,y+2.16],[0,y+1.65]],g=>{
        g.rect(0,0,1.58,2.16,'#d7d4cd');g.win(.38,.23,.82,1.2,{frame:'#ece8de',cols:2,rows:2,glass:'#5c6971'});
      },28);
      const A=F(x-.85,-.5,y+1.65),B=F(x,-.5,y+2.16),C=F(x+.85,-.5,y+1.65);
      K.quad('slate',A,B,F(x,2.3,y+2.16),F(x-.85,2.3,y+1.65),'#353637');
      K.quad('slate',B,C,F(x+.85,2.3,y+1.65),F(x,2.3,y+2.16),'#353637');
    }
  }
}

function fountain(K:Kit,h:number,time:{value:number}) {
  const center=T.FOUNTAIN.at,R=T.FOUNTAIN.R;
  // eight sides, a red granite bowl on a grey plinth
  const ring=(r:number):P2[]=>Array.from({length:8},(_,i)=>[center[0]+Math.cos((i+.5)*Math.PI/4+.12)*r,center[1]+Math.sin((i+.5)*Math.PI/4+.12)*r]);
  const edge=ring(R),inner=ring(R-.31);
  K.block(ring(R+.42),h-.4,h+.17,'plain','#83766f','plain','#8f8179');
  K.flat('glass',inner,h+.42,'#627c7c');
  for(let i=0;i<8;i++){
    const j=(i+1)%8;
    K.quad('plain',[...edge[i],h+.17],[...edge[j],h+.17],[...edge[j],h+.66],[...edge[i],h+.66],'#7d564b');
    K.quad('plain',[...inner[j],h+.17],[...inner[i],h+.17],[...inner[i],h+.66],[...inner[j],h+.66],'#6f4c42');
    K.quad('plain',[...edge[i],h+.66],[...edge[j],h+.66],[...inner[j],h+.66],[...inner[i],h+.66],'#94695c');
  }
  const pos:number[]=[],jet:number[]=[],motion:number[]=[];
  for(let i=0;i<13;i++){
    const a=i*2.39996,r=i===0?0:i<5?.42:.95, x=center[0]+Math.cos(a)*r,n=center[1]+Math.sin(a)*r;
    const height=i===0?2.1:i<5?1.6:1.05+.28*Math.sin(i*2.2);
    for(let j=0;j<180;j++){
      const t=j*2.39996,spread=.08+.26*(j%17)/17;
      pos.push(x,h+.42,-n);jet.push(Math.cos(t)*spread,height*(.85+.15*Math.sin(j*8.7)),Math.sin(t)*spread);
      motion.push((j*.618034)%1,.45+(j%13)*.018);
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('aJet',new THREE.Float32BufferAttribute(jet,3));
  geo.setAttribute('aMotion',new THREE.Float32BufferAttribute(motion,2));
  const mat=new THREE.ShaderMaterial({uniforms:{uTime:time},transparent:true,depthWrite:false,
    vertexShader:`uniform float uTime; attribute vec3 aJet; attribute vec2 aMotion; varying float vAlpha;
      void main(){float t=fract(aMotion.x+uTime*aMotion.y);float arc=4.0*t*(1.0-t);
      vec3 p=position+vec3(aJet.x*t, aJet.y*arc, aJet.z*t);vec4 mv=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*mv;gl_PointSize=clamp(165.0/max(1.0,-mv.z),2.1,9.0);vAlpha=.50+.38*arc;}`,
    fragmentShader:`varying float vAlpha;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(.92,.97,1.0,vAlpha*(1.-smoothstep(.2,1.,d)));}`});
  const spray=new THREE.Points(geo,mat);spray.frustumCulled=false;K.group.add(spray);
}

/** Polygon with an optional hole, cut fine enough to follow the ground. */
export function pave(K:Kit,outline:P2[],hole:P2[]|null,height:(x:number,n:number)=>number,color:string,material='cobbles',fine=2.4) {
  const tint=new THREE.Color(color),pts=[...outline,...hole??[]],v=(p:P2[])=>p.map(q=>new THREE.Vector2(...q));
  const mid=(a:P2,b:P2):P2=>[(a[0]+b[0])/2,(a[1]+b[1])/2],ab=(a:P2,b:P2)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const cut=(a:P2,b:P2,c:P2)=>{
    if(Math.max(ab(a,b),ab(b,c),ab(c,a))>fine){const m=mid(a,b),n=mid(b,c),p=mid(c,a);cut(a,m,p);cut(m,b,n);cut(p,n,c);cut(m,n,p);}
    else K.tri(material,[...a,height(...a)],[...b,height(...b)],[...c,height(...c)],tint);
  };
  for(const t of THREE.ShapeUtils.triangulateShape(v(outline),hole?[v(hole)]:[])){const [a,b,c]=ccw(t.map(i=>pts[i]));cut(a,b,c);}
}
/** The steps down from the terrace. The lowest run into the ground where the street climbs to meet it. */
function steps(K:Kit) {
  for(let k=1;k<=T.STEPS;k++){
    const a=T.outward((k-1)*T.TREAD),b=T.outward(k*T.TREAD),h=T.TOP-k*T.RISE;
    for(let i=0;i+1<a.length;i++){
      K.quad('plain',[...a[i+1],h],[...a[i],h],[...b[i],h],[...b[i+1],h],k%2?'#bcb7ad':'#b4afa5');
      K.quad('plain',[...a[i+1],h],[...a[i],h],[...a[i],h+T.RISE],[...a[i+1],h+T.RISE],'#8f8a81');
    }
  }
  const c=T.outward(-.35);for(let i=0;i+1<c.length;i++)K.quad('plain',[...c[i+1],T.TOP+.012],[...c[i],T.TOP+.012],[...T.EDGE[i],T.TOP+.012],[...T.EDGE[i+1],T.TOP+.012],'#c6c1b7');
}
type Height=(p:P2)=>number;
/** Bench with a back; v is the side one sits on. */
export function bench(K:Kit,F:ReturnType<typeof frame>,h:number,l=1.8,wood='#8b6844',leg='#2f3b34') {
  for(let i=0;i<4;i++)K.bx(F,-l/2,l/2,-.2+i*.115,-.2+i*.115+.09,h+.42,h+.46,'wood',wood);
  for(let i=0;i<3;i++)K.beam([F(-l/2,-.25-.03*i,h+.56+.12*i),F(l/2,-.25-.03*i,h+.56+.12*i)],-.02,.02,0,.09,wood);
  for(const u of [-l*.36,l*.36]){K.tube(F(u,0,h),F(u,0,h+.42),.045,leg);K.beam([F(u,-.22,h+.38),F(u,.22,h+.38)],-.03,.03,0,.04,leg);K.tube(F(u,-.2,h+.4),F(u,-.33,h+.9),.025,leg);}
}
function table(K:Kit,F:ReturnType<typeof frame>,h:number,l=1.8) {
  for(let i=0;i<5;i++)K.bx(F,-l/2,l/2,-.4+i*.16,-.4+i*.16+.145,h+.71,h+.755,'wood','#a9794d');
  for(const u of [-l*.36,l*.36]){K.tube(F(u,-.3,h),F(u,.12,h+.71),.03,'#2b2f2e');K.tube(F(u,.3,h),F(u,-.12,h+.71),.03,'#2b2f2e');}
  K.tube(F(-l*.36,0,h+.36),F(l*.36,0,h+.36),.022,'#2b2f2e');
}
/** Square box of flowers and grass. */
function planter(K:Kit,leaf:Foliage,at:P2,d:P2,h:number,a:number,b:number,color:string,wood:boolean,k:number) {
  const F=frame(at,d);K.bx(F,-a,a,-b,b,h-.05,h+.55,wood?'wood':'plain',color,'plain','#4a3c2e');
  for(let i=0;i<9;i++){const u=((i%3)-1)*a*.62,v=(Math.floor(i/3)-1)*b*.62,p=F(u,v,0);leaf.bush(p[0],h+.5,-p[1],.3,i===4?.75:.4,i===4?'#8d9a5a':['#c4568a','#eee6ee','#d99a3a','#7a9048','#8f62ab'][(i+k)%5],1.1);}
}
/** The lamp posts of the square: green iron with a lantern. */
export function lamp(K:Kit,p:P2,h:number,lamps:P3[]) {
  const P=(y:number):P3=>[p[0],p[1],h+y],c='#2f3d38';
  K.tube(P(0),P(3.65),.065,c,.044);K.tube(P(0),P(.38),.135,c,.10);
  K.tube(P(3.65),P(4.12),.12,'#d8dccb',.2);K.tube(P(4.12),P(4.36),.27,c,.08);K.tube(P(4.36),P(4.51),.05,c,.012);lamps.push(P(3.9));
}

/** What stands on the square today, beside the paving, the steps and the fountain. */
function furniture(K:Kit,H:Height,lamps:P3[]) {
  const leaf=new Foliage(),tree=(p:P2,h:number,i:number)=>leaf.tree(p[0],h,-p[1],6.6+.9*Math.sin(i*2.7),2.15+.2*Math.sin(i*4.1),760,{leaf:i%2?'#54703a':'#5c7a3e',low:.34,card:.36});
  T.TREES.forEach((p,i)=>{const h=H(p),F=frame(p,[1,0]);tree(p,h,i);K.bx(F,-.7,.7,-.7,.7,h-.1,h+.03,'plain','#6d6961');});
  T.BED_TREES.forEach(({at,d},i)=>{const F=frame(at,d);K.bx(F,-1.05,1.05,-1.45,1.45,T.TOP-1.1,T.TOP+.32,'plain','#aaa59b');K.bx(F,-.82,.82,-1.22,1.22,T.TOP+.3,T.TOP+.335,'plain','#4a3c2e');tree(at,T.TOP+.3,i+20);for(const [u,v] of [[-.5,-.8],[.5,-.8],[-.5,.8],[.5,.8],[0,-.9],[0,.9]]){const p=F(u,v,0);leaf.bush(p[0],T.TOP+.3,-p[1],.42,.42,i%2?'#6f8a4a':'#8a9a56');}});
  T.PLANTERS.forEach(({at,d},i)=>{const s=i<3;planter(K,leaf,at,d,H(at),s?1.05:.65,s?.95:.72,'#8f8b82',false,i);});
  const mesh=new THREE.Mesh(leaf.geometry(),leafMaterial());mesh.castShadow=mesh.receiveShadow=true;K.group.add(mesh);
  for(const p of T.LAMPS)lamp(K,p,H(p),lamps);
  T.BENCHES.forEach(({at,d},i)=>{const F=i===3||i===4?frame(at,[-d[0],-d[1]]):i>4?frame(at,d):frame(at,[-d[0],-d[1]]);bench(K,F,H(at));});
  for(const {at,d} of T.LOUNGE){const p=frame(at,d)(0,-T.LOUNGE_BENCH,0),q:P2=[p[0],p[1]];bench(K,frame(q,d),H(q));}
  for(const {at,d} of T.CABINETS){const h=H(at),F=frame(at,d);K.bx(F,-.65,.65,-.4,.4,h-.1,h+1.35,'plain','#59685f','plain','#4c5a52');K.bx(F,-.7,.7,-.45,.45,h+1.35,h+1.42,'plain','#4c5a52');}
  for(let i=0;i+1<T.KERB.length;i++){const a=T.KERB[i],b=T.KERB[i+1],n=12,at=(t:number):P2=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];K.beam(Array.from({length:n+1},(_,k)=>{const q=at(k/n);return [...q,H(q)] as P3;}),-.12,.12,-.1,.09,'#aaa59b');}
  T.CAFES.forEach((p,i)=>{
    const h=H(p),F=frame(p,[Math.cos(i),Math.sin(i)]);K.tube([...p,h],[...p,h+.72],.04,'#e6e6e2');K.bx(F,-.36,.36,-.36,.36,h+.72,h+.755,'plain','#f0f0ec');
    for(let k=0;k<4;k++){const a=i+k*Math.PI/2,c=Math.cos(a),s=Math.sin(a),q:P2=[p[0]+c*.78,p[1]+s*.78],D=frame(q,[c,s]);K.bx(D,-.21,.21,-.21,.21,h+.42,h+.46,'plain','#eeeeea');K.beam([D(.2,-.21,h+.44),D(.2,.21,h+.44)],-.02,.02,0,.4,'#eeeeea');for(const u of [-.17,.17])for(const v of [-.17,.17])K.tube(D(u,v,h),D(u,v,h+.43),.015,'#dcdcd8');}
  });
  // four parasols side by side in front of Bryggerigården
  {const {at,d,r}=T.TENT,F=frame(at,d);for(const u of [-1,1])for(const v of [-1,1]){
    const m=F(u*r/2,v*r/2,0),h=H([m[0],m[1]]),w=r/2-.04,q=([[-w,-w],[w,-w],[w,w],[-w,w]] as P2[]).map(([a,b])=>F(u*r/2+a,v*r/2+b,h+2.45)),top=F(u*r/2,v*r/2,h+3.05);
    K.tube(F(u*r/2,v*r/2,h),top,.04,'#3b3f40');q.forEach((a,i)=>{const b=q[(i+1)%4];K.tri('plain',a,b,top,new THREE.Color('#2f5f94'));K.quad('plain',[a[0],a[1],a[2]-.22],[b[0],b[1],b[2]-.22],b,a,'#29547f');});
    const c=F(u*r/2,v*r/2,0),D=frame([c[0],c[1]],d);K.bx(D,-.4,.4,-.4,.4,h+.72,h+.76,'plain','#6e5a43');for(const s of [-1,1])K.bx(D,s*.9-.2,s*.9+.2,-.6,.6,h+.42,h+.47,'wood','#8b6844');
  }}
  playground(K,H);
}
/** Rubber tiles that look like the paving, a climbing frame with a slide, and swings. */
function playground(K:Kit,H:Height) {
  const p=T.PLAYGROUND,e=(a:P2,b:P2,t:number):P2=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];pave(K,p,null,(x,n)=>H([x,n])+.03,'#8b7d76','cobbles',2);
  const c:P2=e(p[0],p[2],.5),F=frame(c,delta(p[0],p[1])),h=H(c),red='#c23b33',steel='#c3c8cb';
  // tower with a roof, a slide and a net of ropes
  for(const u of [-3.6,-2.2])for(const v of [-.7,.7])K.tube(F(u,v,h),F(u,v,h+3.1),.05,red);
  K.bx(F,-3.6,-2.2,-.7,.7,h+1.45,h+1.53,'wood','#a67f52');for(const v of [-.7,.7])K.bx(F,-3.6,-2.2,v-.02,v+.02,h+1.55,h+2.2,'plain',red);
  K.tri('plain',F(-3.8,-.9,h+2.9),F(-2,-.9,h+2.9),F(-2.9,0,h+3.7),new THREE.Color(red));K.tri('plain',F(-2,.9,h+2.9),F(-3.8,.9,h+2.9),F(-2.9,0,h+3.7),new THREE.Color(red));
  K.tri('plain',F(-2,-.9,h+2.9),F(-2,.9,h+2.9),F(-2.9,0,h+3.7),new THREE.Color(red));K.tri('plain',F(-3.8,.9,h+2.9),F(-3.8,-.9,h+2.9),F(-2.9,0,h+3.7),new THREE.Color(red));
  K.beam([F(-3.6,0,h+1.5),F(-4.1,0,h+1.42),F(-5.9,0,h+.4),F(-6.4,0,h+.32)],-.28,.28,0,.04,steel);for(const v of [-.28,.28])K.beam([F(-3.6,v,h+1.5),F(-4.1,v,h+1.42),F(-5.9,v,h+.4),F(-6.4,v,h+.32)],-.02,.02,0,.2,steel);
  for(let i=0;i<=5;i++){K.tube(F(-2.2,-.7+i*.28,h+1.5),F(-.6,-.7+i*.28,h),.012,'#2d3f63');K.tube(F(-2.2+i*.32,-.7,h+1.5-i*.3),F(-2.2+i*.32,.7,h+1.5-i*.3),.012,'#2d3f63');}
  // swings
  for(const u of [1.6,5.2]){K.tube(F(u,-1,h),F(u,0,h+2.4),.045,red);K.tube(F(u,1,h),F(u,0,h+2.4),.045,red);}K.tube(F(1.6,0,h+2.4),F(5.2,0,h+2.4),.045,red);
  for(const u of [2.5,4.2]){for(const s of [-.22,.22])K.tube(F(u+s,0,h+2.4),F(u+s,0,h+.5),.01,steel);K.bx(F,u-.24,u+.24,-.09,.09,h+.46,h+.5,'plain','#26282a');}
  // two springers
  for(const [u,v,c2] of [[1.5,-3.6,'#3d74b0'],[-1.6,3.7,'#d9a63a']] as [number,number,string][]){K.tube(F(u,v,h),F(u,v,h+.4),.09,'#33373a');K.bx(F,u-.4,u+.4,v-.1,v+.1,h+.4,h+.72,'plain',c2);K.tube(F(u+.25,v-.25,h+.85),F(u+.25,v+.25,h+.85),.02,'#333');K.tube(F(u+.25,v,h+.7),F(u+.25,v,h+.86),.02,'#333');}
}

const COPPER='#7fa08a',IRON='#33463c';
/** The pavilion, after the picture Hønefoss by has made: iron posts, curved braces and a green copper roof that sweeps up to a spire. The sketch gives its place and size; the rest may well turn out differently. */
function pavilion(K:Kit,lamps:P3[],bulbs:P3[]) {
  const V=T.PAVILION,at=V.at,z=T.TOP,floor=z+V.step,eave=floor+V.eave,N=24,c=(r:number,i:number,h:number):P3=>[...T.corner(r,i),h],open=(i:number)=>i===3||i===4;
  K.block(Array.from({length:8},(_,i)=>T.corner(V.floor+.02,i)),z-.3,floor-.02,'plain','#a9a498','plain','#bdb8ac');K.block(Array.from({length:8},(_,i)=>T.corner(V.floor-.22,i)),floor-.04,floor,'wood','#a88a64','wood','#a88a64');
  // a step to the open sides
  for(const i of [3,4]){const a=T.corner(V.floor,i),b=T.corner(V.floor,i+1),F=frame(b,delta(b,a)),L=Math.hypot(...delta(a,b));K.bx(F,.25,L-.25,-.0,.38,z-.1,z+V.step/2,'plain','#b4afa3');}
  for(let i=0;i<8;i++){
    const p=(r:number,h:number)=>c(r,i,h),R=V.posts;
    K.tube(p(R,floor),p(R,floor+.5),.1,IRON,.085);K.tube(p(R,floor+.5),p(R,floor+.56),.12,IRON);K.tube(p(R,floor+.56),p(R,eave-.12),.055,IRON,.05);K.tube(p(R,eave-.42),p(R,eave-.3),.07,IRON,.11);
    const a=T.corner(R,i),b=T.corner(R,i+1),L=Math.hypot(...delta(a,b)),F=frame(a,delta(a,b));
    K.bx(F,0,L,-.06,.06,eave-.14,eave+.04,'plain',IRON);
    // whiplash braces: two curves from each post up to the beam, and a ring where they part
    for(const s of [0,1]){const U=(u:number)=>s?L-u:u;const q=Array.from({length:9},(_,k)=>{const f=k/8*Math.PI/2;return F(U(.05+.95*(1-Math.cos(f))),0,eave-1.05+.9*Math.sin(f));});for(let k=0;k<8;k++)K.tube(q[k],q[k+1],.022,IRON);
      const w=Array.from({length:11},(_,k)=>{const f=k/10*5.2,r=.2*(1-k/13);return F(U(.3+r*Math.cos(f)),0,eave-.36+r*Math.sin(f));});for(let k=0;k<10;k++)K.tube(w[k],w[k+1],.013,IRON);}
    if(!open(i)){
      K.tube(F(.06,0,floor+.98),F(L-.06,0,floor+.98),.032,IRON);K.tube(F(.06,0,floor+.14),F(L-.06,0,floor+.14),.022,IRON);K.tube(F(.06,0,floor+.8),F(L-.06,0,floor+.8),.016,IRON);
      const n=5;for(let k=0;k<n;k++){const u0=.1+(L-.2)*k/n,w=(L-.2)/n,q=Array.from({length:9},(_,j)=>F(u0+w*(.5+.42*Math.sin(j/8*2*Math.PI)),0,floor+.14+.66*j/8)),r=Array.from({length:9},(_,j)=>F(u0+w*(.5-.42*Math.sin(j/8*2*Math.PI)),0,floor+.14+.66*j/8));for(let j=0;j<8;j++){K.tube(q[j],q[j+1],.012,IRON);K.tube(r[j],r[j+1],.012,IRON);}}
    }
    // lights along the beam
    for(let k=0;k<6;k++)bulbs.push(F(L*(k+.5)/6,.0,eave-.2));

  }
  // roof: a hollow curve in every slope, sixteen ribs, and a small lantern under the spire
  const rim=(r:number,k:number,h:number):P3=>{const f=k%8/8*8,i=Math.floor(f),t=f-i,a=T.corner(r,i),b=T.corner(r,i+1);return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,h];};
  const curve=(j:number)=>{const t=j/N;return {r:V.R*(1-t)+.34*t,h:eave+.02+(V.top-V.eave)*Math.pow(t,1.75)+.35*t};};
  for(let j=0;j<N;j++){const a=curve(j),b=curve(j+1);for(let i=0;i<8;i++){K.quad('plain',rim(a.r,i,a.h),rim(a.r,(i+1)%8,a.h),rim(b.r,(i+1)%8,b.h),rim(b.r,i,b.h),j%6===5?'#76967f':COPPER);
    for(const o of [0,.5])K.tube(rim(a.r,i+o,a.h+.01),rim(b.r,i+o,b.h+.01),o?.018:.035,'#6b8a75');}}
  for(let i=0;i<8;i++){const a=rim(V.R,i,eave+.02),b=rim(V.R,(i+1)%8,eave+.02);K.quad('plain',[a[0],a[1],a[2]-.16],[b[0],b[1],b[2]-.16],b,a,'#5f7d69');const o=rim(V.posts,i,eave),q=rim(V.posts,(i+1)%8,eave);K.quad('wood',b,a,o,q,'#d8cdb4');K.quad('wood',o,[...at,eave+.5],[...at,eave+.5],q,'#d8cdb4');}
  const h=curve(N).h,up=(y:number):P3=>[...at,h+y];
  K.tube(up(-.02),up(.42),.3,'#d8cdb4');for(let i=0;i<8;i++)K.tube(rim(.33,i,h-.02),rim(.33,i,h+.44),.03,IRON);K.tube(up(.42),up(.5),.5,COPPER,.44);
  for(const [a,b,r,q] of [[.5,.72,.44,.27],[.72,.95,.27,.12],[.95,1.3,.12,.045],[1.3,2.05,.045,.012]])K.tube(up(a),up(b),r,COPPER,q);K.tube(up(1.42),up(1.56),.05,'#c8a24c',.1);K.tube(up(1.56),up(1.7),.1,'#c8a24c',.04);
  // lamps under the roof, which light the stage
  for(let i=0;i<8;i+=2){const q=T.corner(1.5,i+1);K.tube([...q,eave+.2],[...q,eave-.28],.015,IRON);K.tube([...q,eave-.5],[...q,eave-.28],.09,'#f3e6c0',.05);lamps.push([...q,eave-.4]);}
}
/** A trio on the stage: figures standing still, with a guitar, a double bass and a singer. */
function band(K:Kit) {
  const [e,n]=T.PAVILION.at,y=T.TOP+T.PAVILION.step,face=-Math.PI/2,looks:Look[]=[
    {shirt:'#e9e4da',shorts:'#2b3040',socks:'#2b3040',skin:'#ecc3a5',hair:'#6b4a2e',hands:'#ecc3a5',track:true},
    {shirt:'#b4473f',shorts:'#23262c',socks:'#23262c',skin:'#e2b08c',hair:'#2a211c',hands:'#e2b08c',track:true},
    {shirt:'#3b5f7d',shorts:'#5a4c3e',socks:'#5a4c3e',skin:'#b98058',hair:'#2a211c',hands:'#b98058',track:true}],crowd=new Bodies(new THREE.MeshLambertMaterial({vertexColors:true}),3);
  const spots:P2[]=[[e-1.5,n+.7],[e-.4,n+1.9],[e-.3,n-1.5]];
  spots.forEach(([x,m],i)=>{crowd.dress(i,looks[i]);const o=stand();if(i===0){o.arm=[.9,.35];o.elbow=[1.9,.5];}else{o.arm=[.7,.5];o.elbow=[1.5,1.3];}crowd.place(i,x,y,-m,face,o);});
  crowd.touch();K.group.add(crowd.group);
  // microphone, guitar and bass
  K.tube([e-1.95,n+.7,y],[e-1.95,n+.7,y+1.45],.012,'#222');K.tube([e-1.95,n+.7,y+1.45],[e-1.88,n+.7,y+1.52],.03,'#222');K.tube([e-1.95,n+.7,y],[e-1.95,n+.7,y+.03],.16,'#222');
  {const g=(u:number,h:number):P3=>[e-.64,n+1.9+u,y+h];K.tube(g(-.12,.98),g(.02,1.03),.17,'#b9793f',.13);K.tube(g(.02,1.03),g(.62,1.3),.024,'#3a2618');}
  {const g=(h:number,r=0):P3=>[e-.72-r,n-1.5+.22,y+h];K.tube(g(.12),g(.5),.27,'#a8743f',.2);K.tube(g(.5),g(.95),.18,'#a8743f',.17);K.tube(g(.95),g(1.85),.03,'#2c1c12');}
}
/** What the gift and the plan for furniture add: the pavilion, Byterrassen under its lights, and tables along the steps and the playground. */
function gift(K:Kit,H:Height,lamps:P3[],bulbs:P3[]) {
  pavilion(K,lamps,bulbs);band(K);const leaf=new Foliage();
  for(const {at,d} of T.TABLES){const h=H(at),F=frame(at,d);table(K,F,h);for(const s of [-1,1]){const p=F(0,s*.88,0);bench(K,frame([p[0],p[1]],[-d[0]*s,-d[1]*s]),h,1.8,'#a9794d','#2b2f2e');}}
  for(const {at,d} of T.LOUNGE){const h=H(at),F=frame(at,d);table(K,F,h);const p=F(0,.88,0);bench(K,frame([p[0],p[1]],[-d[0],-d[1]]),h,1.8,'#a9794d','#2b2f2e');}
  T.NEW_PLANTERS.forEach(({at,d},i)=>planter(K,leaf,at,d,H(at),.62,.68,'#96683f',true,i));
  const m=new THREE.Mesh(leaf.geometry(),leafMaterial());m.castShadow=m.receiveShadow=true;K.group.add(m);
  const tops=T.MASTS.map(p=>{lamp(K,p,H(p),lamps);return [...p,H(p)+4.05] as P3;});
  tops.forEach((a,i)=>{const b=tops[(i+1)%4],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.round(L/.6),at=(k:number):P3=>{const t=k/n;return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t-3.4*t*(1-t)*.8];};for(let k=0;k<n;k++){K.tube(at(k),at(k+1),.012,'#2a2c2b');if(k){const q=at(k);K.tube([q[0],q[1],q[2]-.12],q,.045,'#f3e6c0',.02);bulbs.push([q[0],q[1],q[2]-.08]);}}});
}
/** The stair tower of Bryggerigården, from 1933: a tall brick shaft with a slab on top. */
function tower(K:Kit) {
  const a:P2=[-84.9,-259.4],b:P2=[-83.1,-264],d=delta(a,b),L=Math.hypot(...d),h0=77.8,h1=98.6,F=frame(b,delta(b,a)),D=3.6,p:P2[]=[[0,-.35],[L,-.35],[L,D],[0,D]];
  p.forEach((q,i)=>{const r=p[(i+1)%4],o=F(q[0],q[1],0),e=F(r[0],r[1],0),w=Math.hypot(...delta([o[0],o[1]],[e[0],e[1]]));K.wall([o[0],o[1]],delta([o[0],o[1]],[e[0],e[1]]),[[0,h0],[w,h0],[w,h1],[0,h1]],g=>{g.brick('#a76551');if(i===0||i===3)g.win(w/2-.35,2.2,.7,h1-h0-3,{frame:'#4e4c49',fw:.06,cols:1,rows:12,glass:'#526875',lit:1});},24);});
  K.bx(F,.2,L-.2,-.1,D-.25,h1,h1+1.5,'glass','#8fa9b0');K.bx(F,-.45,L+.45,-.85,D+.45,h1+1.5,h1+1.75,'plain','#4b5150');
}

/** The square and the houses round it, into K, and what is coming in 2027 into N. Returns where lamps shine: today, and in the new kit with its small bulbs. */
export function buildTorv(K:Kit,N:Kit,G:Ground,time:{value:number}) {
  const ground=(x:number,n:number)=>G.h(x,-n),H:Height=p=>T.paved(ground,...p),lamps:P3[]=[],newLamps:P3[]=[],bulbs:P3[]=[];
  pave(K,square,T.TERRACE,(x,n)=>ground(x,n)+T.LIFT,'#aaa8a1');pave(K,T.TERRACE,null,(x,n)=>Math.max(T.TOP,ground(x,n)+T.LIFT),'#b1ada4');steps(K);
  elevations(K,yellow,79.9,86.55,'yellow');pitched(K,yellow,[-108.3,-300.2],[-115.7,-286.4],86.55,3.1,'#d19a3e');
  elevations(K,red,79.8,86.8,'red');pitched(K,red,[-108.2,-300.2],[-139.1,-316.9],86.8,3.5,'#a44c3e');
  elevations(K,grey,79.25,91.3,'grey');pitched(K,grey,[-68.6,-297.2],[-89.6,-307.9],91.3,4.6,'#8d989d',true);
  elevations(K,bank,81.65,94.7,'bank');K.flat('plain',bank,94.7,'#777871');
  elevations(K,brick,79.1,95.85,'brick');K.flat('plain',brick,95.85,'#6f716e');
  elevations(K,cream,78.15,90.8,'cream');pitched(K,cream,[-94.5,-231.3],[-76.5,-231.5],90.8,4.8,'#e4dfcf');
  elevations(K,northWest,80.4,92.2,'cream');pitched(K,northWest,[-128.8,-233],[-113.5,-221.7],92.2,2.5,'#e4dfcf');
  tower(K);fountain(K,H(T.FOUNTAIN.at),time);furniture(K,H,lamps);gift(N,H,newLamps,bulbs);return { lamps, newLamps, bulbs };
}
