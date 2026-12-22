import * as THREE from 'three';
import { frame, Kit, type P2, type P3 } from './kit';
import type { Ground } from './terrain';
import { Foliage, leafMaterial } from './plants';
import { carGeometry } from './nature';
import { surface } from './developments';

// Norconsult landscape plan O-100, Kongens gate 13. Its printed E569800 /
// N6670450 grid intersection and 50 m grid spacing register the plan to the
// same ETRS89 UTM32 origin as the rest of the town (569786, 6670830).
const plan = (x: number, y: number): P2 => [14 + (x - 131) * 50 / 338, -380 + (389 - y) * 50 / 337];
const boundary: P2[] = [[151,312],[165,296],[407,227],[447,228],[457,254],[551,588],[551,613],
  [538,632],[514,646],[480,655],[269,713],[254,708],[248,693]].map(([x,y])=>plan(x,y));

export function k13Clear(x: number, z: number) {
  const n = -z;
  let inside = false;
  for (let i=0,j=boundary.length-1;i<boundary.length;j=i++) {
    const a=boundary[i],b=boundary[j];
    if ((a[1]>n)!==(b[1]>n) && x<(b[0]-a[0])*(n-a[1])/(b[1]-a[1])+a[0]) inside=!inside;
  }
  return inside;
}

const ellipse=(x:number,y:number,rx:number,ry:number,rotation=0,steps=56):P2[]=>Array.from({length:steps},(_,i)=>{
  const a=i*Math.PI*2/steps,u=Math.cos(a)*rx,v=Math.sin(a)*ry;
  return plan(x+u*Math.cos(rotation)-v*Math.sin(rotation),y+u*Math.sin(rotation)+v*Math.cos(rotation));
});
const direction=(a:P2,b:P2):P2=>[b[0]-a[0],b[1]-a[1]];

