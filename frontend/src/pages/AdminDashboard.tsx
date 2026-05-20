import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import { useNotifications } from '../context/NotificationContext';

const API_URL = 'http://localhost:8000/api/v1';

interface User {
  id: number;
  email: string;
  full_name: string;
  phone_number: string | null;
  role: string;
  is_active: boolean;
  created_at: string;
}

interface Order {
  id: number;
  flight_number: string;
  status: string;
  payment_status: string;
  delivery_address: string;
  delivery_price: number;
  created_at: string;
  user: { full_name: string; email: string };
  courier: { full_name: string } | null;
}

export default function AdminDashboard() {
  const [users, setUsers] = useState<User[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [couriers, setCouriers] = useState<User[]>([]);
  const [activeTab, setActiveTab] = useState<'orders' | 'users' | 'monitoring'>('orders');
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newUser, setNewUser] = useState({
    email: '', password: '', full_name: '', phone_number: '', role: 'client'
  });
const [freeCouriers, setFreeCouriers] = useState<User[]>([]);
  
  // Мониторинг
  const [logs, setLogs] = useState<any[]>([]);
  const [metrics, setMetrics] = useState({
    total_requests: 0,
    avg_response_time: 0,
    errors_today: 0,
    uptime: '99.9%'
  });
  
const fetchMonitoringData = async () => {
  try {
    const res = await axios.get(`${API_URL}/logs/?limit=50`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    setLogs(res.data.map((log: any) => ({
      time: new Date(log.created_at).toLocaleString('ru-RU'),
      level: log.level,
      message: log.message
    })));
    
    // тест метрик
    setMetrics({
      total_requests: res.data.length,
      avg_response_time: 145,
      errors_today: res.data.filter((l: any) => l.level === 'ERROR').length,
      uptime: '99.9%'
    });
  } catch (error) {
    console.error('Failed to fetch logs:', error);
  }
};

  
  const { token, user, logout } = useAuth();
  const { addNotification } = useNotifications();
  const navigate = useNavigate();


	//Загрузка данных и уведомлений при старте
	useEffect(() => {
	  fetchData();
	  
	  const saved = localStorage.getItem('admin_notifications');
	  console.log('📦 Загружены уведомления админа:', saved);  // 👈 ДОБАВЬ
	  
	  if (saved) {
		const adminNotifs = JSON.parse(saved);
		adminNotifs.forEach((n: any) => {
		  console.log('➕ Добавляю уведомление:', n.message);
		  addNotification(n.message);
		});
		localStorage.removeItem('admin_notifications');
	  }
	}, []);

	//Обновление списка курьеров
	useEffect(() => {
	  setCouriers(users.filter(u => u.role === 'courier' && u.is_active));
	}, [users]);

	//Обновление свободных курьеров
	useEffect(() => {
	  const activeOrderCourierIds = orders
		.filter(o => !['delivered', 'cancelled'].includes(o.status) && o.courier_id)
		.map(o => o.courier_id);
	  const free = couriers.filter(c => !activeOrderCourierIds.includes(c.id));
	  setFreeCouriers(free);
	}, [couriers, orders]);

	//Мониторинг
	useEffect(() => {
	  if (activeTab === 'monitoring') {
		fetchMonitoringData();
	  }
	}, [activeTab]);

  const fetchData = async () => {
    try {
      const [usersRes, ordersRes] = await Promise.all([
        axios.get(`${API_URL}/users/?limit=100`, { headers: { Authorization: `Bearer ${token}` } }),
        axios.get(`${API_URL}/orders/?limit=100`, { headers: { Authorization: `Bearer ${token}` } })
      ]);
      setUsers(usersRes.data);
      setOrders(ordersRes.data);
    } finally {
      setLoading(false);
    }
  };


  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase();
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await axios.post(`${API_URL}/auth/register`, newUser, {
        headers: { Authorization: `Bearer ${token}` }
      });
      alert('✅ Пользователь создан');
      setShowCreateModal(false);
      setNewUser({ email: '', password: '', full_name: '', phone_number: '', role: 'client' });
      fetchData();
    } catch {
      alert('❌ Ошибка создания');
    }
  };

  const handleDeactivateUser = async (userId: number) => {
    if (!confirm('Деактивировать пользователя?')) return;
    try {
      await axios.put(`${API_URL}/users/${userId}/deactivate`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchData();
    } catch {
      alert('❌ Ошибка');
    }
  };

  const handleCancelOrder = async (orderId: number) => {
    if (!confirm('Отменить заказ?')) return;
    try {
      await axios.delete(`${API_URL}/orders/${orderId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchData();
    } catch {
      alert('❌ Ошибка');
    }
  };

  const handleAssignCourier = async (orderId: number, courierId: number) => {
    try {
      await axios.put(`${API_URL}/orders/${orderId}`,
        { courier_id: courierId, status: 'awaiting_courier' },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      fetchData();
	  addNotification(`🛵 Курьер назначен на заказ #${orderId}`);
    } catch {
      alert('❌ Ошибка');
    }
  };

  const getStatusText = (status: string): string => {
    const texts: Record<string, string> = {
      'created': 'Создан', 'awaiting_courier': 'Ждёт курьера',
      'baggage_received': 'Багаж получен', 'in_transit': 'В пути',
      'delivered': 'Доставлен', 'cancelled': 'Отменён'
    };
    return texts[status] || status;
  };

  const stats = {
    totalOrders: orders.length,
    activeOrders: orders.filter(o => !['delivered', 'cancelled'].includes(o.status)).length,
    totalUsers: users.length,
    activeCouriers: couriers.length,
    totalRevenue: orders
      .filter(o => o.payment_status === 'paid')
      .reduce((sum, o) => sum + Number(o.delivery_price), 0)
  };

  const filteredOrders = orders.filter(order => {
    const matchesSearch = 
      order.id.toString().includes(searchTerm) ||
      order.flight_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.user?.full_name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || order.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const filteredUsers = users.filter(u => 
    u.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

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
          <Link to="/" className="nav-link">
            <span>🏠</span> Главная
          </Link>
          <Link to="/admin" className="nav-link active">
            <span>⚙️</span> Админ
          </Link>
        </div>

        <div className="user-badge">
          <div className="user-avatar">
            {user ? getInitials(user.full_name) : '?'}
          </div>
          <div>
            <div style={{ fontWeight: '600', fontSize: '14px' }}>{user?.full_name}</div>
            <div style={{ fontSize: '12px', color: '#666' }}>Администратор</div>
          </div>
          <button onClick={logout} className="btn btn-outline btn-sm">
            🚪 Выйти
          </button>
        </div>
      </header>

      <main className="container">
        <div className="card" style={{ 
          background: 'linear-gradient(135deg, #667eea, #764ba2)',
          color: 'white',
          marginTop: '24px'
        }}>
          <h2 style={{ fontSize: '28px', marginBottom: '8px' }}>
            ⚙️ Панель администратора
          </h2>
          <p style={{ opacity: 0.9 }}>Полное управление системой</p>
        </div>

        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-value">{stats.totalOrders}</div>
            <div className="stat-label">Всего заказов</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{stats.activeOrders}</div>
            <div className="stat-label">Активных</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{stats.totalUsers}</div>
            <div className="stat-label">Пользователей</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{stats.activeCouriers}</div>
            <div className="stat-label">Курьеров</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{stats.totalRevenue.toLocaleString('ru-RU')} ₽</div>
            <div className="stat-label">Выручка</div>
          </div>
        </div>

        <div className="tabs">
          <button className={`tab ${activeTab === 'orders' ? 'active' : ''}`} onClick={() => setActiveTab('orders')}>
            📦 Заказы
          </button>
          <button className={`tab ${activeTab === 'users' ? 'active' : ''}`} onClick={() => setActiveTab('users')}>
            👥 Пользователи
          </button>
          <button className={`tab ${activeTab === 'monitoring' ? 'active' : ''}`} onClick={() => setActiveTab('monitoring')}>
            📊 Мониторинг
          </button>
          <button className="btn btn-success btn-sm" style={{ marginLeft: 'auto' }} onClick={() => setShowCreateModal(true)}>
            ➕ Создать пользователя
          </button>
        </div>

        {(activeTab === 'orders' || activeTab === 'users') && (
          <div className="search-bar">
            <input
              type="text"
              className="search-input"
              placeholder={activeTab === 'orders' ? 'Поиск по ID, рейсу, клиенту...' : 'Поиск по имени или email...'}
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
            {activeTab === 'orders' && (
              <select className="form-control" style={{ width: '200px' }} value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
                <option value="all">Все статусы</option>
                <option value="created">Создан</option>
                <option value="awaiting_courier">Ожидает курьера</option>
                <option value="baggage_received">Багаж получен</option>
                <option value="in_transit">В пути</option>
                <option value="delivered">Доставлен</option>
                <option value="cancelled">Отменён</option>
              </select>
            )}
            <button onClick={fetchData} className="btn btn-outline">🔄 Обновить</button>
          </div>
        )}

        {activeTab === 'orders' && (
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Рейс</th>
                    <th>Клиент</th>
                    <th>Курьер</th>
                    <th>Статус</th>
                    <th>Оплата</th>
                    <th>Сумма</th>
                    <th>Действия</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredOrders.map(order => (
                    <tr key={order.id}>
                      <td>
                        <Link to={`/order/${order.id}`} style={{ color: '#667eea', textDecoration: 'none' }}>
                          #{order.id}
                        </Link>
                      </td>
                      <td>✈️ {order.flight_number}</td>
                      <td>{order.user?.full_name}</td>
                      <td>{order.courier?.full_name || '—'}</td>
                      <td>
                        <span className={`status-badge status-${order.status}`}>
                          {getStatusText(order.status)}
                        </span>
                      </td>
                      <td>
                        <span style={{ color: order.payment_status === 'paid' ? '#10b981' : '#f59e0b' }}>
                          {order.payment_status === 'paid' ? '✅' : '⏳'} {order.payment_status}
                        </span>
                      </td>
                      <td>{Number(order.delivery_price).toLocaleString('ru-RU')} ₽</td>
						<td>
						  <div style={{ display: 'flex', gap: '8px' }}>
							{order.status === 'awaiting_courier' && order.payment_status === 'paid' && (
							  <>
								{freeCouriers.length > 0 ? (
								  <select
									className="form-control"
									style={{ padding: '4px', fontSize: '12px', width: '130px' }}
									onChange={e => handleAssignCourier(order.id, parseInt(e.target.value))}
									defaultValue=""
								  >
									<option value="">Выбрать курьера</option>
									{freeCouriers.map(c => (
									  <option key={c.id} value={c.id}>{c.full_name}</option>
									))}
								  </select>
								) : (
								  <span style={{ fontSize: '12px', color: '#ef4444' }}>Нет свободных</span>
								)}
							  </>
							)}
							
							{/* просмотр доков */}
							<button
							  className="btn btn-outline btn-sm"
							  style={{ padding: '4px 8px', fontSize: '12px' }}
							  onClick={async () => {
								try {
								  const res = await axios.get(`${API_URL}/documents/${order.id}`, {
									headers: { Authorization: `Bearer ${token}` }
								  });
								  if (res.data.length > 0) {
									// Открываем все документы в новых вкладках
									for (const doc of res.data) {
									  const urlRes = await axios.get(`${API_URL}/documents/${order.id}/${doc.id}/download-url`, {
										headers: { Authorization: `Bearer ${token}` }
									  });
									  window.open(urlRes.data.download_url, '_blank');
									}
								  } else {
									alert('📭 Документы не загружены');
								  }
								} catch (error) {
								  alert('📭 Документы не загружены');
								}
							  }}
							  title="Просмотреть документы"
							>
							  📎 {order.documents?.length > 0 && `(${order.documents.length})`}
							</button>
							
							{order.status !== 'cancelled' && order.status !== 'delivered' && (
							  <button onClick={() => handleCancelOrder(order.id)} className="btn btn-danger btn-sm">
								❌
							  </button>
							)}
						  </div>
						</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'users' && (
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Имя</th>
                    <th>Email</th>
                    <th>Телефон</th>
                    <th>Роль</th>
                    <th>Статус</th>
                    <th>Действия</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map(u => (
                    <tr key={u.id}>
                      <td>#{u.id}</td>
                      <td>{u.full_name}</td>
                      <td>{u.email}</td>
                      <td>{u.phone_number || '—'}</td>
                      <td>
                        <span className={`status-badge status-${
                          u.role === 'admin' ? 'cancelled' : 
                          u.role === 'courier' ? 'in_transit' : 'delivered'
                        }`}>
                          {u.role === 'admin' ? '👑 Админ' : u.role === 'courier' ? '🛵 Курьер' : '👤 Клиент'}
                        </span>
                      </td>
                      <td>
                        <span style={{ color: u.is_active ? '#10b981' : '#ef4444' }}>
                          {u.is_active ? '✅ Активен' : '❌ Заблокирован'}
                        </span>
                      </td>
                      <td>
                        {u.is_active && u.role !== 'admin' && (
                          <button onClick={() => handleDeactivateUser(u.id)} className="btn btn-danger btn-sm">
                            🔒 Заблокировать
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'monitoring' && (
          <>
            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-value">{metrics.total_requests}</div>
                <div className="stat-label">Всего запросов</div>
              </div>
              <div className="stat-card">
                <div className="stat-value">{metrics.avg_response_time} ms</div>
                <div className="stat-label">Среднее время ответа</div>
              </div>
              <div className="stat-card">
                <div className="stat-value" style={{ color: metrics.errors_today > 0 ? '#ef4444' : '#10b981' }}>
                  {metrics.errors_today}
                </div>
                <div className="stat-label">Ошибок сегодня</div>
              </div>
              <div className="stat-card">
                <div className="stat-value" style={{ color: '#10b981' }}>{metrics.uptime}</div>
                <div className="stat-label">Uptime</div>
              </div>
            </div>
            
            <div className="card" style={{ padding: 0, overflow: 'hidden', marginTop: '24px' }}>
              <h3 style={{ padding: '20px 20px 0 20px', fontSize: '18px', fontWeight: '600' }}>
                📋 Логи системы
              </h3>
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Время</th>
                      <th>Уровень</th>
                      <th>Сообщение</th>
                    </tr>
                  </thead>
                  <tbody>
                    {logs.map((log, i) => (
                      <tr key={i}>
                        <td>{log.time}</td>
                        <td>
                          <span className={`status-badge status-${
                            log.level === 'ERROR' ? 'cancelled' : 
                            log.level === 'WARN' ? 'awaiting_courier' : 'delivered'
                          }`}>
                            {log.level}
                          </span>
                        </td>
                        <td>{log.message}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            
            <div style={{ marginTop: '24px', textAlign: 'center' }}>
              <button onClick={fetchMonitoringData} className="btn btn-outline">
                🔄 Обновить данные
              </button>
            </div>
          </>
        )}
      </main>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">➕ Создать пользователя</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreateUser}>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input type="email" className="form-control" value={newUser.email} onChange={e => setNewUser({...newUser, email: e.target.value})} required />
              </div>
              <div className="form-group">
                <label className="form-label">Пароль</label>
                <input type="password" className="form-control" value={newUser.password} onChange={e => setNewUser({...newUser, password: e.target.value})} required />
              </div>
              <div className="form-group">
                <label className="form-label">Полное имя</label>
                <input type="text" className="form-control" value={newUser.full_name} onChange={e => setNewUser({...newUser, full_name: e.target.value})} required />
              </div>
              <div className="form-group">
                <label className="form-label">Телефон</label>
                <input type="tel" className="form-control" value={newUser.phone_number} onChange={e => setNewUser({...newUser, phone_number: e.target.value})} />
              </div>
              <div className="form-group">
                <label className="form-label">Роль</label>
                <select className="form-control" value={newUser.role} onChange={e => setNewUser({...newUser, role: e.target.value})}>
                  <option value="client">👤 Клиент</option>
                  <option value="courier">🛵 Курьер</option>
                  <option value="admin">👑 Администратор</option>
                </select>
              </div>
              <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
                <button type="button" className="btn btn-outline" style={{ flex: 1 }} onClick={() => setShowCreateModal(false)}>Отмена</button>
                <button type="submit" className="btn btn-success" style={{ flex: 1 }}>✅ Создать</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}