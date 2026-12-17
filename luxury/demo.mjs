// A practice-mode demo driven by the actual 0/1 Knapsack and BFS algorithms.
import {
    COLS, ROWS, CELL, START, EXITS, position,
    makeLevel, dp, bfs, shortestExit
} from "./engine.mjs?v=police-voice1";
import {
    drawFloor, drawCabinet, drawProduct, drawCharacter, productThumb
} from "./graphics.mjs?v=police-voice1";

const money = value => "$" + value.toLocaleString("en-US");

export function makeDemoPlan(capacity = 18) {
    const level = makeLevel(1, false, () => 0.5);
    const optimal = dp(level.items, capacity);
    let remaining = [...optimal.selected];
    let player = START, time = 0;
    const events = [];
    function add(kind, duration, data = {}) {
        events.push({kind, start:time, end:time+duration, ...data});
        time += duration;
    }
    add("ready", 800);
    // Visit the nearest remaining selected item, using BFS distance.
    while (remaining.length) {
        const next = remaining
            .map(item => ({item, path:bfs(player,item.cell,level.walls)}))
            .filter(option => option.path)
            .sort((a,b)=>a.path.length-b.path.length || a.item.id-b.item.id)[0];
        if (!next) throw new Error("Unreachable demo target");
        for (let i=1;i<next.path.length;i++) {
            add("move",170,{
                from:next.path[i-1],to:next.path[i],
                route:next.path.slice(i-1),target:next.item
            });
        }
        player=next.item.cell;
        add("pickup",450,{item:next.item,cell:player});
        remaining=remaining.filter(item=>item.id!==next.item.id);
    }
    const path=shortestExit(player,level.walls);
    if (!path) throw new Error("Unreachable demo exit");
    for(let i=1;i<path.length;i++) {
        add("move",170,{
            from:path[i-1],to:path[i],route:path.slice(i-1),target:null
        });
    }
    add("escape",2400,{cell:path.at(-1)});
    return {...level,optimal,events,duration:time,capacity};
}

const plan=makeDemoPlan();
export const DEMO_DURATION=plan.duration;

