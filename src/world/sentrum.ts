import * as THREE from 'three';
import { frame, Kit, type P2, type P3 } from './kit';
import type { Ground } from './terrain';
import { Foliage, leafMaterial } from './plants';
import { buildModernSchool, modernSchoolClear } from './school';

// Kvernberggata runs south from the tram stop towards Ringerike videregående skole.
const terminal = frame([4.1, -366], [20.8, -76.4]);
const point = (p: P3): P2 => [p[0], p[1]];
const angle = Math.atan2(-76.4, 20.8);
export const sentrumClear = (x: number, z: number) => {
  const dx = x - 4.1, dn = -z + 366;
  const u = Math.cos(angle) * dx + Math.sin(angle) * dn;
  const v = -Math.sin(angle) * dx + Math.cos(angle) * dn;
  return modernSchoolClear(x,z) || (u > 11 && u < 79 && Math.abs(v) < 15);
};

export const SENTRUM_BUILDINGS = [692309224, 692309255, 663098033, 692309225, 1267509404];

function school(K: Kit) {
  const F = frame([43.4, -444.1], [-66.1, -18.3]);
  const base = 76, eave = 87.9, ridge = 91.7, L = Math.hypot(66.1, 18.3);
  const outline: P2[] = [[-9.8,-469.6],[32.5,-457.9],[36.8,-472.4],[39.8,-487.6],[44.6,-500],[40.7,-499.6],[1.5,-510.7],[3.7,-518.4],[.1,-520],[1.2,-523.4],[5.3,-524.2],[44.5,-513.1],[42.6,-506.4],[51,-504.9],[56,-506.8],[61.5,-501.9],[53.4,-472.9],[48.2,-474.4],[42.7,-455.1],[46.2,-454.1],[43.4,-444.1],[-22.7,-462.4],[-19.5,-473.8],[-9.4,-471.2]];
  const brick = '#915b4c', trim = '#cbbfb0', roof = '#5e5750';
  K.block(outline, base, eave, 'brick', brick, 'plain', roof);
  const a = F(0,-.08,0), b = F(L,-.08,0);
  K.wall(point(a),[b[0]-a[0],b[1]-a[1]],[[0,base],[L,base],[L,eave],[0,eave]],(g,h0)=>{
    g.brick(brick); g.rect(0,0,L,1.15,'#a8a197'); g.rect(0,eave-h0-.36,L,.36,'#a99c8c');
    // The ornate historical school frontage at the eastern end.
    for(const y of [80.1,84.3]) {
      g.rect(.2,y-h0-.32,15,.18,trim);
      for(const x of [2,6.4,10.8]) g.win(x,y-h0,2,2.3,{frame:trim,fw:.15,cols:2,rows:3,glass:'#455457',arch:.15,sill:true});
    }
    g.rect(0,0,.42,eave-h0,trim); g.rect(15.25,0,.36,eave-h0,trim);
    for(let x=.7;x<15;x+=.72)g.rect(x,eave-h0-.75,.34,.46,trim);
    // Tall central staircase window and double entrance doors.
    g.rect(15.7,1,5.4,eave-h0-1,'#302b28');
    g.win(16.1,3.6,4.6,eave-h0-4.0,{frame:'#c5b6a4',fw:.15,cols:5,rows:5,glass:'#4e5550',bar:'#51463c'});
    g.win(16.4,1.15,4,2.75,{frame:'#635b50',cols:3,rows:2,glass:'#29383a',lit:1});
    for(const x of [22.2,33.6,42,52.5,61.3]) g.win(x,8.8,2.85,1.75,{frame:'#c8c0b3',fw:.12,cols:2,rows:1,glass:'#555955'});
    for(const x of [22.8,42.2,51.8,61.4])g.win(x,1.9,2.1,2.2,{frame:'#b8b0a2',cols:2,rows:2});
    g.rect(26,4.05,1.1,1.2,'#d6d6cd'); g.poly([[26.1,5.05],[27,5.05],[26.55,4.15]],'#486d79');
    g.text('RINGERIKE',30.2,5.03,.47,'#e1dcd1',5.5); g.text('VIDEREGÅENDE SKOLE',30.2,4.45,.35,'#e1dcd1',5.5);
  },24);
  // The original long pitched roof and slightly taller hipped older wing.
  K.quad('slate',F(0,-.5,eave),F(L,-.5,eave),F(L-3.5,5.2,ridge),F(3.5,5.2,ridge),roof);
  K.quad('slate',F(L,10.9,eave),F(0,10.9,eave),F(3.5,5.2,ridge),F(L-3.5,5.2,ridge),roof);
  K.tri('slate',F(0,10.9,eave),F(0,-.5,eave),F(3.5,5.2,ridge),new THREE.Color(roof));
  K.tri('slate',F(L,-.5,eave),F(L,10.9,eave),F(L-3.5,5.2,ridge),new THREE.Color(roof));
  K.bx(F,4.2,10.8,4.2,9.9,ridge-.4,ridge+2.7,'slate','#555653',null);
  const top=ridge+2.7;
  K.tri('slate',F(3.8,3.8,top),F(11.2,3.8,top),F(7.5,7,top+2.6),new THREE.Color('#494b4a'));
  K.tri('slate',F(11.2,3.8,top),F(11.2,10.3,top),F(7.5,7,top+2.6),new THREE.Color('#494b4a'));
  K.tri('slate',F(11.2,10.3,top),F(3.8,10.3,top),F(7.5,7,top+2.6),new THREE.Color('#494b4a'));
  K.tri('slate',F(3.8,10.3,top),F(3.8,3.8,top),F(7.5,7,top+2.6),new THREE.Color('#494b4a'));
  K.bx(F,31.5,33,5.2,6.8,ridge-.4,ridge+1.9,'brick','#67514a','plain','#393b3a');
}

