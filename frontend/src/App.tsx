import React from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { LoginPage } from "./pages/LoginPage";
import { StudentDashboard } from "./pages/student/StudentDashboard";
import { BookComputePage } from "./pages/student/BookComputePage";
import { BookEquipmentPage } from "./pages/student/BookEquipmentPage";
import { LockerKioskPage } from "./pages/locker/LockerKioskPage";
import { AdminConsolePage } from "./pages/admin/AdminConsolePage";

const RequireAuth: React.FC<{ role?: "STUDENT" | "TECHNICIAN"; children: React.ReactNode }> = ({ role, children }) => {
  const { user, loading } = useAuth();
  if (loading) return <div style={{ padding: 40, textAlign: "center" }}>Loading SmartDevLab...</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) return <Navigate to={user.role === "TECHNICIAN" ? "/admin" : "/student"} replace />;
  return <>{children}</>;
};

const HomeRedirect: React.FC = () => {
  const { user, loading } = useAuth();
  if (loading) return <div style={{ padding: 40, textAlign: "center" }}>Loading SmartDevLab...</div>;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={user.role === "TECHNICIAN" ? "/admin" : "/student"} replace />;
};

export const App: React.FC = () => (
  <AuthProvider>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomeRedirect />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/locker" element={<LockerKioskPage />} />
        <Route path="/student" element={<RequireAuth role="STUDENT"><StudentDashboard /></RequireAuth>} />
        <Route path="/book-compute" element={<RequireAuth role="STUDENT"><BookComputePage /></RequireAuth>} />
        <Route path="/book-equipment" element={<RequireAuth role="STUDENT"><BookEquipmentPage /></RequireAuth>} />
        <Route path="/admin" element={<RequireAuth role="TECHNICIAN"><AdminConsolePage /></RequireAuth>} />
      </Routes>
    </BrowserRouter>
  </AuthProvider>
);

export default App;
