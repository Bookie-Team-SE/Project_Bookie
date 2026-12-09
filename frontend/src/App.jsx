
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Register from "./pages/register";
import Login from "./pages/login";
import PasswordReset from "./pages/PasswordReset";
import Dashboard from "./dashboard/dashboard";
import Discover from "./discover/discover";
import BookDetail from "./bookdetail/bookdetail";
import Checkout from "./checkout/checkout";
import AdminBooks from "./pages/admin-books";

function isAuthenticated() {
  return Boolean(
    localStorage.getItem("bookieToken") ||
    sessionStorage.getItem("bookieToken")
  );
}

function isAdmin() {
  const savedUser =
    localStorage.getItem("bookieUser") ||
    sessionStorage.getItem("bookieUser");
  if (!savedUser) return false;

  try {
    return JSON.parse(savedUser)?.isAdmin === true;
  } catch (error) {
    console.error("Could not read the saved user profile:", error);
    return false;
  }
}

function HomeRoute() {
  return <Navigate to={isAuthenticated() ? "/dashboard" : "/login"} replace />;
}

function LoginRoute() {
  return isAuthenticated() ? <Navigate to="/dashboard" replace /> : <Login />;
}

function AuthenticatedRoute({ children }) {
  return isAuthenticated() ? children : <Navigate to="/login" replace />;
}

function AdminRoute() {
  if (!isAuthenticated()) {
    return <Navigate to="/login" replace />;
  }

  return isAdmin() ? <AdminBooks /> : <Navigate to="/discover" replace />;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomeRoute />} />
        <Route path="/login" element={<LoginRoute />} />
        <Route path="/register" element={<Register />} />
        <Route
          path="/forgot-password"
          element={<PasswordReset mode="request" />}
        />
        <Route
          path="/reset-password"
          element={<PasswordReset mode="reset" />}
        />
        <Route
          path="/dashboard"
          element={
            <AuthenticatedRoute>
              <Dashboard />
            </AuthenticatedRoute>
          }
        />
        <Route
          path="/discover"
          element={
            <AuthenticatedRoute>
              <Discover />
            </AuthenticatedRoute>
          }
        />
        <Route
          path="/book/:id"
          element={
            <AuthenticatedRoute>
              <BookDetail />
            </AuthenticatedRoute>
          }
        />
        <Route
          path="/checkout"
          element={
            <AuthenticatedRoute>
              <Checkout />
            </AuthenticatedRoute>
          }
        />
        <Route path="/admin/books" element={<AdminRoute />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
