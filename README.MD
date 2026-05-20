#Airport Baggage Delivery Service

Сервис доставки багажа из аэропорта, веб-платформа для заказа и отслеживания доставки багажа с разделением на роли: клиент, курьер, администратор.

## Структура проекта
```text
airport_baggage_delivery_service/
├── backend/                    # FastAPI бекенд
│   ├── app/
│   │   ├── api/v1/            # REST эндпоинты
│   │   │   ├── auth.py        # Аутентификация
│   │   │   ├── users.py       # Управление пользователями
│   │   │   ├── orders.py      # CRUD заказов
│   │   │   ├── documents.py   # Загрузка/скачивание файлов
│   │   │   ├── notifications.py # Уведомления
│   │   │   └── logs.py        # Логи системы
│   │   ├── core/              # Конфигурация, безопасность, БД
│   │   ├── models/            # SQLAlchemy модели
│   │   ├── schemas/           # Pydantic схемы
│   │   ├── services/          # Бизнес-логика
│   │   └── tests/             # Unit-тесты
│   ├── requirements.txt
│   └── Dockerfile
│
├── frontend/                   # React + TypeScript + Vite
│   ├── src/
│   │   ├── pages/             # Страницы Login, Dashboard, OrderDetail...
│   │   ├── context/           # AuthContext, NotificationContext
│   │   └── index.css          # Стили
│   ├── package.json
│   └── Dockerfile
│
└── docker-compose.yml          # PostgreSQL + MinIO + Backend + Frontend
```
## Запуск
**Через Docker**
```bash
docker-compose down -v
docker volume prune -f
docker image prune -a -f
docker-compose up -d
```

**Только бек**
```bash
cd airport_baggage_delivery_service
docker-compose up --build

```
**Только фронтенд**
```bash
cd frontend
npm install
npm run dev
```
**Доступ после запуска**
```
Фронтенд	http://localhost:5173
Бекенд API	http://localhost:8000
Swagger	http://localhost:8000/docs
MinIO (S3)	http://localhost:9001 (minioadmin / minioadmin)
PostgreSQL	localhost:5432
```
**Тестовые аккаунты**
```
Роль	Email	Пароль
Клиент	client1@test.com	client123
Курьер	courier1@test.com	courier123
Админ	admin@test.com	admin123
(Также создано 10 клиентов и 10 курьеров: client2@test.com ... courier2@test.com)
```

## Основной функционал
**Клиент**
- Регистрация / вход
- Создание заказа (рейс, адрес, описание багажа)
- Загрузка документов (багажная квитанция, посадочный, фото)
- Оплата заказа (демо заглушка)
- Отслеживание статуса с прогресс-баром
- История заказов
- Уведомления о смене статуса

**Курьер**
- Просмотр назначенных заказов
- Подтверждение получения багажа
- Отметка «В пути» и «Доставлен»
- Просмотр документов заказа

**Администратор**
- Просмотр всех заказов и пользователей
- Назначение курьера (только на оплаченный заказ)
- Отмена заказов
- Блокировка пользователей
- Создание новых пользователей
- Мониторинг системы, логи, метрики
- Уведомления о новых заказах и смене статусов

## Стек технологий
| Компонент           | Технологии                                                    |
|---------------------|---------------------------------------------------------------|
| Бекенд              | FastAPI (Python), SQLAlchemy, Pydantic                        |
| Фронтенд            | React, TypeScript, Vite, Axios                                |
| База данных         | PostgreSQL                                                    |
| Файловое хранилище  | MinIO (S3-совместимое)                                        |
| Аутентификация      | JWT                                                           |
| Контейнеризация     | Docker, Docker Compose                                        |
| Тесты               | Pytest                                                        |

