import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import AppLayout from '@/components/layout/AppLayout';
import Login from '@/pages/Login';
import Dashboard from '@/pages/Dashboard';
import Courses from '@/pages/Courses';
import Status from '@/pages/Status';
import Grades from '@/pages/Grades';
import Scholarship from '@/pages/Scholarship';
import Dormitory from '@/pages/Dormitory';
import Attendance from '@/pages/Attendance';
import System from '@/pages/System';
import Profile from '@/pages/Profile';
import { useUserStore } from '@/stores/userStore';

function DefaultRedirect() {
  const { user, isAuthenticated } = useUserStore();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (user?.role === 'student') return <Navigate to="/courses" replace />;
  return <Navigate to="/dashboard" replace />;
}

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/courses" element={<Courses />} />
          <Route path="/status" element={<Status />} />
          <Route path="/grades" element={<Grades />} />
          <Route path="/scholarship" element={<Scholarship />} />
          <Route path="/dormitory" element={<Dormitory />} />
          <Route path="/attendance" element={<Attendance />} />
          <Route path="/system" element={<System />} />
          <Route path="/profile" element={<Profile />} />
        </Route>
        <Route path="*" element={<DefaultRedirect />} />
      </Routes>
    </Router>
  );
}
