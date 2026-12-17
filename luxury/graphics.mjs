// Original game illustrations, drawn directly with Canvas.
// Photo-style collectible art is bundled locally, with the original Canvas drawings as fallback.
import { PRODUCT_ATLAS } from "./product-art.mjs";

let productAtlas;
let productArtPromise;
export function loadProductArt() {
    if (!productArtPromise) productArtPromise = new Promise(resolve => {
        const image = new Image();
        const timeout = setTimeout(() => resolve(false), 2500);
        image.onload = () => { clearTimeout(timeout); productAtlas = image; resolve(true); };
        image.onerror = () => { clearTimeout(timeout); resolve(false); };
        image.src = PRODUCT_ATLAS;
    });
    return productArtPromise;
}

export function drawPhoto(ctx, id, x, y, size) {
    if (!productAtlas || !Number.isInteger(id) || id < 0 || id > 19) return false;
    const w = productAtlas.naturalWidth / 5, h = productAtlas.naturalHeight / 4;
    ctx.drawImage(productAtlas, (id % 5)*w, Math.floor(id/5)*h, w, h, x, y, size, size);
    return true;
}

function shape(ctx, points, fill, stroke = null, width = 1) {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const point of points.slice(1)) ctx.lineTo(...point);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = width;
        ctx.stroke();
    }
}

function rounded(ctx, x, y, w, h, radius, fill, stroke = null) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 1;
        ctx.stroke();
    }
}

function line(ctx, points, color, width = 1) {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const point of points.slice(1)) ctx.lineTo(...point);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = "round";
    ctx.stroke();
}

function circle(ctx, x, y, radius, fill, stroke = null, width = 1) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = width;
        ctx.stroke();
    }
}

// Each sprite uses a 40 x 40 coordinate system.
function sprite(ctx, x, y, size, draw) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size / 40, size / 40);
    draw(ctx);
    ctx.restore();
}

const gold = "#efcf87";
const light = "#fff4d6";
const shadow = "#211019";

function bag(ctx, color, edge, kind) {
    // Handles
    ctx.beginPath();
    ctx.arc(20, 14, 6.5, Math.PI, 0);
    ctx.strokeStyle = edge;
    ctx.lineWidth = 3;
    ctx.stroke();

    if (kind === "birkin") {
        shape(ctx, [[8,15],[32,15],[35,33],[5,33]], color, edge);
        shape(ctx, [[8,15],[32,15],[29,22],[11,22]], edge, shadow);
        line(ctx, [[9,22],[31,22]], gold, 1);
        rounded(ctx, 17, 20, 6, 5, 1, gold);
        circle(ctx, 20, 22.5, 1, shadow);
    } else if (kind === "chanel") {
        rounded(ctx, 5, 15, 30, 18, 3, "#33232a", gold);
        for (let i=8;i<33;i+=6) {
            line(ctx, [[i,17],[Math.min(i+14,33),31]], "#8d6570", 0.8);
            line(ctx, [[i,31],[Math.min(i+14,33),17]], "#8d6570", 0.8);
        }
        rounded(ctx, 6, 15, 28, 8, 3, "#503340", "#99727a");
        rounded(ctx, 17, 20, 6, 4, 1, gold);
    } else {
        rounded(ctx, 7, 12, 26, 22, 3, color, edge);
        line(ctx, [[12,14],[12,31]], edge, 1.6);
        line(ctx, [[28,14],[28,31]], edge, 1.6);
        rounded(ctx, 17, 17, 6, 4, 1, gold);
        if (kind === "dior") {
            for (let i=11;i<30;i+=5) line(ctx, [[i,23],[i,31]], edge, 0.8);
            circle(ctx, 31, 19, 2, gold);
        } else {
            shape(ctx, [[16,15],[24,15],[20,21]], gold);
        }
    }
}

function heel(ctx, color, sparkle) {
    // Narrow stiletto heel, arched upper and pointed toe.
    shape(ctx, [[9,7],[15,8],[16,16],[21,22],[29,26],[36,29],
        [31,33],[19,31],[12,25],[9,25],[8,34],[5,34],[5,13]],
        color, "#f4b4bc");
    line(ctx, [[10,11],[14,18],[21,26],[31,30]], "#ffe1e3", 1.2);
    if (sparkle) {
        for (const [x,y] of [[11,12],[16,21],[22,26],[28,29]]) {
            circle(ctx,x,y,1.5,light);
        }
    }
}

