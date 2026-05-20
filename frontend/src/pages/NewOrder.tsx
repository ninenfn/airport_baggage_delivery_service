import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import { useNotifications } from '../context/NotificationContext';
const API_URL = 'http://localhost:8000/api/v1';

const AIRPORTS = [
  { code: 'SVO', name: 'Шереметьево' },
  { code: 'DME', name: 'Домодедово' },
  { code: 'VKO', name: 'Внуково' },
];

export default function NewOrder() {
  const [formData, setFormData] = useState({
    flight_number: '',
    baggage_description: '',
    airport_code: 'SVO',
    delivery_address: '',
    delivery_price: ''
  });
  const [loading, setLoading] = useState(false);
  const [existingFlights, setExistingFlights] = useState<string[]>([]);
  const { token, user, logout } = useAuth();
  const navigate = useNavigate();
  const { addNotification } = useNotifications();

  useEffect(() => {
    fetchExistingFlights();
  }, []);

  const fetchExistingFlights = async () => {
    try {
      const res = await axios.get(`${API_URL}/orders/?limit=100`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      // Получаем уникальные номера рейсов
      const flights = [...new Set(res.data.map((o: any) => o.flight_number))] as string[];
      setExistingFlights(flights.slice(0, 10)); 
    } catch (error) {
      console.error('Не удалось загрузить рейсы:', error);
    }
  };

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase();
  };

const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault();
  setLoading(true);
  
  try {
    const res = await axios.post(`${API_URL}/orders/`, {
      ...formData,
      delivery_price: parseFloat(formData.delivery_price) || 0
    }, {
      headers: { Authorization: `Bearer ${token}` }
    });
    
    // Уведомление клиенту
    addNotification(`📝 Создан новый заказ #${res.data.id}`);
    
    // Уведомление админу (сохраняем в localStorage для админа)
	const adminNotification = {
	  id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
	  message: `📋 Новый заказ #${res.data.id} требует назначения курьера`,
	  time: new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }),
	  read: false,
	};
	const savedForAdmin = localStorage.getItem('admin_notifications');
	const adminNotifs = savedForAdmin ? JSON.parse(savedForAdmin) : [];
	adminNotifs.push(adminNotification);
	localStorage.setItem('admin_notifications', JSON.stringify(adminNotifs));

	console.log('✅ Уведомление для админа сохранено:', adminNotification); 
		
		navigate('/');
	  } catch (error: any) {
		alert(`Ошибка: ${error.response?.data?.detail || 'не удалось создать заказ'}`);
	  } finally {
		setLoading(false);
	  }
	};

	  const calculateEstimatedPrice = () => {
		const base = 1000;
		if (formData.airport_code === 'SVO') return base + 500;
		if (formData.airport_code === 'DME') return base + 300;
		return base;
	  };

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
        </div>

        <div className="user-badge">
          <div className="user-avatar">
            {user ? getInitials(user.full_name) : '?'}
          </div>
          <div>
            <div style={{ fontWeight: '600', fontSize: '14px' }}>{user?.full_name}</div>
            <div style={{ fontSize: '12px', color: '#666' }}>Клиент</div>
          </div>
          <button onClick={logout} className="btn btn-outline btn-sm">
            🚪 Выйти
          </button>
        </div>
      </header>

      <main className="container" style={{ maxWidth: '600px' }}>
        <div className="card" style={{ marginTop: '24px' }}>
          <h2 style={{ fontSize: '24px', fontWeight: '700', marginBottom: '24px' }}>
            ✈️ Новый заказ
          </h2>
          
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Номер рейса</label>
              <input
                type="text"
                className="form-control"
                placeholder="Например: SU1234"
                value={formData.flight_number}
                onChange={e => setFormData({...formData, flight_number: e.target.value.toUpperCase()})}
                required
              />
              {existingFlights.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '8px' }}>
                  <span style={{ fontSize: '13px', color: '#666', marginRight: '8px' }}>Ваши рейсы:</span>
                  {existingFlights.map(flight => (
                    <button
                      key={flight}
                      type="button"
                      onClick={() => setFormData({...formData, flight_number: flight})}
                      style={{
                        padding: '4px 10px',
                        background: formData.flight_number === flight ? '#667eea' : '#f0f0f0',
                        color: formData.flight_number === flight ? 'white' : '#333',
                        border: 'none',
                        borderRadius: '20px',
                        fontSize: '12px',
                        cursor: 'pointer'
                      }}
                    >
                      {flight}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="form-group">
              <label className="form-label">Аэропорт</label>
              <select
                className="form-control"
                value={formData.airport_code}
                onChange={e => setFormData({...formData, airport_code: e.target.value})}
              >
                {AIRPORTS.map(airport => (
                  <option key={airport.code} value={airport.code}>
                    🛫 {airport.name} ({airport.code})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Описание багажа</label>
              <textarea
                className="form-control"
                placeholder="Чемодан, цвет, особые приметы"
                value={formData.baggage_description}
                onChange={e => setFormData({...formData, baggage_description: e.target.value})}
                rows={3}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Адрес доставки</label>
              <input
                type="text"
                className="form-control"
                placeholder="Город, улица, дом, квартира"
                value={formData.delivery_address}
                onChange={e => setFormData({...formData, delivery_address: e.target.value})}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Стоимость доставки (₽)</label>
              <input
                type="number"
                className="form-control"
                placeholder="Введите сумму"
                value={formData.delivery_price}
                onChange={e => setFormData({...formData, delivery_price: e.target.value})}
                required
              />
              <div style={{ marginTop: '8px', fontSize: '13px', color: '#666' }}>
                💡 Рекомендуемая цена: {calculateEstimatedPrice()} ₽
                <button
                  type="button"
                  onClick={() => setFormData({...formData, delivery_price: calculateEstimatedPrice().toString()})}
                  style={{
                    marginLeft: '12px',
                    padding: '2px 10px',
                    background: '#f0f0f0',
                    border: 'none',
                    borderRadius: '12px',
                    fontSize: '12px',
                    cursor: 'pointer'
                  }}
                >
                  Применить
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
              <button
                type="button"
                onClick={() => navigate('/')}
                className="btn btn-outline"
                style={{ flex: 1 }}
              >
                ← Отмена
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                style={{ flex: 1 }}
                disabled={loading}
              >
                {loading ? 'Создание...' : '✅ Создать заказ'}
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}