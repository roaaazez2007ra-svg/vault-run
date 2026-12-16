// Opening sequence and photo collection. The game/knapsack logic stays in engine.mjs.
import { LOOT } from "./engine.mjs";
import { createDemoScene, DEMO_DURATION } from "./demo.mjs?v=optimal-demo1";
import { drawProduct, drawPhoto, loadProductArt } from "./graphics.mjs?v=cinematic2";

const $ = id => document.getElementById(id);
const categories = [
    {name:"All 19", ids:LOOT.map((_,id)=>id)},
    {name:"Bags", ids:[0,4,6,9,10,11,17]},
    {name:"Jewellery & watches", ids:[2,3,5,8,14,15,16]},
    {name:"Heels", ids:[1,7,12,13]},
    {name:"Perfume", ids:[18]}
];
const money = n => "$"+n.toLocaleString("en-US");
function productCard(id, intro=false) {
    const item=LOOT[id];
    const article=document.createElement("article");
    article.className=intro?"reveal-product":"collection-card";
    const canvas=document.createElement("canvas");
    canvas.width=canvas.height=252;
    canvas.setAttribute("aria-hidden","true");
    const ctx=canvas.getContext("2d");
    if (!drawPhoto(ctx,id,0,0,252)) drawProduct(ctx,{...item,id},0,0,252);
    const details=document.createElement("div");
    const name=document.createElement("h3");
    name.textContent=item.name;
    const meta=document.createElement("p");
    meta.textContent=money(item.value)+" · "+item.weight+" kg";
    details.append(name,meta);
    article.append(canvas,details);
    return article;
}
function showCollection(index=0) {
    const filter=$("collectionFilters");
    [...filter.children].forEach((btn,i)=>btn.setAttribute("aria-pressed",String(i===index)));
    $("collectionGrid").replaceChildren(...categories[index].ids.map(id=>productCard(id)));
}
for(const [i,category] of categories.entries()) {
    const button=document.createElement("button");
    button.textContent=category.name;
    button.type="button";
    button.addEventListener("click",()=>showCollection(i));
    $("collectionFilters").append(button);
}

