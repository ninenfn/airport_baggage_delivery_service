import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import { useNotifications } from '../context/NotificationContext';

const API_URL = 'http://localhost:8000/api/v1';

interface Order {
  id: number;
  flight_number: string;
  status: string;
  delivery_address: string;
  delivery_price: number;
  created_at: string;
}

export default function Dashboard() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const { token, user, logout } = useAuth();
  const navigate = useNavigate();


const { notifications, unreadCount, markAsRead, clearAll, addNotification } = useNotifications();
const [showNotifications, setShowNotifications] = useState(false);

useEffect(() => {
  fetchOrders();
}, []);

useEffect(() => {
  if (user?.role === 'client' && user?.id) {
    const saved = localStorage.getItem(`client_${user.id}_notifications`);
    if (saved) {
      const clientNotifs = JSON.parse(saved);
      clientNotifs.forEach((n: any) => addNotification(n.message));
      localStorage.removeItem(`client_${user.id}_notifications`);
    }
  }
}, [user]);
  const fetchOrders = async () => {
    try {
      const res = await axios.get(`${API_URL}/orders/`, { 
        headers: { Authorization: `Bearer ${token}` } 
      });
      setOrders(res.data);
    } finally {
      setLoading(false);
    }
  };

  const statusText: Record<string, string> = {
    'created': '📝 Создан', 
    'awaiting_courier': '⏳ Ждёт курьера', 
    'baggage_received': '🛄 Багаж получен',
    'in_transit': '🚚 В пути', 
    'delivered': '✅ Доставлен', 
    'cancelled': '❌ Отменён'
  };

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase();
  };

  if (loading) {
    return <div className="spinner"></div>;
  }

return (
  <div style={{ minHeight: '100vh' }}>
    <header className="header">
      <div className="logo">
        <span style={{ fontSize: '28px' }}>🛄</span>
        <span>Airport Baggage Delivery Service</span>
      </div>
      
      <div className="nav-menu">
        <Link to="/" className="nav-link active">
          <span>🏠</span> Главная
        </Link>
        {user?.role === 'client' && (
          <Link to="/new-order" className="nav-link">
            <span>➕</span> Новый заказ
          </Link>
        )}
        {user?.role === 'courier' && (
          <Link to="/courier" className="nav-link">
            <span>📦</span> Доставки
          </Link>
        )}
        {user?.role === 'admin' && (
          <Link to="/admin" className="nav-link">
            <span>⚙️</span> Админ
          </Link>
        )}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        <div style={{ position: 'relative', cursor: 'pointer' }} onClick={() => setShowNotifications(!showNotifications)}>
          <span style={{ fontSize: '20px' }}>🔔</span>
          {unreadCount > 0 && (
            <span style={{ position: 'absolute', top: '-5px', right: '-5px', background: '#ef4444', color: 'white', fontSize: '10px', padding: '2px 6px', borderRadius: '10px' }}>
              {unreadCount}
            </span>
          )}
        </div>

        {showNotifications && (
          <div style={{ position: 'absolute', top: '70px', right: '20px', background: 'white', borderRadius: '12px', boxShadow: '0 10px 40px rgba(0,0,0,0.15)', width: '320px', maxHeight: '400px', overflow: 'auto', zIndex: 1000 }}>
            <div style={{ padding: '16px', borderBottom: '1px solid #e0e0e0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontWeight: 'bold' }}>🔔 Уведомления</span>
              {notifications.length > 0 && (
                <button onClick={clearAll} style={{ background: 'none', border: 'none', color: '#666', cursor: 'pointer', fontSize: '12px' }}>
                  Очистить
                </button>
              )}
            </div>
            {notifications.length === 0 ? (
              <div style={{ padding: '20px', textAlign: 'center', color: '#666' }}>Нет уведомлений</div>
            ) : (
              notifications.map(n => (
                <div 
                  key={n.id} 
                  style={{ 
                    padding: '12px 16px', 
                    borderBottom: '1px solid #f0f0f0', 
                    background: n.read ? 'white' : '#f0f7ff',
                    cursor: 'pointer'
                  }}
                  onClick={() => markAsRead(n.id)}
                >
                  <div style={{ fontSize: '14px' }}>{n.message}</div>
                  <div style={{ fontSize: '11px', color: '#999', marginTop: '4px' }}>{n.time}</div>
                </div>
              ))
            )}
          </div>
        )}

        <div className="user-badge">
          <div className="user-avatar">
            {user ? getInitials(user.full_name) : '?'}
          </div>
          <div>
            <div style={{ fontWeight: '600', fontSize: '14px' }}>{user?.full_name}</div>
            <div style={{ fontSize: '12px', color: '#666' }}>
              {user?.role === 'client' && 'Клиент'}
              {user?.role === 'courier' && 'Курьер'}
              {user?.role === 'admin' && 'Админ'}
            </div>
          </div>
          <button onClick={logout} className="btn btn-outline btn-sm">
            🚪 Выйти
          </button>
        </div>
      </div>
    </header>



      <main className="container">
        <div className="card" style={{ 
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          color: 'white',
          marginTop: '24px'
        }}>
          <h2 style={{ fontSize: '28px', marginBottom: '8px' }}>
            👋 Добро пожаловать, {user?.full_name}!
          </h2>
          <p style={{ opacity: 0.9 }}>
            {user?.role === 'client' && 'Отслеживайте статус доставки вашего багажа в реальном времени'}
            {user?.role === 'courier' && 'У вас есть активные заказы на доставку'}
            {user?.role === 'admin' && 'Управляйте системой через панель администратора'}
          </p>
        </div>

        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-value">{orders.length}</div>
            <div className="stat-label">Всего заказов</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">
              {orders.filter(o => !['delivered', 'cancelled'].includes(o.status)).length}
            </div>
            <div className="stat-label">Активных</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">
              {orders.filter(o => o.status === 'delivered').length}
            </div>
            <div className="stat-label">Доставлено</div>
          </div>
        </div>

        <h3 style={{ fontSize: '20px', marginBottom: '20px', marginTop: '30px' }}>
          📋 Мои заказы
        </h3>
        
        {orders.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '60px' }}>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>📭</div>
            <h3 style={{ marginBottom: '8px' }}>Нет заказов</h3>
            <p style={{ color: '#666', marginBottom: '24px' }}>
              У вас пока нет активных заказов. Создайте первый заказ!
            </p>
            {user?.role === 'client' && (
              <button onClick={() => navigate('/new-order')} className="btn btn-primary">
                ➕ Создать заказ
              </button>
            )}
          </div>
        ) : (
          <div className="grid">
            {orders.map(order => (
              <div key={order.id} onClick={() => navigate(`/order/${order.id}`)} className="order-card">
                <div className="order-header">
                  <div className="order-flight">
                    ✈️ {order.flight_number}
                  </div>
                  <div className="order-price">
                    {Number(order.delivery_price).toLocaleString('ru-RU')} ₽
                  </div>
                </div>
                
                <div style={{ marginBottom: '16px' }}>
                  <span className={`status-badge status-${order.status}`}>
                    {statusText[order.status] || order.status}
                  </span>
                </div>
                
                <div style={{ color: '#666', fontSize: '14px', marginBottom: '12px' }}>
                  📍 {order.delivery_address}
                </div>
                
                <div style={{ fontSize: '12px', color: '#999', borderTop: '1px solid #eee', paddingTop: '12px' }}>
                  📅 {new Date(order.created_at).toLocaleDateString('ru-RU')}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}