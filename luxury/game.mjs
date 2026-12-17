// Gameplay, canvas drawing and browser interface.
import { COLS, ROWS, CELL, START, EXITS, key, position, neighbors,
    bfs, shortestExit, makeLevel, sum, greedy, brute, dp, randomized } from "./engine.mjs?v=police-voice1";

import { drawProduct, drawCharacter, drawCabinet, drawFloor, productThumb, playSound, setMuted, stopSiren, loadProductArt } from "./graphics.mjs?v=police-voice1";

await loadProductArt();

const $ = id => document.getElementById(id);
const canvas = $("gameCanvas");
const ctx = canvas.getContext("2d");
const money = n => "$" + n.toLocaleString("en-US");
let walls, items, originalItems, guards, player, backpack, capacity, difficulty;
let phase, practice, seconds, deadline, lastGuardMove, hint, hintPath, finalMessage;
let facing = 0;
let captured = false;
const timeLimits = {1:90,2:75,3:60};
const guardIntervals = {1:1200,2:900,3:680};

function message(text) { $("message").textContent = text; }
function makeMission() {
    stopSiren();
    captured=false;
    difficulty = Number($("difficulty").value);
    capacity = Number($("capacity").value);
    practice = $("practice").checked;
    const level = makeLevel(difficulty, $("randomMap").checked);
    walls = level.walls;
    originalItems = level.items.map(item => ({...item}));
    items = originalItems.map(item => ({...item}));
    guards = practice ? [] : [...level.guards];
    player = START;
    facing = 0;
    backpack = [];
    phase = "ready";
    seconds = timeLimits[difficulty];
    deadline = 0;
    lastGuardMove = 0;
    hint = false; hintPath = []; finalMessage = "";
    $("algorithmResult").replaceChildren();
    $("dpDetails").hidden = true;
    $("dpTable").replaceChildren();
    message(practice ? "Practice mode — no timer or police. Walls are still dangerous." : "Move to begin. Avoid obstacles and police.");
    drawGame();
}
function start() {
    if (phase !== "ready") return;
    phase = "playing";
    playSound("start");
    deadline = performance.now() + timeLimits[difficulty]*1000;
    lastGuardMove = performance.now();
}
function rect(cell, color, inset=0) {
    const {x,y} = position(cell);
    ctx.fillStyle = color;
    ctx.fillRect(x*CELL+inset, y*CELL+inset, CELL-2*inset, CELL-2*inset);
}
function glyph(cell, text, color, size=23) {
    const {x,y} = position(cell);
    ctx.fillStyle = color;
    ctx.font = size+"px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text,x*CELL+CELL/2,y*CELL+CELL/2);
}
function drawGrid() {
    for (let y=0;y<ROWS;y++) for (let x=0;x<COLS;x++) {
        drawFloor(ctx,x*CELL,y*CELL,CELL,(x+y)%2===0);
    }
}
function drawGame() {
    ctx.clearRect(0,0,canvas.width,canvas.height);
    drawGrid();
    if (hint) {
        hintPath = shortestExit(player,walls) || [];
        for (const cell of hintPath) rect(cell,"rgba(121,214,162,.17)",3);
    }
    for (const cell of walls) {
        const {x,y} = position(cell);
        drawCabinet(ctx,x*CELL,y*CELL,CELL);
    }
    for (const cell of EXITS) {
        rect(cell,"#1a4435",2);
        glyph(cell,"EXIT","#79d6a2",10);
    }
    for (const item of items) {
        const {x,y} = position(item.cell);
        drawProduct(ctx,item,x*CELL,y*CELL,CELL);
    }
    for (const cell of guards) {
        const {x,y} = position(cell);
        drawCharacter(ctx,x*CELL,y*CELL,CELL,true);
    }
    const p = position(player);
    drawCharacter(ctx,p.x*CELL,p.y*CELL,CELL,false,facing);
    if (phase === "lost" || phase === "won") {
        ctx.fillStyle="rgba(9,7,8,.88)";
        ctx.fillRect(0,0,canvas.width,canvas.height);
        ctx.textAlign="center"; ctx.textBaseline="middle";
        ctx.font="bold 37px Georgia";
        ctx.fillStyle=phase==="won"?"#79d6a2":"#f1718c";
        if(captured){ctx.strokeStyle="#75bfff";ctx.lineWidth=5;ctx.strokeRect(5,5,590,430);ctx.strokeStyle="#e96784";ctx.strokeRect(11,11,578,418);}
        ctx.fillText(phase==="won"?"MISSION COMPLETE":captured?"BUSTED":"GAME OVER",300,175);
        ctx.fillStyle="#f5e7e7"; ctx.font="18px Arial";
        ctx.fillText(finalMessage,300,225);
        ctx.font="15px Arial"; ctx.fillText("Press R or choose New mission",300,270);
    }
    updateStats();
}

