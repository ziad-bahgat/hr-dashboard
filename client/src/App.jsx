import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import NavBar from './components/NavBar.jsx';
import Login from './pages/Login.jsx';
import ViewerDashboard from './pages/ViewerDashboard.jsx';

import EmployeeLayout from './pages/EmployeeLayout.jsx';
import EmployeeDashboard from './pages/Employee/Dashboard.jsx';
import EmployeeShifts from './pages/Employee/Shifts.jsx';
import EmployeeTasks from './pages/Employee/Tasks.jsx';
import EmployeeRequests from './pages/Employee/Requests.jsx';
import EmployeeProfile from './pages/Employee/Profile.jsx';
import EmployeeDirectory from './pages/Employee/Directory.jsx';

import ManagerLayout from './pages/ManagerLayout.jsx';
import ManagerDashboard from './pages/Manager/Dashboard.jsx';
import ManagerEmployeeTracking from './pages/Manager/EmployeeTracking.jsx';
import ManagerEmployees from './pages/Manager/Employees.jsx';
import ManagerAssignTasks from './pages/Manager/AssignTasks.jsx';
import ManagerAssignShifts from './pages/Manager/AssignShifts.jsx';
import ManagerRequests from './pages/Manager/Requests.jsx';

function Protected({ children, roles }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" />;
  return children;
}

function RootRedirect() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" />;
  if (user.role === 'Manager') return <Navigate to="/manager/dashboard" />;
  if (user.role === 'Viewer') return <Navigate to="/viewer" />;
  return <Navigate to="/employee/dashboard" />;
}

export default function App() {
  return (
    <AuthProvider>
      <div className="min-h-screen bg-gray-100 flex flex-col">
        <NavBar />
        <main className="w-full max-w-[2200px] 2xl:max-w-[98%] mx-auto p-4 md:p-8 flex-1">
          <Routes>
            <Route path="/login" element={<Login />} />

            <Route path="/" element={<RootRedirect />} />

            <Route path="/viewer" element={<Protected roles={["Viewer", "Manager"]}><ViewerDashboard /></Protected>} />

            <Route path="/employee" element={<Protected roles={["Employee"]}><EmployeeLayout /></Protected>}>
              <Route path="dashboard" element={<EmployeeDashboard />} />
              <Route path="shifts" element={<EmployeeShifts />} />
              <Route path="tasks" element={<EmployeeTasks />} />
              <Route path="requests" element={<EmployeeRequests />} />
              <Route path="profile" element={<EmployeeProfile />} />
              <Route path="directory" element={<EmployeeDirectory />} />
            </Route>

            <Route path="/manager" element={<Protected roles={["Manager"]}><ManagerLayout /></Protected>}>
              <Route path="dashboard" element={<ManagerDashboard />} />
              <Route path="tracking" element={<ManagerEmployeeTracking />} />
              <Route path="employees" element={<ManagerEmployees />} />
              <Route path="assign-tasks" element={<ManagerAssignTasks />} />
              <Route path="assign-shift" element={<ManagerAssignShifts />} />
              <Route path="requests" element={<ManagerRequests />} />
              <Route path="directory" element={<EmployeeDirectory />} />
            </Route>
          </Routes>
        </main>
      </div>
    </AuthProvider>
  );
}