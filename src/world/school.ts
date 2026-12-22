import * as THREE from 'three';
import { frame, Kit, type P2, type P3, type Paint } from './kit';
import type { Ground } from './terrain';
import { Foliage, leafMaterial } from './plants';
import { surface } from './developments';

// OSM way 692309255. U runs west from the corner of Kongens gate and Stangs
// gate, V runs south towards the school's raised entrance courtyard.
const origin: P2 = [78.8, -435.4], bearing: P2 = [-25.5, -7.3];
const F = frame(origin, bearing), length = Math.hypot(...bearing);
const xy = (p: P3): P2 => [p[0], p[1]];
const points = (p: P2[]) => p.map(([u,v])=>xy(F(u,v,0)));
const rect = (u0:number,u1:number,v0:number,v1:number):P2[] => [[u0,v0],[u1,v0],[u1,v1],[u0,v1]];
export const modernSchoolClear = (x:number,z:number) => {
  const e=x-origin[0],n=-z-origin[1],a=bearing[0]/length,b=bearing[1]/length;
  const u=e*a+n*b,v=-e*b+n*a;
  return u>.05 && u<33.8 && v>35.2 && v<58;
};

function paintedWall(K:Kit,a:P2,b:P2,low:number,high:number,draw:(g:Paint,w:number)=>void,res=26) {
  const A=F(a[0],a[1],0),B=F(b[0],b[1],0),d:P2=[B[0]-A[0],B[1]-A[1]],w=Math.hypot(...d);
  K.wall(xy(A),d,[[0,low],[w,low],[w,high],[0,high]],g=>draw(g,w),res);
}

function logo(g:Paint,x:number,y:number) {
  const c='#e5e8e5';
  g.poly([[x-.33,y+.40],[x+.33,y+.40],[x+.28,y-.08],[x,y-.4],[x-.28,y-.08]],c);
  for(let i=0;i<3;i++)g.stroke([[x-.19+i*.025,y+.23-i*.19],[x+.19-i*.025,y+.23-i*.19]],.045,'#38474a');
  g.text('RINGERIKE',x+2.95,y+.11,.71,c,5.1);
  g.text('VIDEREGÅENDE SKOLE',x+2.95,y-.39,.32,c,5.1);
}

/** Dark vertical timber, with the deliberately irregular grouped school windows. */
function timber(g:Paint,w:number,side:number) {
  g.rect(0,0,w,8.8,'#29282a');
  for(let x=0,i=0;x<w;x+=.135,i++) {
    const c=['#292929','#303031','#252626','#2f2d2c','#262627'][i%5];
    g.rect(x,0,.113,8.8,c);g.rect(x+.11,0,.019,8.8,'#1b1e20');
  }
  // The two window bands have different groups and solid stretches.
  const upper: [number,number][]=[[.045,.11],[.145,.20],[.24,.355],[.40,.455],[.49,.555],[.59,.645],[.685,.74],[.77,.84],[.87,.96]];
  const lower: [number,number][]=[[.045,.115],[.145,.29],[.335,.39],[.435,.55],[.58,.65],[.69,.82],[.86,.92],[.94,.975]];
  for(const [level,groups] of [[1.75,lower],[5.65,upper]] as const) {
    for(const [i,[a,b]] of groups.entries()) {
      const width=(b-a)*w, x=a*w;
      // The distinctive light-grey framed window on the street elevation.
      if(side===3 && level>5 && i===1)g.rect(x-.42,level-.46,width+.84,2.68,'#bfc2bf');
      g.win(x,level,width,1.8,{frame:'#171c1f',fw:.10,cols:Math.max(1,Math.round(width/1.6)),rows:1,glass:['#657d89','#788b93','#4b616c','#6d818a'][i%4],bar:'#303b40',lit:.38});
    }
  }
  if(side===0 || side===2)logo(g,side===0?1.1:w-6.0,8.04);
  for(const x of [w*.32,w*.79])g.text('A',x,3.0,.40,'#dedfde');
  g.rect(0,0,w,.10,'#171b1d');g.rect(0,8.71,w,.09,'#22282b');
}

