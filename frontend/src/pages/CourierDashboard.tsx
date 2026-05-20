import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';

const API_URL = 'http://localhost:8000/api/v1';

interface Order {
  id: number;
  flight_number: string;
  airport_code: string;
  delivery_address: string;
  delivery_price: number;
  status: string;
  created_at: string;
  user: { full_name: string };
}

export default function CourierDashboard() {
  const [myOrders, setMyOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const { token, user, logout } = useAuth();
  const navigate = useNavigate();


const [showNotifications, setShowNotifications] = useState(false);

  useEffect(() => {
    fetchMyOrders();
  }, []);

  const fetchMyOrders = async () => {
    try {
      const res = await axios.get(`${API_URL}/orders/?limit=100`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      // Только заказы, назначенные этому курьеру и не доставленные/отменённые
      const orders = res.data.filter((o: Order) => 
        o.status !== 'delivered' && o.status !== 'cancelled'
      );
      setMyOrders(orders);
    } finally {
      setLoading(false);
    }
  };

  const updateOrderStatus = async (orderId: number, newStatus: string) => {
    try {
      await axios.put(`${API_URL}/orders/${orderId}`, 
        { status: newStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      fetchMyOrders();
      alert(`✅ Статус изменён`);
    } catch {
      alert('❌ Ошибка');
    }
  };

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase();
  };

  const getStatusText = (status: string): string => {
    const texts: Record<string, string> = {
      'awaiting_courier': '⏳ Ждёт получения',
      'baggage_received': '🛄 Багаж получен',
      'in_transit': '🚚 В пути',
    };
    return texts[status] || status;
  };

  if (loading) return <div className="spinner"></div>;

  return (
    <div style={{ minHeight: '100vh' }}>
      <header className="header">
        <div className="logo">
          <span style={{ fontSize: '28px' }}>🛄</span>
          <span>Airport Baggage Delivery Service</span>
        </div>
        <div className="nav-menu">
          <Link to="/" className="nav-link">🏠 Главная</Link>
          <Link to="/courier" className="nav-link active">📦 Доставки</Link>
        </div>
		
		

        <div className="user-badge">
          <div className="user-avatar">{user ? getInitials(user.full_name) : '?'}</div>
          <div>
            <div style={{ fontWeight: '600', fontSize: '14px' }}>{user?.full_name}</div>
            <div style={{ fontSize: '12px', color: '#666' }}>Курьер</div>
          </div>
          <button onClick={logout} className="btn btn-outline btn-sm">🚪 Выйти</button>
        </div>
      </header>

      <main className="container">
        <div className="card" style={{ background: 'linear-gradient(135deg, #11998e, #38ef7d)', color: 'white', marginTop: '24px' }}>
          <h2 style={{ fontSize: '28px', marginBottom: '8px' }}>🛵 Мои заказы</h2>
          <p>Активных заказов: {myOrders.length}</p>
        </div>

        {myOrders.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '60px' }}>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>📭</div>
            <p>Нет активных заказов</p>
          </div>
        ) : (
          <div className="grid">
            {myOrders.map(order => (
              <div key={order.id} className="order-card">
                <div className="order-header">
                  <div className="order-flight">✈️ {order.flight_number}</div>
                  <div className="order-price">{order.delivery_price} ₽</div>
                </div>
                
                <div style={{ marginBottom: '12px' }}>
                  <span className={`status-badge status-${order.status}`}>
                    {getStatusText(order.status)}
                  </span>
                </div>
                
                <div style={{ marginBottom: '12px', fontSize: '14px', color: '#666' }}>
                  <div>🛫 {order.airport_code}</div>
                  <div>📍 {order.delivery_address}</div>
                  <div>👤 {order.user?.full_name}</div>
                </div>

                <div style={{ display: 'flex', gap: '8px', flexDirection: 'column' }}>
                  {order.status === 'awaiting_courier' && (
                    <button onClick={() => updateOrderStatus(order.id, 'baggage_received')} className="btn btn-success">
                      ✅ Подтвердить получение багажа
                    </button>
                  )}
                  {order.status === 'baggage_received' && (
                    <button onClick={() => updateOrderStatus(order.id, 'in_transit')} className="btn btn-primary">
                      🚚 Начать доставку
                    </button>
                  )}
                  {order.status === 'in_transit' && (
                    <button onClick={() => updateOrderStatus(order.id, 'delivered')} className="btn btn-success">
                      🎉 Доставлен
                    </button>
                  )}
                  <button onClick={() => navigate(`/order/${order.id}`)} className="btn btn-outline btn-sm">
                    👁️ Подробнее
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}