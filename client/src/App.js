import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import ServerList from './pages/ServerList';
import ServerDetail from './pages/ServerDetail';
import './styles/App.css';

function App() {
  return (
    <Router>
      <div className="App">
        <header className="App-header">
          <h1>🦀 Rust Server Tracker</h1>
          <p>Track server wipes and find your perfect server</p>
        </header>

        <main className="App-main">
          <Routes>
            <Route path="/" element={<ServerList />} />
            <Route path="/server/:id" element={<ServerDetail />} />
          </Routes>
        </main>

        <footer className="App-footer">
          <p>Data provided by BattleMetrics API</p>
        </footer>
      </div>
    </Router>
  );
}

export default App;
