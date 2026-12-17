// Algorithms and map generation (independent of the interface).
export const COLS = 15;
export const ROWS = 11;
export const CELL = 40;
export const key = (x, y) => y * COLS + x;
export const position = k => ({ x: k % COLS, y: Math.floor(k / COLS) });
export const START = key(7, 9);
export const EXITS = [key(0, 5), key(14, 5)];

export const LOOT = [
    { name: "Hermès Birkin", weight: 4, value: 25000, icon: "👜" },
    { name: "Dagger Heels", weight: 2, value: 1500, icon: "👠" },
    { name: "Bvlgari Serpenti Watch", weight: 1, value: 30000, icon: "⌚" },
    { name: "Cartier Love Bracelet", weight: 1, value: 7000, icon: "💎" },
    { name: "Chanel Classic Flap", weight: 3, value: 10000, icon: "👜" },
    { name: "Van Cleef Alhambra", weight: 1, value: 8000, icon: "📿" },
    { name: "Dior Lady Bag", weight: 3, value: 12000, icon: "👜" },
    { name: "Jimmy Choo Crystal Heels", weight: 2, value: 4500, icon: "👠" },
    { name: "Tiffany Diamond Ring", weight: 2, value: 16000, icon: "💍" },
    { name: "Prada Galleria", weight: 3, value: 5500, icon: "👜" },
    { name: "Loro Piana Extra Pocket", weight: 3, value: 6000, icon: "👜" },
    { name: "Gucci Jackie", weight: 3, value: 4500, icon: "👜" },
    { name: "Saint Laurent Opyum Heels", weight: 2, value: 2000, icon: "👠" },
    { name: "Valentino Rockstud Heels", weight: 2, value: 1800, icon: "👠" },
    { name: "Messika Move Bracelet", weight: 1, value: 14000, icon: "💎" },
    { name: "Rolex Datejust", weight: 2, value: 18000, icon: "⌚" },
    { name: "Harry Winston Earrings", weight: 1, value: 45000, icon: "💎" },
    { name: "Dior Saddle Bag", weight: 3, value: 7500, icon: "👜" },
    { name: "Tom Ford Lost Cherry", weight: 1, value: 3500, icon: "🧴" }
];
export function sum(items) {
    return items.reduce((total, item) => ({
        totalWeight: total.totalWeight + item.weight,
        totalValue: total.totalValue + item.value
    }), { totalWeight: 0, totalValue: 0 });
}
const result = selected => ({ selected, ...sum(selected) });

// Greedy: sort by value/weight, then take each item if it fits.
// Time O(n log n); not guaranteed optimal for 0/1 knapsack.
export function greedy(items, capacity) {
    const sorted = [...items].sort((a,b) => b.value/b.weight - a.value/a.weight);
    const selected = [];
    let weight = 0;
    for (const item of sorted) {
        if (weight + item.weight <= capacity) {
            selected.push(item);
            weight += item.weight;
        }
    }
    return result(selected);
}

// Brute force: visit every subset using recursive include/exclude decisions.
// Time O(n * 2^n) upper bound with copying; exact optimum.
export function brute(items, capacity) {
    let best = [], bestValue = 0;
    const chosen = [];
    function visit(i, weight, value) {
        if (i === items.length) {
            if (weight <= capacity && value > bestValue) {
                bestValue = value;
                best = [...chosen];
            }
            return;
        }
        visit(i + 1, weight, value);
        chosen.push(items[i]);
        visit(i + 1, weight + items[i].weight, value + items[i].value);
        chosen.pop();
    }
    visit(0, 0, 0);
    return result(best);
}

// Fisher-Yates shuffle: O(n).
export function shuffle(items, random = Math.random) {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
}

// Randomized search: try random packing orders and retain the best.
// Time O(attempts * n); no guarantee of optimality.
export function randomized(items, capacity, attempts = 500, random = Math.random) {
    let best = result([]);
    for (let trial = 0; trial < attempts; trial++) {
        let weight = 0;
        const selected = [];
        for (const item of shuffle(items, random)) {
            if (weight + item.weight <= capacity) {
                selected.push(item);
                weight += item.weight;
            }
        }
        const candidate = result(selected);
        if (candidate.totalValue > best.totalValue) best = candidate;
    }
    return best;
}

