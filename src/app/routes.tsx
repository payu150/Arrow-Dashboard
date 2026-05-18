import { createBrowserRouter } from "react-router";
import Layout from "./components/Layout";
import ProtectedRoute from "./components/ProtectedRoute";
import Login from "./pages/Login";
import AdminDashboard from "./pages/admin/Dashboard";
import MasterData from "./pages/admin/MasterData";
import Attendance from "./pages/admin/Attendance";
import TaskAllocation from "./pages/admin/TaskAssignment";
import PerformanceReport from "./pages/admin/PerformanceReport";
import EmployeeDashboard from "./pages/employee/Dashboard";
import EODReport from "./pages/employee/EODReport";

export const router = createBrowserRouter([
  {
    path: "/login",
    Component: Login,
  },
  {
    path: "/",
    element: (
      <ProtectedRoute roles={['admin']}>
        <Layout />
      </ProtectedRoute>
    ),
    children: [
      // Admin routes only
      { index: true, Component: AdminDashboard },
      { path: "master-data", Component: MasterData },
      { path: "attendance", Component: Attendance },
      { path: "task-assignment", Component: TaskAllocation },
      { path: "performance-report", Component: PerformanceReport },
    ],
  },
  // Employee routes - separate from admin layout
  {
    path: "/employee",
    element: (
      <ProtectedRoute roles={['employee']}>
        <EmployeeDashboard />
      </ProtectedRoute>
    ),
  },
  {
    path: "/eod-report",
    element: (
      <ProtectedRoute roles={['employee']}>
        <EODReport />
      </ProtectedRoute>
    ),
  },
]);
