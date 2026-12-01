import 'leaflet/dist/leaflet.css';
import { BrowserRouter, Routes, Route } from "react-router-dom";
import React from "react";
import "./App.css";
import HomePage from "./pages/HomePage";
import Header from "./components/Header";
import SignUpPage from "./pages/SignUpPage";
import LoginPage from "./pages/LoginPage";
import FarmerPortalPage from "./pages/FarmerPortalPage";
import MarketplacePage from "./pages/MarketplacePage";
import ReserveBatchPage from "./pages/ReserveBatchPage";
import LogHarvestPage from "./pages/LogHarvestPage";
import CheckoutPage from "./pages/CheckoutPage";
import AdminPage from './pages/AdminPage';

function App() {
  return (
    <BrowserRouter>
      <Header />

      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/signup" element={<SignUpPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/farmer-portal" element={<FarmerPortalPage />} />
        <Route path="/marketplace" element={<MarketplacePage />} />
        <Route path="/reserve/:batchId" element={<ReserveBatchPage />} />
        <Route path="/log-harvest" element={<LogHarvestPage />} />
        <Route path="/checkout/:batchId" element={<CheckoutPage />} />
        <Route path="/admin" element={<AdminPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;