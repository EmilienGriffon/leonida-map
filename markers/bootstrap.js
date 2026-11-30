function loadClassicScript(source) {
    return new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = new URL(source, import.meta.url).href;
        script.onload = resolve;
        script.onerror = () => reject(new Error(`Impossible de charger ${source}`));
        document.head.appendChild(script);
    });
}

async function start() {
    await loadClassicScript("../maps/ui.js");
    await loadClassicScript("../maps/maps.js");
    await loadClassicScript("./index.js");
}

start().catch(error => {
    console.error("Le démarrage de Leonida Map a échoué.", error);
});
