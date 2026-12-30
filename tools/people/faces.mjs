// The faces' movements, out of the original avatars, on to the game's own heads. Writes faces.bin
import fs from 'fs'; globalThis.window=globalThis; globalThis.document={createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){}})}; console.warn=()=>{};
const THREE=await import('three'); const {FBXLoader}=await import('three/addons/loaders/FBXLoader.js');
const M='/home/user/blockcraft/cricket/models/';
const WHO={fielder1:'fielder1',fielder2:'fielder2',fielder3:'fielder3',fielder4:'fielder4',fielder5:'fielder5',fielder6:'fielder6',keeper:'keeper',spinner:'spinner',umpire:'umpire',batter:'fielder1',bowler:'fielder2'};
const LR=(a,l,r,w)=>[[a+l+'Left',w],[a+r+'Right',w]], two=(n,m,w)=>[[`AK_${n}Left`,w],[`AK_${m}Right`,w]];
const SHAPES=[ // blink, smile, shout, game face
 [...two('09_EyeBlink','10_EyeBlink',1)],
 [...two('44_MouthSmile','45_MouthSmile',1.25),...two('07_CheekSquint','08_CheekSquint',.55),...two('28_MouthDimple','29_MouthDimple',.4),...two('19_EyeSquint','20_EyeSquint',.25)],
 [['AK_25_JawOpen',.72],...two('44_MouthSmile','45_MouthSmile',.45),...two('48_MouthUpperUp','49_MouthUpperUp',.45),...two('34_MouthLowerDown','35_MouthLowerDown',.4),...two('07_CheekSquint','08_CheekSquint',.6),['AK_03_BrowInnerUp',.3],...two('04_BrowOuterUp','05_BrowOuterUp',.3)],
 [...two('01_BrowDown','02_BrowDown',.8),...two('30_MouthFrown','31_MouthFrown',.55),...two('19_EyeSquint','20_EyeSquint',.45),...two('36_MouthPress','37_MouthPress',.4)]];
function glb(f){const b=fs.readFileSync(f),n=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+n)),B=b.subarray(28+n);const acc=i=>{const a=j.accessors[i],v=j.bufferViews[a.bufferView],T={5126:Float32Array,5123:Uint16Array,5121:Uint8Array,5122:Int16Array,5125:Uint32Array}[a.componentType],c={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type],o=(v.byteOffset||0)+(a.byteOffset||0);const s=v.byteStride&&v.byteStride!==c*T.BYTES_PER_ELEMENT?v.byteStride:0;if(s)throw Error('stride');return new T(B.buffer.slice(B.byteOffset+o,B.byteOffset+o+a.count*c*T.BYTES_PER_ELEMENT))};
 for(const m of j.meshes)for(const p of m.primitives)if(j.materials[p.material].name==='Head')return{pos:acc(p.attributes.POSITION),uv:acc(p.attributes.TEXCOORD_0),at:p.attributes};}
