# Архітектура БД, авторизація, ролі та 2FA (VenOM Admin)

Цей документ описує роботу бази даних PostgreSQL, процес входу в адмін-панель, систему ролей (RBAC) та налаштування двофакторної автентифікації (2FA).

---

## 1. Як працює база даних

Проєкт використовує патерн репозиторію через інтерфейс `ClinicRepository` ([src/lib/db/repository.ts](src/lib/db/repository.ts)):

* **Якщо `DATABASE_URL` налаштований у `.env.local`:** використовується `PostgresClinicRepository` ([src/lib/db/postgres-repository.ts](src/lib/db/postgres-repository.ts)) із пулом підключень `pg` ([src/lib/db/pg-pool.ts](src/lib/db/pg-pool.ts)).
* **Якщо `DATABASE_URL` порожній:** як тимчасовий fallback використовується `JsonClinicRepository` (`data/venom-store.json`). У цьому режимі не працюють керування користувачами, 2FA, сесії в БД та журнал дій.

### Автоматична ініціалізація та перенесення даних
При першому зверненні до БД (або при запуску `npm run db:migrate`) функція `ensurePostgresReady` ([src/lib/db/pg-schema.ts](src/lib/db/pg-schema.ts)):
1. Створює всі таблиці (`CREATE TABLE IF NOT EXISTS ...`).
2. Якщо таблиця `clinic_settings` порожня — переносить дані з `data/venom-store.json` (або з `createSeedStore()`).
3. Якщо таблиця `admin_users` порожня — створює початкового `super_admin` з `ADMIN_EMAIL` та `ADMIN_PASSWORD_HASH` (або `ADMIN_PASSWORD`) із `.env.local`.

### Перехід із локальної PostgreSQL на хостинг (Supabase)
* Для локальної роботи: `DATABASE_URL=postgresql://postgres:password@localhost:5432/venom_clinic` (SSL вимкнено автоматично для `localhost`/`127.0.0.1`).
* Для Supabase / зовнішнього PostgreSQL: замініть `DATABASE_URL` на рядок підключення з `sslmode=require` — SSL увімкнеться автоматично.

---

## 2. Структура таблиць PostgreSQL

Усі таблиці визначені у [src/lib/db/pg-schema.ts](src/lib/db/pg-schema.ts):

### Контент і клініка (пов’язано з публічним сайтом)
| Таблиця | Призначення | Основні поля |
| :--- | :--- | :--- |
| `clinic_settings` | Контакти й реквізити клініки | `id` (`'default'`), `data` (JSONB), `updated_at` |
| `service_categories` | Категорії послуг | `slug` (PK), `title`, `short_title`, `summary`, `sort_order` |
| `services` | Послуги та ціни | `id` (PK), `slug` (UNIQUE), `category` (FK), `title`, `note`, `price_label`, `duration_min`, `icon`, `featured`, `sort_order` |
| `doctors` | Профілі лікарів | `id` (PK), `slug` (UNIQUE), `full_name`, `short_role`, `focus`, `specialty_badge`, `experience_years`, `bio`, `review_note`, `portrait_url`, `languages` (JSONB), `active`, `updated_at` |
| `certificates` | Сертифікати лікарів | `id` (PK), `doctor_id` (FK → `doctors`, `ON DELETE CASCADE`), `title`, `issuer`, `year`, `image_url`, `description`, `uploaded_at` |
| `blog_posts` | Статті блогу | `id` (PK), `slug` (UNIQUE), `category`, `tags` (JSONB), `read_time_minutes`, `read_time`, `title`, `excerpt`, `author_name`, `author_role`, `cover_image_url`, `cover_image_alt`, `published_at`, `updated_at`, `published`, `featured`, `tone`, `sections` (JSONB) |
| `leads` | Заявки пацієнтів | `id` (PK), `full_name`, `phone`, `email`, `service_id`, `service_name`, `doctor_id`, `doctor_name`, `preferred_date`, `subject`, `message`, `source`, `status`, `notes`, `created_at`, `updated_at` |
| `newsletter_subscribers` | Підписники розсилки | `id` (PK), `email` (UNIQUE), `subscribed_at` |

### Безпека, користувачі та аудит
| Таблиця | Призначення | Основні поля |
| :--- | :--- | :--- |
| `admin_users` | Користувачі адмін-панелі | `id` (PK), `email` (UNIQUE), `full_name`, `password_hash` (`scrypt`), `role`, `active`, `totp_secret`, `totp_enabled`, `totp_recovery_codes` (JSONB, SHA-256 хеші), `last_login_at`, `created_at`, `updated_at` |
| `admin_sessions` | Активні сесії входу | `id` (PK), `user_id` (FK → `admin_users`, `ON DELETE CASCADE`), `token_hash` (SHA-256), `ip_address`, `user_agent`, `expires_at`, `created_at` |
| `audit_logs` | Журнал дій адміністраторів | `id` (PK), `user_id`, `user_email`, `user_role`, `action`, `entity_type`, `entity_id`, `details` (JSONB), `ip_address`, `created_at` |

