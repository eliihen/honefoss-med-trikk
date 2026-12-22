import * as THREE from 'three';
import { frame, Kit, type P2, type P3 } from './kit';
import { surface } from './developments';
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

function fountain(K:Kit,G:Ground,time:{value:number}) {
  const center:P2=[-105.4,-283.7],h=G.h(center[0],-center[1])+.20;
  const ring=(r:number):P2[]=>Array.from({length:12},(_,i)=>[center[0]+Math.cos(i*Math.PI/6)*r,center[1]+Math.sin(i*Math.PI/6)*r]);
  const outer=ring(3.7),edge=ring(3.24),inner=ring(2.86);
  K.block(outer,h-.25,h+.16,'plain','#9f9b94','plain','#aaa59a');
  K.flat('glass',inner,h+.29,'#627c7c');
  for(let i=0;i<12;i++){
    const j=(i+1)%12;
    K.quad('plain',[...edge[i],h+.16],[...edge[j],h+.16],[...edge[j],h+.63],[...edge[i],h+.63],'#9b6e60');
    K.quad('plain',[...inner[j],h+.16],[...inner[i],h+.16],[...inner[i],h+.63],[...inner[j],h+.63],'#956d60');
    K.quad('plain',[...edge[i],h+.63],[...edge[j],h+.63],[...inner[j],h+.63],[...inner[i],h+.63],'#ba8e7d');
  }
  const pos:number[]=[],jet:number[]=[],motion:number[]=[];
  for(let i=0;i<15;i++){
    const a=i*2.39996,r=i===0?0:i<6?.65:1.32, x=center[0]+Math.cos(a)*r,n=center[1]+Math.sin(a)*r;
    const height=i===0?2.8:i<6?2.15:1.42+.36*Math.sin(i*2.2);
    for(let j=0;j<180;j++){
      const t=j*2.39996,spread=.15+.43*(j%17)/17;
      pos.push(x,h+.32,-n);jet.push(Math.cos(t)*spread,height*(.85+.15*Math.sin(j*8.7)),Math.sin(t)*spread);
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

function furniture(K:Kit,G:Ground) {
  const foliage=new Foliage();
  const at=(x:number,n:number):P3=>[x,n,G.h(x,-n)+.17];
  const trees:P2[]=[[-121,-258],[-115,-270],[-110,-294],[-84,-289],[-87,-278],[-91,-266],[-99,-241],[-116,-240],[-101,-303]];
  for(let i=0;i<trees.length;i++){
    const [x,n]=trees[i],q=at(x,n),dark=i===0||i===8;
    foliage.tree(x,q[2],-n,dark?8.7:7.1,dark?3.1:2.35,720,{leaf:dark?'#523f46':'#526b36',low:.32,card:.40});
    const F=frame([x,n],[1,0]);K.bx(F,-.85,.85,-.85,.85,q[2]-.04,q[2]+.04,'plain','#77736a');
  }
  const mesh=new THREE.Mesh(foliage.geometry(),leafMaterial());mesh.castShadow=mesh.receiveShadow=true;K.group.add(mesh);
  for(const [x,n] of [[-120,-251],[-111,-275],[-91,-283],[-87,-300],[-101,-250],[-124,-240]]){
    if(!torvClear(x,-n))continue;
    const [,,h]=at(x,n),P=(y:number):P3=>[x,n,h+y],c='#374242';
    K.tube(P(0),P(3.65),.065,c,.044);K.tube(P(0),P(.38),.135,c,.10);
    K.tube(P(3.65),P(4.12),.18,'#b7bfae',.27);K.tube(P(4.12),P(4.36),.30,c,.08);K.tube(P(4.36),P(4.51),.065,c,.012);
  }
  for(const [x,n] of [[-114,-273],[-98,-290],[-105,-299],[-94,-254],[-118,-249]]){
    const h=at(x,n)[2],F=frame([x,n],[.87,-.49]);
    K.bx(F,-1.45,1.45,-.24,.24,h+.43,h+.53,'wood','#72604d');
    for(const u of [-1.12,1.12])K.bx(F,u-.06,u+.06,-.20,.20,h,h+.46,'plain','#424544');
  }
  for(const [x,n] of [[-113,-290],[-119,-282],[-94,-303],[-88,-294]]){
    const h=at(x,n)[2],F=frame([x,n],[1,0]);
    K.tube([x,n,h],[x,n,h+2.68],.035,'#49443f');
    for(let j=0;j<8;j++){
      const a=j*Math.PI/4,b=(j+1)*Math.PI/4;
      K.tri('plain',[x,n,h+2.78],[x+1.65*Math.cos(a),n+1.65*Math.sin(a),h+2.23],[x+1.65*Math.cos(b),n+1.65*Math.sin(b),h+2.23],new THREE.Color('#d4c7af'));
    }
    K.bx(F,-.55,.55,-.30,.30,h+.73,h+.81,'plain','#766b5d');
    K.tube([x,n,h],[x,n,h+.73],.06,'#3f4140');
    for(const s of [-1,1]){
      K.bx(F,s*.85-.23,s*.85+.23,-.23,.23,h+.43,h+.49,'plain','#565452');
      for(const u of [-.17,.17])K.tube(F(s*.85+u,-.17,h),F(s*.85+u,-.17,h+.43),.025,'#444');
    }
  }
}

export function buildTorv(K:Kit,G:Ground,time:{value:number}) {
  surface(K,G,square,'#aaa8a1','cobbles',.20);
  elevations(K,yellow,79.9,86.55,'yellow');pitched(K,yellow,[-108.3,-300.2],[-115.7,-286.4],86.55,3.1,'#d19a3e');
  elevations(K,red,79.8,86.8,'red');pitched(K,red,[-108.2,-300.2],[-139.1,-316.9],86.8,3.5,'#a44c3e');
  elevations(K,grey,79.25,91.3,'grey');pitched(K,grey,[-68.6,-297.2],[-89.6,-307.9],91.3,4.6,'#8d989d',true);
  elevations(K,bank,81.65,94.7,'bank');K.flat('plain',bank,94.7,'#777871');
  elevations(K,brick,79.1,95.85,'brick');K.flat('plain',brick,95.85,'#6f716e');
  elevations(K,cream,78.15,90.8,'cream');pitched(K,cream,[-94.5,-231.3],[-76.5,-231.5],90.8,4.8,'#e4dfcf');
  elevations(K,northWest,80.4,92.2,'cream');pitched(K,northWest,[-128.8,-233],[-113.5,-221.7],92.2,2.5,'#e4dfcf');
  fountain(K,G,time);furniture(K,G);
}
