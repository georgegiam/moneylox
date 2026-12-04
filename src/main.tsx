import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";

// Styles
import "./index.css";

// AWS Configuration
import "./aws/config";

// Context
import { AuthProvider } from "./contexts/AuthContext";

// components
import Home from "./pages/Home";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/" element={<Home />} />
        </Routes>
      </Router>
    </AuthProvider>
  </StrictMode>
);
