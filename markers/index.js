/* GTA Markers: collections and images stay in this browser. No account or write API. */
(() => {
    "use strict";

    const $ = id => document.getElementById(id);
    const GAMES = {4: "IV", 5: "V", 6: "VI"};
    const TILES = {
        4: {original: "Original", elevation: "Elevation"},
        5: {satellite: "Satellite", hybrid: "Hybrid", terrain: "Terrain", roadmap: "Roadmap", radar: "Radar"},
        6: {day: "Carte en jeu — Jour (GTADB)", "yanis,18": "Reconstruction communautaire — Yanis V18", "yanis,15": "Reconstruction communautaire — Yanis V15", "dupzor,51": "Reconstruction communautaire — DupZor V51"}
    };
    const MARKER_ICONS = Object.fromEntries(`1010_murals_blip ahol_street_art_blip ambrosia_raceway_blip ammu_nations_blip animal_crackers_blip arcade_machines_blip atm_towables_blip atms_blip banks_blip bars_blip base_jumps_blip basketball_hoops_blip big_banks_blip blip_ambient_drugs_package blip_ambient_treasure_chest book_swaps_blip bus_stops_blip cafes_takeout_blip car_washes_blip casual_street_blip clubs_blip cocaine_flamingos_blip contacts_blip convenience_stores_blip criminals_blip curiosities_blip delights_blip easter_eggs_blip electric_chargers_blip electronics_blip fast_food_blip ferry_terminals_blip final_chapter_blip fishing_hotspots_blip footwear_blip formal_blip garages_blip gas_stations_blip gellhorn_raceway_blip golf_courses_blip gyms_blip hair_beauty_blip hamlet_boone_speedway_blip high_end_jewelry_stores_blip hit_n_run_vc_blip hot_dog_stands_blip ice_cream_blip jack_of_hearts_blip kentons_treasures_blip kingfishers_blip knife_flights_blip kolt_associates_blip la_polilla_negra_blip landmarks_blip liquor_stores_blip low_end_jewelry_stores_blip luxury_watches_blip m7_blip magazines_blip meditations_blip meteorites_blip mini_golf_courses_blip mod_shops_blip moses_vehicles_blip nine1nine_blip no_flusher_tags_blip pawn_shops_blip pay_n_spray_blip payday_loans_blip pool_tables_blip ptt_youngin_blip purchasable_garages_blip racing_challenges_blip racing_introductions_blip random_encounters_blip randy_vehicles_blip rental_vehicles_blip safes_blip san4san_blip scoop_containers_blip sculptures_blip shooting_ranges_blip souvenir_swimwear_blip sportswear_blip standout_vehicles_blip street_food_blip stunt_jumps_blip tattoos_blip the_guardia_brothers_blip thrift_blip thrillbilly_mud_club_blip top_fun_drones_blip train_stations_blip under_bridges_blip underwater_discoveries_blip unique_playlists_blip`.split(" ").map(id => [id, {
        path: `icons/${id}.png`,
        label: id.replace(/_blip$/, "").replaceAll("_", " ").replace(/\b\w/g, letter => letter.toLocaleUpperCase())
    }]));
    MARKER_ICONS.cross_blip = {path: "icons/cross_blip.svg", label: "Croix"};
    const MARKER_COLORS = {
        beige: {label: "Beige", hex: "e5d3aa"}, black: {label: "Noir", hex: "24232b"}, blue: {label: "Bleu", hex: "3489e8"},
        burgundy: {label: "Bordeaux", hex: "a83d62"}, coral: {label: "Corail", hex: "ff7065"}, cream: {label: "Crème", hex: "f4ead1"},
        cyan: {label: "Cyan", hex: "37cddd"}, emerald: {label: "Émeraude", hex: "12b982"}, gold: {label: "Or", hex: "ffc84c"},
        green: {label: "Vert", hex: "50b76b"}, indigo: {label: "Indigo", hex: "7163df"}, lavender: {label: "Lavande", hex: "b995e9"},
        lime: {label: "Citron vert", hex: "c8e85a"}, magenta: {label: "Magenta", hex: "e257a3"}, orange: {label: "Orange", hex: "f18b39"},
        pink: {label: "Rose", hex: "f18bb5"}, purple: {label: "Violet", hex: "8a62ce"}, red: {label: "Rouge", hex: "ec4e59"},
        teal: {label: "Turquoise", hex: "37b9aa"}, white: {label: "Blanc", hex: "f5f1eb"}, yellow: {label: "Jaune", hex: "efd74e"}
    };
    const DEFAULTS = {4: {x: 0, y: 0, z: 1}, 5: {x: -4000, y: 2000, z: 1}, 6: {x: -4000, y: 2000, z: 1}};
    const nextId = records => {
        const used = new Set(records.map(record => record.id));
        let id = 1;
        while (used.has(id)) id++;
        return id;
    };
    const hasCoordinates = item => Array.isArray(item.coordinates) && item.coordinates.length === 2 && item.coordinates.every(Number.isFinite);
    const now = () => Math.floor(Date.now() / 1000);
    const imagePath = item => `images/${item.game}/M${item.id}.jpg`;
    const emptyText = value => { const text = value.trim(); return text === "?" ? "" : text; };
    const alphabetic = (a, b) => a < b ? -1 : a > b ? 1 : 0;
    const unique = values => [...new Set(values)].sort(alphabetic);
    const markerTypes = markers => unique(markers.map(item => emptyText(item.type)).filter(Boolean))
        .sort((a, b) => alphabetic(a.toLowerCase(), b.toLowerCase()) || alphabetic(a, b));
    const tagsFrom = text => [...new Set(text.split(",").map(tag => tag.trim()).filter(Boolean))];
    const hex = value => Math.floor(value * .75).toString(16).padStart(2, "0");
    const date = timestamp => new Date(timestamp * 1000).toLocaleString("sv-SE", {hour12: false});
    const bytes = size => size < 1024 * 1024 ? `${(size / 1024).toFixed(0)} KB` : `${(size / 1024 / 1024).toFixed(1)} MB`;

    async function nameColor(name) {
        const hash = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(name));
        return [...new Uint8Array(hash).slice(-3)].map(hex).join("");
    }

    function typeColors(markers) {
        const types = markerTypes(markers);
        return new Map(types.map((type, i) => {
            const h = i * 6 / types.length;
            const x = 255 * (1 - Math.abs(h % 2 - 1));
            const rgb = [[255,x,0], [x,255,0], [0,255,x], [0,x,255], [x,0,255], [255,0,x]][Math.floor(h)];
            return [type, rgb.map(hex).join("")];
        }));
    }

    function element(tag, text, className) {
        const el = document.createElement(tag);
        if (text !== undefined) el.textContent = text;
        if (className) el.className = className;
        return el;
    }

    function iconPath(icon, prefix = "") {
        return `${prefix}${MARKER_ICONS[icon]?.path || MARKER_ICONS.landmarks_blip.path}`;
    }

    function iconNode(icon, className = "markerSvg") {
        const image = element("img");
        const iconFile = `${icon}`.replace(/^.*\//, "");
        const iconId = iconFile.replace(/\.(?:png|svg)$/i, "");
        image.src = iconPath(iconId);
        image.alt = ""; image.className = className; image.draggable = false;
        return image;
    }

    function button(text, action, className) {
        const el = element("button", text, className);
        el.type = "button";
        el.addEventListener("click", () => safely(action));
        return el;
    }

    function field(label, input) {
        const el = element("label", undefined, "field");
        el.append(element("span", label), input);
        return el;
    }

    function input(value, type = "text") {
        const el = element("input");
        el.type = type;
        el.value = value;
        return el;
    }

    class Repository {
        async open() {
            this.db = await new Promise((resolve, reject) => {
                const request = indexedDB.open("gtadb-markers", 2);
                request.onupgradeneeded = event => {
                    if (event.oldVersion === 0) {
                        request.result.createObjectStore("collections", {keyPath: "id"});
                        request.result.createObjectStore("images");
                        return;
                    }
                    // Upgrade development data atomically, retaining marker IDs and images.
                    const images = request.transaction.objectStore("images");
                    request.transaction.objectStore("collections").openCursor().onsuccess = event => {
                        const cursor = event.target.result;
                        if (!cursor) return;
                        const saved = cursor.value;
                        saved.markers = saved.markers.map(legacyMarker);
                        for (const item of saved.markers.filter(item => item.image)) {
                            const oldKey = [saved.id, item.id];
                            images.get(oldKey).onsuccess = event => {
                                if (event.target.result) images.put(event.target.result, [saved.id, item.game, item.id]);
                                images.delete(oldKey);
                            };
                        }
                        cursor.update(saved);
                        cursor.continue();
                    };
                };
                request.onsuccess = () => resolve(request.result);
                request.onerror = () => reject(request.error);
                request.onblocked = () => notify("Close other Markers tabs to finish opening the database.", true);
            });
            this.db.onversionchange = () => {
                this.db.close();
                notify("Markers has been updated. Reload this tab to continue.", true);
            };
            const collections = await this.all();
            if (!collections.length) await this.create("Ma carte");
        }
        read(store, key) {
            return new Promise((resolve, reject) => {
                const tx = this.db.transaction(store);
                const request = key === undefined ? tx.objectStore(store).getAll() : tx.objectStore(store).get(key);
                request.onsuccess = () => resolve(request.result);
                request.onerror = () => reject(request.error);
            });
        }
        async all() { return (await this.read("collections")).map(item => ({...item, zones: Array.isArray(item.zones) ? item.zones : []})); }
        async get(id) { const item = await this.read("collections", id); return item ? {...item, zones: Array.isArray(item.zones) ? item.zones : []} : item; }
        image(collectionId, game, markerId) { return this.read("images", [collectionId, game, markerId]); }
        transaction(action) {
            return new Promise((resolve, reject) => {
                const tx = this.db.transaction(["collections", "images"], "readwrite");
                let result;
                let failure;
                const finish = value => { result = value; };
                const fail = error => { failure = error; tx.abort(); };
                tx.oncomplete = () => resolve(result);
                tx.onabort = tx.onerror = () => reject(failure || tx.error || new Error("Impossible d’enregistrer ce changement dans la base locale."));
                try { action(tx, finish, fail); } catch (error) { fail(error); }
            });
        }
        create(name, markers = [], images = new Map(), zones = []) {
            return this.transaction((tx, finish) => {
                const store = tx.objectStore("collections");
                store.getAll().onsuccess = event => {
                    const collection = {id: nextId(event.target.result), name, markers, zones};
                    store.add(collection);
                    for (const item of markers.filter(item => item.image)) {
                        const blob = images.get(imagePath(item));
                        if (blob) tx.objectStore("images").put(blob, [collection.id, item.game, item.id]);
                    }
                    finish(collection);
                };
            });
        }
        update(id, change) {
            return this.transaction((tx, finish, fail) => {
                const store = tx.objectStore("collections");
                store.get(id).onsuccess = event => {
                    try {
                        const collection = event.target.result;
                        if (!collection) throw new Error("This collection was removed in another tab.");
                        change(collection, tx.objectStore("images"));
                        store.put(collection);
                        finish(collection);
                    } catch (error) { fail(error); }
                };
            });
        }
        remove(id) {
            return this.transaction((tx, finish, fail) => {
                const store = tx.objectStore("collections");
                store.getAll().onsuccess = event => {
                    const collections = event.target.result;
                    if (collections.length <= 1) return fail(new Error("Keep at least one collection."));
                    store.delete(id);
                    const range = IDBKeyRange.bound([id, 0], [id, Number.MAX_SAFE_INTEGER]);
                    tx.objectStore("images").delete(range);
                    finish(collections.filter(collection => collection.id !== id));
                };
            });
        }
    }


    // Local equivalent of the landmarks API. The UI uses the same asynchronous
    // add/edit/remove response flow; only the transport is IndexedDB instead of fetch.
    function legacyMarker(item) {
        const clean = {id: item.id, game: item.game, name: emptyText(item.name), description: typeof item.description === "string" ? item.description : "", type: emptyText(item.type), tags: [...item.tags],
            icon: MARKER_ICONS[item.icon] ? item.icon : "landmarks_blip", iconScale: Number.isFinite(item.iconScale) ? item.iconScale : 1,
            coordinates: Number.isFinite(item.x) && Number.isFinite(item.y) ? [item.x, item.y] : null,
            modified: Math.floor(item.modifiedAt / 1000)};
        if (MARKER_COLORS[item.color]) clean.color = item.color;
        if (item.image || item.photo) clean.image = item.image || item.photo;
        return clean;
    }

    function applyMarkerEdit(target, key, value, timestamp = now()) {
        if (key === "ig_coordinates") {
            const missing = value === null || (Array.isArray(value) && value.length === 0);
            if (!missing && (!Array.isArray(value) || value.length !== 2 || value.some(n => !Number.isFinite(n) || Math.abs(n) > 16000))) {
                throw new Error("Invalid marker coordinates.");
            }
            target.coordinates = missing ? null : [...value];
        } else if (key === "image") {
            if (value === null) delete target.image;
            else {
                if (!value || !(value.blob instanceof Blob) || value.blob.type !== "image/jpeg" ||
                    !Number.isInteger(value.width) || !Number.isInteger(value.height) ||
                    value.width < 1 || value.width > 3840 || value.height < 1 || value.height > 2160) throw new Error("Invalid marker image.");
                target.image = {width: value.width, height: value.height, size: value.blob.size};
            }
        } else if (key === "tags") {
            if (!Array.isArray(value) || value.some(tag => typeof tag !== "string" || tag.includes(","))) throw new Error("Invalid marker tags.");
            target.tags = [...new Set(value)];
        } else if (key === "icon") {
            if (typeof value !== "string" || !Object.hasOwn(MARKER_ICONS, value)) throw new Error("Pictogramme invalide.");
            target.icon = value;
        } else if (key === "color") {
            if (typeof value !== "string" || !Object.hasOwn(MARKER_COLORS, value)) throw new Error("Couleur invalide.");
            target.color = value;
        } else if (key === "iconScale") {
            if (!Number.isFinite(value) || value < .7 || value > 2) throw new Error("Taille d’icône invalide.");
            target.iconScale = value;
        } else if (key === "name" || key === "type" || key === "description") {
            if (typeof value !== "string") throw new Error("Invalid marker text.");
            if (key === "description" && value.length > 400) throw new Error("La description est trop longue.");
            target[key] = emptyText(value);
        } else throw new Error("Unknown marker field.");
        target.modified = timestamp;
    }

    class LocalAPI {
        constructor(repository) { this.repository = repository; }
        async getMarkers(collectionId) {
            const collection = await this.repository.get(collectionId);
            if (!collection) throw new Error("This collection no longer exists.");
            return {status: "ok", data: collection.markers, collection};
        }
        async addMarker(collectionId, game, coordinates, name = "", description = "", icon = "landmarks_blip", color = "pink", iconScale = 1) {
            if (![4,5,6].includes(game)) throw new Error("Unknown GTA game.");
            let id, data;
            const collection = await this.repository.update(collectionId, saved => {
                id = nextId(saved.markers.filter(item => item.game === game));
                const timestamp = now();
                data = {id, game, name: emptyText(name), description: String(description).slice(0, 400), type: "", tags: [],
                    icon: MARKER_ICONS[icon] ? icon : "landmarks_blip", color: MARKER_COLORS[color] ? color : "pink", iconScale: Number.isFinite(iconScale) ? Math.max(.7, Math.min(2, iconScale)) : 1, modified: timestamp};
                applyMarkerEdit(data, "ig_coordinates", coordinates, timestamp);
                saved.markers.push(data);
            });
            return {status: "ok", id, data, collection};
        }
        async editMarker(collectionId, game, id, key, value) {
            let data;
            const collection = await this.repository.update(collectionId, (saved, images) => {
                data = saved.markers.find(item => item.id === id && item.game === game);
                if (!data) throw new Error("This marker was removed in another tab.");
                applyMarkerEdit(data, key, value);
                if (key === "image") {
                    if (value === null) images.delete([collectionId, game, id]);
                    else images.put(value.blob, [collectionId, game, id]);
                }
            });
            return {status: "ok", id, data, collection};
        }
        async removeMarker(collectionId, game, id) {
            const collection = await this.repository.update(collectionId, (saved, images) => {
                saved.markers = saved.markers.filter(item => item.id !== id || item.game !== game);
                images.delete([collectionId, game, id]);
            });
            return {status: "ok", id, collection};
        }
    }

    function markerByline(item, sort) {
        if (sort === "type") return item.type || "?";
        if (sort === "tags") return item.tags.join(", ").toUpperCase() || "NONE";
        if (sort === "id") return "M" + item.id;
        if (sort === "x" || sort === "y") return hasCoordinates(item) ? item.coordinates.map(n => n.toFixed(3)).join(", ") : "?";
        return date(item.modified);
    }

    // ZIP32, stored entries: JPEGs are already compressed. No ZIP dependency or base64.
    const CRC_TABLE = Uint32Array.from({length: 256}, (_, i) => {
        let c = i;
        for (let bit = 0; bit < 8; bit++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        return c >>> 0;
    });
    function crc32(data) {
        let crc = 0xffffffff;
        for (const value of data) crc = CRC_TABLE[(crc ^ value) & 255] ^ (crc >>> 8);
        return (crc ^ 0xffffffff) >>> 0;
    }
    function header(size) {
        const data = new Uint8Array(size);
        return [data, new DataView(data.buffer)];
    }
    async function zip(entries) {
        if (entries.length > 65535) throw new Error("This collection exceeds the ZIP file-count limit.");
        const parts = [], central = [];
        let offset = 0, centralSize = 0;
        for (const [name, blob] of entries) {
            const filename = new TextEncoder().encode(name);
            const data = new Uint8Array(await blob.arrayBuffer());
            const crc = crc32(data);
            const [local, lv] = header(30);
            lv.setUint32(0, 0x04034b50, true);
            lv.setUint16(4, 20, true);
            lv.setUint16(6, 0x800, true);
            lv.setUint32(14, crc, true);
            lv.setUint32(18, data.length, true);
            lv.setUint32(22, data.length, true);
            lv.setUint16(26, filename.length, true);
            parts.push(local, filename, blob);
            const [entry, cv] = header(46);
            cv.setUint32(0, 0x02014b50, true);
            cv.setUint16(4, 20, true);
            cv.setUint16(6, 20, true);
            cv.setUint16(8, 0x800, true);
            cv.setUint32(16, crc, true);
            cv.setUint32(20, data.length, true);
            cv.setUint32(24, data.length, true);
            cv.setUint16(28, filename.length, true);
            cv.setUint32(42, offset, true);
            central.push(entry, filename);
            centralSize += entry.length + filename.length;
            offset += local.length + filename.length + data.length;
            if (offset + centralSize > 0xffffffff) throw new Error("This collection exceeds the 4 GB export limit.");
        }
        const [end, ev] = header(22);
        ev.setUint32(0, 0x06054b50, true);
        ev.setUint16(8, entries.length, true);
        ev.setUint16(10, entries.length, true);
        ev.setUint32(12, centralSize, true);
        ev.setUint32(16, offset, true);
        return new Blob([...parts, ...central, end], {type: "application/zip"});
    }

    async function unzip(file) {
        const tail = new Uint8Array(await file.slice(-65557).arrayBuffer());
        const tv = new DataView(tail.buffer);
        let end = tail.length - 22;
        while (end >= 0 && (tv.getUint32(end, true) !== 0x06054b50 || end + 22 + tv.getUint16(end + 20, true) !== tail.length)) end--;
        if (end < 0) throw new Error("This is not a valid collection archive.");
        const count = tv.getUint16(end + 10, true);
        const size = tv.getUint32(end + 12, true), offset = tv.getUint32(end + 16, true);
        if (tv.getUint16(end + 4, true) || tv.getUint16(end + 6, true) || size > 16 * 1024 * 1024 || offset + size > file.size - 22) throw new Error("Unsupported collection archive.");
        const central = new Uint8Array(await file.slice(offset, offset + size).arrayBuffer());
        const cv = new DataView(central.buffer), entries = new Map();
        let pos = 0;
        for (let i = 0; i < count; i++) {
            if (pos + 46 > central.length || cv.getUint32(pos, true) !== 0x02014b50) throw new Error("Damaged collection archive.");
            const nameLength = cv.getUint16(pos + 28, true);
            const name = new TextDecoder().decode(central.subarray(pos + 46, pos + 46 + nameLength));
            const length = cv.getUint32(pos + 24, true), compressed = cv.getUint32(pos + 20, true);
            const method = cv.getUint16(pos + 10, true), start = cv.getUint32(pos + 42, true), crc = cv.getUint32(pos + 16, true);
            if (entries.has(name) || cv.getUint16(pos + 8, true) & 1 || ![0, 8].includes(method)) throw new Error("Unsupported or duplicate archive entry.");
            if (length > 32 * 1024 * 1024 || start + 30 + compressed > offset) throw new Error("An archive entry is too large or damaged.");
            entries.set(name, async () => {
                const local = new DataView(await file.slice(start, start + 30).arrayBuffer());
                if (local.byteLength !== 30 || local.getUint32(0, true) !== 0x04034b50) throw new Error("Damaged archive entry.");
                const dataStart = start + 30 + local.getUint16(26, true) + local.getUint16(28, true);
                if (dataStart + compressed > offset) throw new Error("Damaged archive entry.");
                let blob = file.slice(dataStart, dataStart + compressed);
                if (method === 8) {
                    const reader = blob.stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
                    const parts = [];
                    let total = 0;
                    try {
                        while (true) {
                            const {value, done} = await reader.read();
                            if (done) break;
                            total += value.length;
                            if (total > length) { await reader.cancel(); throw new Error("Damaged compressed entry."); }
                            parts.push(value);
                        }
                    } finally { reader.releaseLock(); }
                    blob = new Blob(parts);
                }
                const data = new Uint8Array(await blob.arrayBuffer());
                if (data.length !== length || crc32(data) !== crc) throw new Error("The collection file is damaged (checksum mismatch).");
                return blob;
            });
            pos += 46 + nameLength + cv.getUint16(pos + 30, true) + cv.getUint16(pos + 32, true);
        }
        return entries;
    }

    async function decodeImage(blob) {
        const url = URL.createObjectURL(blob), image = new Image();
        image.src = url;
        try { await image.decode(); return image; }
        catch { throw new Error("This image could not be opened. Choose a JPEG, PNG, WebP, or another supported image."); }
        finally { URL.revokeObjectURL(url); }
    }

    async function prepareImage(blob, keepJpeg = false) {
        const image = await decodeImage(blob);
        const scale = Math.min(1, 3840 / image.naturalWidth, 2160 / image.naturalHeight);
        const width = Math.max(1, Math.round(image.naturalWidth * scale));
        const height = Math.max(1, Math.round(image.naturalHeight * scale));
        if (keepJpeg && scale === 1 && blob.type === "image/jpeg") return {blob, width, height, size: blob.size};
        const canvas = document.createElement("canvas");
        canvas.width = width; canvas.height = height;
        const context = canvas.getContext("2d");
        context.fillStyle = "#fff";
        context.fillRect(0, 0, width, height);
        context.drawImage(image, 0, 0, width, height);
        const jpeg = await new Promise(resolve => canvas.toBlob(resolve, "image/jpeg", .85));
        canvas.width = canvas.height = 0;
        if (!jpeg) throw new Error("Could not prepare this image.");
        return {blob: jpeg, width, height, size: jpeg.size};
    }

    const repository = new Repository();
    const api = new LocalAPI(repository);
    let collection, collections = [], maps, selected = null, selectedZoneId = null, game = 6, view, markersHidden = false;
    let zoneDrawMode = false, zoneDraftPoints = null, zoneComposerPoints = null, zoneDraftValues = null, zoneEditId = null, zoneHoverPoint = null, zonesLayer = null, zoneRenderFrame = null;
    let placeLabels = {regions: [], cities: [], districts: []};
    let detailSignature;
    let appliedFind = "";
    let writeQueue = Promise.resolve(), pendingWrites = 0, pendingImages = 0, writeRevision = 0;
    let markerColors = new Map();
    let dialogLayer, activeDialog = null, dialogKind = null, dialogCleanup = null;
    let aboutSection = "À propos", settingsSection = "Carte", focus = "map";
    let lastCoordinates = null;
    let busy = false, applyingHash = false, renderRevision = 0, noticeTimer, searchTimer, channel;
    let preferences = {theme: "light", markerColors: "name", mapColors: "rgb", accent: "vice", sort: "name", tileOverlays: 0,
        tiles: {4: "original", 5: "satellite", 6: "day"}, views: structuredClone(DEFAULTS)};
    const ACCENT_PALETTES = {
        vice: ["#e95b9f", "#62cbd2"],
        sunset: ["#ed8062", "#e6bd69"],
        ocean: ["#54abc4", "#8b9ee4"],
        orchid: ["#b477c5", "#de8bb3"]
    };

    function applyAccent() {
        if (!ACCENT_PALETTES[preferences.accent]) preferences.accent = "vice";
        const [primary, secondary] = ACCENT_PALETTES[preferences.accent] || ACCENT_PALETTES.vice;
        document.documentElement.style.setProperty("--accent", primary);
        document.documentElement.style.setProperty("--accent-secondary", secondary);
        document.documentElement.dataset.accent = ACCENT_PALETTES[preferences.accent] ? preferences.accent : "vice";
    }
    let activeCollectionId;

    function notify(message, error = false) {
        // Routine actions stay silent; only failures need the user's attention.
        if (!error) return;
        clearTimeout(noticeTimer);
        $("notice").textContent = message;
        $("notice").classList.toggle("error", error);
        $("notice").hidden = false;
        if (!error) noticeTimer = setTimeout(() => { $("notice").hidden = true; }, 6000);
    }

    async function safely(action) {
        try { return await action(); }
        catch (error) {
            console.error(error);
            notify(error.name === "QuotaExceededError" ? "Browser storage is full. Export a backup, then remove images or collections to free space. Your last change was not saved." : error.message || "Something went wrong.", true);
        }
    }

    async function operation(action) {
        if (busy) return;
        busy = true;
        document.body.setAttribute("aria-busy", "true");
        try { return await action(); }
        finally { busy = false; document.body.removeAttribute("aria-busy"); }
    }

    function savePreferences() {
        try { localStorage.setItem("gtadb-markers-preferences", JSON.stringify({...preferences, activeCollectionId: collection.id, game, mapChoiceVersion: 1})); }
        catch { /* Marker data remains in IndexedDB if preferences are unavailable. */ }
    }

    function announceChange() { channel?.postMessage({collectionId: collection.id}); }

    async function updateCollection(change) {
        await writeQueue;
        collection = await repository.update(collection.id, change);
        collections = await repository.all();
        announceChange();
        savePreferences();
        await render();
    }

    function marker() { return collection.markers.find(item => item.id === selected && item.game === game); }
    function leaveEditor() { return true; }

    function editMarker(id, key, value, collectionId = collection.id, markerGame = game) {
        const revision = ++writeRevision;
        const current = collection.id === collectionId && collection.markers.find(item => item.id === id && item.game === markerGame);
        if (current) applyMarkerEdit(current, key, value);
        pendingWrites++;
        const result = writeQueue.then(() => api.editMarker(collectionId, markerGame, id, key, value));
        writeQueue = result.catch(() => {});
        return result.then(async ret => {
            if (collection.id !== collectionId) return;
            if (revision === writeRevision) collection = ret.collection;
            announceChange();
            savePreferences();
            await render();
            if (key === "image" && selected === id && game === markerGame) await renderDetail();
            navigator.storage?.persist?.().catch(() => {});
        }).finally(() => { pendingWrites--; });
    }

    function writeHash() {
        if (applyingHash || !collection || !view) return;
        const hash = `#C${collection.id},${GAMES[game]},${[view.x, view.y, view.z].map(value => value.toFixed(3)).join(",")}${selected ? `,M${selected}` : ""}`;
        if (location.hash !== hash) history.replaceState(null, "", hash);
        preferences.views[game] = {...view};
        savePreferences();
    }

    function parseHash() {
        const values = location.hash.slice(1).split(",");
        let id;
        if (/^C[1-9]\d*$/.test(values[0])) id = Number(values.shift().slice(1));
        const version = Number(Object.keys(GAMES).find(key => GAMES[key] === values[0]));
        if (version) values.shift();
        const coordinates = values.slice(0, 3).map(Number);
        const validView = values.length >= 3 && coordinates.every(Number.isFinite);
        const chosen = /^M[1-9]\d*$/.test(values[3] || "") ? Number(values[3].slice(1)) : null;
        return {id, game: version || game, view: validView ? {x: Math.max(-16000, Math.min(16000, coordinates[0])), y: Math.max(-16000, Math.min(16000, coordinates[1])), z: Math.max(0, Math.min(7, coordinates[2]))} : null, selected: chosen};
    }

    async function readHash(initial = false) {
        if (busy && !initial) return;
        const state = parseHash();
        const target = collections.find(item => item.id === state.id);
        if (state.id && !target) {
            notify(`Collection C${state.id} is not in this browser. Import its file or choose a collection in Manage.`, true);
            if (initial) { configureMap(); await render(); }
            writeHash();
            return;
        }
        if (!initial && !leaveEditor()) { writeHash(); return; }
        applyingHash = true;
        try {
            if (target) collection = await repository.get(target.id);
            game = 6;
            view = state.game === 6 && state.view ? state.view : preferences.views[6];
            selected = state.game === 6 ? state.selected : null;
            if (selected && !marker()) { notify(`M${selected} is not in this collection for GTA ${GAMES[game]}.`); selected = null; }
            appliedFind = $("find").value = ""; $("filter").value = "all";
            configureMap();
            await render();
        } finally { applyingHash = false; }
        writeHash();
    }

    function configureMap() {
        $("game").value = game;
        preferences.tileOverlays = 0;
        document.title = `Leonida — ${collection.name} — GTA VI`;
        document.body.classList.remove("light", "dark", "michael", "amanda", "jimmy", "tracey");
        if (!["light", "dark"].includes(preferences.theme)) document.body.classList.add("light");
        document.body.classList.add(preferences.theme);
        maps.set({v: game, tileSet: preferences.tiles[game],
            colorScheme: preferences.mapColors, tileOverlays: preferences.tileOverlays, x: view.x, y: view.y, z: view.z, immediate: true});
    }

    function buildFilter(markers = []) {
        const old = $("filter").value || "all";
        const counts = new Map();
        for (const item of markers) counts.set(item.icon, (counts.get(item.icon) || 0) + 1);
        const icons = [...counts.keys()].sort((a, b) => (FRENCH_ICON_LABELS[a] || MARKER_ICONS[a]?.label || a).localeCompare(FRENCH_ICON_LABELS[b] || MARKER_ICONS[b]?.label || b, "fr"));
        const options = [{value: "all", label: "Tous les repères", count: markers.length}, ...icons.map(icon => ({value: `icon:${icon}`, icon, label: FRENCH_ICON_LABELS[icon] || MARKER_ICONS[icon]?.label || icon.replaceAll("_", " "), count: counts.get(icon)}))];
        const select = $("filter"); select.replaceChildren();
        for (const item of options) { const option = element("option", item.label); option.value = item.value; select.append(option); }
        select.value = options.some(item => item.value === old) ? old : "all";
        const list = $("filterChoiceList"); list.replaceChildren();
        for (const item of options) {
            const choice = element("button", undefined, "filterChoice");
            choice.type = "button"; choice.dataset.value = item.value;
            choice.dataset.search = `${item.label} ${item.icon || ""}`.toLocaleLowerCase();
            choice.setAttribute("role", "option"); choice.setAttribute("aria-selected", String(item.value === select.value));
            if (item.icon) choice.append(iconNode(item.icon, "filterChoiceIcon"));
            else choice.append(element("span", "TOUT", "filterChoiceAll"));
            choice.append(element("span", item.label, "filterChoiceName"), element("span", item.count, "filterChoiceCount"));
            choice.addEventListener("click", () => {
                select.value = item.value;
                $("filterPickerMenu").hidden = true;
                $("filterPickerToggle").setAttribute("aria-expanded", "false");
                select.dispatchEvent(new Event("change", {bubbles: true}));
            });
            list.append(choice);
        }
        updateFilterPicker(); filterChoiceSearch();
    }

    function updateFilterPicker() {
        const selected = $("filter").selectedOptions[0];
        const icon = selected?.value.startsWith("icon:") ? selected.value.slice(5) : null;
        $("filterCurrentIcon").replaceChildren();
        if (icon) $("filterCurrentIcon").append(iconNode(icon, "filterCurrentGlyph"));
        else $("filterCurrentIcon").append(element("span", "TOUT", "filterChoiceAll"));
        $("filterCurrentLabel").textContent = selected?.textContent || "Tous les repères";
        $("clearFilter").hidden = !icon;
    }

    function filterChoiceSearch() {
        const query = $("filterSearch").value.trim().toLocaleLowerCase();
        $("filterChoiceList").querySelectorAll(".filterChoice").forEach(choice => {
            choice.hidden = !!query && !choice.dataset.search.includes(query);
        });
    }

    function visibleMarkers(markers) {
        const query = appliedFind.toLocaleLowerCase(), filter = $("filter").value;
        const sort = preferences.sort;
        const result = markers.filter(item => {
            const iconSearchText = `${FRENCH_ICON_LABELS[item.icon] || MARKER_ICONS[item.icon]?.label || ""} ${item.icon || ""}`.replaceAll("_", " ");
            if (query && ![`M${item.id}`, item.name, item.type, iconSearchText, ...item.tags].join("\n").toLocaleLowerCase().includes(query)) return false;
            if (filter.startsWith("icon:") && item.icon !== filter.slice(5)) return false;
            if (filter === "typed") return !!item.type;
            if (filter === "untyped") return !item.type;
            if (filter === "tags") return !!item.tags.length;
            if (filter === "image") return !!item.image;
            if (filter === "no-image") return !item.image;
            if (filter === "no-tags") return !item.tags.length;
            if (filter === "coordinates") return hasCoordinates(item);
            if (filter === "no-coordinates") return !hasCoordinates(item);
            return true;
        });
        return result.sort((a, b) => {
            if (sort === "id") return a.id - b.id;
            if (sort === "x" || sort === "y") {
                const ac = hasCoordinates(a), bc = hasCoordinates(b);
                if (ac !== bc) return ac ? -1 : 1;
                return (ac ? (sort === "x" ? a.coordinates[0] - b.coordinates[0] : b.coordinates[1] - a.coordinates[1]) : 0) || a.id - b.id;
            }
            if (sort === "modified") return b.modified - a.modified || a.id - b.id;
            const av = sort === "tags" ? a.tags.join(", ") : a[sort];
            const bv = sort === "tags" ? b.tags.join(", ") : b[sort];
            const key = value => sort === "name" || sort === "type" ? (value || "?").toLocaleLowerCase().replace(/\?/g, "\uffff") : value;
            return alphabetic(key(av), key(bv)) || a.id - b.id;
        });
    }

    function zoneColor(value) { return /^#[0-9a-f]{6}$/i.test(value || "") ? value : "#E7549A"; }
    function zoneById(id) { return collection.zones.find(item => item.id === id); }
    function scheduleZoneRender() {
        if (zoneRenderFrame !== null) cancelAnimationFrame(zoneRenderFrame);
        zoneRenderFrame = requestAnimationFrame(() => { zoneRenderFrame = null; renderZonesLayer(); });
    }
    function screenPoint(coordinates, rect) {
        const point = maps.coordinatesToScreen(coordinates[0], coordinates[1]);
        return point && point.every(Number.isFinite) ? [point[0] - rect.left, point[1] - rect.top] : null;
    }
    function zoneCentroid(points) {
        let areaTwice = 0, x = 0, y = 0;
        for (let i = 0; i < points.length; i++) {
            const current = points[i], next = points[(i + 1) % points.length];
            const cross = current[0] * next[1] - next[0] * current[1];
            areaTwice += cross;
            x += (current[0] + next[0]) * cross;
            y += (current[1] + next[1]) * cross;
        }
        if (Math.abs(areaTwice) < 0.001) {
            return points.reduce((center, point) => [center[0] + point[0] / points.length, center[1] + point[1] / points.length], [0, 0]);
        }
        return [x / (3 * areaTwice), y / (3 * areaTwice)];
    }
    async function loadPlaceLabels() {
        try {
            const response = await fetch("place-labels.json", {cache: "force-cache"});
            if (!response.ok) return;
            const data = await response.json();
            placeLabels = {
                regions: Array.isArray(data.regions) ? data.regions : [],
                cities: Array.isArray(data.cities) ? data.cities : [],
                districts: Array.isArray(data.districts) ? data.districts : []
            };
            scheduleZoneRender();
        } catch { /* The map and personal markers still work if the optional labels file is unavailable. */ }
    }
    function renderPlaceLabels(rect) {
        if (game !== 6 || preferences.tiles[6] !== "day") return;
        const zoom = Number(maps.get()?.z ?? view?.z ?? 2.5);
        const candidates = [];
        if (zoom <= 3.25) candidates.push(...placeLabels.regions.map(label => ({...label, kind: "region"})));
        if (zoom >= 2.75 && zoom <= 4.65) candidates.push(...placeLabels.cities.map(label => ({...label, kind: "city"})));
        if (zoom >= 3.55) candidates.push(...placeLabels.districts.map(label => ({...label, kind: "district"})));
        const priority = {region: 0, city: 1, district: 2};
        candidates.sort((a, b) => priority[a.kind] - priority[b.kind] || b.count - a.count);
        const occupied = [];
        const visibleNames = new Set();
        for (const item of candidates) {
            if (visibleNames.has(item.name.toLocaleLowerCase("en"))) continue;
            const position = screenPoint([item.x, item.y], rect);
            if (!position || position[0] < -80 || position[1] < -28 || position[0] > rect.width + 80 || position[1] > rect.height + 28) continue;
            const size = item.kind === "district"
                ? Math.min(10.5, 8.8 + Math.max(0, zoom - 3.55) * .34)
                : item.kind === "city"
                    ? Math.min(13, 10.5 + Math.max(0, zoom - 2.75) * .55)
                    : Math.min(12.5, 10.5 + Math.max(0, 3.25 - zoom) * .55);
            const width = item.name.length * size * (item.kind === "district" ? .65 : .68);
            const bounds = {x: position[0] - width / 2, y: position[1] - size * .72, width, height: size * 1.44};
            const gap = item.kind === "district" ? 8 : 12;
            if (occupied.some(box => bounds.x < box.x + box.width + gap && bounds.x + bounds.width + gap > box.x && bounds.y < box.y + box.height + gap && bounds.y + bounds.height + gap > box.y)) continue;
            occupied.push(bounds);
            const label = document.createElementNS("http://www.w3.org/2000/svg", "text");
            label.classList.add("mapPlaceLabel", `mapPlace${item.kind[0].toUpperCase()}${item.kind.slice(1)}`);
            label.setAttribute("x", position[0]); label.setAttribute("y", position[1]);
            label.setAttribute("text-anchor", "middle"); label.setAttribute("dominant-baseline", "central");
            label.setAttribute("font-size", size.toFixed(1));
            label.textContent = item.name.toLocaleUpperCase("fr-FR");
            zonesLayer.append(label);
            visibleNames.add(item.name.toLocaleLowerCase("en"));
        }
    }
    function renderZonesLayer() {
        if (!zonesLayer || !maps) return;
        const rect = maps.element.getBoundingClientRect();
        zonesLayer.setAttribute("viewBox", `0 0 ${Math.max(1, rect.width)} ${Math.max(1, rect.height)}`);
        zonesLayer.replaceChildren();
        for (const zone of collection.zones) {
            if (zoneDrawMode && zone.id === zoneEditId) continue;
            const points = zone.points.map(point => screenPoint(point, rect));
            if (points.some(point => !point)) continue;
            const polygon = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
            polygon.classList.add("mapZone");
            polygon.classList.toggle("is-selected", zone.id === selectedZoneId);
            polygon.dataset.zoneId = zone.id;
            polygon.setAttribute("points", points.map(point => point.join(",")).join(" "));
            polygon.setAttribute("fill", zoneColor(zone.color));
            polygon.setAttribute("stroke", zoneColor(zone.color));
            polygon.setAttribute("aria-label", zone.name || "Zone sans titre");
            zonesLayer.append(polygon);

            const bounds = points.reduce((box, point) => ({
                minX: Math.min(box.minX, point[0]), maxX: Math.max(box.maxX, point[0]),
                minY: Math.min(box.minY, point[1]), maxY: Math.max(box.maxY, point[1])
            }), {minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity});
            const width = bounds.maxX - bounds.minX, height = bounds.maxY - bounds.minY;
            if ((zone.name || "").trim() && width >= 56 && height >= 28) {
                const center = zoneCentroid(points);
                const label = document.createElementNS("http://www.w3.org/2000/svg", "text");
                label.classList.add("mapZoneLabel");
                label.setAttribute("x", center[0]); label.setAttribute("y", center[1]);
                label.setAttribute("fill", "#fff7fc");
                label.setAttribute("text-anchor", "middle"); label.setAttribute("dominant-baseline", "central");
                label.setAttribute("font-size", String(Math.min(10, Math.max(8, Math.min(height * 0.17, width * 0.08)))));
                label.textContent = zone.name.trim();
                const maxLabelWidth = Math.min(width * 0.8, 220);
                if (label.textContent.length * 5.5 > maxLabelWidth) {
                    label.setAttribute("textLength", String(maxLabelWidth));
                    label.setAttribute("lengthAdjust", "spacingAndGlyphs");
                }
                zonesLayer.append(label);
            }
        }
        if (zoneDraftPoints?.length) {
            const draft = [...zoneDraftPoints];
            if (zoneHoverPoint && movingVertex !== null) draft[movingVertex] = zoneHoverPoint;
            else if (zoneHoverPoint && !zoneEditId) draft.push(zoneHoverPoint);
            const points = draft.map(point => screenPoint(point, rect)).filter(Boolean);
            if (points.length) {
                const line = document.createElementNS("http://www.w3.org/2000/svg", zoneDrawMode && zoneDraftPoints.length > 2 ? "polygon" : "polyline");
                line.classList.add("mapZoneDraft");
                line.setAttribute("points", points.map(point => point.join(",")).join(" "));
                line.setAttribute("fill", zoneDrawMode && zoneDraftPoints.length > 2 ? "rgba(231,84,154,.18)" : "none");
                line.setAttribute("stroke", zoneDraftValues?.color || "#E7549A");
                zonesLayer.append(line);
            }
            for (const [index, point] of zoneDraftPoints.entries()) {
                const screen = screenPoint(draft[index] ?? point, rect);
                if (!screen) continue;
                const dot = document.createElementNS("http://www.w3.org/2000/svg", "circle");
                dot.classList.add("mapZoneVertex"); dot.setAttribute("cx", screen[0]); dot.setAttribute("cy", screen[1]); dot.setAttribute("r", "4");
                if (zoneDrawMode) {
                    dot.dataset.zoneVertex = index;
                    dot.classList.toggle("is-moving", movingVertex === index);
                    dot.setAttribute("r", "7");
                }
                zonesLayer.append(dot);
            }
        }
        renderPlaceLabels(rect);
    }
    // Iterative Ramer–Douglas–Peucker simplification in map coordinates.
    function simplifyZoneStroke(points, tolerance) {
        if (points.length < 4) return points;
        const keep = new Set([0, points.length - 1]);
        const pending = [[0, points.length - 1]];
        while (pending.length) {
            const [first, last] = pending.pop();
            const a = points[first], b = points[last];
            const dx = b[0] - a[0], dy = b[1] - a[1];
            let furthest = -1, distance = tolerance * tolerance;
            for (let i = first + 1; i < last; i++) {
                const point = points[i];
                const t = Math.max(0, Math.min(1,
                    ((point[0] - a[0]) * dx + (point[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
                const squared = (point[0] - a[0] - t * dx) ** 2 + (point[1] - a[1] - t * dy) ** 2;
                if (squared > distance) { distance = squared; furthest = i; }
            }
            if (furthest >= 0) {
                keep.add(furthest);
                pending.push([first, furthest], [furthest, last]);
            }
        }
        return points.filter((point, index) => keep.has(index));
    }

    function renderZoneList() {
        const query = appliedFind.trim().toLocaleLowerCase();
        const zones = collection.zones.filter(zone => !query || `${zone.name} ${zone.description}`.toLocaleLowerCase().includes(query));
        $("zonesListBody").replaceChildren();
        for (const zone of zones) {
            const row = element("button", undefined, "zoneItem");
            row.type = "button"; row.dataset.zoneId = zone.id;
            row.append(element("span", undefined, "zoneSwatch"), element("span", undefined, "zoneItemText"));
            row.querySelector(".zoneSwatch").style.setProperty("--zone-color", zoneColor(zone.color));
            const text = row.querySelector(".zoneItemText");
            text.append(element("span", zone.name || "Zone sans titre", "name"), element("span", `${zone.points.length} sommets${zone.description ? ` · ${zone.description}` : ""}`, "byline"));
            row.addEventListener("click", () => showZoneDetail(zone));
            $("zonesListBody").append(row);
        }
        $("zonesTabCount").textContent = zones.length;
        $("zonesListBody").setAttribute("aria-label", "Liste des zones");
    }
    function showZoneDetail(zone) {
        if (!zone) return;
        selectedZoneId = zone.id;
        selected = null;
        detailSignature = null;
        writeHash();
        safely(render);
    }
    function updateZoneDrawingUI() {
        $("zoneDrawToolbar").hidden = !zoneDrawMode;
        document.body.classList.toggle("zone-drawing", zoneDrawMode);
        const count = zoneDraftPoints?.length || 0;
        $("zonePointCount").textContent = `${count} ${count === 1 ? "point" : "points"}`;
        $("zoneDrawHint").textContent = !zoneEditId ? "Maintiens le clic gauche pour dessiner. Le contour est simplifié au relâchement, puis valide avec Terminer."
            : movingVertex === null ? "Glisse un sommet ou clique sur un segment pour ajouter un point." : "Clique sur son nouvel emplacement.";
        $("zoneUndoPoint").hidden = $("zoneClearPoints").hidden = Boolean(zoneEditId);
        $("zoneUndoPoint").disabled = count === 0;
        $("zoneClearPoints").disabled = count === 0;
        $("zoneFinishDraw").disabled = count < 3;
    }
    function startZoneDrawing(zone = null) {
        closeZoneComposer();
        zoneEditId = zone?.id || null;
        zoneDraftValues = zone ? {name: zone.name, description: zone.description, color: zoneColor(zone.color)} : {name: "", description: "", color: "#E7549A"};
        zoneDraftPoints = zone ? zone.points.map(point => [...point]) : [];
        movingVertex = null; zoneHoverPoint = null; zoneDrawMode = true;
        $("mapContextMenu").hidden = true;
        updateZoneDrawingUI(); scheduleZoneRender();
    }
    function stopZoneDrawing() {
        movingVertex = null; zoneDrawMode = false; zoneDraftPoints = null; zoneDraftValues = null; zoneHoverPoint = null;
        updateZoneDrawingUI(); scheduleZoneRender();
    }
    function finishZoneDrawing() {
        if (!zoneDraftPoints || zoneDraftPoints.length < 3) return;
        const points = zoneDraftPoints.map(point => [...point]);
        const values = zoneDraftValues;
        stopZoneDrawing();
        openZoneComposer(zoneEditId ? zoneById(zoneEditId) : null, {points, values});
    }
    function openZoneComposer(zone = null, draft = null) {
        const points = draft?.points || zone?.points || [];
        zoneComposerPoints = points.map(point => [...point]);
        const values = draft?.values || zone || {name: "", description: "", color: "#E7549A"};
        zoneEditId = zone?.id || zoneEditId || null;
        $("zoneComposerHeading").textContent = zoneEditId ? "MODIFIER LA ZONE" : "NOUVELLE ZONE";
        $("zoneName").value = values.name || "";
        $("zoneDescription").value = values.description || "";
        $("zoneColor").value = zoneColor(values.color);
        $("zoneColorValue").textContent = zoneColor(values.color).toUpperCase();
        $("zonePointSummary").textContent = `${points.length} sommets · ${points.map(point => point.map(value => value.toFixed(1)).join(", ")).join("  /  ")}`;
        $("zoneDelete").hidden = !zoneEditId;
        $("zoneRedraw").hidden = !zoneEditId;
        $("zoneComposer").hidden = false;
        const panel = $("zoneComposer");
        if (!panel.dataset.positioned) {
            panel.style.left = `${Math.max(12, (innerWidth - panel.offsetWidth) / 2)}px`;
            panel.style.top = `${Math.max(12, (innerHeight - panel.offsetHeight) / 2)}px`;
            panel.style.transform = "none";
            panel.dataset.positioned = "true";
        }
        scheduleZoneRender(); $("zoneName").focus();
    }
    function closeZoneComposer() { $("zoneComposer").hidden = true; }
    async function saveZone() {
        const points = zoneComposerPoints || zoneById(zoneEditId)?.points || [];
        if (points.length < 3) throw new Error("Une zone doit contenir au moins 3 points.");
        const name = emptyText($("zoneName").value).slice(0, 80);
        if (!name) { $("zoneName").focus(); throw new Error("Donne un nom à ta zone."); }
        const zone = {id: zoneEditId || `Z${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, name,
            description: $("zoneDescription").value.trim().slice(0, 400), color: zoneColor($("zoneColor").value), points, modified: Math.floor(Date.now() / 1000)};
        await updateCollection(saved => { saved.zones ||= []; const index = saved.zones.findIndex(item => item.id === zone.id); if (index < 0) saved.zones.push(zone); else saved.zones[index] = zone; });
        zoneEditId = null; closeZoneComposer(); notify(`Zone « ${name} » enregistrée.`);
    }
    async function deleteZone() {
        const zone = zoneById(zoneEditId);
        if (!zone || !await confirmDelete("la zone", zone.name, "Son tracé et sa description seront supprimés de cette carte.")) return;
        if (selectedZoneId === zone.id) { selectedZoneId = null; detailSignature = null; }
        await updateCollection(saved => { saved.zones = (saved.zones || []).filter(item => item.id !== zone.id); });
        zoneEditId = null; closeZoneComposer();
    }

    async function render() {
        const revision = ++renderRevision;
        const markers = collection.markers.filter(item => item.game === game);
        // Derive colors from all types, never from a search/filter subset.
        const palette = typeColors(collection.markers);
        const colors = await Promise.all(markers.map(async item => [item.id, MARKER_COLORS[item.color]?.hex || (!item.type ? "000000" : preferences.markerColors === "type" ? palette.get(item.type) : await nameColor(item.name))]));
        if (revision !== renderRevision) return;
        const colorById = new Map(colors);
        markerColors = colorById;
        buildFilter(markers);
        const visible = visibleMarkers(markers);
        if (selected !== null && !visible.some(item => item.id === selected)) {
            leaveEditor();
            selected = null;
            writeHash();
        }
        $("clearFind").hidden = !$("find").value;
        $("clearFilter").hidden = $("filter").value === "all";
        $("sort").value = preferences.sort;
        $("zonesTabCount").textContent = collection.zones.length;
        $("listBody").replaceChildren();
        for (const item of visible) {
            const row = element("div", undefined, "item");
            row.tabIndex = 0;
            row.addEventListener("click", () => safely(() => selectMarker(item.id, true)));
            row.addEventListener("keydown", event => {
                if (event.key === "Enter" || event.key === " ") { event.preventDefault(); safely(() => selectMarker(item.id, true)); }
            });
            row.dataset.id = item.id;
            row.setAttribute("role", "option");
            row.setAttribute("aria-selected", item.id === selected);
            row.classList.toggle("selected", item.id === selected);
            row.style.borderLeftColor = "#" + colorById.get(item.id);
            const glyph = element("span", undefined, "markerGlyph");
            glyph.append(iconNode(item.icon, "markerSvg"));
            glyph.style.setProperty("--marker-color", "#" + (MARKER_COLORS[item.color]?.hex || colorById.get(item.id)));
            const text = element("span", undefined, "itemText");
            text.append(element("span", item.name || "?", "name"), element("span", markerByline(item, preferences.sort), "byline"));
            row.append(glyph, text);
            $("listBody").append(row);
        }
        $("markerCount").textContent = `${visible.length} ${visible.length === 1 ? "marqueur" : "marqueurs"}`;
        $("sectionCount").textContent = visible.length;
        renderZoneList();
        const landmark = item => ({id: `M${item.id}`, title: item.name || "?", igAddress: item.name, igCoordinates: item.coordinates, rlCoordinates: null, tags: item.tags, color: MARKER_COLORS[item.color]?.hex || colorById.get(item.id), iconUrl: iconPath(item.icon, "../markers/"), iconScale: item.iconScale || 1});
        const landmarks = markers.map(landmark), allowed = new Set(visible.map(item => item.id));
        maps.set({landmarks, currentLandmarks: markersHidden ? [] : landmarks.filter(item => allowed.has(Number(item.id.slice(1)))), selected: selected ? `M${selected}` : null});
        scheduleZoneRender();
        await renderDetail(colorById.get(selected));
    }

    async function selectMarker(id, pan = false) {
        if (busy || !leaveEditor()) return;
        selectedZoneId = null;
        selected = id;
        const item = marker();
        if (pan && item && hasCoordinates(item)) maps.set({x: item.coordinates[0], y: item.coordinates[1], z: Math.max(view.z, 4)});
        await render(); writeHash();
    }

    async function renderDetail(color = markerColors.get(selected)) {
        const item = marker();
        $("itemBody").style.borderRightColor = "#" + (color || "000000");
        const zone = zoneById(selectedZoneId);
        if (selectedZoneId && !zone) selectedZoneId = null;
        const signature = JSON.stringify([collection.id, item || null, zone || null]);
        if (signature === detailSignature) return;
        detailSignature = signature;
        $("itemPanel").hidden = !item && !zone;
        $("coordinatesPanel").classList.toggle("rounded", !item && !zone);
        $("itemBody").replaceChildren();
        $("itemDuplicate").hidden = !item || Boolean(zone);
        $("itemMove").hidden = !item || Boolean(zone);
        if (!item && !zone) return;
        if (zone) {
            $("itemKind").textContent = "ZONE";
            $("itemId").textContent = "";
            $("itemBody").style.borderRightColor = zoneColor(zone.color);
            const heading = element("div", undefined, "detailHeading");
            const swatch = element("span", undefined, "zoneDetailSwatch");
            swatch.style.setProperty("--zone-color", zoneColor(zone.color));
            heading.append(swatch, element("div", zone.name || "Zone sans titre", "markerName"));
            $("itemBody").append(heading, element("div", "DESCRIPTION", "detailEyebrow detailNoteLabel"));
            $("itemBody").append(element("p", zone.description || "Aucune description pour cette zone.", "markerDescription"));

            $("itemDelete").hidden = false;
            return;
        }
        $("itemKind").textContent = "REPÈRE";

        $("itemDelete").hidden = false;
        $("itemId").textContent = "M" + item.id;
        $("itemBody").style.borderRightColor = "#" + (color || "000000");
        const heading = element("div", undefined, "detailHeading");
        heading.append(iconNode(item.icon, "detailIcon"), element("div", item.name || "Sans titre", "markerName"));
        $("itemBody").append(heading);
        if (item.description) {
            $("itemBody").append(element("div", "NOTE", "detailEyebrow detailNoteLabel"));
            $("itemBody").append(element("p", item.description, "markerDescription"));
        } else {
            $("itemBody").append(element("p", "Aucune note pour ce repère.", "markerDescription markerDescriptionEmpty"));
        }
        const coordinates = element("div", undefined, "detailCoordinates");
        coordinates.append(element("span", "POSITION", "detailEyebrow"), element("span", item.coordinates.map(value => value.toFixed(1)).join("  /  "), "coordinateValue"));
        $("itemBody").append(coordinates);
    }

    async function deleteSelectedMarker() {
        const item = marker();
        if (!item || !await confirmDelete("le repère", item.name || `M${item.id}`, "Ce repère et sa description seront supprimés de cette carte.")) return;
        const id = item.id, collectionId = collection.id;
        await writeQueue;
        const ret = await api.removeMarker(collectionId, game, id);
        collection = ret.collection;
        collections = await repository.all();
        announceChange(); selected = null;
        closeComposer();
        await render(); writeHash();
    }

    async function createMarkerAt(coordinates, name, description, icon, color, iconScale) {
        if (!leaveEditor()) return;
        await writeQueue;
        const ret = await api.addMarker(collection.id, game, coordinates, name, description, icon, color, iconScale);
        collection = ret.collection;
        collections = await repository.all();
        announceChange();
        selected = ret.id; appliedFind = $("find").value = ""; $("filter").value = "all";
        if (composerMarkerId === null) closeComposer();
        await render(); writeHash();
    }

    const FRENCH_ICON_LABELS = {
        "1010_murals_blip": "Peintures murales", "ahol_street_art_blip": "Art urbain", "ambrosia_raceway_blip": "Circuit d’Ambrosia", "ammu_nations_blip": "Ammu-Nation — armurerie", "animal_crackers_blip": "Animalerie", "arcade_machines_blip": "Bornes d’arcade", "atm_towables_blip": "Distributeur mobile", "atms_blip": "Distributeur de billets", "banks_blip": "Banque", "bars_blip": "Bar", "base_jumps_blip": "Saut en parachute", "basketball_hoops_blip": "Terrain de basket", "big_banks_blip": "Grande banque", "blip_ambient_drugs_package": "Colis suspect", "blip_ambient_treasure_chest": "Coffre au trésor", "book_swaps_blip": "Boîte à livres", "bus_stops_blip": "Arrêt de bus", "cafes_takeout_blip": "Café et vente à emporter", "car_washes_blip": "Lavage auto", "casual_street_blip": "Vêtements décontractés", "clubs_blip": "Boîte de nuit", "cocaine_flamingos_blip": "Flamants roses", "contacts_blip": "Contact", "convenience_stores_blip": "Supérette", "criminals_blip": "Criminel", "curiosities_blip": "Curiosité", "delights_blip": "Commerce de bouche", "easter_eggs_blip": "Secret", "electric_chargers_blip": "Borne de recharge", "electronics_blip": "Électronique", "fast_food_blip": "Restauration rapide", "ferry_terminals_blip": "Terminal de ferry", "final_chapter_blip": "Dernier chapitre", "fishing_hotspots_blip": "Coin de pêche", "footwear_blip": "Chaussures", "formal_blip": "Vêtements habillés", "garages_blip": "Garage", "gas_stations_blip": "Station-service", "gellhorn_raceway_blip": "Circuit de Gellhorn", "golf_courses_blip": "Parcours de golf", "gyms_blip": "Salle de sport", "hair_beauty_blip": "Coiffeur et beauté", "hamlet_boone_speedway_blip": "Circuit de Hamlet Boone", "high_end_jewelry_stores_blip": "Bijouterie de luxe", "hit_n_run_vc_blip": "Délit de fuite", "hot_dog_stands_blip": "Stand de hot-dogs", "ice_cream_blip": "Glacier", "jack_of_hearts_blip": "Valet de cœur", "kentons_treasures_blip": "Trésor de Kent", "kingfishers_blip": "Martin-pêcheur", "knife_flights_blip": "Vol au couteau", "kolt_associates_blip": "Associés Kolt", "la_polilla_negra_blip": "La Polilla Negra", "landmarks_blip": "Lieu remarquable", "liquor_stores_blip": "Magasin d’alcool", "low_end_jewelry_stores_blip": "Bijouterie", "luxury_watches_blip": "Montre de luxe", "m7_blip": "M7", "magazines_blip": "Magazine", "meditations_blip": "Méditation", "meteorites_blip": "Météorite", "mini_golf_courses_blip": "Mini-golf", "mod_shops_blip": "Atelier de tuning", "moses_vehicles_blip": "Véhicule de Moses", "nine1nine_blip": "Nine1Nine", "no_flusher_tags_blip": "Graffiti No Flusher", "pawn_shops_blip": "Prêteur sur gages", "pay_n_spray_blip": "Pay ’n’ Spray", "payday_loans_blip": "Prêt sur salaire", "pool_tables_blip": "Billard", "ptt_youngin_blip": "PTT Youngin", "purchasable_garages_blip": "Garage à acheter", "racing_challenges_blip": "Défi de course", "racing_introductions_blip": "Départ de course", "random_encounters_blip": "Rencontre aléatoire", "randy_vehicles_blip": "Véhicule de Randy", "rental_vehicles_blip": "Véhicule de location", "safes_blip": "Coffre-fort", "san4san_blip": "San4San", "scoop_containers_blip": "Conteneur à objets", "sculptures_blip": "Sculpture", "shooting_ranges_blip": "Stand de tir", "souvenir_swimwear_blip": "Maillot souvenir", "sportswear_blip": "Vêtements de sport", "standout_vehicles_blip": "Véhicule remarquable", "street_food_blip": "Street-food", "stunt_jumps_blip": "Saut acrobatique", "tattoos_blip": "Salon de tatouage", "the_guardia_brothers_blip": "Les frères Guardia", "thrift_blip": "Friperie", "thrillbilly_mud_club_blip": "Thrillbilly Mud Club", "top_fun_drones_blip": "Drone Top Fun", "train_stations_blip": "Gare", "under_bridges_blip": "Sous un pont", "underwater_discoveries_blip": "Découverte sous-marine", "unique_playlists_blip": "Playlist spéciale"
    };
    FRENCH_ICON_LABELS.cross_blip = "Croix";
    let movingMarker = false, movingVertex = null, markerPositionPending = false, duplicateDraft = null;
    let composerCoordinates = null, composerScreenPoint = null, composerIcon = "landmarks_blip", composerColor = "pink", composerMarkerId = null, dragStart = null, zoneDragStart = null;
    function closeComposer() {
        $("markerComposer").hidden = true; $("iconChoices").hidden = true; $("markerPreview").hidden = true;
        setMarkerMove(false);
        markerPositionPending = false;
        composerCoordinates = null; composerScreenPoint = null; composerMarkerId = null; setFocus("map");
    }
    function positionComposer(clientX, clientY) {
        const panel = $("markerComposer"), width = panel.offsetWidth || 620, height = panel.offsetHeight || 520, gap = 24, margin = 16;
        let left, top;
        if (Number.isFinite(clientX) && Number.isFinite(clientY)) {
            left = clientX + gap;
            if (left + width > innerWidth - margin) left = clientX - width - gap;
            top = clientY - Math.min(26, height / 4);
            top = Math.max(margin, Math.min(innerHeight - height - margin, top));
        } else {
            left = Math.max(margin, (innerWidth - width) / 2);
            top = Math.max(margin, (innerHeight - height) / 2);
        }
        panel.style.left = `${Math.max(margin, Math.min(innerWidth - width - margin, left))}px`;
        panel.style.top = `${top}px`;
        panel.style.transform = "none";
    }
    function updateMarkerPreview(clientX, clientY) {
        const preview = $("markerPreview");
        let image = preview.querySelector("img");
        if (!image) {
            image = element("img");
            image.alt = "";
            image.draggable = false;
            preview.append(image);
        }
        const rect = maps.element.getBoundingClientRect();
        const projected = markerPositionPending ? screenPoint(composerCoordinates, rect) : null;
        const point = movingMarker && Number.isFinite(clientX) && Number.isFinite(clientY)
            ? {x: clientX, y: clientY}
            : projected ? {x: rect.left + projected[0], y: rect.top + projected[1]}
            : composerMarkerId === null ? composerScreenPoint : null;
        const original = composerMarkerId === null ? null : maps.element.querySelector(`#marker_M${composerMarkerId}`);
        original?.classList.toggle("markerMoveOrigin", Boolean(point));
        if (!point) { preview.hidden = true; return; }
        preview.style.left = `${point.x}px`; preview.style.top = `${point.y}px`;
        image.src = iconPath(composerIcon);
        preview.hidden = false;
    }
    function filterIconChoices(query = "") {
        const chooser = $("iconChoices"), normalized = query.trim().toLocaleLowerCase();
        let matches = 0;
        chooser.querySelectorAll(".iconChoice").forEach(choice => {
            choice.hidden = !!normalized && !choice.dataset.search.includes(normalized);
            if (!choice.hidden) matches++;
        });
        chooser.dataset.empty = String(matches === 0);
    }
    function openComposer(coordinates, clientX, clientY, markerId = null, source = null) {
        if (busy || activeDialog || !coordinates?.every(Number.isFinite)) return;
        $("mapContextMenu").hidden = true;
        setMarkerMove(false);
        $("composerMove").hidden = markerId === null && !source;
        composerCoordinates = coordinates;
        composerScreenPoint = markerId === null && Number.isFinite(clientX) && Number.isFinite(clientY) ? {x: clientX, y: clientY} : null;
        composerMarkerId = markerId;
        const existing = markerId === null ? null : collection.markers.find(item => item.id === markerId && item.game === game);
        const template = existing || source;
        composerIcon = MARKER_ICONS[template?.icon] ? template.icon : "landmarks_blip";
        composerColor = MARKER_COLORS[template?.color] ? template.color : "pink";
        $("composerName").value = template?.name || "";
        $("composerDescription").value = template?.description || "";
        $("composerCreate").textContent = existing ? "Enregistrer les modifications" : "Enregistrer le marqueur";
        $("composerHeading").textContent = existing ? "MODIFIER LE REPÈRE" : source ? "DUPLIQUER LE REPÈRE" : "AJOUTER UN REPÈRE";
        $("composerDelete").hidden = !existing;
        $("markerComposer").setAttribute("aria-label", existing ? "Modifier le repère" : "Ajouter un repère");
        const chooser = $("iconChoices"); chooser.replaceChildren();
        for (const [key, option] of Object.entries(MARKER_ICONS)) {
            const frenchLabel = FRENCH_ICON_LABELS[key] || option.label;
            const choice = element("button", undefined, "iconChoice"); choice.type = "button"; choice.dataset.icon = key; choice.dataset.search = `${frenchLabel} ${key.replaceAll("_", " ")}`.toLocaleLowerCase(); choice.title = frenchLabel; choice.setAttribute("role", "option");
            choice.setAttribute("aria-pressed", String(key === composerIcon));
            const iconImage = iconNode(key, "choiceSvg");
            choice.append(iconImage, element("span", frenchLabel, "iconChoiceTitle"));
            choice.addEventListener("click", () => {
                composerIcon = key;
                $("iconSearch").value = frenchLabel;
                $("iconSearch").dataset.selectedLabel = frenchLabel;
                chooser.hidden = true;
                chooser.querySelectorAll(".iconChoice").forEach(button => button.setAttribute("aria-selected", String(button.dataset.icon === key)));
                updateMarkerPreview();
            });
            chooser.append(choice);
        }
        $("iconSearch").value = FRENCH_ICON_LABELS[composerIcon] || "Lieu remarquable";
        $("iconSearch").dataset.selectedLabel = $("iconSearch").value;
        filterIconChoices("");
        chooser.hidden = true;
        $("composerCoordinates").textContent = coordinates.map(value => value.toFixed(1)).join(" · ");
        const panel = $("markerComposer");
        panel.hidden = false;
        setFocus("list");
        $("itemPanel").hidden = true;
        positionComposer(clientX, clientY);
        updateMarkerPreview();
        $("composerName").focus();
    }

    function addMarker() {
        const canvas = maps.element.querySelector("canvas") || maps.element;
        const rect = canvas.getBoundingClientRect();
        const x = rect.left + rect.width / 2, y = rect.top + rect.height / 2;
        openComposer(maps.coordinatesAt(x, y), x, y);
    }

    function beginDuplicate(item) {
        closeComposer();
        duplicateDraft = {...item};
        composerIcon = item.icon;
        composerMarkerId = null;
        setMarkerMove(true);
        notify("Clique sur la carte pour poser la copie. Échap pour annuler.");
    }

    function setMarkerMove(active) {
        movingMarker = active;
        if (!active && duplicateDraft) { duplicateDraft = null; $("markerPreview").hidden = true; }
        const button = $("composerMove");
        button.setAttribute("aria-pressed", String(active));
        button.textContent = active ? "Clique sur le nouvel emplacement" : "Déplacer le repère";
        maps?.element.classList.toggle("placingMarker", active);
        if (!active && !$("markerComposer").hidden) updateMarkerPreview();
        if ($("markerComposer").hidden) maps?.element.querySelectorAll(".markerMoveOrigin").forEach(marker => marker.classList.remove("markerMoveOrigin"));
    }

    async function saveComposerMarker() {
        const coordinates = composerCoordinates;
        const name = $("composerName").value.trim();
        const description = $("composerDescription").value.trim();
        const icon = composerIcon, color = composerColor, iconScale = 1;
        if (!coordinates?.every(Number.isFinite)) throw new Error(`Coordonnées invalides (${JSON.stringify(coordinates)}). Clic droit à nouveau sur la carte puis « Ajouter un repère ici ».`);
        if (composerMarkerId === null) {
            const button = $("composerCreate"), status = $("composerStatus");
            button.disabled = true; button.textContent = "Enregistrement…";
            status.hidden = true; status.textContent = ""; status.classList.remove("error", "success");
            try {
                const collectionId = collection.id, markerGame = game;
                const ret = await api.addMarker(collectionId, markerGame, coordinates, name || "Repère sans nom", description, icon, color, iconScale);
                if (collection.id !== collectionId) throw new Error("La carte active a changé pendant l’enregistrement.");
                collection = ret.collection;
                collections = await repository.all();
                announceChange();
                const point = composerScreenPoint;
                selected = ret.id; appliedFind = $("find").value = ""; $("filter").value = "all";
                status.textContent = "Repère enregistré."; status.className = "success"; status.hidden = false;
                closeComposer();
                await render(); writeHash();
                if (point) {
                    composerScreenPoint = point;
                    composerMarkerId = ret.id;
                    composerIcon = icon;
                    updateMarkerPreview(point.x, point.y);
                    composerScreenPoint = null; composerMarkerId = null;
                    const tick = () => {
                        if (selected === ret.id) {
                            const savedMarker = maps.element.querySelector(`#marker_M${ret.id}`);
                            if (savedMarker?.style.display === "block") { $("markerPreview").hidden = true; return; }
                        }
                        requestAnimationFrame(tick);
                    };
                    requestAnimationFrame(tick);
                }
            } catch (error) {
                status.textContent = `Échec de l’enregistrement : ${error?.message || "erreur inconnue"}`;
                status.className = "error"; status.hidden = false;
                throw error;
            } finally {
                button.disabled = false; button.textContent = "Enregistrer le marqueur";
            }
            return;
        }
        const id = composerMarkerId, item = collection.markers.find(entry => entry.id === id && entry.game === game);
        if (!item) throw new Error("Ce repère n’existe plus.");
        const collectionId = collection.id;
        await writeQueue;
        const changes = [["name", name], ["description", description], ["icon", icon], ["ig_coordinates", coordinates]];
        const editPromises = changes.map(([key, value]) => editMarker(id, key, value, collectionId, game));
        await Promise.all(editPromises);
        collection = await repository.get(collectionId);
        collections = await repository.all(); announceChange();
        selected = id; closeComposer(); await render(); writeHash();
    }

    async function deleteComposerMarker() {
        const item = composerMarkerId === null ? null : collection.markers.find(entry => entry.id === composerMarkerId && entry.game === game);
        if (!item || !await confirmDelete("le repère", item.name || `M${item.id}`, "Ce repère, sa description et son image seront supprimés de cette carte.")) return;
        const id = item.id, collectionId = collection.id;
        await writeQueue;
        const ret = await api.removeMarker(collectionId, game, id);
        collection = ret.collection;
        collections = await repository.all();
        announceChange();
        selected = null;
        closeComposer();
        await render(); writeHash();
    }

    async function switchCollection(id) {
        if (busy || !leaveEditor()) return;
        await writeQueue;
        const next = await repository.get(id);
        if (!next) throw new Error("This collection no longer exists.");
        collection = next; selected = null;
        appliedFind = $("find").value = ""; $("filter").value = "all";
        configureMap(); await render(); writeHash();
    }

    function setFocus(value) {
        focus = value;
        maps.set({focused: value === "map" && !activeDialog && $("markerComposer").hidden});
    }

    function closeDialog() { activeDialog?.close(); }

    function openDialog(title, options = {}) {
        closeDialog();
        const content = element("div");
        content.id = "dialogContent";
        if (options.panel) content.className = "panelDialog";
        if (options.kind === "image") content.className = "imageDialog";
        const instance = gtadb.Dialog({
            title, content, layer: dialogLayer, width: options.width || 512, height: options.height || 544,
            buttons: options.buttons || [],
            onClose: () => {
                if (activeDialog !== instance) return;
                activeDialog = null; dialogKind = null;
                const cleanup = dialogCleanup; dialogCleanup = null; cleanup?.();
                options.onClose?.();
                setFocus("list");
            }
        });
        activeDialog = instance;
        dialogKind = options.kind || "collections";
        instance.element.id = dialogKind + "Dialog";
        instance.element.setAttribute("role", "dialog");
        instance.element.setAttribute("aria-modal", "true");
        instance.element.setAttribute("aria-label", title);
        instance.element.tabIndex = -1;
        for (const control of instance.element.querySelectorAll(".bar .button")) {
            if (control.title === "ESC") {
                control.classList.add("dialogClose");
                control.setAttribute("aria-label", "Fermer la fenêtre");
                control.title = "Fermer · Échap";
                const closeIcon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
                closeIcon.setAttribute("viewBox", "0 0 24 24");
                closeIcon.setAttribute("aria-hidden", "true");
                closeIcon.innerHTML = '<path d="M18 6 6 18M6 6l12 12"/>';
                control.replaceChildren(closeIcon);
                instance.element.querySelector(".bar").append(control);
            }
            control.setAttribute("role", "button");
            control.tabIndex = 0;
            control.addEventListener("keydown", event => {
                if (event.key === "Enter" || event.key === " ") { event.preventDefault(); control.click(); }
            });
        }
        instance.open();
        maps.set({focused: false});
        instance.element.focus();
        return content;
    }

    function confirmDelete(kind, name, details) {
        return new Promise(resolve => {
            let settled = false;
            const finish = confirmed => {
                if (settled) return;
                settled = true;
                closeDialog();
                resolve(confirmed);
            };
            const content = openDialog(`SUPPRIMER ${kind.toLocaleUpperCase()}`, {
                kind: "confirm", width: 440, height: 238,
                onClose: () => { if (!settled) { settled = true; resolve(false); } }
            });
            const panel = element("div", undefined, "deleteConfirm");
            panel.append(element("p", `Supprimer « ${name} » ?`, "deleteQuestion"));
            panel.append(element("p", details, "deleteDescription"));
            const actions = element("div", undefined, "deleteActions");
            const cancel = button("ANNULER", () => finish(false), "deleteCancel");
            actions.append(cancel, button("SUPPRIMER", () => finish(true), "deleteDanger"));
            panel.append(actions);
            content.append(panel);
            cancel.focus();
        });
    }

    function dialogPanel(sections, selected, remember) {
        const names = Object.keys(sections), index = Math.max(0, names.indexOf(selected));
        const panel = gtadb.Panel({elements: sections, selected: index, height: 512, width: 768, menuWidth: 256});
        const menu = panel.element.firstElementChild;
        menu.setAttribute("role", "tablist");
        menu.setAttribute("aria-orientation", "vertical");
        panel.element.lastElementChild.setAttribute("role", "tabpanel");
        const items = [...menu.children];
        items.forEach((node, i) => {
            node.setAttribute("role", "tab"); node.tabIndex = 0;
            node.setAttribute("aria-selected", i === index);
            node.addEventListener("click", () => {
                remember(names[i]);
                items.forEach((other, j) => other.setAttribute("aria-selected", i === j));
            });
            node.addEventListener("keydown", event => {
                if (event.key === "Enter" || event.key === " ") { event.preventDefault(); node.click(); }
            });
        });
        return panel.element;
    }

    async function manageCollections() {
        if (busy) return;
        await writeQueue;
        collections = await repository.all();
        settings("Mes cartes");
    }

    function collectionSettings() {
        const content = panelPage();
        settingsIntro(content, "TES CARTES", "Sessions de jeu", "Chaque carte conserve ses propres repères. Renomme une session, change de carte ou garde une copie de sauvegarde.");
        for (const stored of collections) {
            const current = stored.id === collection.id ? collection : stored;
            const row = element("div", undefined, "collectionRow" + (current.id === collection.id ? " active" : ""));
            const info = element("div", undefined, "collectionInfo");
            const name = element("span", current.name, "collectionName");
            name.contentEditable = "true";
            name.setAttribute("role", "textbox");
            name.setAttribute("aria-label", `Collection name C${current.id}`);
            name.setAttribute("aria-multiline", "false");
            name.dataset.id = current.id;
            name.addEventListener("keydown", event => {
                if (event.key === "Enter") { event.preventDefault(); name.blur(); }
            });
            name.addEventListener("paste", event => {
                event.preventDefault();
                document.execCommand("insertText", false, event.clipboardData.getData("text/plain").replace(/\r?\n/g, " "));
            });
            name.addEventListener("blur", () => safely(async () => {
                const value = name.textContent.trim() || current.name;
                name.textContent = value;
                if (value === current.name) return;
                current.name = value;
                choose.setAttribute("aria-label", `Choisir la carte ${value}`);
                pendingWrites++;
                const result = writeQueue.then(() => repository.update(current.id, item => { item.name = value; }));
                writeQueue = result.catch(() => {});
                try {
                    await result;
                    if (collection.id === current.id) { collection.name = value; configureMap(); await render(); }
                    collections = await repository.all();
                    channel?.postMessage({collectionId: current.id});
                } finally { pendingWrites--; }
            }));
            const count = element("span", `${current.markers.length} ${current.markers.length === 1 ? "repère" : "repères"}`, "collectionCount");
            info.append(name, count);
            const choose = input("", "radio"); choose.name = "activeCollection";
            choose.checked = current.id === collection.id;
            choose.setAttribute("aria-label", `Choisir la carte ${current.name}`);
            choose.addEventListener("change", () => safely(async () => {
                await switchCollection(current.id);
                await manageCollections();
            }));
            const exportButton = button("Exporter", () => exportCollection(current.id));
            const remove = button("Supprimer", async () => {
                if (busy) return;
                const confirmed = await confirmDelete("la carte", current.name, "Tous ses repères, zones et images seront supprimés de ce navigateur. Exporte-la si tu veux en garder une copie.");
                if (!confirmed) { await manageCollections(); return; }
                if (current.id === collection.id && !leaveEditor()) return;
                await operation(async () => {
                    await writeQueue;
                    collections = await repository.remove(current.id);
                    channel?.postMessage({collectionId: current.id});
                    if (collection.id === current.id) {
                        collection = collections[0]; selected = null;
                        appliedFind = $("find").value = ""; $("filter").value = "all";
                        configureMap(); await render(); writeHash();
                    }
                });
                await manageCollections();
            });
            row.append(choose, info, exportButton);
            if (collections.length > 1) { remove.classList.add("collectionRemove"); row.append(remove); }
            content.append(row);
        }
        const actions = element("div", undefined, "collectionActions");
        actions.append(button("Nouvelle carte", async () => {
            if (!leaveEditor()) return;
            await writeQueue;
            let created;
            await operation(async () => { created = await repository.create("Ma carte"); collections = await repository.all(); });
            await switchCollection(created.id); await manageCollections();
            const name = document.querySelector(`.collectionName[data-id="${created.id}"]`);
            if (name) {
                name.focus();
                const range = document.createRange(); range.selectNodeContents(name);
                const selection = window.getSelection(); selection.removeAllRanges(); selection.addRange(range);
            }
        }), button("Importer une carte", () => $("importFile").click()));
        content.append(actions);
        return content;
    }

    async function exportCollection(collectionId = collection.id) {
        if (busy || !leaveEditor()) return;
        await writeQueue;
        await render();
        await operation(async () => {
            // One readonly transaction produces a consistent marker/image snapshot.
            const snapshot = await new Promise((resolve, reject) => {
                const tx = repository.db.transaction(["collections", "images"]);
                let current;
                const images = new Map();
                tx.objectStore("collections").get(collectionId).onsuccess = event => {
                    current = event.target.result;
                    if (!current) { tx.abort(); return; }
                    for (const item of current.markers.filter(value => value.image)) {
                        tx.objectStore("images").get([current.id, item.game, item.id]).onsuccess = event => images.set(imagePath(item), event.target.result);
                    }
                };
                tx.oncomplete = () => resolve({collection: current, images});
                tx.onabort = tx.onerror = () => reject(tx.error || new Error("Could not export this collection."));
            });
            const metadata = collectionBundle(snapshot.collection);
            const entries = [["collection.json", new Blob([JSON.stringify(metadata)], {type: "application/json"})]];
            for (const [path, blob] of snapshot.images) {
                if (!blob) throw new Error(`The image ${path} is missing. The export was stopped so it cannot silently omit your image.`);
                entries.push([path, blob]);
            }
            const archive = await zip(entries);
            const filename = (metadata.name.replace(/[<>:"/\\|?*\u0000-\u001f]/g, "-").trim() || "collection") + ".gtadbmarkers";
            const url = URL.createObjectURL(archive), link = element("a");
            link.href = url; link.download = filename;
            document.body.append(link); link.click(); link.remove();
            setTimeout(() => URL.revokeObjectURL(url), 60000);
            notify(`« ${metadata.name} » a été exportée avec ${snapshot.images.size} ${snapshot.images.size === 1 ? "image" : "images"}.`);
        });
    }

    function collectionBundle(saved) {
        const markers = Object.fromEntries(Object.keys(GAMES).map(game => [game, []]));
        for (const item of saved.markers) {
            const clean = {id: item.id, name: item.name, description: item.description || "", type: item.type, tags: [...item.tags],
                icon: MARKER_ICONS[item.icon] ? item.icon : "landmarks_blip", iconScale: Number.isFinite(item.iconScale) ? item.iconScale : 1,
                coordinates: item.coordinates ? [...item.coordinates] : null, modified: item.modified};
            if (MARKER_COLORS[item.color]) clean.color = item.color;
            if (item.image) clean.image = {...item.image};
            markers[item.game].push(clean);
        }
        for (const group of Object.values(markers)) group.sort((a, b) => a.id - b.id);
        return {format: "gtadb-markers", version: 0, name: saved.name, markers, zones: (saved.zones || []).map(zone => ({...zone, points: zone.points.map(point => [...point])}))};
    }

    function validateCollection(data) {
        if (!data || data.format !== "gtadb-markers" || typeof data.name !== "string" || !data.name.trim()) throw new Error("This is not a supported GTA Markers collection.");
        let markers;
        if (data.version === 0 && data.markers && typeof data.markers === "object" && !Array.isArray(data.markers)) {
            if (Object.keys(data.markers).some(key => !Object.hasOwn(GAMES, key)) || Object.values(data.markers).some(group => !Array.isArray(group))) throw new Error("The collection contains an unsupported game or marker list.");
            markers = Object.entries(data.markers).flatMap(([game, group]) => group.map(item => ({...item, game: Number(game)})));
        } else if ([1,2].includes(data.version) && Array.isArray(data.markers)) {
            // Read earlier development exports, but never write that obsolete layout.
            markers = data.markers.map(item => {
                if (!item || typeof item.name !== "string" || typeof item.type !== "string" || !Array.isArray(item.tags) ||
                    !(item.x === null && item.y === null) && (![item.x, item.y].every(Number.isFinite) || Math.abs(item.x) > 16000 || Math.abs(item.y) > 16000) ||
                    !Number.isFinite(item.modifiedAt)) throw new Error("The collection contains an invalid marker.");
                return legacyMarker(item);
            });
        } else throw new Error("This is not a supported GTA Markers collection.");
        const ids = new Set();
        const cleanMarkers = markers.map(item => {
            const key = `${item.game}/${item.id}`;
            if (!Number.isSafeInteger(item.id) || item.id < 1 || ids.has(key) || ![4,5,6].includes(item.game) ||
                item.coordinates !== null && (!hasCoordinates(item) || item.coordinates.some(n => Math.abs(n) > 16000)) ||
                typeof item.name !== "string" || typeof item.type !== "string" || !Array.isArray(item.tags) || item.tags.some(tag => typeof tag !== "string" || tag.includes(",")) ||
                !Number.isSafeInteger(item.modified) || item.modified < 0 || !Number.isFinite(new Date(item.modified * 1000).getTime())) throw new Error("The collection contains an invalid or duplicate marker.");
            ids.add(key);
            const clean = {id: item.id, game: item.game, name: emptyText(item.name), description: typeof item.description === "string" ? item.description.slice(0, 400) : "",
                type: emptyText(item.type), tags: [...new Set(item.tags)], icon: MARKER_ICONS[item.icon] ? item.icon : "landmarks_blip",
                iconScale: Number.isFinite(item.iconScale) && item.iconScale >= .7 && item.iconScale <= 2 ? item.iconScale : 1,
                coordinates: item.coordinates ? [...item.coordinates] : null, modified: item.modified};
            if (MARKER_COLORS[item.color]) clean.color = item.color;
            if (item.image) clean.image = {};
            return clean;
        });
        const zones = data.zones === undefined ? [] : data.zones;
        if (!Array.isArray(zones) || zones.length > 1000) throw new Error("The collection contains an invalid zone list.");
        const zoneIds = new Set();
        data.validatedZones = zones.map(zone => {
            if (!zone || typeof zone.id !== "string" || !zone.id || zoneIds.has(zone.id) || typeof zone.name !== "string" || !Array.isArray(zone.points) || zone.points.length < 3 || zone.points.length > 500 ||
                zone.points.some(point => !Array.isArray(point) || point.length !== 2 || point.some(value => !Number.isFinite(value) || Math.abs(value) > 16000)) ||
                zone.description !== undefined && typeof zone.description !== "string") throw new Error("The collection contains an invalid zone.");
            zoneIds.add(zone.id);
            return {id: zone.id.slice(0, 100), name: emptyText(zone.name).slice(0, 80), description: (zone.description || "").slice(0, 400), color: zoneColor(zone.color),
                points: zone.points.map(point => [...point]), modified: Number.isSafeInteger(zone.modified) && zone.modified >= 0 ? zone.modified : Math.floor(Date.now() / 1000)};
        });
        return cleanMarkers;
    }

    async function importCollection(file) {
        if (!file || busy || !leaveEditor()) return;
        await render();
        await operation(async () => {
            notify("Opening collection…");
            const entries = await unzip(file);
            if (!entries.has("collection.json")) throw new Error("The archive is missing collection.json.");
            const metadataBlob = await entries.get("collection.json")();
            if (metadataBlob.size > 16 * 1024 * 1024) throw new Error("The collection metadata is too large.");
            let data;
            try { data = JSON.parse(await metadataBlob.text()); } catch { throw new Error("The collection metadata is not valid JSON."); }
            const markers = validateCollection(data), images = new Map(), zones = data.validatedZones || [];
            for (const item of markers.filter(value => value.image)) {
                const path = data.version === 0 ? imagePath(item) : `images/M${item.id}.jpg`;
                const read = entries.get(path);
                if (!read) throw new Error(`The archive is missing the image for M${item.id}.`);
                const blob = await read();
                const signature = new Uint8Array(await blob.slice(0, 3).arrayBuffer());
                if (signature[0] !== 255 || signature[1] !== 216 || signature[2] !== 255) throw new Error(`The image for M${item.id} is not a JPEG.`);
                const prepared = await prepareImage(new Blob([blob], {type: "image/jpeg"}), true);
                item.image = {width: prepared.width, height: prepared.height, size: prepared.size};
                images.set(imagePath(item), prepared.blob);
            }
            // Validation and decoding finish before any collection is written.
            collection = await repository.create(data.name, markers, images, zones);
            collections = await repository.all(); selected = null;
            if (markers.length && !markers.some(item => item.game === game)) game = markers[0].game;
            view = preferences.views[game] || DEFAULTS[game];
            appliedFind = $("find").value = ""; $("filter").value = "all";
            configureMap(); await render(); writeHash(); announceChange();
            closeDialog();
            navigator.storage?.persist?.().catch(() => {});
            notify(`« ${collection.name} » a été importée comme carte C${collection.id}. Tes autres cartes sont accessibles dans Réglages → Mes cartes.`);
        });
    }

    function selectSetting(label, options, value, change, description = "") {
        const row = element("div", undefined, "settingRow");
        const copy = element("div", undefined, "settingCopy");
        copy.append(element("div", label, "settingName"));
        if (description) copy.append(element("p", description, "settingDescription"));
        const select = element("select");
        select.className = "settingSelect";
        select.setAttribute("aria-label", label);
        for (const [key, text] of Object.entries(options)) {
            const option = element("option", text); option.value = key; select.append(option);
        }
        select.value = value;
        select.addEventListener("change", () => safely(async () => { await change(select.value); select.blur(); savePreferences(); }));
        row.append(copy, select);
        return row;
    }

    function panelPage() { const page = element("div"); page.style.margin = "8px"; return page; }

    function settingsIntro(page, eyebrow, title, description) {
        page.classList.add("settingsPage");
        const intro = element("header", undefined, "settingsIntro");
        intro.append(element("div", eyebrow, "aboutEyebrow"), element("h2", title, "aboutPageTitle"), element("p", description, "settingsLead"));
        page.append(intro);
    }

    function accentPicker() {
        const section = element("div", undefined, "accentPicker");
        section.append(element("div", "Couleurs de l’interface", "settingLabel"));
        const options = [
            ["vice", "Vice City", "#e95b9f", "#62cbd2"],
            ["sunset", "Coucher de soleil", "#ed8062", "#e6bd69"],
            ["ocean", "Océan", "#54abc4", "#8b9ee4"],
            ["orchid", "Orchidée", "#b477c5", "#de8bb3"]
        ];
        const choices = element("div", undefined, "accentChoices");
        for (const [id, label, first, second] of options) {
            const choice = element("button", undefined, "accentChoice");
            choice.type = "button"; choice.setAttribute("aria-label", label); choice.title = label;
            choice.setAttribute("aria-pressed", String(preferences.accent === id));
            choice.append(element("span", undefined, "accentSwatch"));
            choice.querySelector(".accentSwatch").style.setProperty("--swatch-a", first);
            choice.querySelector(".accentSwatch").style.setProperty("--swatch-b", second);
            choice.append(element("span", label, "accentName"));
            choice.addEventListener("click", () => {
                preferences.accent = id; applyAccent(); savePreferences();
                choices.querySelectorAll(".accentChoice").forEach(button => button.setAttribute("aria-pressed", String(button === choice)));
            });
            choices.append(choice);
        }
        section.append(choices);
        return section;
    }

    function settings(section = settingsSection) {
        settingsSection = section === "Map" || section === "Map Settings" ? "Carte" : section;
        const map = panelPage(), appearance = panelPage();
        settingsIntro(map, "NAVIGATION", "Fond de carte", "Choisis la version de Leonida affichée sous tes repères. Le changement s’applique immédiatement.");
        for (const version of [6]) {
            map.append(selectSetting("Version de carte", TILES[version], preferences.tiles[version], value => {
                preferences.tiles[version] = value;
                if (game === version) configureMap();
            }, "Tu peux passer d’une reconstruction communautaire à la carte en jeu de GTADB."));
        }
        settingsIntro(appearance, "PERSONNALISATION", "Ambiance et couleurs", "Ajuste la présentation de la carte et des repères à ta façon de jouer.");
        appearance.append(selectSetting("Thème de l’interface", {light: "Clair", dark: "Sombre", michael: "Michael · Vintage", amanda: "Amanda · Saturé", jimmy: "Jimmy · Inversé", tracey: "Tracey · Teinté"}, preferences.theme, value => {
            preferences.theme = value; configureMap();
        }, "Change le rendu général de l’interface."));
        appearance.append(selectSetting("Rendu du fond", {rgb: "Couleurs", grayscale: "Niveaux de gris"}, preferences.mapColors, value => {
            preferences.mapColors = value; configureMap();
        }, "Passe des couleurs d’origine à une lecture en niveaux de gris."));
        appearance.append(selectSetting("Couleurs des repères", {name: "Selon le nom", type: "Selon la catégorie"}, preferences.markerColors, async value => {
            preferences.markerColors = value; await render();
        }, "Détermine la couleur attribuée automatiquement aux marqueurs."));
        appearance.append(accentPicker());
        const content = openDialog("Réglages", {kind: "settings", width: 768, height: 544, panel: true,
            buttons: [gtadb.Button({text: "À PROPOS", tooltip: ".", click: () => about()})]});
        content.append(dialogPanel({"Carte": map, "Apparence": appearance, "Mes cartes": collectionSettings()}, settingsSection, name => { settingsSection = name; }));
    }

    function keyboardShortcuts() {
        const page = panelPage(), table = element("table");
        page.className = "aboutPage shortcutPage";
        page.append(element("div", "COMMANDES DE LA CARTE", "aboutEyebrow"), element("h2", "Raccourcis clavier", "aboutPageTitle"));
        const rows = [
            ["F", "Placer le curseur dans la recherche"], ["⇧ F", "Effacer la recherche"],
            ["↑ ↓", "Parcourir les repères quand la liste est active"], ["← →", "Aller au premier ou au dernier repère"],
            ["ENTRÉE", "Centrer la carte sur le repère sélectionné"], ["C", "Copier les coordonnées du curseur"],
            ["A", "Ajouter un repère au centre de la carte"], ["CLIC DROIT", "Ouvrir les actions à cet emplacement"],
            ["H", "Afficher ou masquer l’interface"], ["ÉCHAP", "Quitter le placement d’un repère ou le tracé d’une zone. Sinon, fermer la fiche ou la fenêtre ouverte."],
            ["ESPACE", "Afficher l’image du repère sélectionné"], [".", "Ouvrir cette fenêtre"], [",", "Ouvrir les réglages"]
        ];
        for (const [key, description] of rows) {
            const row = element("tr"); row.append(element("td", key || "\u00a0"), element("td", description || "\u00a0")); table.append(row);
        }
        table.className = "shortcutTable";
        page.append(table,
            element("h3", "Commandes à la souris", "aboutCardTitle"),
            element("p", "Pour déplacer un repère, clique sur son nouvel emplacement. Pour ajuster une zone, clique sur un sommet, puis sur sa nouvelle position.", "aboutCardText"));
        return page;
    }

    function aboutCard(number, title, description) {
        const card = element("article", undefined, "aboutCard");
        card.append(element("span", number, "aboutCardNumber"), element("h3", title, "aboutCardTitle"), element("p", description, "aboutCardText"));
        return card;
    }

    function creditRow(label, value, href) {
        const row = element("div", undefined, "creditRow");
        row.append(element("span", label, "creditLabel"));
        if (href) {
            const link = element("a", value, "creditValue"); link.href = href; link.target = "_blank"; link.rel = "noreferrer"; row.append(link);
        } else row.append(element("span", value, "creditValue"));
        return row;
    }

    function about(section = aboutSection) {
        aboutSection = section;
        const info = panelPage(), source = panelPage();
        info.className = "aboutPage aboutInfo";
        const hero = element("section", undefined, "aboutHero");
        hero.append(element("span", "GUIDE DE LA CARTE", "aboutEyebrow"), element("h2", "Ta carte. Tes repères.", "aboutHeroTitle"), element("p", "Une carte personnelle de Leonida, à compléter au fil de tes découvertes.", "aboutHeroText"));
        info.append(hero);
        const cards = element("div", undefined, "aboutCards");
        cards.append(
            aboutCard("01", "Pose un repère", "Clic droit sur la carte, puis « Ajouter un repère ici ». Choisis son nom et son pictogramme."),
            aboutCard("02", "Déplace un repère", "Dans Modifier, choisis Déplacer le repère. Le pictogramme suit le curseur. Clique pour poser l’aperçu, puis enregistre pour confirmer."),
            aboutCard("03", "Trace et ajuste une zone", "Avec + Zone, place au moins trois sommets. Pour retoucher une zone, choisis Modifier les sommets. Le contour suit le curseur. Clique sur Terminer, puis Enregistrer la zone."),
            aboutCard("04", "Retrouve et garde tes découvertes", "Déplie Repères ou Zones pour consulter tes listes. Utilise la recherche et le filtre par pictogramme. Tes données restent dans ce navigateur. Tu peux exporter ta carte depuis Réglages → Mes cartes.")
        );
        info.append(cards);
        info.append(element("p", "Projet de fans indépendant, sans affiliation avec Rockstar Games ou Take-Two.", "aboutDisclaimer"));

        source.className = "aboutPage creditsPage";
        source.append(element("div", "CRÉDITS & LICENCES", "aboutEyebrow"), element("h2", "Sources du projet", "aboutPageTitle"));
        source.append(creditRow("Carte et tuiles", "GTADB.org et ses contributeurs", "https://map.gtadb.org"));
        source.append(creditRow("Licence des données de carte", "Creative Commons CC BY 4.0", "https://creativecommons.org/licenses/by/4.0/"));
        source.append(creditRow("Pictogrammes de jeu", "Blips GTA VI — fichiers locaux du projet", "https://jeanropke.github.io/GTAVIMap/"));
        source.append(creditRow("Icônes d’interface", "Lucide — licence ISC", "https://lucide.dev"));
        source.append(element("p", "Les fonds Yanis et DupZor sont des reconstructions communautaires. Le code de base de la carte a été adapté depuis GTADB.org sous licence MIT.", "creditsNote"));

        const content = openDialog("À PROPOS · LEONIDA", {kind: "about", width: 768, height: 544, panel: true,
            buttons: [gtadb.Button({text: "RÉGLAGES", tooltip: ",", click: () => settings()})]});
        content.append(dialogPanel({"À propos": info, "Code source": source, "Raccourcis clavier": keyboardShortcuts()}, aboutSection, name => { aboutSection = name; }));
    }

    async function showImage(blob, title) {
        const image = element("img"), url = URL.createObjectURL(blob);
        image.src = url; image.alt = title; image.id = "imageDialogImage";
        try {
            await image.decode();
            const scale = Math.min(1, (innerWidth - 32) / image.naturalWidth, (innerHeight - 64) / image.naturalHeight);
            const width = image.naturalWidth * scale, height = image.naturalHeight * scale;
            const content = openDialog(title, {kind: "image", width, height: height + 32});
            content.append(image);
            dialogCleanup = () => URL.revokeObjectURL(url);
        } catch (error) { URL.revokeObjectURL(url); throw error; }
    }

    async function toggleImage() {
        if (dialogKind === "image") { closeDialog(); return; }
        const item = marker();
        if (!item?.image) return;
        const blob = await repository.image(collection.id, item.game, item.id);
        if (blob) await showImage(blob, item.name || "?");
    }

    function applyFind(value = $("find").value) {
        clearTimeout(searchTimer);
        $("find").value = value;
        appliedFind = value;
        return render();
    }

    function findLink(value) {
        const link = element("a", value, "findLink");
        link.href = "#";
        link.addEventListener("click", event => {
            event.preventDefault();
            safely(() => applyFind(value));
        });
        return link;
    }

    function setupEvents() {
        const bind = (id, action) => $(id).addEventListener("click", () => { if (!busy) safely(action); });
        bind("aboutButton", () => about()); bind("settingsButton", () => settings());
        bind("sidebarToggle", () => {
            const collapsed = document.body.classList.toggle("sidebar-collapsed");
            $("sidebarToggle").textContent = collapsed ? "›" : "‹";
            $("sidebarToggle").title = collapsed ? "Afficher le panneau" : "Replier le panneau";
            $("sidebarToggle").setAttribute("aria-label", $("sidebarToggle").title);
        });
        bind("addButton", addMarker);
        bind("addZoneButton", () => startZoneDrawing());
        for (const id of ["markersTab", "zonesTab"]) bind(id, () => {
            const heading = $(id), section = $(heading.getAttribute("aria-controls")).closest(".accordionSection");
            const expanded = heading.getAttribute("aria-expanded") === "true";
            if (!expanded) {
                document.querySelectorAll(".accordionSection").forEach(other => {
                    const otherHeading = other.querySelector(".accordionHeading");
                    const isCurrent = other === section;
                    other.classList.toggle("is-collapsed", !isCurrent);
                    otherHeading.setAttribute("aria-expanded", String(isCurrent));
                });
            } else {
                section.classList.add("is-collapsed");
                heading.setAttribute("aria-expanded", "false");
            }
        });
        bind("zoneFinishDraw", finishZoneDrawing);
        bind("zoneCancelDraw", () => { stopZoneDrawing(); zoneEditId = null; });
        bind("zoneUndoPoint", () => { if (zoneDraftPoints?.length) zoneDraftPoints.pop(); updateZoneDrawingUI(); scheduleZoneRender(); });
        bind("zoneClearPoints", () => { zoneDraftPoints = []; updateZoneDrawingUI(); scheduleZoneRender(); });
        bind("zoneComposerClose", closeZoneComposer); bind("zoneCancel", closeZoneComposer);
        bind("zoneSave", () => safely(async () => { const button = $("zoneSave"); button.disabled = true; try { await saveZone(); } finally { button.disabled = false; } }));
        bind("zoneDelete", () => safely(deleteZone));
        bind("zoneRedraw", () => {
            const zone = zoneById(zoneEditId);
            if (!zone) return;
            startZoneDrawing({...zone, points: zoneComposerPoints, name: $("zoneName").value,
                description: $("zoneDescription").value, color: $("zoneColor").value});
            updateZoneDrawingUI();
        });
        $("zoneColor").addEventListener("input", () => { $("zoneColorValue").textContent = $("zoneColor").value.toUpperCase(); scheduleZoneRender(); });
        $("zoneComposerDragBar").addEventListener("mousedown", event => {
            if (event.target.closest("button")) return;
            const rect = $("zoneComposer").getBoundingClientRect();
            zoneDragStart = {pointerX: event.clientX, pointerY: event.clientY, left: rect.left, top: rect.top}; event.preventDefault();
        });
        document.addEventListener("mousemove", event => {
            if (!zoneDragStart) return;
            const panel = $("zoneComposer"), margin = 12;
            panel.style.left = `${Math.max(margin, Math.min(innerWidth - panel.offsetWidth - margin, zoneDragStart.left + event.clientX - zoneDragStart.pointerX))}px`;
            panel.style.top = `${Math.max(margin, Math.min(innerHeight - panel.offsetHeight - margin, zoneDragStart.top + event.clientY - zoneDragStart.pointerY))}px`;
        });
        document.addEventListener("mouseup", () => { zoneDragStart = null; });
        bind("showAllMarkers", () => { markersHidden = false; return render(); });
        bind("hideAllMarkers", () => { markersHidden = true; selected = null; writeHash(); return render(); });
        bind("composerMove", () => setMarkerMove(!movingMarker));
        bind("composerClose", closeComposer); bind("composerCancel", closeComposer);
        bind("composerDelete", () => safely(async () => {
            $("composerDelete").disabled = true;
            try { await operation(deleteComposerMarker); }
            finally { $("composerDelete").disabled = false; }
        }));
        $("composerCreate").addEventListener("click", () => {
            if (busy || $("composerCreate").disabled) return;
            $("composerCreate").disabled = true;
            safely(async () => {
                try { await saveComposerMarker(); }
                finally {
                    if (!$('markerComposer').hidden) {
                        $("composerCreate").disabled = false;
                        $("composerCreate").textContent = composerMarkerId === null ? "Enregistrer le marqueur" : "Enregistrer les modifications";
                    }
                }
            });
        });
        $("composerDragBar").addEventListener("mousedown", event => {
            if (event.target.closest("button")) return;
            const rect = $("markerComposer").getBoundingClientRect();
            dragStart = {pointerX: event.clientX, pointerY: event.clientY, left: rect.left, top: rect.top};
            event.preventDefault();
        });
        document.addEventListener("mousemove", event => {
            if (!dragStart) return;
            const panel = $("markerComposer"), margin = 12;
            panel.style.left = `${Math.max(margin, Math.min(innerWidth - panel.offsetWidth - margin, dragStart.left + event.clientX - dragStart.pointerX))}px`;
            panel.style.top = `${Math.max(margin, Math.min(innerHeight - panel.offsetHeight - margin, dragStart.top + event.clientY - dragStart.pointerY))}px`;
        });
        document.addEventListener("mouseup", () => { dragStart = null; });
        $("composerName").addEventListener("keydown", event => {
            if (event.key === "Enter") { event.preventDefault(); $("composerCreate").click(); }
            if (event.key === "Escape") { event.preventDefault(); closeComposer(); }
        });
        $("iconSearch").addEventListener("focus", () => { $("iconChoices").hidden = false; filterIconChoices($("iconSearch").value); });
        $("iconSearch").addEventListener("click", () => { $("iconChoices").hidden = false; filterIconChoices($("iconSearch").value); });
        $("iconSearch").addEventListener("input", () => {
            const query = $("iconSearch").value.trim();
            if (query !== $("iconSearch").dataset.selectedLabel) composerIcon = "landmarks_blip";
            $("iconChoices").hidden = false;
            filterIconChoices(query);
        });
        $("iconSearch").addEventListener("keydown", event => {
            const choices = [...$("iconChoices").querySelectorAll(".iconChoice:not([hidden])")];
            if (event.key === "Escape") { $("iconChoices").hidden = true; $("iconSearch").blur(); }
            if (event.key === "Enter" && choices.length) { event.preventDefault(); choices[0].click(); }
        });
        document.addEventListener("mousedown", event => {
            if (!$("mapContextMenu").hidden && !$("mapContextMenu").contains(event.target)) $("mapContextMenu").hidden = true;
            if (!$("filterPickerMenu").hidden && !$("filterPickerMenu").contains(event.target) && !$("filterBar").contains(event.target)) {
                $("filterPickerMenu").hidden = true; $("filterPickerToggle").setAttribute("aria-expanded", "false");
            }
        });
        document.addEventListener("keydown", event => {
            if (movingMarker && event.key === "Escape") { event.preventDefault(); event.stopImmediatePropagation(); setMarkerMove(false); return; }
            if (zoneDrawMode && event.key === "Escape") { event.preventDefault(); stopZoneDrawing(); zoneEditId = null; return; }
            if (!$('zoneComposer').hidden && event.key === "Escape") { event.preventDefault(); closeZoneComposer(); return; }
            if (event.key === "Escape" && !$("filterPickerMenu").hidden) { $("filterPickerMenu").hidden = true; $("filterPickerToggle").setAttribute("aria-expanded", "false"); }
            if (event.key === "Escape" && !$('markerComposer').hidden) closeComposer();
            if (!$('markerComposer').hidden && event.key === "Enter" && !event.target.closest("textarea,button")) {
                event.preventDefault(); $("composerCreate").click();
            }
        });
        function zoneAtEvent(event) {
            const point = maps.coordinatesAt(event.clientX, event.clientY);
            if (!point) return null;
            return [...collection.zones].reverse().find(zone => {
                let inside = false;
                for (let i = 0, j = zone.points.length - 1; i < zone.points.length; j = i++) {
                    const a = zone.points[i], b = zone.points[j];
                    if ((a[1] > point[1]) !== (b[1] > point[1]) &&
                        point[0] < (b[0] - a[0]) * (point[1] - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
                }
                return inside;
            });
        }
        let contextZoneId = null;
        let contextCoordinates = null, contextPosition = {x: 0, y: 0}, contextMarkerId = null;
        bind("contextAddMarker", () => openComposer(contextCoordinates, contextPosition.x, contextPosition.y));
        bind("contextEditMarker", () => {
            if (contextZoneId) { zoneEditId = contextZoneId; $("mapContextMenu").hidden = true; return openZoneComposer(zoneById(contextZoneId)); }
            const item = collection.markers.find(entry => entry.id === contextMarkerId && entry.game === game);
            if (item) openComposer(item.coordinates, null, null, item.id);
        });
        bind("contextMoveMarker", async () => {
            if (contextZoneId) { $("mapContextMenu").hidden = true; return startZoneDrawing(zoneById(contextZoneId)); }
            $("mapContextMenu").hidden = true;
            await selectMarker(contextMarkerId);
            quickMoveId = contextMarkerId;
            $("itemMove").setAttribute("aria-pressed", "true");
            notify("Glisse le repère sur la carte pour le déplacer.");
        });
        bind("contextDuplicateMarker", async () => {
            if (contextZoneId) return;
            const item = collection.markers.find(entry => entry.id === contextMarkerId && entry.game === game);
            $("mapContextMenu").hidden = true;
            if (!item) return;
            beginDuplicate(item);
        });
        bind("contextDeleteMarker", async () => {
            if (contextZoneId) { zoneEditId = contextZoneId; $("mapContextMenu").hidden = true; return deleteZone(); }
            const id = contextMarkerId;
            $("mapContextMenu").hidden = true;
            if (id === null) return;
            await selectMarker(id);
            await deleteSelectedMarker();
        });
        $("mapContextMenu").addEventListener("contextmenu", event => event.preventDefault());
        window.addEventListener("resize", () => { $("mapContextMenu").hidden = true; });
        bind("closeItem", () => {
            if (selectedZoneId) { selectedZoneId = null; detailSignature = null; return render(); }
            return selectMarker(null);
        });
        let quickMoveId = null, pointerDraft = null, ignoreDraftClick = false;
        bind("itemMove", () => {
            quickMoveId = quickMoveId === selected ? null : selected;
            $("itemMove").setAttribute("aria-pressed", String(quickMoveId !== null));
            notify(quickMoveId === null ? "Déplacement désactivé." : "Glisse le repère sur la carte pour le déplacer.");
        });
        bind("itemDuplicate", () => {
            const item = marker();
            if (!item || selectedZoneId) return;
            beginDuplicate(item);
        });
        bind("itemEdit", () => {
            if (selectedZoneId) { zoneEditId = selectedZoneId; return openZoneComposer(zoneById(selectedZoneId)); }
            const item = marker();
            if (item) openComposer(item.coordinates, null, null, item.id);
        });
        bind("itemDelete", () => {
            if (selectedZoneId) { zoneEditId = selectedZoneId; return safely(deleteZone); }
            return deleteSelectedMarker();
        });
        $("clearFind").addEventListener("mousedown", event => event.preventDefault());
        bind("clearFind", () => applyFind(""));
        bind("clearFilter", () => { $("filter").value = "all"; return render(); });
        $("filterPickerToggle").addEventListener("click", () => {
            const menu = $("filterPickerMenu"), toggle = $("filterPickerToggle");
            menu.hidden = !menu.hidden;
            toggle.setAttribute("aria-expanded", String(!menu.hidden));
            if (!menu.hidden) {
                $("filterSearch").value = ""; filterChoiceSearch();
                const rect = toggle.getBoundingClientRect(), margin = 8;
                const width = Math.min(270, innerWidth - margin * 2);
                menu.style.width = `${width}px`;
                const height = Math.min(menu.offsetHeight || 360, innerHeight - margin * 2);
                const left = Math.max(margin, Math.min(innerWidth - width - margin, rect.left));
                const top = rect.bottom + height + margin < innerHeight ? rect.bottom + 6 : Math.max(margin, rect.top - height - 6);
                menu.style.left = `${left}px`; menu.style.top = `${top}px`;
                $("filterSearch").focus();
            }
        });
        $("filterSearch").addEventListener("input", filterChoiceSearch);
        bind("showUI", () => { document.body.classList.remove("hideUI"); $("showUI").hidden = true; });
        $("importFile").addEventListener("change", () => { const file = $("importFile").files[0]; $("importFile").value = ""; safely(() => importCollection(file)); });
        $("find").addEventListener("input", () => {
            $("clearFind").hidden = !$("find").value;
            clearTimeout(searchTimer);
            searchTimer = setTimeout(() => {
                if (appliedFind !== $("find").value) safely(() => applyFind());
            }, 100);
        });
        $("find").addEventListener("change", () => {
            if (appliedFind !== $("find").value) safely(() => applyFind());
        });
        $("find").addEventListener("blur", () => {
            if (appliedFind !== $("find").value) safely(() => applyFind());
        });
        $("find").addEventListener("keydown", event => {
            if (event.key === "Enter") { event.preventDefault(); safely(() => applyFind()); $("find").blur(); }
        });
        $("filter").addEventListener("change", () => safely(render));
        $("sort").addEventListener("change", () => { preferences.sort = $("sort").value; savePreferences(); safely(render); });
        $("game").addEventListener("change", () => safely(async () => {
            if (busy || !leaveEditor()) { $("game").value = game; return; }
            preferences.views[game] = {...view}; game = Number($("game").value); view = preferences.views[game] || DEFAULTS[game];
            selected = null; appliedFind = $("find").value = ""; $("filter").value = "all";
            configureMap(); await render(); writeHash();
        }));
        $("listPanel").addEventListener("mousedown", () => setFocus("list"));
        $("itemPanel").addEventListener("mousedown", () => setFocus("list"));
        maps.element.addEventListener("pointerdown", event => {
            if (event.button !== 0) return;
            const glyph = event.target.closest(".marker");
            const vertex = event.target.closest("[data-zone-vertex]");
            if (quickMoveId !== null && glyph?.dataset.id === "M" + quickMoveId) {
                event.preventDefault();
                event.stopImmediatePropagation();
                pointerDraft = {kind: "marker", id: quickMoveId, node: glyph};
            } else if (zoneDrawMode) {
                event.preventDefault();
                event.stopImmediatePropagation();
                let index = vertex ? Number(vertex.dataset.zoneVertex) : null;
                if (index === null && zoneEditId) {
                    const point = [event.clientX, event.clientY];
                    const rect = maps.element.getBoundingClientRect();
                    const screen = zoneDraftPoints.map(p => screenPoint(p, rect));
                    let best = 14, segment = -1;
                    screen.forEach((a, i) => {
                        const b = screen[(i + 1) % screen.length];
                        if (!a || !b) return;
                        const x = point[0] - rect.left, y = point[1] - rect.top;
                        const dx = b[0] - a[0], dy = b[1] - a[1];
                        const t = Math.max(0, Math.min(1, ((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy || 1)));
                        const distance = Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy);
                        if (distance < best) { best = distance; segment = i; }
                    });
                    if (segment >= 0) {
                        index = segment + 1;
                        zoneDraftPoints.splice(index, 0, maps.coordinatesAt(event.clientX,event.clientY));
                    }
                }
                pointerDraft = {kind: index === null ? "draw" : "vertex", index, x: event.clientX, y: event.clientY};
                if (index !== null) movingVertex = index;
                else if (!zoneEditId) {
                    const point = maps.coordinatesAt(event.clientX, event.clientY);
                    pointerDraft.start = zoneDraftPoints.length;
                    pointerDraft.samples = point?.every(Number.isFinite) ? [point] : [];
                }
            }
        }, true);
        document.addEventListener("pointermove", event => {
            if (!pointerDraft) return;
            const coordinates = maps.coordinatesAt(event.clientX,event.clientY);
            if (!coordinates?.every(Number.isFinite)) return;
            pointerDraft.coordinates = coordinates;
            if (pointerDraft.kind === "marker") {
                const rect = maps.element.getBoundingClientRect();
                pointerDraft.node.style.left = (event.clientX-rect.left)+"px";
                pointerDraft.node.style.top = (event.clientY-rect.top)+"px";
            } else if (pointerDraft.kind === "vertex") {
                zoneDraftPoints[pointerDraft.index] = coordinates;
                zoneHoverPoint = null;
                scheduleZoneRender();
            } else if (!zoneEditId) {
                if (Math.hypot(event.clientX - pointerDraft.x, event.clientY - pointerDraft.y) < 3) return;
                pointerDraft.samples.push(coordinates);
                zoneDraftPoints = zoneDraftPoints.slice(0, pointerDraft.start).concat(pointerDraft.samples);
                pointerDraft.x = event.clientX;
                pointerDraft.y = event.clientY;
                zoneHoverPoint = null;
                scheduleZoneRender();
            }
        });
        document.addEventListener("pointerup", event => {
            if (!pointerDraft) return;
            const draft = pointerDraft;
            pointerDraft = null;
            ignoreDraftClick = true;
            setTimeout(() => { ignoreDraftClick = false; }, 0);
            if (draft.kind === "marker") {
                quickMoveId = null;
                $("itemMove").setAttribute("aria-pressed","false");
                if (draft.coordinates) safely(async () => {
                    try {
                        await editMarker(draft.id,"ig_coordinates",draft.coordinates);
                        collection = await repository.get(collection.id);
                    } finally { await render(); }
                });
            } else {
                if (draft.kind === "draw" && !zoneEditId) {
                    const point = maps.coordinatesAt(event.clientX,event.clientY);
                    if (point?.every(Number.isFinite)) {
                        const samples = [...draft.samples, point];
                        const rect = maps.element.getBoundingClientRect();
                        const reference = maps.coordinatesAt(event.clientX + 5, event.clientY);
                        let tolerance = reference ? Math.hypot(reference[0] - point[0], reference[1] - point[1]) : 0;
                        let simplified = simplifyZoneStroke(samples, tolerance);
                        while (simplified.length > 500) {
                            tolerance = Math.max(tolerance * 1.5, 0.01);
                            simplified = simplifyZoneStroke(samples, tolerance);
                        }
                        // A very small stroke is still a single click/vertex.
                        zoneDraftPoints = zoneDraftPoints.slice(0, draft.start).concat(
                            samples.length < 4 ? [point] : simplified);
                    }
                }
                movingVertex = null; zoneHoverPoint = null;
                updateZoneDrawingUI(); scheduleZoneRender();
            }
        });
        maps.element.addEventListener("mousedown", event => {
            if (pointerDraft) { event.preventDefault(); event.stopImmediatePropagation(); }
        }, true);
        maps.element.addEventListener("click", event => {
            if (ignoreDraftClick) { event.preventDefault(); event.stopImmediatePropagation(); }
        }, true);
        maps.element.addEventListener("mousedown", event => { if (!activeDialog && !event.target.closest(".marker")) setFocus("map"); });
        maps.element.addEventListener("mousedown", event => {
            if ((!zoneDrawMode && !movingMarker) || event.button !== 0) return;
            event.preventDefault(); event.stopImmediatePropagation();
        }, true);
        maps.element.addEventListener("click", event => {
            if ((!zoneDrawMode && !movingMarker) || event.button !== 0) return;
            event.preventDefault(); event.stopImmediatePropagation();
            const coordinates = maps.coordinatesAt(event.clientX, event.clientY);
            if (!coordinates?.every(Number.isFinite)) return;
            if (movingMarker && duplicateDraft) {
                const source = duplicateDraft, collectionId = collection.id, markerGame = game;
                setMarkerMove(false);
                safely(async () => {
                    const result = await api.addMarker(collectionId, markerGame, coordinates,
                        source.name, source.description, source.icon, source.color, source.iconScale || 1);
                    if (collection.id === collectionId) {
                        collection = result.collection;
                        selected = result.id;
                        appliedFind = $("find").value = "";
                        $("filter").value = "all";
                        await render();
                        writeHash();
                    }
                    collections = await repository.all();
                    announceChange();
                });
                return;
            }
            if (movingMarker) {
                markerPositionPending = true;
                composerCoordinates = coordinates;
                $("composerCoordinates").textContent = coordinates.map(value => value.toFixed(1)).join(" · ") + " · Nouvel emplacement";
                setMarkerMove(false);
                return;
            }
            if (zoneEditId) {
                const vertex = event.target.closest("[data-zone-vertex]");
                if (movingVertex !== null) {
                    zoneDraftPoints[movingVertex] = coordinates;
                    movingVertex = null;
                } else if (vertex) {
                    movingVertex = Number(vertex.dataset.zoneVertex);
                    zoneHoverPoint = null;
                }
            } else zoneDraftPoints.push(coordinates);
            updateZoneDrawingUI();
            scheduleZoneRender();
        }, true);
        maps.element.addEventListener("contextmenu", event => {
            if (!zoneDrawMode) return;
            event.preventDefault(); event.stopImmediatePropagation();
            if (zoneEditId) { movingVertex = null; updateZoneDrawingUI(); scheduleZoneRender(); return; }
            if (zoneDraftPoints?.length) { zoneDraftPoints.pop(); updateZoneDrawingUI(); scheduleZoneRender(); }
        }, true);
        maps.element.addEventListener("click", event => {
            if (event.button !== 0 || zoneDrawMode || movingMarker || pointerDraft || ignoreDraftClick) return;
            if (event.target.closest(".marker")) return;
            const polygon = event.target.closest(".mapZone");
            const clickedZone = polygon ? zoneById(polygon.dataset.zoneId) : zoneAtEvent(event);
            if (clickedZone) {
                event.stopPropagation();
                showZoneDetail(clickedZone);
                return;
            }
            quickMoveId = null;
            $("itemMove").setAttribute("aria-pressed", "false");
            selectedZoneId = null;
            detailSignature = null;
            safely(() => selectMarker(null));
        });
        document.addEventListener("keydown", event => {
            const editable = event.target.closest('input, textarea, select, [contenteditable="true"]');
            if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "a" && !editable) {
                event.preventDefault();
                window.getSelection()?.removeAllRanges();
            }
        });
        maps.element.addEventListener("contextmenu", event => {
                if (event.target.closest("#canvas, #markers, #map")) {
                event.preventDefault();
                    $("markerPreview").hidden = true;
                const clickedMarker = event.target.closest(".marker");
                contextMarkerId = clickedMarker?.dataset.id?.startsWith("M") ? Number(clickedMarker.dataset.id.slice(1)) : null;
                contextZoneId = contextMarkerId === null ? zoneAtEvent(event)?.id || null : null;
                contextCoordinates = clickedMarker?.dataset.id?.startsWith("M")
                    ? collection.markers.find(item => item.id === Number(clickedMarker.dataset.id.slice(1)) && item.game === game)?.coordinates
                    : maps.coordinatesAt(event.clientX, event.clientY);
                contextPosition = {x: event.clientX, y: event.clientY};
                if (!contextCoordinates?.every(Number.isFinite)) return;
                    $("contextAddMarker").hidden = contextMarkerId !== null || contextZoneId !== null;
                    $("contextEditMarker").hidden = contextMarkerId === null && contextZoneId === null;
                    $("contextDeleteMarker").hidden = contextMarkerId === null && contextZoneId === null;
                    $("contextMoveMarker").hidden = contextMarkerId === null && contextZoneId === null;
                    $("contextDuplicateMarker").hidden = contextMarkerId === null;
                    $("contextMoveMarker").title = contextZoneId ? "Modifier les points" : "Déplacer";
                    $("contextMoveMarker").setAttribute("aria-label", $("contextMoveMarker").title);
                    const menu = $("mapContextMenu"); menu.hidden = false;
                const margin = 8, width = menu.offsetWidth || 180, height = menu.offsetHeight || 44;
                menu.style.left = `${Math.max(margin, Math.min(innerWidth - width - margin, event.clientX))}px`;
                menu.style.top = `${Math.max(margin, Math.min(innerHeight - height - margin, event.clientY))}px`;
            }
        });
        maps.addEventListener("select", event => safely(() => selectMarker(event.detail.id ? Number(event.detail.id.slice(1)) : null)));
        maps.addEventListener("edit", event => safely(async () => {
            const id = Number(event.detail.id.slice(1));
            const [x, y] = event.detail.igCoordinates;
            if (!Number.isFinite(x) || !Number.isFinite(y)) return;
            await editMarker(id, "ig_coordinates", [x, y]);
        }));
        maps.addEventListener("mapchangeend", () => {
            const state = maps.get();
            view = {x: state.targetX, y: state.targetY, z: state.targetZ};
            writeHash();
            scheduleZoneRender();
        });
        maps.addEventListener("mapchange", () => {
            scheduleZoneRender();
            if (markerPositionPending && !$("markerComposer").hidden && !movingMarker) updateMarkerPreview();
        });
        maps.element.addEventListener("pointermove", event => {
            if (movingMarker) updateMarkerPreview(event.clientX, event.clientY);
        });
        maps.addEventListener("mapmousemove", event => {
            const {x, y, plusCode} = event.detail;
            lastCoordinates = [x, y];
            $("coordinates").textContent = ![x, y].every(Number.isFinite) ? ""
                : [x, y].map(value => value.toFixed(1)).join(", ") + (plusCode ? " \u00a0 " + plusCode : "");
            if (zoneDrawMode) { zoneHoverPoint = [x, y]; scheduleZoneRender(); }
        });
        window.addEventListener("hashchange", () => safely(() => readHash()));
        window.addEventListener("beforeunload", event => { if (busy || pendingWrites || pendingImages) { event.preventDefault(); event.returnValue = ""; } });
        document.addEventListener("keydown", event => {
            if (event.ctrlKey || event.metaKey || event.altKey) return;
            const textEntry = event.target.closest('input, textarea, select, [contenteditable="true"]');
            if (!busy && !activeDialog && event.shiftKey && event.key.toLowerCase() === "f" && (!textEntry || textEntry === $("find"))) {
                event.preventDefault(); event.stopImmediatePropagation();
                safely(() => applyFind(""));
                return;
            }
            if (textEntry) {
                if (event.key === "Escape") textEntry.blur();
                return;
            }
            if (activeDialog) {
                let action;
                if (event.key === "Escape" || (event.key === " " && dialogKind === "image")) action = closeDialog;
                if (event.key === "," && dialogKind === "about") action = () => settings();
                if (event.key === "." && dialogKind === "settings") action = () => about();
                if (action) { event.preventDefault(); event.stopImmediatePropagation(); safely(action); }
                return;
            }
            // The shared map renderer also has a Google Maps shortcut; that mode is absent here.
            if (event.key.toLowerCase() === "g") { event.stopImmediatePropagation(); return; }
            if (busy) return;
            if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key) && focus === "list") {
                const visible = visibleMarkers(collection.markers.filter(item => item.game === game));
                if (!visible.length) return;
                const index = visible.findIndex(item => item.id === selected);
                const next = event.key === "ArrowLeft" ? 0 : event.key === "ArrowRight" ? visible.length - 1 :
                    event.key === "ArrowUp" ? Math.max(0, index - 1) : Math.min(visible.length - 1, index + 1);
                event.preventDefault(); event.stopImmediatePropagation();
                safely(async () => { await selectMarker(visible[next].id, true); $("listBody").querySelector(".selected")?.scrollIntoView({block: "nearest"}); });
                return;
            }
            const actions = {
            a: addMarker,
                f: () => { $("find").focus(); $("find").select(); },
                v: () => {},
                t: () => {
                    if (event.shiftKey) preferences.tileOverlays = preferences.tileOverlays ? 0 : 1;
                    else { const keys = Object.keys(TILES[game]); preferences.tiles[game] = keys[(keys.indexOf(preferences.tiles[game]) + 1) % keys.length]; }
                    configureMap(); savePreferences();
                },
                c: () => { if (lastCoordinates?.every(Number.isFinite)) return navigator.clipboard.writeText(lastCoordinates.map(n => n.toFixed(3)).join(", ")); },
                Enter: () => { const item = marker(); if (item && hasCoordinates(item)) { setFocus("map"); maps.set({x: item.coordinates[0], y: item.coordinates[1], z: Math.max(view.z, 5)}); } },
                Tab: () => { if (focus === "map" && selected) { setFocus("list"); $("listBody").querySelector(".selected")?.focus(); } else { document.activeElement.blur(); setFocus("map"); } },
                h: () => { const hidden = document.body.classList.toggle("hideUI"); $("showUI").hidden = !hidden; },
                " ": toggleImage,
                Escape: () => selectMarker(null), ",": () => settings(), ".": () => about()
            };
            const action = actions[event.key] || actions[event.key.toLowerCase()];
            if (action) { event.preventDefault(); event.stopImmediatePropagation(); safely(action); }
        }, true);
        window.addEventListener("focus", () => safely(refreshFromOtherTab));
        if ("BroadcastChannel" in window) {
            channel = new BroadcastChannel("gtadb-markers");
            channel.onmessage = () => safely(refreshFromOtherTab);
        }
    }

    async function refreshFromOtherTab() {
        if (busy || pendingWrites || pendingImages) return;
        const latest = await repository.all();
        const current = latest.find(item => item.id === collection.id);
        collections = latest;
        if (!current) {
            if (!latest.length) return;
            collection = latest[0]; selected = null;
            notify("The active collection was removed in another tab. Switched to an available collection.");
        } else collection = current;
        if (selected && !marker()) selected = null;
        configureMap(); await render(); writeHash();
    }

    async function init() {
        try {
            const saved = JSON.parse(localStorage.getItem("gtadb-markers-preferences") || "{}");
            for (const key of ["theme", "markerColors", "mapColors", "sort", "accent"]) if (typeof saved[key] === "string") preferences[key] = saved[key];
            applyAccent();
            for (const version of [4,5,6]) {
                if ((version !== 6 || saved.mapChoiceVersion === 1) && saved.tiles?.[version] in TILES[version]) preferences.tiles[version] = saved.tiles[version];
                const point = saved.views?.[version];
                if (point && [point.x, point.y, point.z].every(Number.isFinite)) preferences.views[version] = point;
            }
            if (preferences.sort === "modifiedAt") preferences.sort = "modified";
            if (!["name", "type", "tags", "id", "modified", "x", "y"].includes(preferences.sort)) preferences.sort = "name";
            activeCollectionId = saved.activeCollectionId;
            game = 6;
        } catch { /* Start with defaults when browser preferences cannot be read. */ }
        await repository.open();
        collections = await repository.all();
        collection = collections.find(item => item.id === activeCollectionId) || collections[0];
        const state = parseHash();
        if (state.id && collections.some(item => item.id === state.id)) collection = collections.find(item => item.id === state.id);
        game = 6; view = state.view || preferences.views[game];
        if (!gtadb.Maps || !gtadb.Dialog || !gtadb.Panel) throw new Error("Impossible de charger le moteur de carte local. Recharge la page.");
        maps = gtadb.Maps({parentElement: document.body, focused: true, mapModes: ["gta"], mapMode: "gta", v: game, vs: [6],
            gta6: {...DEFAULTS[6], tileSet: preferences.tiles[6], tileSets: Object.keys(TILES[6])},
            x: view.x, y: view.y, z: view.z, landmarks: [], currentLandmarks: []});
        zonesLayer = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        zonesLayer.id = "zonesLayer"; zonesLayer.setAttribute("aria-hidden", "true"); maps.element.append(zonesLayer);
        loadPlaceLabels();
        dialogLayer = gtadb.DialogLayer();
        document.body.append(dialogLayer.element);
        setupEvents(); configureMap();
        if (location.hash) await readHash(true);
        else { await render(); writeHash(); }
        // Small public surface for diagnostics; all changes still go through the UI/repository.
        window.markerApp = {get collection() { return structuredClone(collection); }, get game() { return game; }, get map() { return maps; }};
    }

    safely(init);
})();