function curtainWall(K:Kit,outline:P2[],low:number,high:number,upper:boolean) {
  for(let i=0;i<outline.length;i++) {
    const a=outline[i],b=outline[(i+1)%outline.length];
    paintedWall(K,a,b,low,high,(g,w)=>{
      const h=high-low,bays=Math.max(1,Math.round(w/(upper?1.9:1.5))),step=w/bays;
      g.rect(0,0,w,h,upper?'#334b58':'#23363d');
      for(let j=0;j<bays;j++) {
        const x=j*step+.07,wide=step-.14;
        if(upper) {
          g.win(x,.26,wide,h-.48,{frame:'#3b4b54',fw:.035,cols:1,rows:2,glass:j%4===1?'#65818e':'#3c5865',bar:'#293c46',lit:.25});
          // Lighter openable panels sit within the lower horizontal window band.
          if(j%5!==4 && j%5!==3)g.win(x+.10,.33,wide-.20,1.15,{frame:'#34444d',fw:.035,cols:1,rows:1,glass:'#809aa8',lit:.35});
        } else {
          g.win(x,.16,wide,h-.31,{frame:'#20282c',fw:.045,cols:1,rows:1,glass:j%3===1?'#354e58':'#273b45',bar:'#273a42',lit:.44});
        }
        g.rect(j*step,0,.055,h,'#202b30');
      }
      if(!upper && w>10) {
        const x=Math.min(w-3.15,Math.max(.8,w*.69));
        g.win(x,.10,2.85,2.75,{frame:'#67777a',fw:.07,cols:2,rows:1,glass:'#3d5058',bar:'#8c9897',lit:.55});
        g.rect(x+1.28,1.07,.07,.30,'#a8b2b0');g.rect(x+1.50,1.07,.07,.30,'#a8b2b0');
        g.text(i===7?'A2':i===2?'A1':'A',x+1.45,3.18,.35,'#e2e7e5');
      }
      g.rect(0,h-.10,w,.10,'#434c50');g.rect(0,.02,w,.13,'#283033');
    },23);
  }
  K.flat('plain',points(outline),high,'#62686b');
}

