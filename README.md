# LEC Playoff Prediction Simulator

A Monte Carlo simulation tool for predicting LEC (League of Legends European Championship) playoff qualification probabilities based on current standings and remaining matches.

![Python](https://img.shields.io/badge/Python-3.10+-blue?logo=python)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react)
![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688?logo=fastapi)
![Vite](https://img.shields.io/badge/Vite-7-646CFF?logo=vite)

## Features

- 🎲 **Monte Carlo Simulation** - Run up to 1M simulations with 50/50 match outcomes
- 📊 **Position Distribution** - Visualize probability of each final standing
- 🎯 **Scenario Analysis** - Filter simulations by conditions (e.g., "What if Team X misses playoffs?")
- 📈 **Key Match Identification** - Discover matches with significant impact on outcomes
- ⚡ **Real-time Updates** - Interactive UI with instant probability calculations

## Tech Stack

### Backend
- **FastAPI** - High-performance Python web framework
- **NumPy** - Vectorized simulation for fast computation
- **Pydantic** - Data validation and serialization
- **Uvicorn** - ASGI server

### Frontend
- **React 19** - UI framework
- **TypeScript** - Type-safe JavaScript
- **Vite** - Next-generation build tool
- **Tailwind CSS** - Utility-first styling
- **Recharts** - Composable charting library
- **Lucide React** - Icon library
- **Axios** - HTTP client

## Getting Started

### Prerequisites

- Python 3.10+
- Node.js 20+
- npm or yarn

### Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Run the server
python main.py
```

The API will be available at `http://localhost:8000`

### Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Run development server
npm run dev
```

The app will be available at `http://localhost:5173`

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/simulate` | Run Monte Carlo simulation |
| `POST` | `/api/scenario` | Run scenario-filtered simulation |
| `GET` | `/api/health` | Health check |

### Example Request

```json
POST /api/simulate
{
  "teams": [
    { "name": "G2", "wins": 7 },
    { "name": "Fnatic", "wins": 6 },
    { "name": "MAD Lions", "wins": 5 }
  ],
  "matches": [
    { "teamA": "G2", "teamB": "Fnatic" },
    { "teamA": "MAD Lions", "teamB": "G2" }
  ],
  "num_simulations": 200000,
  "qualification_cutoff": 8
}
```

## Project Structure

```
.
├── backend/
│   ├── main.py           # FastAPI app entry point
│   ├── routes.py         # API route definitions
│   ├── models.py         # Pydantic data models
│   ├── simulation.py     # Monte Carlo simulation logic
│   └── requirements.txt  # Python dependencies
│
└── frontend/
    ├── src/
    │   ├── App.tsx       # Main application component
    │   ├── api/          # API client functions
    │   ├── charts/       # Chart components
    │   ├── components/   # UI components
    │   ├── types/        # TypeScript type definitions
    │   └── utils/        # Utility functions
    ├── package.json      # Node dependencies
    └── vite.config.ts    # Vite configuration
```

## License

This project is for educational and entertainment purposes only.