/** K13 park, including the new northern parking and kiss-and-ride layout. */
export function buildK13(K: Kit, G: Ground) {
  const P=(x:number,y:number,h=0):P3=>{const p=plan(x,y);return [p[0],p[1],G.h(p[0],-p[1])+h];};
  const paint=(pixels:P2[],color:string,lift=.22,material='plain')=>surface(K,G,pixels.map(p=>plan(...p)),color,material,lift);
  const lawn='#82975b', meadow='#92a16a', path='#c5c0b4', gravel='#aaa28d', paving='#b9b6ac';
  surface(K,G,boundary,lawn,'plain',.095);

  // North of the oval: asphalt parking court, kiss-and-ride loop and planted edge.
  paint([[181,310],[238,294],[451,251],[479,380],[319,426],[213,450],[183,404]],'#858783',.20);
  paint([[155,313],[170,298],[190,296],[196,318],[192,344],[179,356],[168,351],[158,333]],meadow,.27);
  paint([[242,279],[408,229],[445,230],[451,253],[275,303],[242,306]],'#718c55',.27);
  surface(K,G,ellipse(245,377,52,49,-.14),'#8e908a','plain',.25);
  // Raised kerbs on the circular turnaround and the parking edge.
  const kerb=(points:P2[],color='#a7a59b',height=.22)=>{
    const q=points.map(([x,n])=>[x,n,G.h(x,-n)+height] as P3);
    K.beam(q,-.10,.10,-.10,.06,color);
  };
  const loop=ellipse(245,377,52,49,-.14,40);
  kerb(loop.slice(1,30),'#b4b0a5',.27);
  kerb([[270,305],[450,252],[479,380],[323,422]].map(p=>plan(...p as P2)), '#b1aea4',.29);

  const parked:{p:P3;yaw:number;color:string}[]=[];
  const parking=(a:P2,b:P2,side:number,count:number)=>{
    const start=plan(...a),finish=plan(...b),d=direction(start,finish),F=frame(start,d),length=Math.hypot(...d),w=length/count;
    const at=(u:number,v:number,h=.32):P3=>{const p=F(u,v,0);return F(u,v,G.h(p[0],-p[1])+h);};
    for(let i=0;i<=count;i++) {
      const u=i*w;
      K.quad('plain',at(u-.045,0),at(u+.045,0),at(u+.045,side*5.0),at(u-.045,side*5.0),'#e4e3d9');
    }
    for(let i=0;i<count;i++) {
      const u=(i+.5)*w;
      if(i%3===1)continue;
      parked.push({p:at(u,side*2.5,.35),yaw:Math.atan2(d[1],d[0])+Math.PI/2,color:['#c7c9c7','#424d55','#767a7b','#a34237'][i%4]});
    }
  };
  parking([281,299],[452,252],-1,10);
  parking([330,406],[475,369],1,8);
  const cars=new THREE.InstancedMesh(carGeometry(),new THREE.MeshPhongMaterial({vertexColors:true}),parked.length);
  parked.forEach(({p,yaw,color},i)=>{cars.setMatrixAt(i,new THREE.Matrix4().makeRotationY(yaw).setPosition(p[0],p[2],-p[1]));cars.setColorAt(i,new THREE.Color(color));});
  cars.castShadow=true;K.group.add(cars);

  // Four connecting paths and the curved granite ring, with a stone-dust oval.
  paint([[200,449],[251,435],[311,442],[329,458],[308,485],[266,480],[211,472]],path,.24);
  paint([[459,389],[480,385],[464,420],[439,455],[425,443]],path,.24);
  paint([[228,642],[238,656],[323,584],[311,565],[296,575]],path,.24);
  paint([[438,553],[451,546],[543,603],[548,620],[530,627],[490,597]],path,.24);
  surface(K,G,ellipse(381,514,91,105,-.12),paving,'plain',.25);
  surface(K,G,ellipse(381,514,76,88,-.12),gravel,'plain',.34);
  // Dark paving strip traces the outside of the circular gathering space.
  const ring=ellipse(381,514,90,104,-.12,64);
  kerb([...ring,ring[0]],'#85877b',.36);
  paint([[200,469],[251,449],[270,466],[253,512],[249,554],[265,600],[242,632],[226,615]],'#718b4f',.28);
  paint([[471,398],[482,394],[518,529],[541,592],[521,592],[478,552],[469,489]],meadow,.22);

  // Slatted pergola by the western side of the oval. The open roof casts
  // striped shadows across the paved seating area.
  const a=plan(273,457),b=plan(294,561),d=direction(a,b),F=frame(a,d),L=Math.hypot(...d);
  const post=(u:number,v:number)=>{const p=F(u,v,0),y=G.h(p[0],-p[1])+.28;K.tube(F(u,v,y),F(u,v,y+2.65),.095,'#71543c');return y;};
  const y=post(0,0);post(L,0);post(0,4.5);post(L,4.5);
  for(const v of [0,4.5])K.bx(F,0,L,v-.12,v+.12,y+2.55,y+2.78,'wood','#89603e');
  for(let u=0;u<=L+.01;u+=.72)K.bx(F,u-.07,u+.07,-.25,4.75,y+2.76,y+2.92,'wood','#9a744c');
  // Picnic tables and backed benches, positioned around the oval.
  const furniture=(x:number,y:number,deg:number,table=false)=>{
    const p=P(x,y,.39),A=frame([p[0],p[1]],[Math.cos(deg),Math.sin(deg)]),wood='#a27b50',steel='#565b54';
    if(table) {
      K.bx(A,-.95,.95,-.48,.48,p[2]+.72,p[2]+.84,'wood',wood);
      for(const v of [-.90,.90])K.bx(A,-.95,.95,v-.20,v+.20,p[2]+.4,p[2]+.5,'wood',wood);
      for(const u of [-.72,.72])K.bx(A,u-.08,u+.08,-.95,.95,p[2],p[2]+.72,'plain',steel,null);
    } else {
      K.bx(A,-1.05,1.05,-.24,.24,p[2]+.42,p[2]+.54,'wood',wood);
      K.bx(A,-1.05,1.05,.19,.27,p[2]+.61,p[2]+.93,'wood',wood);
      for(const u of [-.8,.8])K.bx(A,u-.06,u+.06,-.18,.22,p[2],p[2]+.45,'plain',steel,null);
    }
  };
  for(const [x,y,deg] of [[369,449,0],[395,455,.25],[443,494,1.4],[442,524,1.65],[419,572,2.55],[344,567,-2.5],[302,509,1.55],[306,535,1.55]])furniture(x,y,deg);
  furniture(374,547,.2,true);furniture(354,481,.2,true);

  // Southern play space on a tan safety surface: climbing frame, stepping
  // stones, play logs and low timber fence, interpreted from the plan symbols.
  paint([[326,588],[343,576],[367,584],[398,582],[426,577],[444,592],[448,609],[426,625],[390,633],[353,629],[331,614]],'#d3be86',.39);
  const play=P(388,606,.43),C=frame([play[0],play[1]],[1,.22]),h=play[2];
  for(const u of [-1.5,1.5])for(const v of [-.9,.9])K.tube(C(u,v,h),C(u,v,h+2.45),.095,'#a37a4b');
  K.bx(C,-1.55,1.55,-.95,.95,h+1.12,h+1.27,'wood','#bd975d');
  K.quad('plain',C(-1.55,-1,h+2.7),C(1.55,-1,h+2.7),C(1.55,0,h+3.3),C(-1.55,0,h+3.3),'#937847');
  K.quad('plain',C(-1.55,0,h+3.3),C(1.55,0,h+3.3),C(1.55,1,h+2.7),C(-1.55,1,h+2.7),'#937847');
  K.quad('plain',C(1.55,-.65,h+1.23),C(3.6,-.65,h+.12),C(3.6,.2,h+.12),C(1.55,.2,h+1.23),'#b3b6b0');
  for(const [x,y] of [[345,600],[355,614],[366,608],[431,609],[423,618]]){const p=P(x,y,.4);K.tube(p,[p[0],p[1],p[2]+.35],.45,'#ad9773',.32);}
  // Small play mounds and rocks at the perimeter of the lawn.
  const rocks=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),new THREE.MeshLambertMaterial({color:'#9a9585'}),5);
  for(const [i,[x,y]] of [[284,653],[290,664],[311,650],[485,616],[498,625]].entries()) {const p=P(x,y,.44);rocks.setMatrixAt(i,new THREE.Matrix4().compose(new THREE.Vector3(p[0],p[2],-p[1]),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),i),new THREE.Vector3(.7,.45,.55)));}rocks.castShadow=true;K.group.add(rocks);

  // Existing street trees, new planting and low hedges from the landscape plan.
  const foliage=new Foliage();
  for(const [x,y,h,r] of [[178,308,6.1,2.3],[241,428,6,2.2],[315,430,6.1,2.1],[444,397,5.6,2.2],
    [464,457,6.6,2.4],[469,490,6.8,2.5],[470,534,6.5,2.4],[451,552,5.2,2.0],
    [282,638,6.3,2.3],[370,672,5.2,2.0],[410,661,5.9,2.2],[448,646,6.5,2.3]]) {
    const p=P(x,y,.14);foliage.tree(p[0],p[2],-p[1],h,r,850,{leaf:'#64854c',clusters:19,card:.40});
  }
  const hedge=(pixels:P2[])=>foliage.hedge(pixels.map(([x,y])=>{const p=P(x,y,.18);return [p[0],p[2],-p[1]];}),1.1,.75,'#5f7c43');
  hedge([[280,636],[318,648],[363,650],[414,638]]);hedge([[465,437],[470,469],[478,503],[484,542]]);
  hedge([[283,438],[316,425],[357,417],[401,405]]);
  for(const [x,y] of [[260,480],[255,503],[257,541],[270,573],[484,570],[493,588],[303,677],[320,675],[474,639]]){const p=P(x,y,.18);foliage.bush(p[0],p[2],-p[1],.8,.8,'#768f51');}
  const trees=new THREE.Mesh(foliage.geometry(),leafMaterial());trees.castShadow=true;K.group.add(trees);

  // Bike parking near Stangs gate, opposite the existing public green space.
  const P0=plan(292,691),P1=plan(337,679),bike=frame(P0,direction(P0,P1));
  const by=G.h(P0[0],-P0[1])+.22;
  K.bx(bike,0,6.7,0,1.8,by-.04,by+.04,'plain','#b9b7ae');
  for(let u=.4;u<6.7;u+=.85) {
    K.tube(bike(u,.25,by),bike(u,.25,by+.82),.035,'#555a5a');
    K.tube(bike(u,.25,by+.82),bike(u,1.55,by+.82),.035,'#555a5a');
    K.tube(bike(u,1.55,by+.82),bike(u,1.55,by),.035,'#555a5a');
  }
  for(const [x,y] of [[206,439],[327,436],[475,392],[541,611],[286,650],[451,638]]) {
    const p=P(x,y,.22);K.tube(p,[p[0],p[1],p[2]+3.4],.055,'#535c59');K.tube([p[0],p[1],p[2]+3.35],[p[0]+.42,p[1],p[2]+3.45],.065,'#535c59');
    K.tube([p[0]+.42,p[1],p[2]+3.39],[p[0]+.42,p[1],p[2]+3.46],.12,'#e0e0c7');
  }
}
