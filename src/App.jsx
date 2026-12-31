import { Route, Routes, Navigate, useNavigate } from "react-router-dom";
import CustomerPage from "./pages/CustomerPage";
import KitchenPage from "./pages/KitchenPage";
import LoginPage from "./pages/LoginPage";
import ProtectedRoute from "./components/ProtectedRoute";
import "./App.css";
import AdminPage from "./pages/AdminPage";
import SupplierPage from "./pages/SupplierPage";
import { Wordmark } from "./components/Logo";
import { navigateWithTransition } from "./utils/motion";

/** The signed-in username, read from the token for display only. */
function currentUser() {
  try {
    return JSON.parse(atob(localStorage.getItem("token").split(".")[1])).sub || "";
  } catch {
    return "";
  }
}

function AppLayout({ children }) {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    navigateWithTransition(navigate, "/login");
  };

  return (
    <div className="shell">
      <header className="topbar">
        <Wordmark size={34} />
        <div className="who">
          <span>{currentUser()}</span>
          <button onClick={handleLogout} className="btn quiet">Sign out</button>
        </div>
      </header>
      <main>{children}</main>
    </div>
  );
}

function App() {
  const token = localStorage.getItem("token");

  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route
        path="/"
        element={
          <ProtectedRoute allowedRole="USER">
            <AppLayout>
              <CustomerPage />
            </AppLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/kitchen"
        element={
          <ProtectedRoute allowedRole="KITCHEN">
            <AppLayout>
              <KitchenPage />
            </AppLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/supplier"
        element={
          <ProtectedRoute allowedRole="SUPPLIER">
            <AppLayout>
              <SupplierPage />
            </AppLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRole="ADMIN">
            <AppLayout>
              <AdminPage />
            </AppLayout>
          </ProtectedRoute>
        }
      />

      {/* Redirect unknown routes */}
      <Route
        path="*"
        element={token ? <Navigate to="/" /> : <Navigate to="/login" />}
      />
    </Routes>
  );
}

export default App;
