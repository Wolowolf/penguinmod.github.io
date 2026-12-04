// Desktop fork (section 383): the editor's thorough automatic hitbox fits. Every sprite costume without shapes of its
// own and without a fit for its current picture is fitted in the background: the renderer samples the costume (its
// job), workers (most of the cores) search every level in parallel (scratch-render pm-hitbox-fit.js, the same search
// the engine's quick fit makes, with more starts and rounds), the sets no other beats on both cost and error are
// kept for this session (so the paint editor's level slider switches at once), and the costume's level takes its set,
// saved in the costume (vm.pmSetCostumeAutoFit), which touching then uses in the editor and in games. The open
// costume of the paint editor's hitbox mode goes first.
import {PM_HITBOX_COSTS, pmFitHitboxWorkerSource, pmHitboxPrice, pmParetoHitbox, pmPickHitbox} from 'scratch-render/src/pm-hitbox-fit.js';
import {DEFAULT_LEVEL} from 'scratch-render/src/pm-hitbox-trace.js';

const LEVELS = [];
for (let level = 1; level <= 20; level++) LEVELS.push(level);
// Search rounds per level in each worker
const ROUNDS = 6;

class HitboxFitter {
    constructor (vm) {
        this.vm = vm;
        this.done = new Map(); // costume key -> {fit: the renderer's job, solutions}
        this.queue = [];
        this.busy = false;
        this.workers = null;
        this.waiting = new Map();
        this.nextId = 0;
        this.listeners = new Set();
        this.timer = null;
        vm.on('targetsUpdate', () => this.scanSoon());
    }

    /** The automatic hitbox a costume asks for ({level, key, fit}), or null when it has shapes of its own. */
    autoEntry (costume) {
        const shapes = costume.hitboxes;
        if (!Array.isArray(shapes)) return {level: DEFAULT_LEVEL};
        if (shapes.length !== 1 || !shapes[0] || shapes[0].type !== 'auto') return null;
        const level = Number(shapes[0].level);
        return {level: level >= 1 && level <= 20 ? level : DEFAULT_LEVEL, key: shapes[0].key, fit: shapes[0].fit};
    }

    scanSoon () {
        clearTimeout(this.timer);
        this.timer = setTimeout(() => this.scan(), 300);
    }

    /** Fit (or take from this session's fits) every sprite costume whose fit is missing or for another picture. */
    scan () {
        const renderer = this.vm.renderer;
        if (!renderer) return;
        for (const target of this.vm.runtime.targets) {
            if (!target.isOriginal || target.isStage) continue;
            for (const costume of target.sprite.costumes) {
                const entry = this.autoEntry(costume);
                if (!entry || typeof costume.skinId !== 'number') continue;
                const key = this.vm.pmCostumeHitboxKey(costume);
                if (entry.fit && entry.key === key) continue;
                const done = this.done.get(key);
                if (done) this.apply(costume, done, entry.level);
                else if (!this.queue.includes(costume)) this.queue.push(costume);
            }
        }
        this.next();
    }

    apply (costume, done, level) {
        const pick = pmPickHitbox(done.solutions, level);
        if (pick) this.vm.pmSetCostumeAutoFit(costume, level, this.vm.renderer.pmHitboxFitShapes(done.fit, pick.shapes));
    }

    /**
     * The thorough fit of a costume at a level, when this session has it; else the costume is fitted next.
     * @param {object} costume - the costume
     * @param {number} level - 1 (tight) .. 20 (cheap)
     * @returns {?Array<object>} the shapes (costume units around the rotation center, y up), or null for now
     */
    shapesFor (costume, level) {
        const done = this.done.get(this.vm.pmCostumeHitboxKey(costume));
        if (done) {
            const pick = pmPickHitbox(done.solutions, level);
            return pick ? this.vm.renderer.pmHitboxFitShapes(done.fit, pick.shapes) : [];
        }
        const at = this.queue.indexOf(costume);
        if (at > 0) this.queue.splice(at, 1);
        if (at !== 0) this.queue.unshift(costume);
        this.next();
        return null;
    }

    /**
     * Be told when a costume's thorough fit is done.
     * @param {function} listener - (costume) -> nothing
     * @returns {function} to stop
     */
    onFit (listener) {
        this.listeners.add(listener);
        return () => this.listeners.delete(listener);
    }

    pool () {
        if (this.workers === null) {
            this.workers = [];
            if (typeof Worker === 'undefined') return this.workers;
            const count = Math.max(1, Math.min(8, (navigator.hardwareConcurrency || 2) - 2));
            try {
                const url = URL.createObjectURL(new Blob([pmFitHitboxWorkerSource()], {type: 'text/javascript'}));
                for (let i = 0; i < count; i++) {
                    const worker = new Worker(url);
                    worker.onmessage = e => {
                        const resolve = this.waiting.get(e.data.id);
                        this.waiting.delete(e.data.id);
                        if (resolve) resolve(e.data.result);
                    };
                    this.workers.push(worker);
                }
            } catch (e) {
                this.workers = [];
            }
        }
        return this.workers;
    }

    next () {
        if (this.busy || !this.queue.length) return;
        const costume = this.queue.shift();
        const renderer = this.vm.renderer;
        const key = this.vm.pmCostumeHitboxKey(costume);
        const workers = this.pool();
        const fit = workers.length && typeof costume.skinId === 'number' ? renderer.pmHitboxFitJob(costume.skinId) : null;
        if (!fit) {
            this.next();
            return;
        }
        this.busy = true;
        // Each worker searches every n-th level (with its own starts); their sets are merged
        const jobs = workers.map((worker, index) => new Promise(resolve => {
            const id = this.nextId++;
            this.waiting.set(id, resolve);
            worker.postMessage({id, job: {
                mask: fit.job.mask, w: fit.job.w, h: fit.job.h, polygons: fit.job.polygons,
                prices: LEVELS.filter((level, k) => k % workers.length === index).map(pmHitboxPrice),
                rounds: ROUNDS, polish: true, tidy: true, seed: index + 1, costs: PM_HITBOX_COSTS
            }});
        }));
        Promise.all(jobs).then(results => {
            let all = [];
            for (const result of results) all = all.concat(result.solutions);
            const done = {fit, solutions: pmParetoHitbox(all)};
            this.done.set(key, done);
            this.busy = false;
            // still the same picture and still automatic: its level takes its set
            const entry = this.autoEntry(costume);
            if (entry && this.vm.pmCostumeHitboxKey(costume) === key) this.apply(costume, done, entry.level);
            for (const listener of this.listeners) listener(costume);
            this.next();
        });
    }
}

export default HitboxFitter;