function updateStats() {
    const {totalWeight,totalValue} = sum(backpack);
    $("weight").textContent = totalWeight+" / "+capacity+" kg";
    $("weightBar").style.width = Math.min(100,totalWeight/capacity*100)+"%";
    $("value").textContent = money(totalValue);
    $("timer").textContent = practice ? "∞" : seconds+"s";
    const active = phase==="ready" || phase==="playing";
    $("pickupBtn").disabled=!active; $("escapeBtn").disabled=!active; $("hintBtn").disabled=!active;
    const inventory = $("inventory");
    inventory.replaceChildren();
    if (!backpack.length) {
        const li=document.createElement("li"); li.textContent="Your backpack is empty."; li.className="muted"; inventory.append(li);
    }
    for (const item of backpack) {
        const li=document.createElement("li");
        const text=document.createElement("div");
        text.className="loot-name"; text.textContent=item.name;
        const meta=document.createElement("small"); meta.textContent=item.weight+" kg · "+money(item.value);
        text.append(meta);
        const drop=document.createElement("button"); drop.textContent="Drop"; drop.disabled=!active;
        drop.addEventListener("click",()=>dropItem(item.id));
        li.append(productThumb(item),text,drop); inventory.append(li);
    }
    const here = items.find(item=>item.cell===player);
    $("nearby").replaceChildren();
    if (here) {
        const detail=document.createElement("span");
        detail.textContent=here.name+" — "+here.weight+" kg · "+money(here.value);
        $("nearby").append(productThumb(here,44),detail);
    } else $("nearby").textContent="Stand on an item to inspect it.";
    $("lootList").replaceChildren();
    for (const item of items) {
        const li=document.createElement("li"); li.className="loot-name";
        const name=document.createElement("div"); name.className="loot-name"; name.textContent=item.name;
        const meta=document.createElement("small"); meta.textContent=item.weight+" kg · "+money(item.value);
        name.append(meta); li.append(productThumb(item),name); $("lootList").append(li);
    }
    if (!items.length) $("lootList").textContent="No items remaining.";
}

function accuracy(value,optimal) {
    if (!optimal || value===optimal) return "100";
    return Math.min(99.99, value/optimal*100).toFixed(2).replace(/0+$/,"").replace(/\.$/,"");
}
function finish(won, reason, isCapture=false) {
    if (phase==="lost" || phase==="won") return;
    phase=won?"won":"lost";
    captured=isCapture;
    playSound(won?"escape":captured?"siren":"fail");
    hint=false;
    if (won) {
        const optimal = dp(originalItems,capacity).totalValue;
        const value = sum(backpack).totalValue;
        const percent = accuracy(value,optimal);
        finalMessage="Escaped with "+money(value)+" · "+percent+"% of optimum";
    } else finalMessage=reason;
    message(finalMessage);
    drawGame();
}
function move(dx,dy) {
    if (phase==="lost" || phase==="won") return;
    start();
    const {x,y}=position(player), nx=x+dx, ny=y+dy;
    if (nx<0 || nx>=COLS || ny<0 || ny>=ROWS || walls.has(key(nx,ny))) {
        finish(false,"You hit an obstacle!");
        return;
    }
    player=key(nx,ny);
    if (dx) facing=dx;
    if (guards.includes(player)) { finish(false,"The police caught you!",true); return; }
    const here=items.find(item=>item.cell===player);
    message(here ? here.name+" · "+here.weight+" kg · "+money(here.value)+" — press E."
        : EXITS.includes(player) ? "At the exit — press Space to escape." : "Keep moving. Avoid the obstacles.");
    drawGame();
}
function collectItem() {
    if (phase==="lost" || phase==="won") return;
    const item=items.find(i=>i.cell===player);
    if (!item) { message("No item here. Stand on a luxury item."); return; }
    if (sum(backpack).totalWeight+item.weight>capacity) { message("Backpack is too heavy! Drop an item first."); return; }
    start();
    backpack.push(item);
    items=items.filter(i=>i.id!==item.id);
    playSound("pickup");
    message(item.name+" collected!");
    drawGame();
}
function dropItem(id) {
    if (phase==="lost" || phase==="won") return;
    const item=backpack.find(i=>i.id===id);
    if (!item) return;
    if (items.some(i=>i.cell===player) || EXITS.includes(player)) {
        message("Move to an empty floor cell before dropping."); return;
    }
    backpack=backpack.filter(i=>i.id!==id);
    items.push({...item,cell:player});
    playSound("drop");
    message(item.name+" dropped.");
    drawGame();
}
function escape() {
    if (phase==="lost" || phase==="won") return;
    if (!EXITS.includes(player)) { message("Reach a green EXIT before escaping."); return; }
    if (!backpack.length) { message("Collect at least one item before escaping."); return; }
    finish(true);
}
function toggleHint() {
    if (phase==="lost" || phase==="won") return;
    hint=!hint;
    const path=hint?shortestExit(player,walls):null;
    message(hint ? "BFS shortest exit: "+(path?path.length-1:"no")+" moves. Police are not considered." : "Exit hint hidden.");
    drawGame();
}

