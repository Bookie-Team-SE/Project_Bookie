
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

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={
            <Navigate
              to={isAuthenticated() ? "/dashboard" : "/login"}
              replace
            />
          }
        />
        <Route
          path="/login"
          element={
            isAuthenticated() ? <Navigate to="/dashboard" replace /> : <Login />
          }
        />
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
            isAuthenticated() ? <Dashboard /> : <Navigate to="/login" replace />
          }
        />
        <Route
          path="/discover"
          element={
            isAuthenticated() ? <Discover /> : <Navigate to="/login" replace />
          }
        />
        <Route
          path="/book/:id"
          element={
            isAuthenticated() ? <BookDetail /> : <Navigate to="/login" replace />
          }
        />
        <Route
          path="/checkout"
          element={
            isAuthenticated() ? <Checkout /> : <Navigate to="/login" replace />
          }
        />
        <Route
          path="/admin/books"
          element={
            isAuthenticated() && isAdmin()
              ? <AdminBooks />
              : <Navigate to="/discover" replace />
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