## Тесты
```bash
docker exec baggage_backend pytest /app/tests/ -v

============================= test session starts ==============================
platform linux -- Python 3.11.15, pytest-8.3.3, pluggy-1.6.0 -- /usr/local/bin/python3.11
cachedir: .pytest_cache
rootdir: /app/tests
plugins: anyio-4.13.0
collecting ... collected 41 items

app/tests/test_api.py::TestHealth::test_health PASSED                    [  2%]
app/tests/test_api.py::TestHealth::test_root PASSED                      [  4%]
app/tests/test_api.py::TestHealth::test_docs PASSED                      [  7%]
app/tests/test_api.py::TestHealth::test_redoc PASSED                     [  9%]
app/tests/test_api.py::TestHealth::test_openapi PASSED                   [ 12%]
app/tests/test_api.py::TestAuth::test_register_new_user PASSED           [ 14%]
app/tests/test_api.py::TestAuth::test_register_existing_email PASSED     [ 17%]
app/tests/test_api.py::TestAuth::test_login_client PASSED                [ 19%]
app/tests/test_api.py::TestAuth::test_login_courier PASSED               [ 21%]
app/tests/test_api.py::TestAuth::test_login_admin PASSED                 [ 24%]
app/tests/test_api.py::TestAuth::test_login_wrong_password PASSED        [ 26%]
app/tests/test_api.py::TestAuth::test_login_nonexistent_user PASSED      [ 29%]
app/tests/test_api.py::TestUsers::test_get_me_client PASSED              [ 31%]
app/tests/test_api.py::TestUsers::test_get_me_courier PASSED             [ 34%]
app/tests/test_api.py::TestUsers::test_get_me_admin PASSED               [ 36%]
app/tests/test_api.py::TestUsers::test_get_me_unauthorized PASSED        [ 39%]
app/tests/test_api.py::TestUsers::test_update_me PASSED                  [ 41%]
app/tests/test_api.py::TestUsers::test_list_users_as_admin PASSED        [ 43%]
app/tests/test_api.py::TestUsers::test_list_users_as_client PASSED       [ 46%]
app/tests/test_api.py::TestOrders::test_create_order PASSED              [ 48%]
app/tests/test_api.py::TestOrders::test_get_my_orders_as_client PASSED   [ 51%]
app/tests/test_api.py::TestOrders::test_get_orders_as_courier PASSED     [ 53%]
app/tests/test_api.py::TestOrders::test_get_orders_as_admin PASSED       [ 56%]
app/tests/test_api.py::TestOrders::test_get_orders_unauthorized PASSED   [ 58%]
app/tests/test_api.py::TestOrders::test_get_single_order PASSED          [ 60%]
app/tests/test_api.py::TestOrders::test_get_nonexistent_order PASSED     [ 63%]
app/tests/test_api.py::TestOrders::test_update_order_payment PASSED      [ 65%]
app/tests/test_api.py::TestOrders::test_cancel_order PASSED              [ 68%]
app/tests/test_api.py::TestOrders::test_get_order_history PASSED         [ 70%]
app/tests/test_api.py::TestDocuments::test_list_documents_empty PASSED   [ 73%]
app/tests/test_api.py::TestDocuments::test_get_upload_url PASSED         [ 75%]
app/tests/test_api.py::TestDocuments::test_documents_access_denied PASSED [ 78%]
app/tests/test_api.py::TestCourierActions::test_courier_can_see_assigned_orders PASSED [ 80%]
app/tests/test_api.py::TestCourierActions::test_courier_cannot_access_other_orders PASSED [ 82%]
app/tests/test_api.py::TestAdminActions::test_admin_can_see_all_users PASSED [ 85%]
app/tests/test_api.py::TestAdminActions::test_admin_can_deactivate_user PASSED [ 87%]
app/tests/test_api.py::TestAdminActions::test_admin_can_cancel_any_order PASSED [ 90%]
app/tests/test_api.py::TestEdgeCases::test_invalid_token PASSED          [ 92%]
app/tests/test_api.py::TestEdgeCases::test_expired_token PASSED          [ 95%]
app/tests/test_api.py::TestEdgeCases::test_sql_injection_attempt PASSED  [ 97%]
app/tests/test_api.py::TestEdgeCases::test_xss_attempt PASSED            [100%]

============================== 41 passed in 2.92s ==============================
```

**Покрытие**
- Health checks
- Аутентификация
- CRUD пользователей
- CRUD заказов
- Доступ по ролям
- Загрузка документов
- Граничные случаи

## API-основные эндпоинты
| Метод   | Путь                               | Описание                            |
|---------|------------------------------------|-------------------------------------|
| POST    | /api/v1/auth/register              | Регистрация                         |
| POST    | /api/v1/auth/login                 | Вход                                |
| GET     | /api/v1/users/me                   | Текущий пользователь                |
| GET     | /api/v1/orders/                    | Список заказов                      |
| POST    | /api/v1/orders/                    | Создать заказ                       |
| PUT     | /api/v1/orders/{id}                | Обновить заказ                      |
| DELETE  | /api/v1/orders/{id}                | Отменить заказ                      |
| POST    | /api/v1/documents/upload-url/{id}  | URL для загрузки файла              |
| GET     | /api/v1/notifications/             | Уведомления                         |
| GET     | /api/v1/logs/                      | Системные логи (админ)              |


## Что реализовано
### Бэкенд (FastAPI)
- JWT аутентификация и авторизация, регистрация, вход, защита эндпоинтов
- CRUD операции для пользователей, заказов и документов
- Ролевая модель: **client**, **courier**, **admin** с разными уровнями доступа
- S3-совместимое хранилище MinIO) с генерацией **presigned URL** для безопасной загрузки/скачивания файлов
- История изменения статусов заказов
- Автоматическое создание тестовых данных при первом запуске 
- Docker-окружение PostgreSQL, MinIO, Backend
- Swagger/OpenAPI документация

### Фронтенд (React + TypeScript)
- Структура проекта на **Vite** с TypeScript
- Компонентная архитектура (страницы входа, регистрации, заказов)
- Подключение к бэкенду через **Axios** (настройка базового URL, перехватчики для JWT)
- Хранение JWT токена в `localStorage`
- Форма регистрации и входа с валидацией
- Список заказов с фильтрацией по статусу
- Создание нового заказа
- Загрузка документов к заказу через presigned URL (багажные квитанции, посадочные талоны)
- Отслеживание статуса заказа в реальном времени
- Маршрутизация с помощью **React Router** (защищённые маршруты)
- Обработка ошибок и загрузочных состояний

### Инфраструктура
- Docker Compose для запуска всех сервисов одной командой
- PostgreSQL для структурированных данных
- MinIO для хранения файлов (багажные квитанции, посадочные талоны, фото бирок)
- 
*Примечания к проекту*
- Оплата — демо-режим, меняет статус без реальных платежей
- Уведомления — хранятся в БД, доступны на всех устройствах
- Логирование — все запросы пишутся в таблицу system_logs
- Документы — загружаются в MinIO через presigned URL