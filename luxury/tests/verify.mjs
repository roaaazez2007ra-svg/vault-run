import assert from 'node:assert/strict';
import {LOOT,COLS,ROWS,START,EXITS,makeLevel,dp,brute,greedy,randomized,bfs,shortestExit,sum} from '../engine.mjs?v=police-voice1';
import {makeDemoPlan} from '../demo.mjs';
function rng(seed) {return ()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;}
function independentOpt(items,cap){
 // Enumerate subset masks independently of recursive search and table recurrence.
 let best=0;
 for(let mask=0;mask<2**items.length;mask++){
  let w=0,v=0;
  for(let i=0;i<items.length;i++)if(mask&(1<<i)){w+=items[i].weight;v+=items[i].value;}
  if(w<=cap && v>best)best=v;
 }
 return best;
}
function checked(r,items,cap,optimal){
 assert.ok(r.selected.every(i=>items.includes(i)));
 assert.equal(new Set(r.selected).size,r.selected.length);
 assert.deepEqual(sum(r.selected),{totalWeight:r.totalWeight,totalValue:r.totalValue});
 assert.ok(r.totalWeight<=cap && r.totalValue<=optimal);
}
const items=makeLevel(1,false,rng(11)).items;
const all=Array(41).fill(0);
for(let mask=0;mask<2**items.length;mask++){
 let w=0,v=0;
 for(let i=0;i<items.length;i++)if(mask&(1<<i)){w+=items[i].weight;v+=items[i].value;}
 all[w]=Math.max(all[w],v);
}
for(let c=1;c<all.length;c++)all[c]=Math.max(all[c-1],all[c]);
console.log('Fixed 19-item results (500 random trials, seeded):');
for(let c=0;c<=40;c++){
 const exact=all[c],d=dp(items,c),b=brute(items,c),g=greedy(items,c),r=randomized(items,c,500,rng(c+1));
 for(const ans of [d,b,g,r])checked(ans,items,c,exact);
 assert.equal(d.totalValue,exact);assert.equal(b.totalValue,exact);
 assert.equal(d.table[items.length][c],exact);
 if([6,12,18,24,30].includes(c)) console.log(c,JSON.stringify({optimum:exact,greedy:g.totalValue,randomized:r.totalValue,weight:d.totalWeight}));
}
const random=rng(72);
for(let t=0;t<100;t++){
 const items=Array.from({length:1+Math.floor(random()*11)},(_,id)=>({id,weight:1+Math.floor(random()*8),value:1+Math.floor(random()*10000)}));
 const cap=Math.floor(random()*30), optimum=independentOpt(items,cap);
 for(const f of [dp,brute,greedy,randomized]){
  const a=f===randomized?f(items,cap,500,random):f(items,cap);
  checked(a,items,cap,optimum);
  if(f===dp||f===brute)assert.equal(a.totalValue,optimum);
 }
}
function independentDistance(start,end,walls){
 if(!Number.isInteger(start)||!Number.isInteger(end)||start<0||end<0||start>=COLS*ROWS||end>=COLS*ROWS||walls.has(start)||walls.has(end))return Infinity;
 const d=Array(COLS*ROWS).fill(Infinity);d[start]=0;
 // Repeated edge relaxation (independent Bellman-Ford-style shortest path).
 for(let pass=0;pass<COLS*ROWS;pass++){
  let changed=false;
  for(let v=0;v<d.length;v++){
   if(walls.has(v)||d[v]===Infinity)continue;
   const x=v%COLS,y=Math.floor(v/COLS);
   for(const [nx,ny] of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]]){
    if(nx<0||nx>=COLS||ny<0||ny>=ROWS)continue;
    let u=ny*COLS+nx;if(walls.has(u))continue;
    if(d[v]+1<d[u]){d[u]=d[v]+1;changed=true;}
   }
  }
  if(!changed)break;
 }
 return d[end];
}
let queries=0;
for(let seed=1;seed<=24;seed++){
 const level=makeLevel(1+seed%3,seed!==1,rng(seed)),w=level.walls;
 assert.equal(new Set(level.items.map(i=>i.cell)).size,LOOT.length);
 for(const item of level.items)assert.ok(!w.has(item.cell)&&item.cell!==START&&!EXITS.includes(item.cell));
 assert.ok(level.guards.every(g=>!w.has(g)&&!level.items.some(i=>i.cell===g)));
 for(let q=0;q<18;q++){
  let a=Math.floor(random()*COLS*ROWS),b=Math.floor(random()*COLS*ROWS), dist=independentDistance(a,b,w),p=bfs(a,b,w);queries++;
  if(dist===Infinity)assert.equal(p,null);
  else{
   assert.equal(p[0],a);assert.equal(p.at(-1),b);assert.equal(p.length-1,dist);
   for(let i=0;i<p.length;i++){
    assert.ok(!w.has(p[i]));
    if(i)assert.equal(Math.abs(p[i]%COLS-p[i-1]%COLS)+Math.abs(Math.floor(p[i]/COLS)-Math.floor(p[i-1]/COLS)),1);
   }
  }
  if(!w.has(a)) {
    const exit=shortestExit(a,w);assert.equal(exit.length-1,Math.min(...EXITS.map(e=>independentDistance(a,e,w))));
  }
 }
 assert.ok([...Array(COLS*ROWS).keys()].filter(k=>!w.has(k)).every(k=>bfs(START,k,w)));
}
for(const a of [-1,165,1.5,NaN])assert.equal(bfs(a,START,new Set()),null);
assert.equal(bfs(START,-1,new Set()),null);
assert.equal(bfs(0,2,new Set([1,15])),null);
assert.deepEqual(bfs(START,START,new Set()),[START]);
const plan=makeDemoPlan();
let player=START, picked=[],moves=0;
for(const e of plan.events){
 if(e.kind==='move'){
  assert.equal(e.from,player);assert.ok(!plan.walls.has(e.to));assert.equal(Math.abs(e.from%COLS-e.to%COLS)+Math.abs(Math.floor(e.from/COLS)-Math.floor(e.to/COLS)),1);player=e.to;moves++;
 } else if(e.kind==='pickup'){assert.equal(e.cell,player);picked.push(e.item);assert.ok(sum(picked).totalWeight<=18);}
 else if(e.kind==='escape'){assert.ok(EXITS.includes(player));assert.equal(e.cell,player);}
}
assert.equal(new Set(picked.map(i=>i.id)).size,picked.length);
assert.equal(sum(picked).totalValue,all[18]);assert.equal(sum(picked).totalWeight,18);
assert.equal(plan.duration,14670);assert.equal(moves,41);
console.log('PASS: 41 fixed capacities; 100 independently enumerated cases; '+queries+' BFS queries on 24 maps; full demo route and totals.');