const out=[],head={}; let off=0;
for(const [k,src] of Object.entries(WHO)){
 const b=fs.readFileSync(`../fbx/${src}.fbx`),g=new FBXLoader().parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),'');let m;g.traverse(n=>{if(n.isMesh)m=n});
 const G=m.geometry,P=G.attributes.position,U=G.attributes.uv,D=m.morphTargetDictionary,mats=m.material,inHead=[];for(const q of G.groups)if(/head/.test(mats[q.materialIndex].name))for(let i=q.start;i<q.start+q.count;i++)inHead.push(i);
 const {pos,uv}=glb(M+k+'.glb'),n=pos.length/3;
 // match on the picture's coordinates; the same place on the picture can be two places on the head, so check the side as well
 const cell=new Map(),key=(u,v)=>Math.round(u*512)+','+Math.round(v*512);for(const i of inHead){const c=key(U.getX(i),1-U.getY(i));(cell.get(c)??cell.set(c,[]).get(c)).push(i)}
 const near=i=>{const u=uv[i*2],v=uv[i*2+1],r=[];for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const l=cell.get((Math.round(u*512)+a)+','+(Math.round(v*512)+b));if(l)for(const q of l){const d=Math.hypot(U.getX(q)-u,1-U.getY(q)-v);if(d<.0022)r.push([d,q])}}return r.sort((a,b)=>a[0]-b[0]).map(q=>q[1])};
 const pair=[];for(let i=0;i<n;i++){const l=near(i);if(l.length)pair.push([i,l])}
 // the turn and size from one to the other, by least squares, twice: the second time leaving out bad matches
 let A=null,use=pair.map(([i,l])=>[i,l[0]]);
 const solve=use=>{const S=[0,0,0,0].map(()=>[0,0,0,0,0,0,0]);for(const [i,q] of use){const x=[P.getX(q),P.getY(q),P.getZ(q),1],y=[pos[i*3],pos[i*3+1],pos[i*3+2]];for(let a=0;a<4;a++){for(let b=0;b<4;b++)S[a][b]+=x[a]*x[b];for(let b=0;b<3;b++)S[a][4+b]+=x[a]*y[b]}}for(let a=0;a<4;a++){let p=a;for(let r=a;r<4;r++)if(Math.abs(S[r][a])>Math.abs(S[p][a]))p=r;[S[a],S[p]]=[S[p],S[a]];for(let r=0;r<4;r++)if(r!==a){const f=S[r][a]/S[a][a];for(let c=a;c<7;c++)S[r][c]-=f*S[a][c]}}return S.map((r,a)=>r.slice(4).map(v=>v/r[a]))};
 const to=q=>[0,1,2].map(c=>P.getX(q)*A[0][c]+P.getY(q)*A[1][c]+P.getZ(q)*A[2][c]+A[3][c]),err=(i,q)=>{const t=to(q);return Math.hypot(t[0]-pos[i*3],t[1]-pos[i*3+1],t[2]-pos[i*3+2])};
 for(let r=0;r<4;r++){A=solve(use);use=pair.map(([i,l])=>{let b=l[0],e=9;for(const q of l){const x=err(i,q);if(x<e){e=x;b=q}}return[i,b,e]}).filter(q=>q[2]<(r<2?.05:.004))}
 const mean=use.reduce((s,q)=>s+q[2],0)/use.length;
 const mv=SHAPES.map(S=>S.map(([nm,w])=>{const x=Object.keys(D).find(d=>d.endsWith(nm));if(x==null)throw Error(nm);return[G.morphAttributes.position[D[x]],w]}));
 const rows=[],big=[0,0,0,0];for(const [i,q] of use){const d=mv.map((S,s)=>{const v=[0,0,0];for(const [a,w] of S){v[0]+=a.getX(q)*w;v[1]+=a.getY(q)*w;v[2]+=a.getZ(q)*w}const o=[0,1,2].map(c=>v[0]*A[0][c]+v[1]*A[1][c]+v[2]*A[2][c]);big[s]=Math.max(big[s],Math.hypot(...o));return o}).flat();if(d.some(v=>Math.abs(v)>1.5e-4))rows.push([i,d])}
 console.log(k,'verts',n,'matched',use.length,'mean gap mm',(mean*1000).toFixed(3),'moving',rows.length,'most mm',big.map(v=>(v*1000).toFixed(1)).join(' '),'rel',G.morphTargetsRelative);
 const a=new Int16Array(rows.length*13);rows.forEach(([i,d],r)=>{a[r*13]=i;d.forEach((v,c)=>a[r*13+1+c]=Math.round(v*1e5))});head[k]=[off,rows.length,n];out.push(Buffer.from(a.buffer));off+=a.byteLength;
}
const h=Buffer.from(JSON.stringify(head)),pad=Buffer.alloc((4-(4+h.length)%4)%4,32),L=Buffer.alloc(4);L.writeUInt32LE(h.length+pad.length);fs.writeFileSync('../faces.bin',Buffer.concat([L,h,pad,...out]));console.log(fs.statSync('../faces.bin').size);
