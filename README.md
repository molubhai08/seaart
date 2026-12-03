# SeaArt Legacy Studio & Private Forge Server

A mobile-friendly **SeaArt-inspired UI** (Home & Discovery Gallery + **Legacy Mode** Text-to-Image Studio & Discord-style `Private Channel` feed) connected to a **private local Stable Diffusion WebUI Forge server** optimized for **4 GB VRAM** laptops.

> **Disclaimer:** This is a personal/educational open-source project inspired by SeaArt's legacy interface. It is not affiliated with or endorsed by SeaArt.AI.

---

## Features

- **Responsive SeaArt UI (`/` & `/create`):**
  - **Home (`/`):** Sticky navbar, scoped search bar, trending models carousel, AI tools showcase, and a responsive community masonry gallery.
  - **Legacy Mode Studio (`/create`):** `Text to Image` parameter drawer (`Default`, `SDXL`, `Video Generation`, `Studio` tabs, General/Basic/Advanced settings) paired with a chronological `Private Channel` generation feed.
- **Live Laptop Forge Integration:**
  - Automatically loads available **Checkpoints** and **LoRAs** from your machine.
  - **Visual LoRA Picker Pop-Up:** Recursively scans your `lora/` folder for `.safetensors`/`.pt` weights and preview images (`.webp`/`.png`/`.jpg`), with search and individual weight sliders (`0.10–1.50`) for stacking 2–3+ LoRAs.
  - **Sequential FIFO Queue:** Queue multiple prompts back-to-back; requests execute strictly one at a time to prevent VRAM overload.
  - **4-Second Live Polling:** Automatically syncs finished images from disk so mobile browsers never get stuck on long generations if the screen dims.
  - **Full Parameter Reuse:** Clicking **Reuse** on any generated image restores its prompt, LoRAs + weights, model, size, sampler, steps, CFG scale, and seed.

---

## Architecture

```text
Phone / Desktop Browser (Next.js UI or GitHub Pages)
   ├──► :7860  Stable Diffusion WebUI Forge API (/sdapi/v1/options, /txt2img)
   └──► :7861  Python Sidecar (server/outputs-server.py -> /outputs, /loras)
```

---

## Quick Start

### 1. Prerequisites
- **Node.js 20+** and **npm**
- **NVIDIA GPU** (tested on RTX 3050 Laptop 4 GB VRAM with SDXL)
- **Stable Diffusion WebUI Forge** (e.g. `webui_forge_cu121_torch231.7z` extracted to `forge/`)
- Your own Checkpoint(s) (`.safetensors`), VAE, and LoRAs

### 2. Clone & Run the Frontend Locally
```bash
git clone https://github.com/molubhai08/seaart.git
cd seaart
npm install
npm run dev -- -H 0.0.0.0 -p 3000
```
Open `http://localhost:3000` (or `http://<YOUR_LOCAL_IP>:3000` from your phone on the same Wi-Fi).

### 3. Set Up the Local Forge + Sidecar Server
1. Organize your folders (for example in `D:\seaart\`):
   ```text
   D:\seaart\
   ├── forge\          # Extracted Stable Diffusion WebUI Forge
   ├── checkpoints\    # SDXL / SD1.5 .safetensors checkpoints
   ├── vae\            # VAE files (e.g. sdxl.vae.safetensors)
   ├── lora\           # Subfolders or .safetensors LoRAs + preview images
   ├── outputs\        # Saved generations (created automatically)
   ├── .env            # Copy from server/.env.example
   ├── outputs-server.py
   └── start-server.ps1
   ```
2. Copy `server/.env.example` to `.env` and set your laptop's local Wi-Fi IP (`FORGE_HOST`).
3. Configure `forge/webui/webui-user.bat`:
   ```bat
   @echo off
   set PYTHON=
   set GIT=
   set VENV_DIR=
   if not defined FORGE_PORT set FORGE_PORT=7860
   if not defined CKPT_DIR set CKPT_DIR=D:\seaart\checkpoints
   if not defined VAE_DIR set VAE_DIR=D:\seaart\vae
   if not defined LORA_DIR set LORA_DIR=D:\seaart\lora

   set COMMANDLINE_ARGS=--listen --port %FORGE_PORT% --api --cors-allow-origins=* --enable-insecure-extension-access --cuda-malloc --ckpt-dir "%CKPT_DIR%" --vae-dir "%VAE_DIR%" --lora-dir "%LORA_DIR%"

   call webui.bat
   ```
4. Allow ports `7860` and `7861` (and `3000` if running Next.js locally) in Windows Firewall (run in **Administrator** PowerShell):
   ```powershell
   netsh advfirewall firewall add rule name="SeaArt Forge 7860" dir=in action=allow protocol=TCP localport=7860 profile=private
   netsh advfirewall firewall add rule name="SeaArt Outputs 7861" dir=in action=allow protocol=TCP localport=7861 profile=private
   ```
5. Start both Forge (`:7860`) and the Outputs/LoRA sidecar (`:7861`) anytime from your terminal:
   ```powershell
   .\start-server.ps1
   ```

---

## Using From Your Phone

### Option A: Same Wi-Fi (Local HTTP — Easiest)
Open `http://<YOUR_LAPTOP_IP>:3000/create` in your phone's browser. Because both the UI and Forge run over `http://`, there are no Mixed Content blocks.

### Option B: Via GitHub Pages (`https://...github.io/seaart/create`)
Because GitHub Pages uses `https://`, browsers block calls to `http://<LOCAL_IP>` by default. Choose either:
- **Tailscale Serve (Recommended, works anywhere):**
  ```powershell
  tailscale serve --bg --https=7860 http://127.0.0.1:7860
  tailscale serve --bg --https=7861 http://127.0.0.1:7861
  ```
  Then enter `https://<your-laptop>.<tailnet>.ts.net:7860` in the **Laptop Server** bar on `/create`.
- **Android Chrome / Brave Flag (Same Wi-Fi only):**
  Open `chrome://flags/#unsafely-treat-insecure-origin-as-secure` (or `brave://flags/...`), set it to **Enabled**, add `http://<YOUR_LAPTOP_IP>:7860,http://<YOUR_LAPTOP_IP>:7861`, and relaunch.

---

## Tech Stack
- **Frontend:** Next.js 16 (App Router, static export), React, TypeScript, Tailwind CSS, Lucide Icons
- **Backend / Inference:** Stable Diffusion WebUI Forge (`cu121`, `torch 2.3.1`) + Python `ThreadingHTTPServer` + Pillow
