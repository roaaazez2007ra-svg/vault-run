// Opening sequence and photo collection. The game/knapsack logic stays in engine.mjs.
import { LOOT } from "./engine.mjs?v=police-voice1";
import { createDemoScene, DEMO_DURATION } from "./demo.mjs?v=police-voice1";
import { drawProduct, drawPhoto, loadProductArt } from "./graphics.mjs?v=police-voice1";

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
let timelineDuration=duration, narrationFailed=false;
let demoScene = null;
let start=0,elapsed=0,sceneIndex=-1,frame=0,paused=false,sound=true,playRequest=0,autoplayBlocked=false;
const motion=window.matchMedia("(prefers-reduced-motion: reduce)");
const narration=$("introNarration"), ambience=$("introAmbience"), caption=$("introCaption");
const audioStatus=$("introAudioStatus"); 
narration.volume=.91;
ambience.volume=.70;
narration.preservesPitch=true;
ambience.preservesPitch=true;
const captions=[
    [
        120,
        2220,
        "The vault is waiting."
    ],
    [
        2420,
        5220,
        "Nineteen treasures. One backpack."
    ],
    [
        5470,
        8180,
        "Every kilogram counts."
    ],
    [
        8470,
        11200,
        "Choose your treasure wisely."
    ],
    [
        11400,
        14550,
        "Move with the arrows. Press E to collect."
    ],
    [
        14600,
        17830,
        "Avoid the police and obstacles."
    ],
    [
        17900,
        21130,
        "Dynamic programming finds the best haul."
    ],
    [
        21180,
        24480,
        "Reach a green exit. Press space to escape."
    ],
    [
        24530,
        25880,
        "Time is running out."
    ],
    [
        26130,
        29450,
        "Make your move. Vault Run."
    ]
];
let displayedCaption="";
function updateCaption(ms) {
    const words=captions.find(([a,b])=>ms>=a && ms<b)?.[2] || "";
    if(words!==displayedCaption){displayedCaption=words;caption.textContent=words;}
}
function soundLabel(){
    $("introAudio").textContent=sound?(autoplayBlocked?"Enable sound":narrationFailed?"Mute music":"Mute narration"):"Enable narration";
    $("introAudio").setAttribute("aria-pressed",String(sound && !autoplayBlocked));
}
function showAudioStatus(message){
    audioStatus.textContent=message;
    audioStatus.hidden=!message;
}
function silence() {
    playRequest++;
    narration.pause();
    ambience.pause();
}
function visualTime(ms) { return Math.min(duration,ms*duration/timelineDuration); }
function seekTrack(track, time) {
    if(track.readyState<1) return;
    try{
        const target=Number.isFinite(track.duration)?Math.min(time,Math.max(0,track.duration-.04)):time;
        if(Math.abs(track.currentTime-target)>.14)track.currentTime=target;
    }catch {}
}
function configureNarration() {
    if (!Number.isFinite(narration.duration) || narration.duration<=0) return;
    // Retain the approved pitch and natural pacing; scale the visual clock
    // to fit the full hosted recording instead of cutting off the final words.
    const rate=Math.max(.85,Math.min(1.10,narration.duration/(duration/1000)));
    const oldVisual=visualTime(elapsed);
    narration.playbackRate=rate;
    timelineDuration=narration.duration/rate*1000;
    elapsed=oldVisual*timelineDuration/duration;
    start=performance.now()-elapsed;
    ambience.playbackRate=Math.max(.5,Math.min(2,duration/timelineDuration));
    seekTrack(narration,elapsed*rate/1000);
    seekTrack(ambience,visualTime(elapsed)/1000);
}
function voiceUnavailable() {
    narrationFailed=true; narration.pause();
    if(sound && dialog.open && !autoplayBlocked)showAudioStatus("Narration unavailable. Music and captions will continue.");
    soundLabel();
}
narration.addEventListener("loadedmetadata",()=>{
    if(sound && dialog.open)configureNarration();
});
narration.addEventListener("error",voiceUnavailable);
function startNarration() {
    if(!sound || !dialog.open || paused) return;
    const request=++playRequest;
    autoplayBlocked=false;
    narration.muted=false;
    ambience.muted=false;
    showAudioStatus("");
    soundLabel();
    function playbackError(error,isVoice) {
        if(request!==playRequest || !sound || !dialog.open)return;
        if(error && error.name==="NotAllowedError") {
            // Browsers may require a user gesture before playing audible media.
            autoplayBlocked=true;
            showAudioStatus("Sound is enabled. Tap the intro to hear it from the beginning.");
            soundLabel();
        } else if(isVoice) {
            voiceUnavailable();
        } else if(narrationFailed && !autoplayBlocked) {
            showAudioStatus("Audio unavailable. Captions will continue.");
        }
    }
    if(!narrationFailed && narration.readyState>=1) configureNarration();
    seekTrack(ambience,visualTime(elapsed)/1000);
    ambience.play().catch(error=>playbackError(error,false));
    if(narrationFailed){showAudioStatus("Narration unavailable. Music and captions will continue.");return;}
    seekTrack(narration,elapsed*narration.playbackRate/1000);
    narration.play().catch(error=>playbackError(error,true));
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

    } else if(scene.kind==="products") {
        const products=document.createElement("div");
        products.className="reveal-products";
        scene.ids.forEach(id=>products.append(productCard(id,true)));
        screen.append(copy,products);

    } else if (scene.kind === "demo") {
        screen.append(copy);
        demoScene = createDemoScene(screen);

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

    }
}
function closeIntro() {
    cancelAnimationFrame(frame);
    silence();
    if(dialog.open)dialog.close();
}
function resetIntro(withSound=true) {
    cancelAnimationFrame(frame);
    silence(); sound=withSound; autoplayBlocked=false; soundLabel();
    timelineDuration=duration;
    elapsed=0;sceneIndex=-1;paused=false;start=performance.now();
    if(withSound && narrationFailed){
        narrationFailed=false; narration.load();
    }
    showAudioStatus(""); soundLabel();
    if(withSound && narration.readyState>=1)configureNarration();
    updateCaption(0);
    $("introPause").textContent="Pause";
    $("introPause").setAttribute("aria-pressed","false");
    dialog.classList.remove("intro-paused");
    if(!dialog.open)dialog.showModal();
    renderScene(0);
    startNarration();
    frame=requestAnimationFrame(animate);
}
function animate(now) {
    if(!dialog.open || paused) return;
    elapsed=Math.min(timelineDuration,now-start);
    const visual=visualTime(elapsed);
    const current=Math.min(scenes.length-1,scenes.findIndex(s=>visual<s.until)===-1?scenes.length-1:scenes.findIndex(s=>visual<s.until));
    if(current!==sceneIndex)renderScene(current);
    if (demoScene && scenes[current].kind === "demo") {
        const sceneStart = current === 0 ? 0 : scenes[current-1].until;
        demoScene.update(visual - sceneStart);
    }
    updateCaption(visual);
    if(sound) {
        const voiceTarget=elapsed*narration.playbackRate/1000;
        if(!narrationFailed && !narration.paused && narration.readyState>=2 && Math.abs(narration.currentTime-voiceTarget)>.6)seekTrack(narration,voiceTarget);
        if(!ambience.paused && ambience.readyState>=2 && Math.abs(ambience.currentTime-visual/1000)>.6)seekTrack(ambience,visual/1000);
    }
    const progress=elapsed/timelineDuration*100;
    const progressbar=dialog.querySelector(".intro-progress");
    progressbar.firstElementChild.style.width=progress+"%";
    progressbar.setAttribute("aria-valuenow",String(Math.floor(progress)));
    if(elapsed<timelineDuration)frame=requestAnimationFrame(animate);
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
    if(paused){cancelAnimationFrame(frame);silence();}
    else{start=performance.now()-elapsed;startNarration();frame=requestAnimationFrame(animate);}
});
$("introAudio").addEventListener("click",()=>{
    if(sound && !autoplayBlocked){sound=false;silence();showAudioStatus("");soundLabel();}
    else resetIntro(true); // Replay from the beginning so no spoken instruction is missed.
});
dialog.addEventListener("click",event=>{
    if(sound && autoplayBlocked && !event.target.closest("button"))resetIntro(true);
});
dialog.addEventListener("cancel",event=>{event.preventDefault();closeIntro();});
dialog.addEventListener("close",()=>{cancelAnimationFrame(frame);silence();$("replayIntro").focus({preventScroll:true});});
$("replayIntro").addEventListener("click",()=>resetIntro(true));
const artReady=loadProductArt();
if(!motion.matches)resetIntro(true);
await artReady;
showCollection();
