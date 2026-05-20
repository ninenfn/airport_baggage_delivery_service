import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import { useNotifications } from '../context/NotificationContext';



const API_URL = 'http://localhost:8000/api/v1';

export default function OrderDetail() {
  const { id } = useParams();
  const { token, user } = useAuth();
  const navigate = useNavigate();
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [docsUploaded, setDocsUploaded] = useState(false);

const [uploading, setUploading] = useState(false);


// Вместо одного docsUploaded — три состояния
const [uploadedDocs, setUploadedDocs] = useState<{ baggage_tag: boolean; boarding_pass: boolean; baggage_photo: boolean }>({
  baggage_tag: false,
  boarding_pass: false,
  baggage_photo: false,
});


const statusSteps = [
  { key: 'created', label: 'Создан', icon: '📝' },
  { key: 'awaiting_courier', label: 'Ожидает курьера', icon: '⏳' },
  { key: 'baggage_received', label: 'Багаж получен', icon: '🛄' },
  { key: 'in_transit', label: 'В пути', icon: '🚚' },
  { key: 'delivered', label: 'Доставлен', icon: '✅' },
];

const currentStep = statusSteps.findIndex(s => s.key === order?.status);
const isCancelled = order?.status === 'cancelled';

const { addNotification } = useNotifications();

const getDocumentTypeName = (type: string): string => {
  const names: Record<string, string> = {
    'baggage_tag': 'Багажная квитанция',
    'boarding_pass': 'Посадочный талон',
    'baggage_photo': 'Фото багажа',
  };
  return names[type] || type;
};

const getStatusText = (status: string): string => {
  const texts: Record<string, string> = {
    'created': 'Создан',
    'awaiting_courier': 'Ожидает курьера',
    'baggage_received': 'Багаж получен',
    'in_transit': 'В пути',
    'delivered': 'Доставлен',
    'cancelled': 'Отменён'
  };
  return texts[status] || status;
};

const checkAllDocuments = async () => {
  try {
    const res = await axios.get(`${API_URL}/documents/${id}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log('📎 Документы в базе:', res.data);  // 👈 ДОБАВЬ
    const docs = res.data;
    setUploadedDocs({
      baggage_tag: docs.some((d: any) => d.document_type === 'baggage_tag'),
      boarding_pass: docs.some((d: any) => d.document_type === 'boarding_pass'),
      baggage_photo: docs.some((d: any) => d.document_type === 'baggage_photo'),
    });
  } catch (error) {
    console.log('📎 Ошибка загрузки документов:', error);  // 👈 ДОБАВЬ
  }
};

// загрузк файла
const handleFileUpload = async (file: File, docType: string) => {
  if (!file) return;
  setUploading(true);
  try {
    const res = await axios.post(
      `${API_URL}/documents/upload-url/${id}?document_type=${docType}&file_name=${encodeURIComponent(file.name)}&mime_type=${encodeURIComponent(file.type)}`,
      {},
      { headers: { Authorization: `Bearer ${token}` } }
    );
    
    const { upload_url } = res.data;
    await axios.put(upload_url, file, { headers: { 'Content-Type': file.type } });
    
    // Помечаем конкретный документ как загруженный
    setUploadedDocs(prev => ({ ...prev, [docType]: true }));
    alert('✅ Документ загружен');
  } catch (error) {
    console.error(error);
    alert('❌ Ошибка загрузки');
  } finally {
    setUploading(false);
  }
};


const handleDeleteDocument = async (docType: string) => {
  if (!confirm(`Удалить документ "${getDocumentTypeName(docType)}"?`)) return;
  try {
    const res = await axios.get(`${API_URL}/documents/${id}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const doc = res.data.find((d: any) => d.document_type === docType);
    if (doc) {
      await axios.delete(`${API_URL}/documents/${id}/${doc.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setUploadedDocs(prev => ({ ...prev, [docType]: false }));
      alert('✅ Документ удалён');
    }
  } catch (error) {
    alert('❌ Ошибка удаления');
  }
};


useEffect(() => {
  if (id && token) {
    fetchOrder();
    checkAllDocuments();
  }
}, [id, token]);

const checkDocuments = async () => {
  try {
    const res = await axios.get(`${API_URL}/documents/${id}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (res.data.length > 0) {
      setDocsUploaded(true);
    }
  } catch (error) {
    // Документов нет
  }
};

  const fetchOrder = async () => {
    try {
      const res = await axios.get(`${API_URL}/orders/${id}`, { 
        headers: { Authorization: `Bearer ${token}` } 
      });
      setOrder(res.data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleCancelOrder = async () => {
    if (!confirm('Отменить заказ?')) return;
    try {
      await axios.delete(`${API_URL}/orders/${id}`, { 
        headers: { Authorization: `Bearer ${token}` } 
      });
      alert('✅ Заказ отменён');
      navigate('/');
    } catch {
      alert('❌ Ошибка отмены');
    }
  };

const handlePayment = async () => {
  setPaying(true);
  try {
    await axios.put(`${API_URL}/orders/${id}`, 
      { payment_status: 'paid' }, 
      { headers: { Authorization: `Bearer ${token}` } }
    );
    await fetchOrder();
	
	
	try {
      await axios.post(`${API_URL}/notifications/admin`, {
        message: `✅ Заказ #${id} оплачен, требует назначения курьера`
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
    } catch (e) {
      console.log('Не удалось отправить уведомление админу');
    }
	
	
    addNotification(`✅ Заказ #${id} оплачен`);
    alert('✅ Заказ оплачен! Ожидайте назначения курьера.');
  } catch {
    alert('❌ Ошибка оплаты');
  } finally {
    setPaying(false);
  }
};


const updateOrderStatus = async (newStatus: string) => {
  try {
    await axios.put(`${API_URL}/orders/${id}`, 
      { status: newStatus },
      { headers: { Authorization: `Bearer ${token}` } }
    );
    await fetchOrder();
    
    const statusTexts: Record<string, string> = {
      'created': 'Создан',
      'awaiting_courier': 'Ожидает курьера',
      'baggage_received': 'Багаж получен',
      'in_transit': 'В пути',
      'delivered': 'Доставлен',
      'cancelled': 'Отменён'
    };
    const russianStatus = statusTexts[newStatus] || newStatus;
    
    // Уведомление курьеру
    addNotification(`📦 Статус заказа #${id}: ${russianStatus}`);
    
    // Сохранение для клиента
    const clientNotification = `📦 Ваш заказ #${id}: ${russianStatus}`;
    const savedForClient = localStorage.getItem(`client_${order.user_id}_notifications`);
    const clientNotifs = savedForClient ? JSON.parse(savedForClient) : [];
    clientNotifs.push({
      id: Date.now().toString(),
      message: clientNotification,
      time: new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }),
      read: false,
    });
    localStorage.setItem(`client_${order.user_id}_notifications`, JSON.stringify(clientNotifs));
    
    // Сохранение для админа
    const adminNotification = {
      id: Date.now().toString() + Math.random().toString(),
      message: `📦 Заказ #${id}: ${russianStatus}`,
      time: new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }),
      read: false,
    };
    const savedForAdmin = localStorage.getItem('admin_notifications');
    const adminNotifs = savedForAdmin ? JSON.parse(savedForAdmin) : [];
    adminNotifs.push(adminNotification);
    localStorage.setItem('admin_notifications', JSON.stringify(adminNotifs));
    
    alert(`✅ Статус изменён`);
  } catch {
    alert('❌ Ошибка обновления статуса');
  }
};

  const getInitials = (name: string) => {
    if (!name) return '?';
    return name.split(' ').map(n => n[0]).join('').toUpperCase();
  };

 

  if (loading) {
    return <div className="spinner"></div>;
  }

  if (!order) {
    return (
      <div className="container">
        <div className="card" style={{ textAlign: 'center', padding: '60px' }}>
          <p>Заказ не найден</p>
          <button onClick={() => navigate('/')} className="btn btn-primary" style={{ marginTop: '20px' }}>
            ← На главную
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh' }}>
      <header className="header">
        <div className="logo">
          <span style={{ fontSize: '28px' }}>🛄</span>
          <span>Airport Baggage Delivery Service</span>
        </div>
        <div className="nav-menu">
          <Link to="/" className="nav-link">🏠 Главная</Link>
        </div>	
        <div className="user-badge">
          <div className="user-avatar">{user ? getInitials(user.full_name) : '?'}</div>
          <div>
            <div style={{ fontWeight: '600', fontSize: '14px' }}>{user?.full_name}</div>
            <div style={{ fontSize: '12px', color: '#666' }}>Клиент</div>
          </div>
        </div>
      </header>

      <main className="container" style={{ paddingTop: '24px' }}>
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontSize: '14px', color: '#666' }}>Заказ #{order.id}</div>
              <h1 style={{ fontSize: '32px', fontWeight: '700' }}>✈️ {order.flight_number}</h1>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '36px', fontWeight: '700', color: '#667eea' }}>
                {Number(order.delivery_price).toLocaleString('ru-RU')} ₽
              </div>
              <div style={{ marginTop: '8px' }}>
                <span style={{ 
                  padding: '4px 12px', 
                  borderRadius: '20px', 
                  background: order.payment_status === 'paid' ? '#d1fae5' : '#fef3c7',
                  color: order.payment_status === 'paid' ? '#065f46' : '#92400e'
                }}>
                  {order.payment_status === 'paid' ? '✅ Оплачен' : '⏳ Ожидает оплаты'}
                </span>
              </div>
            </div>
          </div>
        </div>

       {/* Статус */}
{!isCancelled ? (
  <div className="card">
    <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '24px' }}>
      📊 Статус доставки
    </h3>
    
    <div className="progress-container">
      <div className="progress-bar-bg">
        <div 
          className="progress-bar-fill" 
          style={{ width: `${(currentStep / (statusSteps.length - 1)) * 100}%` }}
        />
      </div>
      
      {statusSteps.map((step, index) => (
        <div key={step.key} className="progress-step">
          <div className={`progress-step-circle ${index <= currentStep ? 'completed' : ''}`}>
            {step.icon}
          </div>
          <div className={`progress-step-label ${index === currentStep ? 'active' : ''}`}>
            {step.label}
          </div>
        </div>
      ))}
    </div>
  </div>
) : (
  <div className="card" style={{ background: '#fef2f2', border: '1px solid #fecaca' }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
      <span style={{ fontSize: '48px' }}>❌</span>
      <div>
        <h3 style={{ fontSize: '20px', fontWeight: '600', color: '#991b1b' }}>Заказ отменён</h3>
      </div>
    </div>
  </div>
)}

        <div className="grid-2">
          <div className="card">
            <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '20px' }}>ℹ️ Информация</h3>
            <p><strong>Аэропорт:</strong> 🛫 {order.airport_code}</p>
            <p><strong>Адрес:</strong> 📍 {order.delivery_address}</p>
            {order.baggage_description && <p><strong>Багаж:</strong> 💼 {order.baggage_description}</p>}
            <p><strong>Создан:</strong> 📅 {new Date(order.created_at).toLocaleString('ru-RU')}</p>
          </div>

          <div className="card">
            <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '20px' }}>👤 Курьер</h3>
            {order.courier ? (
              <>
                <p><strong>Имя:</strong> {order.courier.full_name}</p>
                {order.courier.phone_number && <p><strong>Телефон:</strong> 📞 {order.courier.phone_number}</p>}
              </>
            ) : (
              <p style={{ color: '#666' }}>Курьер ещё не назначен</p>
            )}
          </div>
		  
		  
		  
        </div>
		
		
		
		        {user?.role !== 'client' && (
          <div className="card" style={{ marginTop: '24px' }}>
            <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '20px' }}>
              📎 Документы к заказу
            </h3>
            <div style={{ textAlign: 'center', padding: '20px' }}>
              <button
                className="btn btn-primary"
                onClick={async () => {
                  try {
                    const res = await axios.get(`${API_URL}/documents/${id}`, {
                      headers: { Authorization: `Bearer ${token}` }
                    });
                    if (res.data.length > 0) {
                      for (const doc of res.data) {
                        const urlRes = await axios.get(`${API_URL}/documents/${id}/${doc.id}/download-url`, {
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
              >
                👁️ Просмотреть документы
              </button>
            </div>
          </div>
        )}
	



	
	

<div style={{ marginTop: '24px', display: 'flex', gap: '16px', justifyContent: 'center', flexWrap: 'wrap' }}>
  <button onClick={() => navigate('/')} className="btn btn-primary">← На главную</button>
  
  


  
{user?.role === 'client' && order.status === 'created' && (
  <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', justifyContent: 'center' }}>
    {!uploadedDocs.baggage_tag ? (
      <label style={{ cursor: 'pointer' }}>
        <input type="file" accept="image/*,.pdf" style={{ display: 'none' }}
          onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0], 'baggage_tag')}
          disabled={uploading} />
        <span className="btn btn-outline">{uploading ? '⏳' : '🏷️'} Багажная квитанция</span>
      </label>
    ) : (
      <button className="btn btn-outline" style={{ color: '#10b981' }}
        onClick={() => handleDeleteDocument('baggage_tag')}>
        ✅ Квитанция ✕
      </button>
    )}

    {!uploadedDocs.boarding_pass ? (
      <label style={{ cursor: 'pointer' }}>
        <input type="file" accept="image/*,.pdf" style={{ display: 'none' }}
          onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0], 'boarding_pass')}
          disabled={uploading} />
        <span className="btn btn-outline">{uploading ? '⏳' : '🎫'} Посадочный талон</span>
      </label>
    ) : (
      <button className="btn btn-outline" style={{ color: '#10b981' }}
        onClick={() => handleDeleteDocument('boarding_pass')}>
        ✅ Талон ✕
      </button>
    )}

    {!uploadedDocs.baggage_photo ? (
      <label style={{ cursor: 'pointer' }}>
        <input type="file" accept="image/*" style={{ display: 'none' }}
          onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0], 'baggage_photo')}
          disabled={uploading} />
        <span className="btn btn-outline">{uploading ? '⏳' : '📸'} Фото багажа</span>
      </label>
    ) : (
      <button className="btn btn-outline" style={{ color: '#10b981' }}
        onClick={() => handleDeleteDocument('baggage_photo')}>
        ✅ Фото ✕
      </button>
    )}
	
	  {/* КНОПКА ОПЛАТЫ  */}
	  
	  {uploadedDocs.baggage_tag && uploadedDocs.boarding_pass && uploadedDocs.baggage_photo && (
  <button onClick={handlePayment} className="btn btn-success">💳 Оплатить заказ</button>
)}

    {/* КНОПКА ОТМЕНЫ  */}
    <button onClick={handleCancelOrder} className="btn btn-danger">❌ Отменить заказ</button>
	
  </div>
)}
  
  {user?.role === 'courier' && order.courier?.id === user.id && order.status === 'awaiting_courier' && (
    <button onClick={() => updateOrderStatus('baggage_received')} className="btn btn-success">
      ✅ Подтвердить получение багажа
    </button>
  )}
  
  {user?.role === 'courier' && order.courier?.id === user.id && order.status === 'baggage_received' && (
    <button onClick={() => updateOrderStatus('in_transit')} className="btn btn-primary">
      🚚 Начать доставку
    </button>
  )}
  
  {user?.role === 'courier' && order.courier?.id === user.id && order.status === 'in_transit' && (
    <button onClick={() => updateOrderStatus('delivered')} className="btn btn-success">
      🎉 Доставлен
    </button>
  )}
</div>
		
		

		
      </main>
    </div>
  );
}