// Real-time game loop. The clock and guards start on the first move.
function tick() {
    if (phase!=="playing" || practice) return;
    const now=performance.now();
    const remaining=Math.max(0,Math.ceil((deadline-now)/1000));
    if (remaining!==seconds) { seconds=remaining; $("timer").textContent=seconds+"s"; }
    if (seconds<=0) { finish(false,"Time ran out!"); return; }
    if (now-lastGuardMove<guardIntervals[difficulty]) return;
    lastGuardMove=now;
    const updated=[];
    for (let i=0;i<guards.length;i++) {
        const cell=guards[i];
        const occupied=new Set([...updated,...guards.slice(i+1),...EXITS]);
        const choices=neighbors(cell,walls).filter(k=>!occupied.has(k));
        const path=bfs(cell,player,walls);
        let next=cell;
        if (path && path.length>1 && path.length<=5 && choices.includes(path[1])) next=path[1];
        else if (choices.length) next=choices[Math.floor(Math.random()*choices.length)];
        updated.push(next);
    }
    guards=updated;
    if (guards.includes(player)) { finish(false,"The police caught you!",true); return; }
    drawGame();
}

const methods = {greedy,brute,dp,randomized};
const labels = {greedy:"Greedy",brute:"Brute force",dp:"Dynamic programming",randomized:"Randomized · 500 trials"};
function simulate(name) {
    const startTime=performance.now();
    const answer=methods[name](originalItems,capacity);
    return {...answer,name,ms:performance.now()-startTime};
}
function renderResults(names) {
    const root=$("algorithmResult"); root.replaceChildren();
    const results=names.map(simulate), best=dp(originalItems,capacity).totalValue;
    $("dpDetails").hidden=true; $("dpTable").replaceChildren();
    for (const res of results) {
        const card=document.createElement("article"); card.className="result";
        const name=document.createElement("h3"); name.textContent=labels[res.name];
        const value=document.createElement("strong"); value.textContent=money(res.totalValue);
        const meta=document.createElement("p");
        meta.textContent=res.totalWeight+" / "+capacity+" kg · "+accuracy(res.totalValue,best)+"% of optimum · "+res.ms.toFixed(3)+" ms";
        const chosen=document.createElement("p"); chosen.textContent=res.selected.map(i=>i.name).join(", ") || "No items";
        card.append(name,value,meta,chosen); root.append(card);
        if (res.name==="dp") renderDP(res.table);
    }
}
function renderDP(table) {
    $("dpDetails").hidden=false;
    const element=document.createElement("table");
    for (let i=0;i<=table.length;i++) {
        const row=document.createElement("tr");
        for (let c=-1;c<=capacity;c++) {
            const cell=document.createElement(i===0||c===-1?"th":"td");
            if (i===0) cell.textContent=c===-1?"Item / capacity":c+" kg";
            else if (c===-1) cell.textContent=i===1?"No items":originalItems[i-2].name;
            else cell.textContent=table[i-1][c].toLocaleString();
            row.append(cell);
        }
        element.append(row);
    }
    $("dpTable").append(element);
}

document.addEventListener("keydown",event=>{
    if (["INPUT","SELECT","TEXTAREA","BUTTON"].includes(event.target.tagName)) return;
    const k=event.key.toLowerCase();
    const moves={arrowup:[0,-1],w:[0,-1],arrowdown:[0,1],s:[0,1],arrowleft:[-1,0],a:[-1,0],arrowright:[1,0],d:[1,0]};
    if (moves[k]) {event.preventDefault(); move(...moves[k]);}
    else if (k==="e") {event.preventDefault(); collectItem();}
    else if (k===" ") {event.preventDefault(); escape();}
    else if (k==="r") {event.preventDefault(); makeMission(); playSound("restart");}
    else if (k==="b") {event.preventDefault(); toggleHint();}
});
function action(id,fn) {
    $(id).addEventListener("click",()=>{fn(); canvas.focus({preventScroll:true});});
}
action("restartBtn",()=>{ makeMission(); playSound("restart"); });
action("pickupBtn",collectItem);
action("escapeBtn",escape);
action("hintBtn",toggleHint);
let muted=false;
action("soundBtn",()=>{
    muted=!muted;
    setMuted(muted);
    $("soundBtn").textContent=muted?"Sound off":"Sound on";
    $("soundBtn").setAttribute("aria-pressed",String(muted));
});
$("compareBtn").addEventListener("click",()=>{renderResults(["greedy","brute","dp","randomized"]);canvas.focus({preventScroll:true});});
document.querySelectorAll("[data-algorithm]").forEach(btn=>btn.addEventListener("click",()=>{renderResults([btn.dataset.algorithm]);canvas.focus({preventScroll:true});}));
document.querySelectorAll("[data-move]").forEach(btn=>btn.addEventListener("click",()=>{
    move(...btn.dataset.move.split(",").map(Number)); canvas.focus({preventScroll:true});
}));
makeMission();
setInterval(tick,100);
