export const COLS=15, ROWS=11;
export const key=(x,y)=>y*COLS+x;
export const xy=k=>({x:k%COLS,y:Math.floor(k/COLS)});
export const dirs=[[0,-1],[1,0],[0,1],[-1,0]];
export function neighbors(k,walls){
 const {x,y}=xy(k);return dirs.map(([dx,dy])=>[x+dx,y+dy]).filter(([a,b])=>a>=0&&a<COLS&&b>=0&&b<ROWS&&!walls.has(key(a,b))).map(([a,b])=>key(a,b));
}
export function bfs(start,end,walls){
 if(start===end)return [start];
 const q=[start],prev=new Map([[start,-1]]);
 for(let i=0;i<q.length;i++){for(const n of neighbors(q[i],walls)){if(prev.has(n))continue;prev.set(n,q[i]);if(n===end){const path=[end];while(path.at(-1)!==start)path.push(prev.get(path.at(-1)));return path.reverse()}q.push(n)}}
 return null;
}
export function randomInt(n){return Math.floor(Math.random()*n)}
export function shuffle(a){a=[...a];for(let i=a.length-1;i>0;i--){let j=randomInt(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
const lootTypes=[
 ['Gold ingot',6,950,'gold'],['Rare painting',4,780,'art'],['Diamond case',2,540,'gem'],['Coin collection',3,420,'coin'],['Antique clock',5,660,'clock'],['Ruby necklace',1,300,'gem'],['Silver plate',7,850,'silver'],['Vintage camera',3,460,'camera'],['Collector watch',2,350,'clock'],['Sculpture',8,1060,'art'],['Emerald',1,210,'gem'],['Cash bundle',4,570,'cash'],['Gold pendant',2,400,'gold'],['Rare tablet',5,720,'camera']
];
export function makeLevel(difficulty=1,location=0){
 let start=key(7,9), exits=[key(0,5),key(14,5)],walls=new Set;
 // Add short pieces of shelving only when every open cell remains reachable.
 const free=()=>Array.from({length:COLS*ROWS},(_,i)=>i).filter(i=>!walls.has(i));
 const connected=()=>{let q=[start],s=new Set(q);for(let i=0;i<q.length;i++)for(const n of neighbors(q[i],walls))if(!s.has(n)){s.add(n);q.push(n)}return s.size===COLS*ROWS-walls.size};
 for(let t=0;t<45;t++){
  const x=1+randomInt(COLS-2),y=1+randomInt(ROWS-2),len=2+randomInt(3),vert=Math.random()<.5;
  let cells=Array.from({length:len},(_,i)=>[x+(vert?0:i),y+(vert?i:0)]).filter(([a,b])=>a<COLS-1&&b<ROWS-1).map(([a,b])=>key(a,b));
  if(cells.some(k=>walls.has(k)||k===start||exits.includes(k)||Math.abs(xy(k).x-7)+Math.abs(xy(k).y-9)<2))continue;
  cells.forEach(k=>walls.add(k));if(!connected())cells.forEach(k=>walls.delete(k));
  if(walls.size>=25+difficulty*3+location*5)break;
 }
 const slots=shuffle(free().filter(k=>k!==start&&!exits.includes(k)&&bfs(start,k,walls).length>3&&xy(k).x>0&&xy(k).x<COLS-1&&xy(k).y>0&&xy(k).y<ROWS-1));
 const items=shuffle(lootTypes).slice(0,9+difficulty).map(([name,w,v,type],id)=>({id,name,w,v,type,pos:slots[id],available:true}));
 const guards=shuffle(free().filter(k=>!exits.includes(k)&&!items.some(a=>a.pos===k)&&bfs(start,k,walls).length>9)).slice(0,difficulty).map(pos=>({pos}));
 return {start,exits,walls,items,guards};
}
export function sum(items){return items.reduce((acc,i)=>({w:acc.w+i.w,v:acc.v+i.v}),{w:0,v:0})}
export function greedy(items,cap){let chosen=[],w=0;for(const i of [...items].sort((a,b)=>b.v/b.w-a.v/a.w)){if(w+i.w<=cap){chosen.push(i);w+=i.w}}return chosen}
export function brute(items,cap){let best=[],v=0;for(let mask=0;mask<2**items.length;mask++){let w=0,t=0,chosen=[];for(let i=0;i<items.length;i++)if(mask&(1<<i)){w+=items[i].w;t+=items[i].v;chosen.push(items[i])}if(w<=cap&&t>v){v=t;best=chosen}}return best}
export function randomized(items,cap,attempts=350){let best=[];for(let t=0;t<attempts;t++){let chosen=[],w=0;for(const i of shuffle(items)){if(w+i.w<=cap){chosen.push(i);w+=i.w}}if(sum(chosen).v>sum(best).v)best=chosen}return best}
export function dp(items,cap){let table=Array.from({length:items.length+1},()=>Array(cap+1).fill(0));for(let i=1;i<=items.length;i++){const {w,v}=items[i-1];for(let c=0;c<=cap;c++)table[i][c]=Math.max(table[i-1][c],w<=c?v+table[i-1][c-w]:0)}let result=[],c=cap;for(let i=items.length;i>0;i--)if(table[i][c]!==table[i-1][c]){result.push(items[i-1]);c-=items[i-1].w}return {chosen:result.reverse(),table}}
export function shortestExit(pos,exits,walls){return exits.map(e=>bfs(pos,e,walls)).filter(Boolean).sort((a,b)=>a.length-b.length)[0]}
export function optimizeRoute(start,items,exits,walls){
 // Held-Karp: minimize walking distance through selected items then to either exit.
 if(!items.length)return {path:shortestExit(start,exits,walls),order:[]};
 const n=items.length,positions=[start,...items.map(i=>i.pos),...exits],paths=positions.map(a=>positions.map(b=>bfs(a,b,walls))),dist=(a,b)=>paths[a][b].length-1;
 const scores=Array.from({length:1<<n},()=>Array(n).fill(Infinity)),prev=Array.from({length:1<<n},()=>Array(n).fill(-1));
 for(let j=0;j<n;j++)scores[1<<j][j]=dist(0,j+1);
 for(let mask=1;mask<(1<<n);mask++)for(let j=0;j<n;j++)if(mask&(1<<j))for(let k=0;k<n;k++)if(!(mask&(1<<k))){let m=mask|(1<<k),s=scores[mask][j]+dist(j+1,k+1);if(s<scores[m][k]){scores[m][k]=s;prev[m][k]=j}}
 let mask=(1<<n)-1,best=Infinity,last=0,exitIdx=n+1;for(let j=0;j<n;j++)for(let e=n+1;e<positions.length;e++){const s=scores[mask][j]+dist(j+1,e);if(s<best){best=s;last=j;exitIdx=e}}
 const order=[];while(last>=0){order.unshift(last+1);const p=prev[mask][last];mask^=1<<last;last=p}
 const path=[start];let old=0;for(const target of [...order,exitIdx]){path.push(...paths[old][target].slice(1));old=target}
 return {path,order:order.map(i=>items[i-1])};
}