function neighbours(K: Kit) {
  // The former Kefas commercial block is replaced by K13 park.
  // Low brick service building and its blue car-wash fascia.
  const p: P2[]=[[-8.1,-425.2],[-6.1,-432.2],[6.8,-428.5],[-1.8,-398.2],[-20.4,-403.9],[-13.9,-426.8]];
  K.block(p,77.3,82.5,'brick','#846352','plain','#81817b');
  for(const [origin,direction] of [[[-1.8,-398.2],[-18.6,-5.7]],[[6.8,-428.5],[-8.6,30.3]]] as [P2,P2][]) {
    const F=frame(origin,direction),L=Math.hypot(...direction),c=F(0,-.12,0),d=F(L,-.12,0);
    K.wall(point(c),[d[0]-c[0],d[1]-c[1]],[[0,77.3],[L,77.3],[L,82.5],[0,82.5]],g=>{
      g.brick('#866651');g.rect(0,4.05,L,1.05,'#293f61');
      g.text('BØRSTELØS BILVASK',L/2,4.56,.58,'#eceeea',L-1);
      for(let x=.9;x<L-5.3;x+=8.5)g.win(x,.3,5,3.5,{frame:'#a7a39a',cols:2,rows:2,glass:'#3c4446'});
    },20);
  }
}