function extension(K:Kit) {
  const ground=77.05, lower=81.35, timberTop=90.15, top=94.75;
  // Glass base follows the stepped surveyed footprint, inset below the eaves.
  const base:P2[]=[[.63,.63],[6.25,.63],[6.25,2.80],[30.75,2.80],[30.75,31.60],[25.88,31.60],[25.88,35.03],[.63,35.03]];
  curtainWall(K,base,ground,lower,false);
  K.block(points(base),76.45,ground,'plain','#777b78',null);

  // The two black timber storeys are a continuous projecting rectangular form.
  // The bottom face forms the soffit above the recessed curtain wall.
  const shell=rect(-.06,31.40,-.06,35.73);
  K.flat('plain',points(shell),lower,'#1b2021');
  for(let i=0;i<shell.length;i++)paintedWall(K,shell[i],shell[(i+1)%shell.length],lower,timberTop,(g,w)=>timber(g,w,i),34);
  K.flat('plain',points(shell),timberTop,'#585e5d');
  for(const [u0,u1,v0,v1] of [[-.06,.05,-.06,35.73],[31.29,31.40,-.06,35.73],[-.06,31.40,-.06,.05],[-.06,31.40,35.62,35.73]])K.bx(F,u0,u1,v0,v1,timberTop-.10,timberTop+.16,'plain','#32383a',null);

  // Glazed top floor is inset from the black shell to read as a penthouse.
  const upper=rect(1.8,31.4,1.8,33.65);
  curtainWall(K,upper,timberTop+.03,top,true);
  K.bx(F,1.78,31.42,1.78,1.90,top-.1,top+.12,'plain','#444c4e');
  K.bx(F,1.78,1.9,1.8,33.65,top-.1,top+.12,'plain','#444c4e');
  K.bx(F,31.30,31.42,1.8,33.65,top-.1,top+.12,'plain','#444c4e');
  K.bx(F,1.78,31.42,33.55,33.67,top-.1,top+.12,'plain','#444c4e');
  // Discrete rooftop equipment, set well back from the glass parapet.
  K.bx(F,11.0,15.8,13.0,18.0,top,top+.9,'plain','#676a6a','plain','#4e5353');
  K.bx(F,20.8,24.7,23.1,26.6,top,top+1.25,'plain','#5b6264','plain','#4a5051');

  // The glazed vertical link meets the historic brick building along its mapped wall.
  const link=rect(31.4,40.11,9.03,29.07);
  curtainWall(K,link,ground,top,true);
  for(const h of [81.3,85.7,90.1])K.bx(F,31.42,40.08,29.08,29.14,h-.10,h+.10,'plain','#383e40',null);
  const e=F(33.1,29.15,0),f=F(39.4,29.15,0);
  K.wall(xy(e),[f[0]-e[0],f[1]-e[1]],[[0,ground],[6.3,ground],[6.3,ground+3.3],[0,ground+3.3]],g=>{
    g.rect(0,0,6.3,3.3,'#203039');g.win(.2,.05,2.8,2.65,{frame:'#697478',cols:2,rows:1,glass:'#344d59'});g.win(3.25,.05,2.8,2.65,{frame:'#697478',cols:2,rows:1,glass:'#344d59'});g.text('A3',1.55,3.0,.34,'#e0e8e6');g.text('B2',4.7,3.0,.34,'#e0e8e6');
  },27);
}

function heritageCourtWall(K:Kit) {
  // The existing wing faces the plaza. Its mapped wall is shared with the
  // earlier hand-built historic model, so the detail surface stays just outside it.
  const base=76,eave=87.9;
  for(const [a,d] of [[[61.5,-501.9],[-8.1,29.0]],[[56,-506.8],[5.5,4.9]],[[51,-504.9],[5,-1.9]],[[46.2,-454.1],[-2.8,10.0]]] as [P2,P2][]) {
    const W=Math.hypot(...d),H=frame(a,d),p=H(0,-.16,0),q=H(W,-.16,0);
    K.wall(xy(p),[q[0]-p[0],q[1]-p[1]],[[0,base],[W,base],[W,eave],[0,eave]],g=>{
      const trim='#e0d9cc';g.brick('#965f53');g.rect(0,0,W,2.0,trim);g.rect(0,6.02,W,.53,trim);g.rect(0,11.2,W,.7,trim);
      for(let x=.9;x<W-1.6;x+=2.6)for(const y of [2.5,7.0])g.win(x,y,1.6,2.82,{arch:.18,fw:.17,frame:trim,cols:2,rows:3,glass:'#596970',sill:true});
      for(let x=.5;x<W-.3;x+=.63)g.rect(x,10.9,.25,.42,trim);
    },30);
  }
  // Give the courtyard-facing wing its characteristic pitched slate roof.
  const u0=34.9,u1=50.7,v0=39.55,v1=59.1,R=92.15,m=(u0+u1)/2;
  K.quad('slate',F(u0,v0,eave),F(u0,v1,eave),F(m,v1-3.0,R),F(m,v0+3.0,R),'#535358');
  K.quad('slate',F(u1,v1,eave),F(u1,v0,eave),F(m,v0+3.0,R),F(m,v1-3.0,R),'#535358');
  K.tri('slate',F(u0,v0,eave),F(m,v0+3.0,R),F(u1,v0,eave),new THREE.Color('#535358'));
  K.tri('slate',F(u1,v1,eave),F(m,v1-3.0,R),F(u0,v1,eave),new THREE.Color('#535358'));
  for(let v=45;v<=53;v+=2.2) {
    const h=(u:number)=>eave+(R-eave)*(u-u0)/(m-u0)+.035;
    K.quad('glass',F(u0+3,v,h(u0+3)),F(u0+5,v,h(u0+5)),F(u0+5,v+1.65,h(u0+5)),F(u0+3,v+1.65,h(u0+3)),'#5c7381');
  }
}

