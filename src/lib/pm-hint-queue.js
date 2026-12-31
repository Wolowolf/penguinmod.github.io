// Editor-only subscriptions. Share one hook per property across fields, restore
// the original descriptor on last use, and never replace project data with proxies.
const sources = new WeakMap();

const subscribe = (object, key, listener, method) => {
    let keys = sources.get(object);
    if (!keys) sources.set(object, keys = new Map());
    let source = keys.get(key);
    if (!source) {
        const original = Object.getOwnPropertyDescriptor(object, key);
        if (original ? !original.configurable : !Object.isExtensible(object)) return;
        const listeners = new Set();
        const notify = detail => {
            for (const fn of listeners) fn(detail);
        };
        let restore;
        if (method) {
            const fn = object[key];
            const wrapped = function (...args) {
                const result = fn.apply(this, args);
                notify(args[0]);
                return result;
            };
            Object.defineProperty(object, key, {value: wrapped, writable: true, configurable: true});
            restore = () => {
                if (object[key] !== wrapped) return;
                if (original) Object.defineProperty(object, key, original);
                else delete object[key];
            };
        } else {
            // AudioParam.value is a native accessor. Preserve both its setter
            // and its readback (the audio engine stores a single-precision value).
            const inherited = !original && Object.getOwnPropertyDescriptor(Object.getPrototypeOf(object) || {}, key);
            const accessor = original || inherited;
            if (accessor && !accessor.writable && !accessor.set) return;
            let value = object[key];
            let assigned = false;
            const listSignal = key === '_monitorUpToDate' || key === '_value';
            // Both the replacement and in-place mutation signals must share
            // the same previous length (replace with [1], then pop back to []).
            if (listSignal) keys.listLength = object._value?.length;
            const get = accessor && accessor.get ? () => accessor.get.call(object) : () => value;
            const set = next => {
                const previous = get();
                if (accessor && accessor.set) accessor.set.call(object, next);
                else value = next;
                assigned = true;
                // A list can stay dirty across several operations. Length is
                // the only dependency, so replacing or sorting items is free.
                if (listSignal) {
                    if (keys.listLength === object._value?.length) return;
                    keys.listLength = object._value?.length;
                    notify();
                } else if (previous !== get()) notify();
            };
            Object.defineProperty(object, key, {get, set, configurable: true,
                enumerable: original ? original.enumerable : false});
            restore = () => {
                if (Object.getOwnPropertyDescriptor(object, key)?.set !== set) return;
                if (original) {
                    if ('value' in original) original.value = value;
                    Object.defineProperty(object, key, original);
                } else {
                    delete object[key];
                    if (assigned && !inherited) object[key] = value;
                }
            };
        }
        source = {listeners, restore};
        keys.set(key, source);
    }
    source.listeners.add(listener);
    return () => {
        source.listeners.delete(listener);
        if (!source.listeners.size) {
            keys.delete(key);
            source.restore();
        }
    };
};

// Reconcile dependencies even if two selected variables have the same value.
// A single scheduled frame drains all dirty fields. No callback runs while idle.
export default function makeHintQueue (update) {
    const pending = new Set();
    const subscriptions = new WeakMap();
    let frame = null;
    const flush = () => {
        frame = null;
        const fields = Array.from(pending);
        pending.clear();
        for (const field of fields) if (subscriptions.has(field)) update(field);
    };
    const unwatch = field => {
        const old = subscriptions.get(field);
        if (!old) return;
        for (const item of old) item.remove();
        subscriptions.delete(field);
        if (pending.delete(field) && !pending.size && frame !== null) {
            cancelAnimationFrame(frame);
            frame = null;
        }
    };
    const track = (field, read) => {
        const previous = subscriptions.get(field) || [];
        const next = [];
        const depend = (object, key, method = false, filter) => {
            if (!object) return;
            const matches = item => item.object === object && item.key === key && item.filter === filter;
            if (next.some(matches)) return;
            const existing = previous.find(matches);
            if (existing) {
                next.push(existing);
                return;
            }
            const remove = subscribe(object, key, detail => {
                if (filter !== undefined && filter !== detail) return;
                pending.add(field);
                if (frame === null) frame = requestAnimationFrame(flush);
            }, method);
            if (remove) next.push({object, key, filter, remove});
        };
        const result = read(depend);
        for (const item of previous) if (!next.includes(item)) item.remove();
        if (next.length) subscriptions.set(field, next);
        else subscriptions.delete(field);
        return result;
    };
    return {track, unwatch};
}