const scenes=[
    {until:2300,kind:"opening",title:"The boutique is closed.",subtitle:"But tonight, you’re making an exception."},
    {until:5300,kind:"products",title:"Bag the icons.",subtitle:"The classics never go out of style.",ids:[0,4,6]},
    {until:8300,kind:"products",title:"Diamonds after dark.",subtitle:"Small pieces. Seriously big value.",ids:[16,2,8]},
    {until:11300,kind:"products",title:"Run in style.",subtitle:"A finishing touch for the perfect heist.",ids:[1,7,18]},
    {until:11300 + DEMO_DURATION,kind:"demo",title:"The perfect haul.",subtitle:"Optimal loot selection · practice mode · BFS navigation"},
    {until:15000 + DEMO_DURATION,kind:"final",title:"Vault Run.",subtitle:"Expensive taste. Limited space. No second chances."}
];
const dialog=$("cinematicIntro"), screen=$("introScreen");
const duration=scenes.at(-1).until;
let demoScene = null;
let start=0,elapsed=0,sceneIndex=-1,frame=0,paused=false,sound=false,context=null,lastTick=-1;
const motion=window.matchMedia("(prefers-reduced-motion: reduce)");
function tone(freq=90,len=.11,volume=.12,delay=0) {
    if (!sound || !context || context.state!=="running") return;
    try {
        const osc=context.createOscillator(), gain=context.createGain(), t=context.currentTime+delay;
        osc.type="sine"; osc.frequency.setValueAtTime(freq,t);
        gain.gain.setValueAtTime(.001,t);
        gain.gain.exponentialRampToValueAtTime(volume,t+.012);
        gain.gain.exponentialRampToValueAtTime(.001,t+len);
        osc.connect(gain).connect(context.destination); osc.start(t); osc.stop(t+len+.02);
    } catch {}
}
function renderScene(i) {
    const scene=scenes[i];
    sceneIndex=i;
    screen.className="intro-screen scene-"+scene.kind;
    const heading=document.createElement("h2");
    heading.textContent=scene.title;
    const description=document.createElement("p");
    description.textContent=scene.subtitle;
    const copy=document.createElement("div");
    copy.className="scene-copy";
    copy.append(heading,description);
    screen.replaceChildren();
    demoScene = null;
    if(scene.kind==="opening") {
        const clock=document.createElement("div");
        clock.className="intro-clock";
        clock.setAttribute("aria-hidden","true");
        const hand=document.createElement("i"); clock.append(hand);
        screen.append(clock,copy);
        tone(95,.28,.16);
    } else if(scene.kind==="products") {
        const products=document.createElement("div");
        products.className="reveal-products";
        scene.ids.forEach(id=>products.append(productCard(id,true)));
        screen.append(copy,products);
        tone(330,.18,.08);tone(495,.26,.06,.08);tone(660,.25,.05,.15);
    } else if (scene.kind === "demo") {
        screen.append(copy);
        demoScene = createDemoScene(screen, tone);
        tone(220,.2,.07);
    } else {
        const vault=document.createElement("div");vault.className="vault-doors";
        for(const side of ["left","right"]) {
            const panel=document.createElement("div");panel.className="vault-door "+side;
            const art=document.createElement("canvas");art.width=art.height=252;
            if(!drawPhoto(art.getContext("2d"),19,0,0,252)) panel.classList.add("vault-fallback");
            else panel.append(art);
            vault.append(panel);
        }
        const brand=document.createElement("span");brand.className="intro-final-label";brand.textContent="THE LUXURY HEIST";
        copy.prepend(brand);
        screen.append(vault,copy);
        tone(90,.38,.14);tone(196,.65,.07,.15);tone(294,.6,.07,.25);tone(392,.7,.08,.35);
    }
}
function closeIntro() {
    cancelAnimationFrame(frame);
    if(dialog.open)dialog.close();
}
function resetIntro() {
    cancelAnimationFrame(frame);
    elapsed=0;sceneIndex=-1;lastTick=-1;paused=false;start=performance.now();
    $("introPause").textContent="Pause";
    $("introPause").setAttribute("aria-pressed","false");
    dialog.classList.remove("intro-paused");
    if(!dialog.open)dialog.showModal();
    renderScene(0);
    frame=requestAnimationFrame(animate);
}
function animate(now) {
    if(!dialog.open || paused) return;
    elapsed=Math.min(duration,now-start);
    const current=Math.min(scenes.length-1,scenes.findIndex(s=>elapsed<s.until)===-1?scenes.length-1:scenes.findIndex(s=>elapsed<s.until));
    if(current!==sceneIndex)renderScene(current);
    if (demoScene && scenes[current].kind === "demo") {
        const sceneStart = current === 0 ? 0 : scenes[current-1].until;
        demoScene.update(elapsed - sceneStart);
    }
    const second=Math.floor(elapsed/1000);
    if(second!==lastTick){lastTick=second; if(current===0) tone(140,.04,.10);}
    const progress=elapsed/duration*100;
    const progressbar=dialog.querySelector(".intro-progress");
    progressbar.firstElementChild.style.width=progress+"%";
    progressbar.setAttribute("aria-valuenow",String(Math.floor(progress)));
    if(elapsed<duration)frame=requestAnimationFrame(animate);
    else closeIntro();
}
$("introSkip").addEventListener("click",closeIntro);
$("introEnter").addEventListener("click",()=>{closeIntro();window.location.href="play.html";});
$("introPause").addEventListener("click",()=>{
    if(!dialog.open)return;
    paused=!paused;
    dialog.classList.toggle("intro-paused",paused);
    $("introPause").textContent=paused?"Resume":"Pause";
    $("introPause").setAttribute("aria-pressed",String(paused));
    if(paused)cancelAnimationFrame(frame);
    else{start=performance.now()-elapsed;frame=requestAnimationFrame(animate);}
});
$("introAudio").addEventListener("click",async()=>{
    sound=!sound;
    if(sound){
        const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;
        if(Audio) {
            try { context ||= new Audio(); await context.resume(); if(sound)tone(330,.18,.08); }
            catch {sound=false;}
        } else sound=false;
    }
    $("introAudio").textContent=sound?"Sound on":"Sound off";
    $("introAudio").setAttribute("aria-pressed",String(sound));
});
dialog.addEventListener("cancel",event=>{event.preventDefault();closeIntro();});
dialog.addEventListener("close",()=>{cancelAnimationFrame(frame);$("replayIntro").focus({preventScroll:true});});
$("replayIntro").addEventListener("click",resetIntro);
await loadProductArt();
showCollection();
let seen=false;
try { seen=sessionStorage.getItem("vault-run-cinematic-demo")==="seen";sessionStorage.setItem("vault-run-cinematic-demo","seen"); } catch {}
if(!seen && !motion.matches)resetIntro();