function courtyard(K:Kit,G:Ground) {
  const y=78.12, u0=.65,u1=33.9,v0=35.04,v1=54.8;
  const red='#aa8f89', concrete='#bdc2bf';
  // Continuous hardscape connects the recessed street entries to the sidewalks.
  surface(K,G,points(rect(-2.45,.65,-1.55,35.85)),'#a9adab','plain',.14);
  surface(K,G,points(rect(.65,31.4,-1.55,2.8)),'#a9adab','plain',.14);
  surface(K,G,points(rect(.65,31.4,34.99,36.0)),'#a9adab','plain',.14);
  K.bx(F,u0,u1,v0,v1,76.48,y,'plain','#a6a8a4','plain',red);
  K.bx(F,5.1,28.9,38.3,53.0,y,y+.045,'plain','#a9b4b4','plain','#a9b4b4');
  // Wide central staircase and low planted borders.
  for(let i=0;i<6;i++) {
    const h=y-(i+1)*.133,v=v1+i*.47;
    K.bx(F,4.8,29.5,v,v+.47,76.48,h,'plain',concrete,'plain','#c1c6c3');
  }
  K.bx(F,u0,4.8,v1,v1+2.75,76.45,y-.65,'plain','#b0b3b0','plain','#6e8055');
  K.bx(F,29.5,u1,v1,v1+2.75,76.45,y-.65,'plain','#b0b3b0','plain','#6e8055');
  K.rail([F(u0,v0,y),F(u0,v1,y),F(4.8,v1,y)],.99,2,'#989f9f');
  K.rail([F(u1,v0,y),F(u1,v1,y),F(29.5,v1,y)],.99,2,'#989f9f');
  for(const u of [4.9,29.4])K.rail([F(u,v1,y),F(u,v1+2.8,y-.80)],.9,1.3,'#969d9b');
  K.bx(F,4.8,29.5,v1+2.82,v1+3.75,76.45,y-.80,'plain',concrete,'plain','#b7b9b5');
  // Round seats and the two rows of galvanized bicycle stands.
  for(const [u,v,r] of [[7.7,42.2,.95],[26.7,41.0,1.05],[27.5,49.3,1.05],[7.3,50.5,1.12],[16.0,43.5,.92]]) {
    const ring=Array.from({length:24},(_,i)=>{const a=i*Math.PI/12;return xy(F(u+Math.cos(a)*r,v+Math.sin(a)*r,0));});
    K.block(ring,y+.05,y+.44,'plain','#655c51',null);K.block(ring,y+.44,y+.52,'wood','#ac8d65','wood','#ac8d65');
  }
  for(const [u0,u1,v] of [[11,22,39.7],[13.7,19.7,47.0]])for(let u=u0;u<=u1;u+=.52) {
    const a=F(u,v-.55,y+.055),b=F(u,v-.55,y+.75),c=F(u,v+.55,y+.75),d=F(u,v+.55,y+.055);
    K.tube(a,b,.037,'#899593');K.tube(b,c,.037,'#899593');K.tube(c,d,.037,'#899593');
  }
  const f=new Foliage();
  for(const [u,v] of [[1.8,55.65],[3.1,56.0],[30.9,55.8],[32.3,56.0]]) {
    const p=F(u,v,0);f.bush(p[0],y-.62,-p[1],.6,.52,'#708b51');
  }
  const mesh=new THREE.Mesh(f.geometry(),leafMaterial());mesh.castShadow=true;K.group.add(mesh);
}

export function buildModernSchool(K:Kit,G:Ground) {
  extension(K);heritageCourtWall(K);courtyard(K,G);
}