// Dynamic programming: D[i][c] = max(skip, take).
// Time and space O(n * capacity) for integer weights/capacities.
export function dp(items, capacity) {
    const table = Array.from({length: items.length + 1}, () => Array(capacity + 1).fill(0));
    for (let i = 1; i <= items.length; i++) {
        const {weight, value} = items[i - 1];
        for (let c = 0; c <= capacity; c++) {
            const skip = table[i - 1][c];
            const take = weight <= c ? value + table[i - 1][c - weight] : 0;
            table[i][c] = Math.max(skip, take);
        }
    }
    const selected = [];
    let c = capacity;
    for (let i = items.length; i > 0; i--) {
        if (table[i][c] !== table[i - 1][c]) {
            selected.push(items[i - 1]);
            c -= items[i - 1].weight;
        }
    }
    return { ...result(selected.reverse()), table };
}

export function neighbors(k, walls) {
    const {x, y} = position(k);
    return [[x+1,y],[x-1,y],[x,y+1],[x,y-1]]
        .filter(([a,b]) => a >= 0 && a < COLS && b >= 0 && b < ROWS)
        .map(([a,b]) => key(a,b)).filter(next => !walls.has(next));
}

// Breadth-first search: shortest path in an unweighted grid, O(V+E).
export function bfs(start, end, walls) {
    const valid = k => Number.isInteger(k) && k >= 0 && k < COLS*ROWS && !walls.has(k);
    if (!valid(start) || !valid(end)) return null;
    const queue = [start], previous = new Map([[start, null]]);
    for (let i = 0; i < queue.length; i++) {
        const current = queue[i];
        if (current === end) {
            const path = [];
            for (let k = end; k !== null; k = previous.get(k)) path.push(k);
            return path.reverse();
        }
        for (const next of neighbors(current, walls)) {
            if (!previous.has(next)) {
                previous.set(next, current);
                queue.push(next);
            }
        }
    }
    return null;
}

export function shortestExit(start, walls) {
    return EXITS.map(end => bfs(start,end,walls)).filter(Boolean)
        .sort((a,b) => a.length-b.length)[0] || null;
}

const fixedWalls = [[3,2],[3,3],[3,4],[6,5],[7,5],[8,5],[11,7],[11,8]];
const fixedItems = [
    [2,1],[5,3],[9,2],[12,4],[4,8],[13,9],
    [1,3],[6,1],[10,3],[13,1],[2,7],[6,7],
    [9,8],[12,10],[1,9],[10,10],[8,2],[4,10],[5,6]
];
export function makeLevel(difficulty, randomMap, random = Math.random) {
    const guardCount = difficulty;
    let walls = new Set(fixedWalls.map(([x,y]) => key(x,y)));
    const reserved = new Set([START, ...EXITS]);
    if (randomMap) {
        walls = new Set();
        const candidates = shuffle(Array.from({length:COLS*ROWS},(_,i)=>i)
            .filter(k => !reserved.has(k)), random);
        // Add a wall only if all remaining floor cells still connect.
        for (const k of candidates) {
            walls.add(k);
            const reachable = new Set([START]), queue = [START];
            for (let i=0;i<queue.length;i++) {
                for (const next of neighbors(queue[i],walls)) {
                    if (!reachable.has(next)) { reachable.add(next); queue.push(next); }
                }
            }
            if (reachable.size !== COLS*ROWS-walls.size) walls.delete(k);
            if (walls.size >= 12 + 5*difficulty) break;
        }
    }
    const available = shuffle(Array.from({length:COLS*ROWS},(_,i)=>i)
        .filter(k => !walls.has(k) && !reserved.has(k)), random);
    const count = LOOT.length;
    const items = LOOT.slice(0,count).map((item,i) => ({
        ...item, id:i, cell:randomMap ? available[i] : key(...fixedItems[i])
    }));
    const occupied = new Set(items.map(i=>i.cell));
    const safe = available.filter(k => !occupied.has(k) && bfs(START,k,walls)?.length >= 7);
    const guards = safe.slice(0,guardCount);
    return { walls, items, guards };
}