export function createDemoScene(root,cue=()=>{}) {
    const collected=new Set();
    const selected=new Set(plan.optimal.selected.map(item=>item.id));
    let weight=0,value=0,player=START,facing=0,index=-1,event,result=false;

    const layout=document.createElement("div");
    layout.className="demo-layout";
    const canvas=document.createElement("canvas");
    canvas.width=COLS*CELL;
    canvas.height=ROWS*CELL;
    canvas.setAttribute("aria-label","Animated optimal knapsack gameplay");
    const ctx=canvas.getContext("2d");

    const side=document.createElement("aside");
    side.className="demo-hud";
    side.innerHTML=`
        <div class="demo-metrics">
            <div><small>BACKPACK</small><strong data-demo="weight">0 / 18 kg</strong></div>
            <div><small>LOOT VALUE</small><strong data-demo="value">$0</strong></div>
        </div>
        <div class="demo-meter"><div data-demo="meter"></div></div>
        <div class="demo-goal"><span>DP optimal target</span><strong data-demo="optimal"></strong></div>
        <div class="demo-current" data-demo="current"></div>
        <p class="demo-status" data-demo="status"></p>
        <div class="demo-bag" data-demo="bag" aria-label="Collected items"></div>
        <div class="demo-count" data-demo="count">0 items collected</div>
    `;
    layout.append(canvas,side);
    root.append(layout);
    const find=name=>side.querySelector('[data-demo="'+name+'"]');
    const weightEl=find("weight"),valueEl=find("value");
    const status=find("status"),meter=find("meter");
    const current=find("current"),bag=find("bag"),count=find("count");
    find("optimal").textContent=money(plan.optimal.totalValue);

    // Draw the fixed map once, and reuse its background each frame.
    const background=document.createElement("canvas");
    background.width=canvas.width;
    background.height=canvas.height;
    const bg=background.getContext("2d");
    for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++) {
        drawFloor(bg,x*CELL,y*CELL,CELL,(x+y)%2===0);
    }
    for(const cell of plan.walls) {
        const {x,y}=position(cell);
        drawCabinet(bg,x*CELL,y*CELL,CELL);
    }
    for(const cell of EXITS) {
        const {x,y}=position(cell);
        bg.fillStyle="#1a4435";
        bg.fillRect(x*CELL+2,y*CELL+2,CELL-4,CELL-4);
        bg.fillStyle="#79d6a2";
        bg.font="bold 10px Arial";
        bg.textAlign="center";bg.textBaseline="middle";
        bg.fillText("EXIT",x*CELL+CELL/2,y*CELL+CELL/2);
    }

    let displayedTarget=undefined;
    function showTarget(item) {
        const targetId=item?.id ?? null;
        if(displayedTarget===targetId)return;
        displayedTarget=targetId;
        current.replaceChildren();
        if(!item) {
            current.textContent="Exit route";
            return;
        }
        const info=document.createElement("div");
        const name=document.createElement("strong");
        name.textContent=item.name;
        const meta=document.createElement("small");
        meta.textContent=item.weight+" kg · "+money(item.value);
        info.append(name,meta);
        current.append(productThumb(item,56),info);
    }

    function enter(next,audible) {
        event=next;
        if(next.kind==="ready") {
            status.textContent="Dynamic Programming selects the highest-value haul.";
            current.textContent="Practice demonstration";
        } else if(next.kind==="move") {
            player=next.from;
            const a=position(next.from),b=position(next.to);
            if(b.x!==a.x)facing=b.x-a.x;
            showTarget(next.target);
            status.textContent=next.target?"BFS route to selected loot":"BFS route to the nearest exit";
        } else if(next.kind==="pickup") {
            player=next.cell;
            const item=next.item;
            collected.add(item.id);
            weight+=item.weight;
            value+=item.value;
            bag.append(productThumb(item,32));
            weightEl.textContent=weight+" / "+plan.capacity+" kg";
            valueEl.textContent=money(value);
            meter.style.width=(weight/plan.capacity*100)+"%";
            count.textContent=collected.size+" / "+plan.optimal.selected.length+" items collected";
            showTarget(item);
            status.textContent="Collected "+item.name+"!";
            if(audible)cue(680,.1,.07);
        } else {
            player=next.cell;
            result=true;
            current.textContent="Mission complete";
            status.textContent="100% of the optimal knapsack value.";
            if(audible){cue(392,.2,.09);cue(587,.4,.08,.12);}
        }
    }

    function paint(elapsed) {
        ctx.drawImage(background,0,0);
        // Green tiles mark the current shortest path.
        if(event?.kind==="move") {
            for(const cell of event.route) {
                const {x,y}=position(cell);
                ctx.fillStyle="rgba(121,214,162,.23)";
                ctx.fillRect(x*CELL+3,y*CELL+3,CELL-6,CELL-6);
            }
        }
        for(const item of plan.items) {
            if(collected.has(item.id))continue;
            const {x,y}=position(item.cell);
            ctx.save();
            if(!selected.has(item.id))ctx.globalAlpha=.47;
            drawProduct(ctx,item,x*CELL,y*CELL,CELL);
            if(selected.has(item.id)){
                ctx.strokeStyle="#d9b779";ctx.lineWidth=1.5;
                ctx.strokeRect(x*CELL+2,y*CELL+2,CELL-4,CELL-4);
            }
            ctx.restore();
        }
        // Interpolate between cells for smooth player movement.
        let p=position(player);
        if(event?.kind==="move"){
            const a=position(event.from),b=position(event.to);
            const t=Math.max(0,Math.min(1,(elapsed-event.start)/(event.end-event.start)));
            p={x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t};
        }
        drawCharacter(ctx,p.x*CELL,p.y*CELL,CELL,false,facing);
        if(event?.kind==="pickup"){
            ctx.strokeStyle="#f5d28c";ctx.lineWidth=2;ctx.beginPath();
            ctx.arc(p.x*CELL+CELL/2,p.y*CELL+CELL/2,19,0,Math.PI*2);ctx.stroke();
        }
        if(result){
            ctx.fillStyle="rgba(9,7,8,.88)";
            ctx.fillRect(0,0,canvas.width,canvas.height);
            ctx.textAlign="center";ctx.textBaseline="middle";
            ctx.font="bold 30px Georgia";ctx.fillStyle="#79d6a2";
            ctx.fillText("PERFECT HAUL",canvas.width/2,160);
            ctx.fillStyle="#f4d294";ctx.font="bold 40px Georgia";
            ctx.fillText(money(value),canvas.width/2,220);
            ctx.fillStyle="#f5e7e7";ctx.font="17px Arial";
            ctx.fillText(weight+" / "+plan.capacity+" kg · 100% optimal",canvas.width/2,272);
        }
    }

    function update(elapsed) {
        // Use the intro clock: no independent timer to leak after pause or skip.
        while(index+1<plan.events.length && plan.events[index+1].start<=elapsed){
            index++;
            const next=plan.events[index];
            enter(next,elapsed-next.start<200);
        }
        paint(elapsed);
    }

    update(0);
    return {update};
}
