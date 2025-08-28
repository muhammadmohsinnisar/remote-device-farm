import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Header from './components/Header';
import DeviceGrid from './components/DeviceGrid';
import DeviceController from './components/DeviceController';
import SystemInfo from './components/SystemInfo';
import './App.css';

function App() {
  return (
    <div className="App">
      <Router>
        <Header />
        <main className="container mx-auto px-4 py-6">
          <Routes>
            <Route path="/" element={<DeviceGrid />} />
            <Route path="/device/:deviceId" element={<DeviceController />} />
            <Route path="/system" element={<SystemInfo />} />
          </Routes>
        </main>
      </Router>
    </div>
  );
}

export default App;
