import { app } from "/scripts/app.js";

console.log("[CopyModelName] Extension loading...");

const DEFAULT_EXTENSIONS = [".safetensors", ".gguf", ".pt", ".pth", ".ckpt", ".bin"];
let modelExtensions = DEFAULT_EXTENSIONS;

async function loadConfig() {
    try {
        const scriptURL = new URL(import.meta.url);
        const configURL = new URL("config.json", scriptURL);
        const resp = await fetch(configURL.href);
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const cfg = await resp.json();
        if (Array.isArray(cfg.model_extensions) && cfg.model_extensions.length > 0) {
            modelExtensions = cfg.model_extensions.map(e => e.startsWith(".") ? e : "." + e);
            console.log("[CopyModelName] Loaded config, watching extensions:", modelExtensions);
        } else {
            console.warn("[CopyModelName] config.json found but model_extensions invalid, using defaults.");
        }
    } catch (e) {
        console.log("[CopyModelName] No config.json found or failed to parse, using defaults:", modelExtensions);
    }
}

function isModelValue(value) {
    if (typeof value !== "string" || value.length === 0) return false;
    const lower = value.toLowerCase();
    return modelExtensions.some(ext => lower.endsWith(ext));
}

function scanNode(node, found) {
    function addIfModel(val) {
        if (isModelValue(val) && !found.some(f => f.fullValue === val)) {
            const shortName = val.split(/[\\/]/).pop();
            found.push({ fullValue: val, shortName });
        }
    }

    for (const w of node.widgets || []) {
        addIfModel(w.value);
    }

    const wv = node.widgets_values;
    if (Array.isArray(wv)) {
        for (const entry of wv) {
            if (typeof entry === "string") {
                addIfModel(entry);
            } else if (entry && typeof entry === "object") {
                for (const val of Object.values(entry)) {
                    addIfModel(val);
                }
            }
        }
    } else if (wv && typeof wv === "object") {
        for (const val of Object.values(wv)) {
            addIfModel(val);
        }
    }
}

function collectModelNames(node) {
    const found = [];

    // Scan the outer node itself
    scanNode(node, found);

    // Scan inner nodes of subgraph if present
    const innerNodes = node.subgraph?._nodes;
    if (Array.isArray(innerNodes)) {
        for (const inner of innerNodes) {
            scanNode(inner, found);
        }
    }

    return found;
}

function buildMenuEntries(node, options) {
    const models = collectModelNames(node);
    if (models.length === 0) return;

    options.push(null); // separator

    for (const { shortName } of models) {
        options.push({
            content: `📋 Copy: "${shortName}"`,
            callback: () => {
                navigator.clipboard.writeText(shortName)
                    .then(() => showToast(`Copied: ${shortName}`))
                    .catch(() => fallbackCopy(shortName));
            }
        });
    }
}

app.registerExtension({
    name: "CopyModelName",

    async setup() {
        await loadConfig();
        console.log("[CopyModelName] Ready.");

        // Patch the canvas's getNodeMenuOptions to catch ALL node types,
        // including UUID subgraph nodes that never go through beforeRegisterNodeDef
        const canvas = app.canvas;
        const origGetNodeMenuOptions = canvas.getNodeMenuOptions.bind(canvas);

        canvas.getNodeMenuOptions = function(node) {
            const options = origGetNodeMenuOptions(node);
            buildMenuEntries(node, options);
            return options;
        };
    },

    // Also patch via beforeRegisterNodeDef as a belt-and-braces fallback
    // for any node type that does go through normal registration
    async beforeRegisterNodeDef(nodeType, nodeData) {
        const origGetExtraMenuOptions = nodeType.prototype.getExtraMenuOptions;

        nodeType.prototype.getExtraMenuOptions = function (_, options) {
            if (origGetExtraMenuOptions) {
                origGetExtraMenuOptions.apply(this, arguments);
            }
            buildMenuEntries(this, options);
        };
    }
});

function showToast(message) {
    const toast = document.createElement("div");
    toast.textContent = "✅ " + message;
    Object.assign(toast.style, {
        position:      "fixed",
        bottom:        "30px",
        left:          "50%",
        transform:     "translateX(-50%)",
        background:    "#23272e",
        color:         "#7dffb3",
        border:        "1px solid #7dffb3",
        borderRadius:  "8px",
        padding:       "10px 22px",
        fontSize:      "15px",
        fontFamily:    "monospace",
        zIndex:        "99999",
        pointerEvents: "none",
        opacity:       "1",
        transition:    "opacity 0.5s ease 1.5s"
    });
    document.body.appendChild(toast);
    requestAnimationFrame(() => {
        toast.style.opacity = "0";
        setTimeout(() => toast.remove(), 2100);
    });
}

function fallbackCopy(text) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.cssText = "position:fixed;top:-9999px;left:-9999px;opacity:0";
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    try {
        document.execCommand("copy");
        showToast(text.split(/[\\/]/).pop());
    } catch (e) {
        alert("Copy failed. Model name:\n" + text);
    }
    document.body.removeChild(ta);
}