При змінах у **Лікарях, Сертифікатах, Блозі, Послугах або Налаштуваннях клініки** API-маршрути викликають `revalidatePath(...)`, тому публічні сторінки оновлюються одразу.

---

## 3. Логін у адмінку та безпека сесій

Вхід реалізований у [src/app/api/admin/auth/login/route.ts](src/app/api/admin/auth/login/route.ts), [src/app/api/admin/auth/verify-2fa/route.ts](src/app/api/admin/auth/verify-2fa/route.ts) та [src/lib/auth.ts](src/lib/auth.ts):

1. **Rate Limiting** ([src/lib/rate-limit.ts](src/lib/rate-limit.ts)):
   * Максимум **5 невдалих спроб** за 15 хвилин для комбінації IP + email (далі повертається HTTP `429`).
2. **Перевірка пароля:**
   * Паролі хешуються через `crypto.scryptSync` із 16-байтною сіллю та порівнюються через `timingSafeEqual`.
3. **Етап 2FA (якщо увімкнена для користувача):**
   * Замість сесії видається короткоживучий HMAC-підписаний `challengeToken` (діє 5 хвилин).
   * Користувач вводить 6-значний TOTP-код або 8-символьний резервний код (`XXXX-XXXX`) на `/api/admin/auth/verify-2fa`.
4. **Створення сесії:**
   * У PostgreSQL (`admin_sessions`) записується `SHA-256` хеш токена, IP та `User-Agent`.
   * У браузер встановлюється `HttpOnly`, `SameSite=Lax` cookie `venom_admin_session` строком на 12 годин.
   * При деактивації користувача, зміні ролі чи зміні пароля всі його сесії в БД негайно видаляються.
5. **Захист завантаження файлів** ([src/lib/uploads.ts](src/lib/uploads.ts)):
   * Перевіряються не лише MIME-типи (`image/jpeg`, `image/png`, `image/webp`), а й **magic bytes** заголовка файлу (ліміт 5 МБ).

---

## 4. Ролі та права доступу (RBAC)

Ролі та дозволи визначені у [src/lib/rbac.ts](src/lib/rbac.ts) і перевіряються на кожному серверному маршруті через `requireAdminApi(permission)` ([src/lib/auth-guard.ts](src/lib/auth-guard.ts)):

| Роль | Назва в інтерфейсі | Доступні розділи та дії | Обмеження |
| :--- | :--- | :--- | :--- |
| `super_admin` | Власник / Головний адмін | Повний доступ: Аналітика, Заявки, Лікарі, Послуги та ціни, Блог, Користувачі та ролі, Журнал дій, Налаштування клініки, 2FA | — |
| `content_manager` | Контент-менеджер | Лікарі та сертифікати, Блог, Послуги та ціни, Аналітика (знеособлена), 2FA | Немає доступу до розділу «Заявки», персональних даних пацієнтів (ПІБ/телефонів), користувачів та аудиту |
| `analyst` | Аналітик (тільки читання) | Аналітика (кількість заявок, джерела, напрямки, конверсія), 2FA | Лише читання; без імен та телефонів пацієнтів |
| `reception` | Рецепція | Лише «Заявки» (перегляд, зміна статусів, нотатки менеджера, експорт CSV) та 2FA | Немає доступу до аналітики, лікарів, послуг, блогу, користувачів та налаштувань |

---

## 5. Налаштування двофакторної перевірки (2FA)

Кожен адміністратор може самостійно налаштувати 2FA у розділі **«Безпека та 2FA»** (`/admin/security`, [SecurityManager.tsx](src/components/admin/SecurityManager.tsx)):

1. **Підключення:**
   * На сторінці `/admin/security` генерується TOTP-секрет (`SHA1`, 6 цифр, 30 сек) та QR-код ([src/lib/totp.ts](src/lib/totp.ts)).
   * Відскануйте QR-код у Google Authenticator, Authy, 1Password або Microsoft Authenticator (або скопіюйте ключ вручну).
   * Введіть 6-значний код із додатку для активації.
2. **Резервні коди відновлення:**
   * Після активації генеруються **8 одноразових кодів** (`XXXX-XXXX`). Їх можна скопіювати або завантажити `.txt`-файлом.
   * У БД зберігаються лише їхні `SHA-256` хеші. Використаний код автоматично видаляється.
   * У разі потреби коди можна перегенерувати (потрібен поточний 6-значний TOTP-код).
3. **Керування сесіями та вимкнення:**
   * На цій же сторінці відображаються всі активні сесії з можливістю завершити інші сесії.
   * Вимкнути 2FA можна самостійно (підтвердивши 6-значним кодом), або `super_admin` може скинути 2FA співробітнику в розділі **«Користувачі та ролі»** (`/admin/users`).
