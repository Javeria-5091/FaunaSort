<div align="center">

# 🐾 FaunaSort

**Upload. Classify. Sorted.**

An animal image sorter powered by a fine-tuned MobileNetV3, n8n, MCP and React.

</div>

## 📸 Screenshots

### Dashboard
![Dashboard](screenshots/dashboard.png)

### Recent Results
![Recent results](screenshots/recent-results.png)

### Classify
![Classify](screenshots/classify.png)

### Take a Photo
![Take a photo](screenshots/camera.png)

## ✨ Features

- Classify by single upload, batch (up to 10), image link or camera
- Four categories: **Pets**, **Birds**, **Ocean Animals**, **Other**
- Dashboard, gallery and searchable history with CSV export
- Chat assistant that classifies image links through an MCP tool
- Light and dark mode

## 🧠 Model

MobileNetV3-Small, fine-tuned on images from Caltech101 and Oxford-IIIT Pet.
Best validation accuracy: **90.6%**. Predictions below 70% confidence go to **Other**.

## 🏗️ Architecture

```mermaid
flowchart LR
    A[React app] -->|upload / link| B[n8n webhooks]
    A -->|chat| C[n8n AI Agent + Gemini]
    C --> D[MCP server]
    B --> E[FastAPI on Colab]
    D --> E
    E --> F[MobileNetV3]
```

## 🛠️ Tech Stack

PyTorch · FastAPI · Cloudflare Tunnel · n8n · MCP · Gemini · React · TypeScript · Tailwind CSS · Vite

## 🚀 Setup

### 1. Model and API (Google Colab)
Open the `.ipynb` notebook, select a **T4 GPU** and run the cells for training, the API and the tunnel. Copy the tunnel URL.

### 2. n8n
Import the three JSON workflows. Add your Gemini credential to the client workflow, replace the tunnel URL in the image and MCP server workflows, then publish all three.

### 3. Frontend
```bash
git clone https://github.com/Javeria-5091/FaunaSort.git
cd FaunaSort
npm install
npm run dev
```
Open `http://localhost:3000`. Set your own webhook URLs on the **Settings** page or in `src/constants.ts`.

## ⚠️ Limitations

- The free tunnel URL changes whenever it restarts.
- Images sorted on Colab are deleted when the session ends.
- History is stored only in your browser.