function watch(ctx) {
    rounded(ctx, 15, 3, 10, 34, 4, "#ae814c", gold);
    for (let y=7;y<35;y+=4) line(ctx,[[16,y],[24,y]],gold,1);
    rounded(ctx, 10, 11, 20, 19, 5, gold, "#8e6336");
    rounded(ctx, 13, 14, 14, 13, 3, "#2e312e", light);
    line(ctx, [[20,16],[20,20],[24,22]], light, 1.5);
    circle(ctx, 20, 20, 1.4, gold);
    circle(ctx, 31, 20, 1.5, gold);
}

function bracelet(ctx) {
    ctx.beginPath();
    ctx.ellipse(20,20,13,10,0,0,Math.PI*2);
    ctx.strokeStyle="#987242";
    ctx.lineWidth=7;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(20,19,13,10,0,0,Math.PI*2);
    ctx.strokeStyle=gold;
    ctx.lineWidth=4;
    ctx.stroke();
    for (const [x,y] of [[9,18],[17,10],[27,12],[31,22],[20,29]]) {
        circle(ctx,x,y,1.5,"#7f5a36");
        line(ctx,[[x-1,y],[x+1,y]],light,.6);
    }
}

function necklace(ctx) {
    ctx.beginPath();
    ctx.moveTo(7,6);
    ctx.bezierCurveTo(6,27,12,34,20,34);
    ctx.bezierCurveTo(28,34,34,27,33,6);
    ctx.strokeStyle=gold;
    ctx.lineWidth=2;
    ctx.stroke();
    for (const [x,y] of [[9,15],[12,25],[20,34],[28,25],[31,15]]) {
        circle(ctx,x-2,y,2.4,light,gold,.7);
        circle(ctx,x+2,y,2.4,light,gold,.7);
        circle(ctx,x,y-2,2.4,light,gold,.7);
        circle(ctx,x,y+2,2.4,light,gold,.7);
        circle(ctx,x,y,1.5,"#e6d4ae");
    }
}

function ring(ctx) {
    circle(ctx,20,25,10,"#222027",gold,4);
    shape(ctx,[[12,13],[16,7],[24,7],[28,13],[20,23]],
        "#aff3fb","#ecffff");
    line(ctx,[[12,13],[28,13]],"#fff",1);
    line(ctx,[[16,7],[20,23],[24,7]],"#649cae",.8);
}

function perfume(ctx) {
    rounded(ctx,10,12,20,24,2,"#800020","#d47b8c");
    rounded(ctx,15,3,10,10,1,"#450a16","#a64a61");
    rounded(ctx,13,18,14,11,1,"#c9a76a");
    line(ctx,[[16,21],[24,21]],"#450a16",1);
    line(ctx,[[16,25],[24,25]],"#450a16",1);
    line(ctx,[[12,15],[12,33]],"#e57385",1);
}

export function drawProduct(ctx, item, x, y, size = 40) {
    sprite(ctx, x, y, size, c => {
        // Photo-style art on the boutique display. Preserve the old drawings as fallback.
        c.save();
        c.beginPath();
        c.roundRect(2, 2, 36, 36, 5);
        c.clip();
        const photo = drawPhoto(c, item.id, 2, 2, 36);
        c.restore();
        if (photo) {
            c.beginPath(); c.roundRect(2,2,36,36,5);
            c.strokeStyle = "#986674"; c.lineWidth = .7; c.stroke();
            return;
        }
        // Boutique display mat beneath each collectible.
        rounded(c, 2, 2, 36, 36, 5, "#22171d", "#583340");
        line(c, [[5,35],[35,35]], "#9f6d75", 1);
        switch (item.id) {
            case 0: bag(c,"#a45c43","#d3946b","birkin"); break;
            case 1: heel(c,"#801830",false); break;
            case 2: watch(c); break;
            case 3: bracelet(c); break;
            case 4: bag(c,"#30232a","#97707b","chanel"); break;
            case 5: necklace(c); break;
            case 6: bag(c,"#d0a18d","#f4d6bb","dior"); break;
            case 7: heel(c,"#c3abc4",true); break;
            case 8: ring(c); break;
            case 9: bag(c,"#631e35","#cf8fa3","prada"); break;
            case 10: bag(c,"#b6a18b","#e8d4b6","birkin"); break;
            case 11: bag(c,"#365c49","#9fbd96","prada"); break;
            case 12: heel(c,"#212121",false); break;
            case 13: heel(c,"#bb8b7b",true); break;
            case 14: bracelet(c); break;
            case 15: watch(c); break;
            case 16:
                circle(c,12,13,4,light,gold);
                circle(c,28,13,4,light,gold);
                line(c,[[12,17],[12,24]],gold,2);
                line(c,[[28,17],[28,24]],gold,2);
                shape(c,[[7,24],[12,20],[17,24],[12,33]],light,gold);
                shape(c,[[23,24],[28,20],[33,24],[28,33]],light,gold);
                break;
            case 17: bag(c,"#946c51","#dfb98b","dior"); break;
            case 18: perfume(c); break;
            default: circle(c,20,20,8,gold);
        }
    });
}