/** The bus plaza and the public-realm details are set back from the tram crossing. */
export function buildSentrum(K: Kit, G: Ground) {
  school(K); buildModernSchool(K,G); neighbours(K);
  const F=terminal, ground=(u:number,v:number)=>{const p=F(u,v,0);return G.h(p[0],-p[1]);};
  const P=(u:number,v:number,h=0):P3=>F(u,v,ground(u,v)+h);
  const pavement=(u0:number,u1:number,v0:number,v1:number,lift:number,color:string)=>{
    for(let u=u0;u<u1;u+=2)for(let v=v0;v<v1;v+=2){const a=Math.min(u+2,u1),b=Math.min(v+2,v1);K.quad('plain',P(u,v,lift),P(a,v,lift),P(a,b,lift),P(u,b,lift),color);}
  };
  pavement(12,78,-8.1,8.1,.08,'#8f8e89');
  for(const side of [-1,1]) {
    const lo=Math.min(side*8.1,side*14.2),hi=Math.max(side*8.1,side*14.2);
    pavement(12,77,lo,hi,.18,'#b6b2a9');
    pavement(7,12,lo,hi,.12,'#b6b2a9');
    for(let u=12;u<77;u+=2){const a=Math.min(u+2,77),v=side*8.1;K.quad('plain',P(u,v,.08),P(a,v,.08),P(a,v,.18),P(u,v,.18),'#98958e');}
    for(let u=20;u<73;u+=6)pavement(u,u+2.8,side*5.1-.065,side*5.1+.065,.10,'#dedbd3');
  }

  const foliage=new Foliage(), dark='#343d3b';
  const glass=new THREE.MeshLambertMaterial({color:'#b2c3c3',transparent:true,opacity:.35,depthWrite:false,side:THREE.DoubleSide});
  for(const side of [-1,1]) {
    for(const u of (side<0?[34,51,68]:[17,34,51,68])) {
      const p=P(u,side*13,.18); foliage.tree(p[0],p[2],-p[1],5.8,2.0,650,{leaf:'#788d51',clusters:17,card:.38});
      const h=p[2]; K.bx(F,u-1.15,u+1.15,side*13-1.05,side*13+1.05,h-.13,h-.02,'plain','#7b735e','plain','#817b58');
    }
    for(const [i,u] of [22,40,57].entries()) {
      const v=side*11.1, y=ground(u,v)+.18;
      const lo=v-1.1,hi=v+1.1;
      K.bx(F,u-3.3,u+3.3,lo,hi,y+2.48,y+2.67,'plain','#6f7977');
      for(const a of [u-3,u,u+3]) K.tube(F(a,v+side*.91,y),F(a,v+side*.91,y+2.5),.055,dark);
      const pane=new THREE.Mesh(new THREE.PlaneGeometry(6,2.03),glass);
      const p=F(u,v+side*.94,y+1.35);pane.position.set(p[0],p[2],-p[1]);pane.rotation.y=angle;K.group.add(pane);
      K.bx(F,u-2.3,u+.4,v+side*.45-.19,v+side*.45+.19,y+.42,y+.55,'wood','#9a7954');
      for(const a of [u-2.1,u+.15])K.tube(F(a,v+side*.45,y),F(a,v+side*.45,y+.44),.045,dark);
      const sv=side*9.7,sy=ground(u-4.0,sv)+.18;
      K.bx(F,u-4.15,u-3.9,sv-.16,sv+.16,sy,sy+3.0,'plain','#464a49');
      const a=F(u-4.3,sv-.21,0),b=F(u-3.75,sv-.21,0);
      K.wall(point(a),[b[0]-a[0],b[1]-a[1]],[[0,sy+1.0],[.55,sy+1.0],[.55,sy+2.94],[0,sy+2.94]],g=>{
        g.rect(0,0,.55,1.94,'#343b3b');g.rect(.035,.15,.48,1.03,'#e3dfcc');g.rect(.035,1.24,.48,.21,'#d8bb58');g.rect(.035,1.48,.48,.41,'#2f4870');g.text(String.fromCharCode(65+i+(side>0?3:0)),.275,1.72,.34,'#fff');
      },40);
    }
    // Double curved streetlamps like the ones in the reference.
    for(const u of [14,46,74]) {
      const v=side*11.9,p=P(u,v,.18),y=p[2];
      K.tube(F(u,v,y),F(u,v,y+4.45),.075,dark);
      for(const s of [-1,1]) {
        const path:P3[]=[F(u,v,y+4.14),F(u+s*.34,v,y+4.51),F(u+s*.76,v,y+4.66),F(u+s*1.08,v,y+4.47)];
        for(let i=1;i<path.length;i++)K.tube(path[i-1],path[i],.048,dark);
        K.tube(F(u+s*1.08,v,y+4.24),F(u+s*1.08,v,y+4.49),.19,dark,.08);
        K.tube(F(u+s*1.08,v,y+4.20),F(u+s*1.08,v,y+4.24),.13,'#e4dfc7');
      }
    }
    // Low concrete blocks at the entrance, beyond the transverse tram platform.
    const u=12.9,v=side*12, y=ground(u,v)+.18;
    K.bx(F,u-.52,u+.52,v-2.25,v+2.25,y,y+.77,'plain','#b1b1aa');
    for(const z of [-1.4,0,1.4]) K.bx(F,u-.55,u-.52,v+z-.13,v+z+.13,y+.32,y+.51,'plain','#737773',null);
  }
  // The small mapped structure at the entrance is represented by an open
  // covered pavilion, consistent with the plaza's glazed waiting shelters.
  const pv=-15.2,pu=14.9,py=ground(pu,pv)+.16;
  K.bx(F,pu-3.8,pu+3.8,pv-1.5,pv+1.5,py+2.6,py+2.78,'plain','#7d8584');
  for(const du of [-3.5,3.5])for(const dv of [-1.25,1.25])K.tube(F(pu+du,pv+dv,py),F(pu+du,pv+dv,py+2.6),.075,dark);
  const trees=new THREE.Mesh(foliage.geometry(),leafMaterial());trees.castShadow=true;K.group.add(trees);
  // A parked yellow city bus in its terminal bay; no conflict with tram tracks.
  const u=62,v=5.9,y=ground(u,v)+.1;
  K.bx(F,u-5.9,u+5.9,v-1.27,v+1.27,y+.42,y+3.15,'plain','#d5b74a','plain','#c6c6bb');
  K.bx(F,u-5.92,u+5.92,v-1.31,v+1.31,y+1.65,y+2.98,'glass','#354548',null);
  for(const x of [-4.1,-1.8,.5,2.8,4.9])K.bx(F,u+x-.045,u+x+.045,v-1.34,v+1.34,y+1.65,y+2.99,'plain','#c8c8bc',null);
  for(const x of [-3.7,3.8])for(const side of [-1,1])K.tube(F(u+x,v+side*1.12,y+.5),F(u+x,v+side*1.36,y+.5),.52,'#303030');
  K.bx(F,u-5.98,u-5.92,v-.85,v+.85,y+2.72,y+2.94,'plain','#262b2a',null);
}
