# ComfyUI Copy Model Name

A lightweight ComfyUI extension that adds a **right-click context menu option to copy model filenames to the clipboard** — on any [hopefully!] node, including custom nodes.

![Right-click context menu showing copy options](example.png)

---

## What it does

When you right-click any node that has a widget containing a model file (e.g. a checkpoint loader, LoRA loader, VAE loader, ControlNet loader, or custom node), the extension detects which widget values look like model files and adds a copy option to the context menu for each one.

It works by checking widget values against a list of known model file extensions (`.safetensors`, `.gguf`, `.pt`, etc.) rather than relying on widget names — so it works correctly across both built-in and custom nodes, and won't show up for non-model fields like device settings.

A brief confirmation toast appears at the bottom of the screen when a value is copied.

---

## Why?

To save typing models filenames, which are often long and have fussy syntax, when you want to go searching for models in workflows you've downloaded or asking GPT/Claude for help!

## Installation

### Manual

1. Clone or download this repo into your ComfyUI `custom_nodes` folder:

```
ComfyUI/
  custom_nodes/
    comfyui-copy-model-name/
      __init__.py
      web/
        copy_model_name.js
        config.json
```

2. Restart ComfyUI
3. Hard-refresh your browser (`Ctrl+Shift+R`)

---

## Configuration

The file extensions that trigger the copy menu option are defined in:

```
web/config.json
```

```json
{
    "_comment": "List of file extensions that trigger the 'Copy model name' context menu option.",
    "model_extensions": [
        ".safetensors",
        ".gguf",
        ".pt",
        ".pth",
        ".ckpt",
        ".bin"
    ]
}
```

To add or remove extensions, edit this file and hard-refresh your browser (`Ctrl+Shift+R`) — no ComfyUI restart needed.

Extensions can be written with or without the leading dot — both `.safetensors` and `safetensors` are accepted.

---

## Compatibility / Limitations

- Tested on ComfyUI standard/portable install
- Tested with core loaders, rghtree power lora loader and subparagraph headers.
- Requires a browser that supports the [Clipboard API](https://developer.mozilla.org/en-US/docs/Web/API/Clipboard_API) (all modern browsers) — a fallback is included for older browsers and HTTP-only setups

---

## License

MIT