// Gold shield makes the police uniform identifiable at small grid sizes.
function badge(c,x,y,scale=1) {
    c.save(); c.translate(x,y); c.scale(scale,scale);
    shape(c,[[0,-3],[3,-2],[3,1],[0,4],[-3,1],[-3,-2]],"#f4ca68","#8a521f",.6);
    circle(c,0,0,1.1,"#fff0a9");
    c.restore();
}

export function drawCharacter(ctx, x, y, size = 40, guard = false, facing = 0) {
    sprite(ctx, x, y, size, c => {
        // A high-contrast police danger tile, shared by game and landing preview.
        if (guard) {
            rounded(c,1,1,38,38,4,"#253e65","#73baff",1.7);
            c.fillStyle="#c74766"; c.fillRect(2,3,2,34);
            c.fillStyle="#7fcfff"; c.fillRect(36,3,2,34);
            c.strokeStyle="#dceeff"; c.lineWidth=.65;
            c.strokeRect(4,4,32,32);
        }
        c.beginPath(); c.ellipse(20,35,13,3,0,0,Math.PI*2);
        c.fillStyle="#050507"; c.fill();
        const suit=guard?"#18345c":"#08090d";
        const trim=guard?"#8bb6e8":"#7f8591";
        // Dark tactical trousers and boots.
        rounded(c,12,24,7.5,11,2,suit,trim);
        rounded(c,20.5,24,7.5,11,2,suit,trim);
        rounded(c,10,32,10,4,1,"#08090c","#6c7485");
        rounded(c,20,32,10,4,1,"#08090c","#6c7485");
        // Jacket, sleeves and belt.
        rounded(c,9,15,22,14,4,suit,trim);
        rounded(c,6.5,17,5.5,11,2,suit,trim);
        rounded(c,28,17,5.5,11,2,suit,trim);
        rounded(c,10,25,20,3,1,"#05070a",trim);
        rounded(c,18.5,25,3,2.5,.6,guard?"#e3bd63":"#838a95");
        if (guard) {
            // Police cap, face, shoulder bars, gold shield and chest ID.
            rounded(c,13,5,14,13,4,"#e3b79a","#684739");
            rounded(c,9,3,22,7,2,"#0c2346","#9bc8f2");
            rounded(c,10,9,20,3,1,"#050d21","#6c97cd");
            badge(c,20,6.5,.63);
            circle(c,16.5,13.6,1,"#152337");
            circle(c,23.5,13.6,1,"#152337");
            line(c,[[18,16],[22,16]],"#885c50",.7);
            line(c,[[10,16],[14,16]],"#f5d67b",1.7);
            line(c,[[26,16],[30,16]],"#f5d67b",1.7);
            shape(c,[[17,16],[20,19],[23,16]],"#b3cbe5");
            badge(c,26,20,.75);
            rounded(c,12,19,5,2,0.5,"#d5e6fd");
            rounded(c,11,22,6,2.7,.7,"#102a50","#6590bb");
        } else {
            // Black hood, full balaclava, a narrow eye opening, gloves and bag.
            rounded(c,10,2.5,20,17,7,"#08090d","#8b909c");
            rounded(c,12.5,8,15,7,2.5,"#ceb39d","#03050a");
            rounded(c,12,14,16,5,2,"#030409","#444955");
            rounded(c,14,9.5,5,3,1,"#171b24");
            rounded(c,21,9.5,5,3,1,"#171b24");
            circle(c,16.5,10.8,.65,"#f7f3e7");
            circle(c,23.5,10.8,.65,"#f7f3e7");
            line(c,[[19,17],[19,24]],"#737e90",.8);
            line(c,[[12,16],[27,26]],"#8b919e",1.3);
            rounded(c,24,22.5,7.5,7,2,"#171a22","#a4a9b4");
            rounded(c,7,25,5,3,1,"#030409","#80838b");
            rounded(c,28,25,5,3,1,"#030409","#80838b");
        }
        if (facing !== 0 && !guard) {
            const side = facing > 0 ? 35 : 5;
            circle(c,side,7,1.3,"#f5e4bd");
        }
    });
}

