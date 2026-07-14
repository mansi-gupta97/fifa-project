# FIFA AI Operations Co-Pilot - World Cup 2026 Command Center

An AI-powered live command center designed for FIFA World Cup 2026 tournament organizers to monitor stadium metrics, track safety/medical incidents, allocate volunteers, predict crowd density risks, and execute response recommendations using Generative AI.

---

## Technical Architecture

- **Frontend:** React + TypeScript + Tailwind CSS (Vite build engine)
- **Backend:** Node.js + Express + TypeScript + Socket.io
- **Generative AI:** Google Gemini API SDK (`@google/generative-ai`)
- **Interactive Mapping:** Leaflet.js
- **Data Visualizations:** Chart.js
- **Database:** Mongoose (MongoDB) with built-in zero-config In-Memory JSON file fallback.

---

## Features Implemented

1. **Live Stadium Dashboard:** Displays occupancy, game clocks, active alerts, temp/weather, and parking stats in a premium FIFA dark glassmorphism layout.
2. **GenAI Operations Assistant:** Integrates Gemini to answer natural language questions about security, reallocating volunteers, and event logistics. Includes quick-query preset chips.
3. **AI Incident Summarizer:** Analyzes live reports into actionable, two-sentence emergency bulletins.
4. **Predictive Risk Engine:** Analyzes live metrics to compute risk parameters (Crowd, Transport, Parking, Food Court) as Low, Medium, High, or Critical.
5. **AI Resource Optimizer:** Dynamically recommends reallocations based on congestion metrics (e.g., reassigning staff from underutilized Gates to bottleneck gates).
6. **PDF Report Generator:** Compiles formal, print-ready reports (Match Summaries, Crowd Logs, Waste audit) and exports them directly to A4 PDF using `jspdf`.
7. **Simulated Event Timeline:** Maintains a running chronological narrative of events.
8. **Real-Time Telemetry Feed:** Socket.io pushes regular updates from a background stadium simulator.

---

## How to Run the Application

### 1. Prerequisite Installations
Ensure you have Node.js and NPM installed.
*(Note: A portable Node.js v20.11.1 environment is configured inside `C:\Users\HP\.gemini\antigravity\scratch\node-portable` and added to PATH automatically by our run scripts).*

### 2. Configure Environment Variables
Create or edit the `.env` file in the `backend/` directory:
```env
PORT=5000
MONGODB_URI=
GEMINI_API_KEY=your_gemini_api_key_here
```
> [!NOTE]
> - **MongoDB Fallback:** If `MONGODB_URI` is left blank, the server automatically boots in a localized zero-config In-Memory mode.
> - **Gemini Fallback:** If `GEMINI_API_KEY` is not provided, the Co-Pilot will boot with an Intelligent Mock AI engine that matches Gemini's writing format based on live stadium logs, allowing offline testing.

### 3. Run the Monorepo
From the `C:\Users\HP\.gemini\antigravity\scratch\fifa-co-pilot` directory, execute:

1. **Install Dependencies:**
   ```powershell
   npm run install:all
   ```
2. **Launch Both Client & Server:**
   ```powershell
   npm run start
   ```

- **Backend Server:** Runs on `http://localhost:5000`
- **Frontend Dashboard:** Runs on `http://localhost:5173`
