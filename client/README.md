# Rust Server Tracker - Frontend

React frontend for the Rust Server Wipe Tracker application.

## Features

- **Server Search & Filters**: Search servers by name, country, player count
- **Sort Options**: Sort by players, last wipe, name, or max players
- **Server Details**: Click any server to view detailed information and wipe history
- **Responsive Design**: Works on desktop and mobile devices
- **Real-time Data**: Connected to BattleMetrics API via backend

## Getting Started

### Prerequisites

- Node.js 16+ installed
- Backend server running on port 3000

### Installation

Dependencies are already installed. If you need to reinstall:

```bash
cd client
npm install
```

### Running the Frontend

1. Make sure the backend server is running on port 3000:
   ```bash
   # In the root directory
   npm start
   ```

2. In a new terminal, start the React development server:
   ```bash
   cd client
   npm start
   ```

3. The app will open in your browser at `http://localhost:3001`

The React app is configured to proxy API requests to `http://localhost:3000` automatically.

## Project Structure

```
client/
├── public/
│   └── index.html          # HTML template
├── src/
│   ├── components/         # Reusable components (if needed)
│   ├── pages/
│   │   ├── ServerList.js   # Main search/filter page
│   │   └── ServerDetail.js # Server details page
│   ├── services/
│   │   └── api.js          # API service layer
│   ├── styles/
│   │   ├── index.css       # Global styles
│   │   ├── App.css         # App component styles
│   │   ├── ServerList.css  # Server list styles
│   │   └── ServerDetail.css # Server detail styles
│   ├── App.js              # Main app component
│   └── index.js            # Entry point
└── package.json
```

## User Workflow

1. User visits the website
2. User enters filters (name, country, player count, sort options)
3. User clicks "Search Servers"
4. Matching servers appear with key info including wipe time
5. User clicks on a server to see detailed information
6. Server detail page shows stats, wipe history, and more

## Building for Production

To create a production build:

```bash
npm run build
```

The build will be created in the `build/` directory and can be served by the backend or any static hosting service.

## Available Scripts

- `npm start` - Runs the app in development mode
- `npm run build` - Builds the app for production
- `npm test` - Runs the test suite
- `npm run eject` - Ejects from Create React App (not recommended)