export function drawCabinet(ctx, x, y, size = 40) {
    sprite(ctx,x,y,size,c=>{
        rounded(c,1,1,38,38,4,"#230a13","#a64a61");
        rounded(c,4,4,32,32,3,"#5d2133","#c79883");
        rounded(c,7,7,26,26,2,"#29232d","#9c7782");
        // Glass reflection and a decorative display stand.
        shape(c,[[8,8],[19,8],[8,19]],"#69505e");
        line(c,[[10,11],[27,11]],"#bd9ba6",1);
        line(c,[[10,30],[30,30]],"#734657",1);
        rounded(c,15,17,10,11,2,"#3d303a","#ad8a76");
        circle(c,20,16,3,"#cfaa76",light);
        rounded(c,17,35,6,2,1,gold);
    });
}

export function drawFloor(ctx, x, y, size = 40, alternate = false) {
    ctx.fillStyle = alternate ? "#1c1419" : "#171015";
    ctx.fillRect(x,y,size,size);
    ctx.strokeStyle="#3a242d";
    ctx.lineWidth=.65;
    ctx.strokeRect(x+.3,y+.3,size-.6,size-.6);
}

export function productThumb(item, size = 34) {
    const thumb = document.createElement("canvas");
    thumb.width = 80;
    thumb.height = 80;
    thumb.className = "product-thumb";
    thumb.style.width = size+"px";
    thumb.style.height = size+"px";
    thumb.setAttribute("aria-hidden","true");
    drawProduct(thumb.getContext("2d"),item,0,0,80);
    return thumb;
}

// Original synthesized sound effects.
let audioContext;
let muted = false;
let activeSiren = null;
let sirenGeneration = 0;

export function stopSiren() {
    sirenGeneration++;
    if (!activeSiren) return;
    try { activeSiren.gain.gain.setTargetAtTime(.0001,audioContext.currentTime,.025); activeSiren.osc.stop(audioContext.currentTime+.10); } catch {}
    activeSiren = null;
}
export function setMuted(value) { muted = value; if (muted) stopSiren(); }

function captureSiren() {
    const t=audioContext.currentTime;
    const osc=audioContext.createOscillator(), gain=audioContext.createGain();
    osc.type="triangle";
    osc.frequency.setValueAtTime(540,t);
    for (let i=0;i<3;i++) {
        osc.frequency.linearRampToValueAtTime(980,t+i*.7+.35);
        osc.frequency.linearRampToValueAtTime(540,t+(i+1)*.7);
    }
    gain.gain.setValueAtTime(.0001,t);
    gain.gain.exponentialRampToValueAtTime(.125,t+.06);
    gain.gain.setValueAtTime(.125,t+1.95);
    gain.gain.exponentialRampToValueAtTime(.0001,t+2.15);
    osc.connect(gain).connect(audioContext.destination);
    osc.start(t); osc.stop(t+2.17);
    activeSiren={osc,gain};
    osc.onended=()=>{if(activeSiren?.osc===osc)activeSiren=null;osc.disconnect();gain.disconnect();};
}

export function playSound(name) {
    if (muted) return;
    const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Audio) return;
    try {
        audioContext ||= new Audio();
        if(name==="siren") stopSiren();
        const generation=sirenGeneration;
        const schedule = () => {
            if (muted) return;
            if (name==="siren") {
                if(generation===sirenGeneration) captureSiren();
                return;
            }
            const cues = {
                start: [[330,0,.08],[440,.08,.10]],
                pickup: [[660,0,.10],[880,.10,.14]],
                drop: [[420,0,.12]],
                fail: [[220,0,.18],[140,.15,.28]],
                escape: [[440,0,.12],[554,.12,.12],[659,.24,.12],[880,.36,.24]],
                restart: [[392,0,.12],[523,.12,.15]]
            };
            for (const [frequency, delay, duration] of cues[name] || []) {
                const start = audioContext.currentTime + delay;
                const osc = audioContext.createOscillator();
                const gain = audioContext.createGain();
                osc.type = "sine";
                osc.frequency.value = frequency;
                gain.gain.setValueAtTime(.001,start);
                gain.gain.exponentialRampToValueAtTime(.10,start+.015);
                gain.gain.exponentialRampToValueAtTime(.001,start+duration);
                osc.connect(gain).connect(audioContext.destination);
                osc.start(start);
                osc.stop(start+duration+.02);
            }
        };
        if (audioContext.state === "suspended") {
            audioContext.resume().then(schedule).catch(()=>{});
        } else schedule();
    } catch (_) {
        // Audio is optional; the game remains playable if it is unavailable.
    }
}
