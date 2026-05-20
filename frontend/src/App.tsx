import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import NewOrder from './pages/NewOrder';
import OrderDetail from './pages/OrderDetail';
import CourierDashboard from './pages/CourierDashboard';
import AdminDashboard from './pages/AdminDashboard';
import { NotificationProvider } from './context/NotificationContext';

function PrivateRoute({ children, roles }: { children: JSX.Element, roles?: string[] }) {
  const { token, user } = useAuth();
  
  if (!token) return <Navigate to="/login" />;
  if (roles && user && !roles.includes(user.role)) return <Navigate to="/" />;
  
  return children;
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
	  <NotificationProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
          <Route path="/new-order" element={<PrivateRoute roles={['client']}><NewOrder /></PrivateRoute>} />
          <Route path="/order/:id" element={<PrivateRoute><OrderDetail /></PrivateRoute>} />
          <Route path="/courier" element={<PrivateRoute roles={['courier', 'admin']}><CourierDashboard /></PrivateRoute>} />
          <Route path="/admin" element={<PrivateRoute roles={['admin']}><AdminDashboard /></PrivateRoute>} />
        </Routes>
	  </NotificationProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;