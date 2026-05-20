from sqlalchemy.orm import Session
from app.core.database import SessionLocal, engine, Base
from app.models.user import User, UserRole
from app.models.order import Order, OrderStatus, PaymentStatus
from app.core.security import get_password_hash
from decimal import Decimal
from datetime import datetime, timedelta
import random

def init_db():
    db = SessionLocal()
    
    existing_users = db.query(User).count()
    if existing_users > 5: 
        print("Database already initialized, skipping...")
        db.close()
        return
    
    print("Initializing database with test data...")
    
    #Админ
    admin = User(
        email="admin@test.com",
        password_hash=get_password_hash("admin123"),
        full_name="Admin Adminov",
        phone_number="+79009999999",
        role=UserRole.ADMIN,
        is_active=True
    )
    db.add(admin)
    
    #10 курьеров
    courier_names = [
        "Алексей Смирнов", "Дмитрий Волков", "Сергей Кузнецов", "Андрей Попов", "Михаил Васильев",
        "Николай Петров", "Владимир Соколов", "Игорь Михайлов", "Олег Новиков", "Роман Морозов"
    ]
    
    couriers = []
    for i, name in enumerate(courier_names, 1):
        courier = User(
            email=f"courier{i}@test.com",
            password_hash=get_password_hash("courier123"),
            full_name=name,
            phone_number=f"+7900{random.randint(1000000, 9999999)}",
            role=UserRole.COURIER,
            is_active=True
        )
        db.add(courier)
        couriers.append(courier)
    
    #10 клиентов
    client_names = [
        "Иван Петров", "Мария Сидорова", "Елена Козлова", "Анна Морозова", "Павел Орлов",
        "Татьяна Белова", "Александр Федоров", "Ольга Титова", "Евгений Волков", "Наталья Ершова"
    ]
    
    clients = []
    for i, name in enumerate(client_names, 1):
        client = User(
            email=f"client{i}@test.com",
            password_hash=get_password_hash("client123"),
            full_name=name,
            phone_number=f"+7900{random.randint(1000000, 9999999)}",
            role=UserRole.CLIENT,
            is_active=True
        )
        db.add(client)
        clients.append(client)
    
    db.commit()
    
    #Заказы
    airports = ["SVO", "DME", "VKO"]
    addresses = [
        "Москва, ул. Тверская, д. 1",
        "Москва, Ленинский пр-т, д. 45",
        "Москва, Кутузовский пр-т, д. 12",
        "Химки, ул. Маяковского, д. 8",
        "Москва, Мичуринский пр-т, д. 34",
    ]
    
    statuses = [OrderStatus.CREATED, OrderStatus.AWAITING_COURIER, OrderStatus.BAGGAGE_RECEIVED, 
                OrderStatus.IN_TRANSIT, OrderStatus.DELIVERED]
    
    for i in range(15):
        client = random.choice(clients)
        courier = random.choice(couriers) if random.random() > 0.3 else None
        status = random.choice(statuses)
        
        order = Order(
            user_id=client.id,
            courier_id=courier.id if courier else None,
            status=status,
            payment_status=PaymentStatus.PAID if status != OrderStatus.CREATED else random.choice([PaymentStatus.PENDING, PaymentStatus.PAID]),
            flight_number=f"{random.choice(['SU', 'BA', 'LH', 'AF'])}{random.randint(100, 9999)}",
            baggage_description=random.choice(["Чемодан 23 кг", "Рюкзак", "Спорт-инвентарь", "Дорожная сумка"]),
            airport_code=random.choice(airports),
            delivery_address=random.choice(addresses),
            delivery_price=Decimal(random.choice([1200, 1500, 2000, 2500, 3000])),
            created_at=datetime.now() - timedelta(days=random.randint(0, 7))
        )
        db.add(order)
    
    db.commit()
    
    print(f"Created {1 + len(couriers) + len(clients)} users (1 admin, 10 couriers, 10 clients)")
    print(f"Created 15 orders")
    print("\nTest accounts:")
    print("  Admin: admin@test.com / admin123")
    print("  Courier1: courier1@test.com / courier123")
    print("  Client1: client1@test.com / client123")
    
    db.close()

if __name__ == "__main__":
    Base.metadata.create_all(bind=engine)
    init_db()