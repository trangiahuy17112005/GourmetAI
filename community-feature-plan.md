# Kế hoạch triển khai tính năng Community cho GourmetAI (Recipe-Generator)

- **Ngày lập:** 18/12/2026
- **Cập nhật:** 21/12/2026 — chuyển sang **Connection 2 chiều** (`pending` / `accepted` / `rejected`)
- **Trạng thái:** Kế hoạch cuối – các quyết định thiết kế đã chốt, chưa sửa code
- **Phạm vi dự án:** `D:\Ai-Recipe\Recipe-Generator` (backend Express 5 + PostgreSQL; frontend React 19 + Vite 7 + Tailwind CSS v4)
- **Nguồn tham chiếu:** `D:\Ai-Recipe\Job-Application-Tracker` (MERN + Socket.IO) và `D:\Ai-Recipe\ue-connect` (Laravel + Livewire + Reverb)
- **Ngôn ngữ tài liệu:** Tiếng Việt (nhãn UI đề xuất dùng tiếng Anh cho thống nhất với app hiện tại)

---

## 0. Quyết định đã chốt

| # | Hạng mục | Quyết định | Ảnh hưởng tới triển khai |
|---|---|---|---|
| 1 | Quan hệ người dùng | **Connection 2 chiều** kiểu Job-Application-Tracker: gửi lời mời → `pending` → người nhận `accepted` / `rejected` | Bảng `connections`; "bạn bè" = connection đã `accepted` (suy ra từ dữ liệu, không có bảng riêng) |
| 2 | Nhắn tin DM 1-1 | **Để Phase 2** (MVP chỉ có bình luận công khai) | Phase 1 không thêm dependency `socket.io`, `socket.io-client`, không tạo bảng `conversations`/`messages` |
| 3 | Bookmark và Import | **Làm cả hai** | Có bảng `post_saves` (bookmark bài chia sẻ) và endpoint `POST /api/community/posts/:id/import` (sao chép snapshot thành recipe của tôi) |

Các quyết định thiết kế khác đã thống nhất, dùng làm mặc định khi triển khai:

- Post lưu **snapshot JSONB** của công thức tại thời điểm chia sẻ + `recipe_id` nullable (recipe gốc bị xóa không làm hỏng feed).
- Visibility của post chỉ gồm `public` và `connections`: ai đã đăng nhập cũng xem được bài `public` (kể cả chưa kết nối); bài `connections` chỉ author và những người đã **accepted connection** với author mới xem được.
- Bổ sung cột cho `users`: `bio VARCHAR(280)` (nullable, không default) và `avatar_url TEXT` (nullable). **Không** thêm `role`.
- MVP **không upload ảnh**, dùng `image_url` có sẵn từ công thức; **không làm nhóm chủ đề**, dùng `tags` + `cuisine_type`.
- Connection có hướng ở bước gửi lời mời: A gửi lời mời B thì B là người quyết định (`accepted` / `rejected`). Khi đã `accepted`, quan hệ là 2 chiều: cả A và B đều xem được bài `connections` của nhau và tab `Connections` của cả hai đều có bài của nhau. Khi còn `pending` hoặc `rejected`, chưa có quyền xem bài `connections`.
- Lời mời bị từ chối: DB giữ row `rejected` để tránh tạo trùng, nhưng API coi như `none` với người gửi; người gửi được phép gửi lại (row cũ được đưa về `pending`).
- Thông báo in-app (DB) ở Phase 1; realtime (socket) ở Phase 2. Loại thông báo: `post_like`, `post_comment`, `comment_reply`, `connection_request`, `connection_accepted`.
- UI Phase 1 dùng nhãn tiếng Anh (nhất quán với giao diện app hiện tại).

---

## 1. Mục tiêu & bối cảnh

Recipe-Generator hiện là ứng dụng **cá nhân**: đăng nhập → sinh công thức bằng Gemini → lưu công thức → quản lý Pantry → lập Meal Plan → tạo Shopping List. **Chưa có tính năng cộng đồng nào** (không có bảng, route, trang hay dependency socket/upload).

Mục tiêu của kế hoạch: đưa một tính năng **Community gắn với miền ẩm thực**, học mô hình tương tác từ 2 project vừa tải về nhưng cắt bỏ phần không liên quan để không phình scope và không phá vỡ kiến trúc hiện có.

### 1.1 Hiện trạng kỹ thuật của Recipe-Generator

| Hạng mục | Hiện trạng | Hệ quả cho plan |
|---|---|---|
| Backend | Express 5 (ESM), `pg` Pool, raw SQL, không ORM | Model/controller viết theo class tĩnh + parameterized query như `Recipe.js`, `PantryItem.js` |
| DB | PostgreSQL, UUID PK (`uuid_generate_v4()`), `config/schema.sql` chạy bằng `migrate.js` | Thêm bảng vào `schema.sql` + file migration riêng cho DB đang chạy |
| Auth | JWT access + refresh; `middleware/auth.js` gắn `req.user = { id, email }` | Mọi route community đi qua `authMiddleware` |
| Validation | `validateBody(schema)` dùng Joi + `sanitize-html` (chỉ validate body, chưa có validate query/params) | Tạo `communitySchemas.js`; bổ sung `validateQuery`/`uuidParam` |
| Security | `helmet`, `cors` whitelist, `globalLimiter` 100 req/15 phút, `requireJsonContentType` cho POST/PUT/PATCH | Mọi POST phải gửi `Content-Type: application/json` (kể cả body `{}`) |
| Response | Envelope `{ success, message?, data }`, lỗi `{ success:false, message }`; phân trang `page, limit, total, totalPages` | API community theo đúng convention |
| Realtime | **Không có** socket.io | MVP không realtime; DM/realtime để Phase 2 |
| Upload ảnh | **Không có** (recipes có cột `image_url`) | MVP không upload ảnh; snapshot giữ nguyên `image_url` |
| Frontend | React 19, Vite 7, Tailwind v4 (theme cam `orange-500`), react-router-dom 7, lucide-react, react-hot-toast, date-fns, `api.js` axios (auto refresh token) | Dùng đúng `api` service, `Sidebar`, `Pagination`, `ConfirmDialog`, `toast`; không thêm state library |
| Route FE | `App.jsx` bọc `ProtectedRoute` cho tất cả trang sau login | Thêm route mới đều bọc `ProtectedRoute` |
| Testing | Có `jest.config.js` (`testMatch: **/__tests__/**/*.test.js`) + script `npm test`, nhưng **chưa có file test nào** | Cần dựng nền test cho community (Phase 1C) |
| Deploy | `render.yaml` (backend Render free, `rootDir: backend`), frontend Vercel (`VITE_API_URL`) | Phase 2 WebSocket cần lưu ý CORS origin + `VITE_SOCKET_URL` |

---

## 2. Tổng quan Community/Communication của 2 project tham chiếu

### 2.1 Job-Application-Tracker (MERN: React + Express + MongoDB + Socket.IO)

| Nhóm tính năng | Chi tiết đã có | File/model tiêu biểu |
|---|---|---|
| **Member Directory** | Tab "Members": danh sách user, tìm kiếm theo tên/role/address/email; `MemberCard` hiển thị avatar, role badge, email, địa điểm, skills; nút Connect và Message (chỉ bật khi đã kết nối); `POST /api/users/community`; `POST /api/connections/bulk-status` | `Community.jsx`, `MemberCard.jsx`, `ConnectButton.jsx`, `ConnectNoteModal.jsx` |
| **Kết nối 2 chiều** | `Connection { requester, recipient, status: pending/accepted/rejected, note }`, unique cặp requester+recipient; API gửi lời mời, phản hồi, hủy, danh sách, bulk-status; notification qua socket | `connectionSchema.js`, `connectionController.js`, `routes/connection.js` |
| **Nhắn tin realtime** | `Message { conversationId, sender, receiver, text, readAt }`; conversationId = `sorted(a,b).join('_')`; chỉ nhắn khi đã kết nối; `GET /conversations` kèm lastMessage + unreadCount; Socket.IO room `user_<id>` / `conv_<a_b>`, events `typing`, `markAsRead`; UI `ChatPanel` nổi góc phải dưới | `messageSchema.js`, `messageController.js`, `socketHandler.js`, `ChatPanel.jsx`, `socket.js` |
| **Chia sẻ trải nghiệm phỏng vấn** | `InterviewExperience { companyName, position, difficulty, questions, attitude, rating, isAnonymous, helpfulVotes[], comments[] }`; `GET` có search + difficulty filter, ẩn author nếu anonymous; `POST`, toggle helpful, thêm comment | `interviewExperience.js`, `interviewExperienceController.js`, `ExperienceCard.jsx`, `ShareModal.jsx` |
| **Thống kê & khác** | `StatsBar` (số member, số experience); thông báo DB + emit socket; `getOnlineUsers` | `StatsBar.jsx`, `socketHandler.js` |

**Điểm mạnh:** card gọn, pattern toggle-like/comment rất dễ chuyển sang; mô hình "feed + engagement + directory + chat" tách bạch.
**Điểm chưa phù hợp:** MongoDB (embedded comments/votes), chat gắn chặt khái niệm "kết bạn" kiểu nghề nghiệp, lộ email công khai.

### 2.2 ue-connect (Laravel 13 + Livewire 4 Volt + Reverb + PostgreSQL)

Nền tảng cộng đồng full-scale cho sinh viên:

| Nhóm tính năng | Chi tiết |
|---|---|
| **Cộng đồng/Nhóm & CLB** | `Community { name, slug, type (10 loại), visibility, join_policy, status, owner_id, rules, settings, members_count, post_count }`; `CommunityMember` (role owner/manager/moderator/member, status pending/active/...), `CommunityJoinRequest` (reason, reviewed_by), `CommunitySuggestion`; avatar/cover upload + crop |
| **Trang cộng đồng** | Tabs Feed, Tài nguyên (Resources), Sự kiện (Events + RSVP), Thành viên, Cài đặt (manager duyệt join request, thêm member, đổi role) |
| **Feed/Post** | `Post { user_id, scope_type/scope_id, community_post_type, body, media_url, visibility, status, post_type, pinned_at, tags[], edited_at, deleted_at }`; like (`PostLike`), save (`PostSave`), repost, hide khỏi feed, chia sẻ cho connections, follow tác giả, mention, comment lồng nhau (`parent_id`) + `CommentLike` |
| **Nhắn tin** | `Conversation { conversation_type direct/community_chat/mentor_request/system, direct_user_low_id, direct_user_high_id, last_message_at }` (unique cặp direct), `ConversationParticipant`, `Message` (body, shared_post_id, status sent/delivered/read/edited/deleted), ghim tin, cài đặt riêng, realtime bằng Reverb + Echo |
| **Quan hệ/An toàn** | `Connection` (active/disconnected), `BlockedUser`, audit log |
| **Thông báo** | DB notifications + push subscriptions + notification preferences |

**Điểm mạnh:** mô hình dữ liệu chuẩn hóa, phân quyền nhóm đầy đủ, tách conversation/message sạch.
**Điểm chưa phù hợp với Recipe-Generator:** quá nặng (hàng chục bảng, 10 loại community, RBAC permission grants, events/resources/mentor/recruitment, Livewire/PHP).

### 2.3 So sánh & lựa chọn cho Recipe-Generator

| Tiêu chí | Job-Application-Tracker | ue-connect | Chọn cho Recipe-Generator |
|---|---|---|---|
| Mô hình feed | Post + helpful + comment (embed) | Post chuẩn hóa + like/save/repost/hide | **Post chuẩn hóa (Post + Like + Save + Comment)** — hợp PostgreSQL, dễ mở rộng |
| Quan hệ người dùng | Connection 2 chiều (pending/accepted/rejected) | Connection + UserFollow | **Connection 2 chiều** theo JAT: gửi lời mời → chấp nhận / từ chối; "bạn bè" = đã `accepted` |
| Nhóm/chủ đề | Không có | Community + member + join request + role | Chưa làm ở MVP; dùng `tags`/`cuisine_type`; nhóm rút gọn ở Phase 3 |
| Nhắn tin | Socket.IO + room, gate bởi connection | Conversation/Message + Reverb, gate + block | **Phase 2** (REST + Socket.IO, fallback polling); MVP chỉ comment |
| Thông báo | DB Notification + socket | DB Notification + push | **In-app notifications** (DB) Phase 1; realtime Phase 2 |
| Anonymity | Interview experience có ẩn danh | Không áp dụng cho post thường | Không cần cho công thức nấu ăn |
| Privacy | Lộ email trên card | Có PrivacySetting | **Không bao giờ trả email** ở API cộng đồng |

---

## 3. Phạm vi triển khai

### 3.1 Nguyên tắc chọn scope

1. **Recipe-centric:** mọi tương tác xoay quanh công thức nấu ăn, không phải mạng xã hội chung chung.
2. **Opt-in & snapshot:** công thức vẫn riêng tư; chỉ chia sẻ khi người dùng chủ động; post lưu snapshot để sửa/xóa recipe không làm hỏng feed.
3. **Tận dụng tài sản sẵn có:** tái dùng `recipes` + `recipe_ingredients` + `recipe_nutrition`, `Pagination`, `ConfirmDialog`, `Sidebar`, `api.js`; MVP không thêm dependency.
4. **Không làm realtime/upload/nhóm ở MVP:** nhắn tin & socket ở Phase 2; upload ảnh và nhóm chủ đề để Phase 3.
5. **Giá trị riêng cho app nấu ăn:** "Lưu vào công thức của tôi" (import snapshot → bản sao recipe dùng cho Pantry/Meal Plan/Shopping List) là khác biệt lớn so với chỉ bookmark.

### 3.2 Phase 1 – MVP "GourmetAI Community"

- **Chia sẻ công thức:** từ trang chi tiết công thức (hoặc từ Community) → modal chia sẻ (caption, body/tips, tags, visibility `public` / `connections`).
- **Bảng tin (Feed):** tabs `Discover` (mọi post public), `Connections` (post của những người đã kết nối — gồm cả bài `public` lẫn `connections`), `Saved` (bookmark của mình); tìm kiếm + lọc `cuisine_type`, `difficulty`, `dietary_tag`, `max_total_time`; sắp xếp `recent|popular`; phân trang.
- **Chi tiết post:** xem snapshot đầy đủ (nguyên liệu, cách làm, dinh dưỡng), like, bookmark, **"Save to My Recipes"** (import), bình luận, nút kết nối với tác giả.
- **Đầu bếp (Cooks):** danh sách thành viên có bài public, tìm kiếm, gửi lời mời kết nối / chấp nhận / từ chối / hủy kết nối, xem profile công khai (tên, bio, số bài, số connections, trạng thái kết nối, các bài được phép xem).
- **Lời mời kết nối:** khu vực/filter trong tab Cooks hiển thị lời mời đến (`Accept` / `Decline`), lời mời đã gửi (`Pending`, có thể hủy), danh sách đã kết nối (`Connected`, có thể hủy kết nối).
- **Bình luận:** bình luận + trả lời 1 cấp (`parent_id`), sửa/xóa bình luận của mình.
- **Thông báo trong ứng dụng:** like, comment, reply, lời mời kết nối mới, lời mời được chấp nhận (không tự thông báo cho hành động của chính mình); chưa realtime.
- **Hồ sơ tối thiểu:** `bio`, `avatar_url` (nullable) trên `users`; chỉ hiển thị ở MVP (chưa có API chỉnh sửa, đặt qua seed/SQL nếu muốn), avatar fallback = chữ cái đầu (giống `Sidebar.jsx`). Không có `role`.

### 3.3 Phase 2 – Communication & Realtime

- **Nhắn tin 1-1:** `conversations` + `messages`; điều kiện nhắn tin: **đã có connection `accepted`** hoặc đã từng có hội thoại; `user_blocks` (người dùng tự chặn nhau); REST có phân trang + polling dự phòng; **Socket.IO** (backend `socket.io`, frontend `socket.io-client`) cho `message:new`, `typing:start|stop`, `message:read`, `notification:new`.
- **Chat UI:** drawer/widget góc phải dưới (mô phỏng `ChatPanel.jsx` của JAT) + trang `/community/messages`.
- **Realtime notifications** cho chuông badge.
- (Tuỳ chọn) mention `@`, chia sẻ bài cho connections.


## 4. Kiến trúc & luồng người dùng

### 4.1 Luồng chính

1. **Chia sẻ:** `/recipes/:id` → bấm **"Share to Community"** → `ShareRecipeModal` (caption, body, tags, visibility) → `POST /api/community/posts { recipe_id, caption, body, tags, visibility }` → server đọc recipe thuộc user, build `snapshot` JSONB, insert `community_posts` → toast + chuyển tới `/community/posts/:id`.
2. **Khám phá:** `/community` (tab Discover) → `GET /api/community/feed?tab=discover...` → `PostCard` → bấm thẻ mở `/community/posts/:id` → `GET /api/community/posts/:id`.
3. **Tương tác:** like `POST .../posts/:id/like` (toggle); bookmark `POST .../posts/:id/save` (toggle); import `POST .../posts/:id/import` → tạo recipe mới cho user → điều hướng `/recipes/:newId`; bình luận `POST .../posts/:id/comments`.
4. **Kết nối 2 chiều (pending → accepted/rejected):** tab "Cooks" → `CookCard` + `ConnectButton` → `POST /api/community/cooks/:id/connect` (kèm `note` tuỳ chọn). Quy ước hiển thị và quyền xem:
   - A gửi lời mời B → row `connections` ở trạng thái `pending`; A thấy nút **Pending** (bấm để hủy), B thấy cặp nút **Accept** / **Decline**.
   - B bấm **Accept** → `PATCH /api/community/connections/:id/respond { action: "accepted" }` → trạng thái `accepted`. Từ đây quan hệ là 2 chiều: tab **Connections** của cả A và B đều có bài của nhau, và cả hai xem được bài `connections` của nhau.
   - B bấm **Decline** → `rejected`; không tạo thông báo; phía A lời mời biến mất (API trả như `none`) và A có thể gửi lại.
   - Hủy: A hủy lời mời đang `pending` hoặc một trong hai bên hủy kết nối `accepted` → `DELETE /api/community/connections/:id` → row bị xóa, hai bên trở lại như chưa kết nối.
   - A (chưa kết nối với B) vào profile B: chỉ thấy bài `public` của B; nếu B có bài `connections` bị ẩn, hiện gợi ý *"This cook has connections-only recipes. Connect to see them."*; nếu B đã gửi lời mời cho A thì hiện **Accept** / **Decline** ngay trên profile/card.
5. **Thông báo:** like/comment/reply/connection_request/connection_accepted tạo bản ghi `notifications` (trừ tự tác động) → hiển thị ở chuông/trang thông báo, đánh dấu đã đọc.

### 4.2 Kiến trúc tổng thể

```
React (Vite, Tailwind)                    Express 5 (ESM)                        PostgreSQL
┌──────────────────────────┐   axios/api  ┌────────────────────────────┐  pg Pool ┌─────────────────────────────┐
│ pages/Community.jsx      │ ───────────► │ routes/community.js        │ ───────► │ community_posts             │
│ pages/CommunityPost.jsx  │              │ routes/notifications.js    │          │ post_likes / post_saves     │
│ pages/CookProfile.jsx    │ ◄─────────── │ controllers/community*.js  │ ◄─────── │ post_comments               │
│ components/community/*   │  {success,   │ controllers/cookController │          │ connections                 │
│ (PostCard, Modal,...)    │    data}     │ controllers/connection...  │          │ notifications               │
│ Sidebar + App.jsx routes │              │ models/CommunityPost.js    │          │ users (+bio, avatar_url)    │
└──────────────────────────┘              │ models/Connection.js       │          └─────────────────────────────┘
                                          │ middleware/schemas/...     │
                                          └────────────────────────────┘
   Phase 2: + socket.io (server) / socket.io-client (client), conversations/messages, user_blocks
```

---

## 5. Thiết kế Database

### 5.1 Quan hệ

```
users ──< community_posts ──< post_likes >── users
  │             │  │  └──────< post_saves >── users
  │             │  └─────────< post_comments ──< post_comments (parent_id)
  │             └─ recipe_id ─► recipes (ON DELETE SET NULL)
  ├──< connections >── users (requester_id → recipient_id, status pending/accepted/rejected)
  └──< notifications (user_id = người nhận, actor_id = người gây ra)
```

### 5.2 DDL chi tiết (Phase 1)

> Đặt vào cuối phần bảng của `backend/config/schema.sql` (trước/không làm hỏng các `CREATE TRIGGER` cuối file), tất cả dùng `IF NOT EXISTS`.

```sql
-- ── Mở rộng users (KHÔNG thêm role) ────────────────────────────
ALTER TABLE users ADD COLUMN IF NOT EXISTS bio VARCHAR(280);
ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_url TEXT;

-- ── Connection 2 chiều (pending / accepted / rejected) ─────────
CREATE TABLE IF NOT EXISTS connections (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  requester_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  recipient_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'accepted', 'rejected')),
  note VARCHAR(300),
  responded_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CHECK (requester_id <> recipient_id)
);
-- Unique theo cặp KHÔNG thứ tự: chặn cả A→B lẫn B→A
CREATE UNIQUE INDEX IF NOT EXISTS uniq_connections_pair
  ON connections (LEAST(requester_id, recipient_id), GREATEST(requester_id, recipient_id));
CREATE INDEX IF NOT EXISTS idx_connections_recipient ON connections(recipient_id, status);

-- ── Bài chia sẻ công thức ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS community_posts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  recipe_id UUID REFERENCES recipes(id) ON DELETE SET NULL,
  caption VARCHAR(200) NOT NULL,
  body TEXT,
  snapshot JSONB NOT NULL,
  tags TEXT[] DEFAULT '{}',
  visibility VARCHAR(20) NOT NULL DEFAULT 'public'
    CHECK (visibility IN ('public', 'connections')),
  status VARCHAR(20) NOT NULL DEFAULT 'published'
    CHECK (status IN ('published', 'hidden', 'removed')),
  likes_count INT NOT NULL DEFAULT 0,
  comments_count INT NOT NULL DEFAULT 0,
  saves_count INT NOT NULL DEFAULT 0,
  edited_at TIMESTAMP,
  deleted_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_community_posts_feed ON community_posts(status, visibility, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_community_posts_user ON community_posts(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_community_posts_tags ON community_posts USING GIN(tags);

-- ── Like / Save (toggle, unique theo cặp) ─────────────────────
CREATE TABLE IF NOT EXISTS post_likes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  post_id UUID NOT NULL REFERENCES community_posts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (post_id, user_id)
);
CREATE INDEX IF NOT EXISTS idx_post_likes_user ON post_likes(user_id);

CREATE TABLE IF NOT EXISTS post_saves (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  post_id UUID NOT NULL REFERENCES community_posts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (post_id, user_id)
);
CREATE INDEX IF NOT EXISTS idx_post_saves_user ON post_saves(user_id, created_at DESC);

-- ── Bình luận (parent_id cho reply 1 cấp) ─────────────────────
CREATE TABLE IF NOT EXISTS post_comments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  post_id UUID NOT NULL REFERENCES community_posts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  parent_id UUID REFERENCES post_comments(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'published'
    CHECK (status IN ('published', 'hidden', 'removed')),
  edited_at TIMESTAMP,
  deleted_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_post_comments_post ON post_comments(post_id, created_at);
CREATE INDEX IF NOT EXISTS idx_post_comments_parent ON post_comments(parent_id);

-- ── Thông báo trong ứng dụng ──────────────────────────────────
CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,     -- người nhận
  actor_id UUID REFERENCES users(id) ON DELETE SET NULL,           -- người gây ra
  type VARCHAR(30) NOT NULL
    CHECK (type IN ('post_like', 'post_comment', 'comment_reply', 'connection_request', 'connection_accepted')),
  entity_type VARCHAR(20) NOT NULL CHECK (entity_type IN ('post', 'comment', 'user')),
  entity_id UUID,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, is_read, created_at DESC);

-- ── Trigger updated_at (dùng lại hàm update_updated_at_column có sẵn) ──
DROP TRIGGER IF EXISTS update_connections_updated_at ON connections;
CREATE TRIGGER update_connections_updated_at BEFORE UPDATE ON connections
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_community_posts_updated_at ON community_posts;
CREATE TRIGGER update_community_posts_updated_at BEFORE UPDATE ON community_posts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_post_comments_updated_at ON post_comments;
CREATE TRIGGER update_post_comments_updated_at BEFORE UPDATE ON post_comments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
```

Ghi chú thiết kế:
- Không có bảng `user_follows` (quan hệ dùng bảng `connections`).
- `connections.status = 'rejected'` được giữ lại trong DB để tái sử dụng khi người gửi gửi lại lời mời (UPDATE row cũ về `pending`, không INSERT mới → không vi phạm unique index).
- `connections.note` là lời nhắn ngắn kèm lời mời (tuỳ chọn, tối đa 300 ký tự).

### 5.3 Định dạng `snapshot` JSONB

```json
{
  "version": 1,
  "name": "Creamy Garlic Pasta",
  "description": "...",
  "cuisine_type": "Italian",
  "difficulty": "easy",
  "prep_time": 10,
  "cook_time": 20,
  "servings": 4,
  "instructions": ["Step 1...", "Step 2..."],
  "dietary_tags": ["vegetarian"],
  "ingredients": [{ "name": "Pasta", "quantity": 200, "unit": "g" }],
  "nutrition": { "calories": 520, "protein": 18, "carbs": 70, "fats": 16, "fiber": 4 },
  "image_url": null
}
```

- Server **luôn tự build snapshot từ DB** (`Recipe.findById(recipe_id, req.user.id)`), không nhận snapshot từ client → tránh giả mạo dữ liệu.
- `version` để nâng cấp format sau này.
- Khi recipe bị xóa, `recipe_id` → `NULL`, post vẫn giữ snapshot (feed không vỡ).
- Import: đọc `snapshot`, chuẩn hóa qua helper dùng chung với `normalizeRecipePayload` hiện có (tách ra `backend/utils/recipePayload.js`), gọi `Recipe.create` trong transaction; gán `user_id = người import`.

### 5.4 Migration & rollout

1. Thêm DDL vào `backend/config/schema.sql` (idempotent) → `npm run migrate` tạo bảng cho DB mới.
2. Tạo `backend/migrations/community_schema.sql` chứa đúng DDL trên cho DB đang chạy (Neon). Cập nhật `backend/run-migration.js` nhận tham số tên file (hoặc thêm script `npm run migrate:community` trong `backend/package.json`) để chạy riêng file này.
3. (Tuỳ chọn) Cập nhật `backend/seed.js`: seed 2–3 user + post demo để test feed; không bắt buộc cho production. Có thể set `bio`/`avatar_url` mẫu tại đây.

---

## 6. Thiết kế Backend API

### 6.1 Quy ước chung

- Base URL: `/api/community` (bài viết, cooks, connections, comments) và `/api/notifications`.
- Tất cả route yêu cầu `Authorization: Bearer <access_token>` (`authMiddleware`).
- Request body JSON (`requireJsonContentType` bật cho POST/PUT/PATCH → client phải gửi `{}` nếu không có dữ liệu).
- Success: `{ success: true, message?: string, data: {...} }`.
- Lỗi: `{ success: false, message: string, errors?: string[] }`; status 400 (validation), 401 (chưa đăng nhập), 403 (không có quyền), 404 (không tồn tại/không được xem), 409 (trùng/trạng thái không hợp lệ), 429 (rate limit).
- Danh sách phân trang: `?page=1&limit=9` → `data: { posts|items, page, limit, total, totalPages }`.
- Không trả `email`, `password_hash`, `reset_token` của người khác. Chỉ trả `author: { id, name, bio, avatar_url }`.
- `sort`, `tab`, `visibility`, `status`, `type` chỉ nhận giá trị trong whitelist; map sang SQL cố định (KHÔNG nội suy `sort_by` từ query như `Recipe.findByUserId` hiện tại).
- Trạng thái kết nối trả cho client (`connection`): `{ status: 'none' | 'pending' | 'accepted', connection_id: uuid | null, is_requester: boolean }`. Row `rejected` trong DB được chuẩn hóa thành `none` ở API; `is_requester` chỉ có ý nghĩa khi `pending`.

### 6.2 Danh sách endpoints (Phase 1)

| # | Method | Path | Auth | Mô tả |
|---|---|---|---|---|
| 1 | GET | `/api/community/feed` | JWT | Feed: `tab=discover\|connections\|saved`, `search`, `cuisine_type`, `difficulty`, `dietary_tag`, `max_total_time`, `sort=recent\|popular`, `page`, `limit` |
| 2 | POST | `/api/community/posts` | JWT | Chia sẻ công thức của mình: `{ recipe_id, caption, body?, tags?, visibility? }` |
| 3 | GET | `/api/community/posts/:id` | JWT | Chi tiết post (snapshot đầy đủ + viewer state + author) |
| 4 | PUT | `/api/community/posts/:id` | JWT (owner) | Sửa `caption, body, tags, visibility`; `refresh_snapshot?: true` để đồng bộ lại snapshot từ recipe |
| 5 | DELETE | `/api/community/posts/:id` | JWT (owner) | Soft delete (`deleted_at`, `status='removed'`) |
| 6 | POST | `/api/community/posts/:id/like` | JWT | Toggle like → `{ liked, likes_count }` |
| 7 | POST | `/api/community/posts/:id/save` | JWT | Toggle bookmark → `{ saved, saves_count }` |
| 8 | POST | `/api/community/posts/:id/import` | JWT | Sao chép snapshot thành recipe của tôi |
| 9 | GET | `/api/community/posts/:id/comments` | JWT | Danh sách comment (kèm reply; phân trang) |
| 10 | POST | `/api/community/posts/:id/comments` | JWT | `{ body, parent_id? }` |
| 11 | PUT | `/api/community/comments/:id` | JWT (owner) | Sửa `{ body }` |
| 12 | DELETE | `/api/community/comments/:id` | JWT (owner) | Soft delete |
| 13 | GET | `/api/community/cooks` | JWT | Danh bạ đầu bếp: `search`, `sort=popular\|new`, `page`, `limit` |
| 14 | GET | `/api/community/cooks/:id` | JWT | Profile công khai + trạng thái kết nối + các post được phép xem |
| 15 | POST | `/api/community/cooks/:id/connect` | JWT | Gửi lời mời kết nối: `{ note? }` → 201 |
| 16 | PATCH | `/api/community/connections/:id/respond` | JWT (recipient) | `{ action: 'accepted' \| 'rejected' }` |
| 17 | DELETE | `/api/community/connections/:id` | JWT (requester khi pending/rejected; một trong hai bên khi accepted) | Hủy lời mời / hủy kết nối |
| 18 | GET | `/api/community/connections` | JWT | Danh sách kết nối: `type=incoming\|outgoing\|accepted`, `page`, `limit` |
| 19 | GET | `/api/notifications` | JWT | Danh sách thông báo (`unread=true`, phân trang) |
| 20 | GET | `/api/notifications/unread-count` | JWT | `{ count }` cho badge |
| 21 | POST | `/api/notifications/:id/read` | JWT | Đánh dấu 1 thông báo đã đọc |
| 22 | POST | `/api/notifications/read-all` | JWT | Đánh dấu tất cả đã đọc |

### 6.3 Request/Response chi tiết

#### (1) `GET /api/community/feed`

Query: `tab=discover|connections|saved` (default `discover`), `search`, `cuisine_type`, `difficulty` (`easy|medium|hard`), `dietary_tag`, `max_total_time` (phút, so với `(snapshot->>'prep_time')::int + (snapshot->>'cook_time')::int`), `sort=recent|popular`, `page=1`, `limit=9` (max 30).

Response:
```json
{
  "success": true,
  "data": {
    "posts": [
      {
        "id": "uuid",
        "caption": "Món pasta cứu cánh tối nay 🍝",
        "body": "Mẹo: thêm chút nước pasta...",
        "tags": ["quick", "comfort-food"],
        "visibility": "public",
        "status": "published",
        "created_at": "...",
        "edited_at": null,
        "likes_count": 12,
        "comments_count": 3,
        "saves_count": 5,
        "snapshot": {
          "name": "Creamy Garlic Pasta",
          "description": "...",
          "cuisine_type": "Italian",
          "difficulty": "easy",
          "prep_time": 10,
          "cook_time": 20,
          "servings": 4,
          "dietary_tags": ["vegetarian"],
          "image_url": null,
          "nutrition": { "calories": 520 }
        },
        "author": { "id": "uuid", "name": "Tran Gia Huy", "bio": null, "avatar_url": null },
        "viewer": {
          "is_author": false,
          "has_liked": true,
          "has_saved": false,
          "connection": { "status": "accepted", "connection_id": "uuid", "is_requester": false }
        }
      }
    ],
    "page": 1,
    "limit": 9,
    "total": 42,
    "totalPages": 5
  }
}
```

Quy tắc từng tab:
- `discover`: `status='published' AND deleted_at IS NULL AND visibility='public'`.
- `connections`: `status='published' AND deleted_at IS NULL` và `user_id` thuộc danh sách người đã kết nối (`accepted`) với viewer:
  ```sql
  user_id IN (
    SELECT CASE WHEN requester_id = $viewer THEN recipient_id ELSE requester_id END
    FROM connections
    WHERE status = 'accepted' AND (requester_id = $viewer OR recipient_id = $viewer)
  )
  ```
  Tab này gồm cả bài `public` lẫn bài `connections` của người đã kết nối (vì đã `accepted` thì xem được cả hai). Lời mời còn `pending` hoặc `rejected` **không** đưa bài vào tab này.
- `saved`: join `post_saves` của viewer + điều kiện được xem: `visibility='public'` HOẶC (`visibility='connections'` VÀ (viewer là author HOẶC tồn tại connection `accepted` giữa viewer và author)).
- `sort=popular`: `ORDER BY (likes_count + comments_count * 2 + saves_count * 2) DESC, created_at DESC`; `recent`: `created_at DESC`.
- `search`: `ILIKE` trên `caption`, `body`, `snapshot->>'name'`, `array_to_string(tags, ' ')` (escape `%`/`_`).
- `viewer`: tính bằng `EXISTS` subquery hoặc `LEFT JOIN` `post_likes` / `post_saves` / `connections` cho `viewer_id`.
- Quy tắc quyền xem post (dùng chung cho detail, like/save/import/comment): post phải `status='published' AND deleted_at IS NULL`; nếu `visibility='public'` → mọi user đăng nhập; nếu `visibility='connections'` → chỉ author hoặc user có connection `accepted` với author. Không thỏa → `404`.

#### (2) `POST /api/community/posts`

Body:
```json
{ "recipe_id": "uuid", "caption": "Món ngon tối nay", "body": "Tips...", "tags": ["quick", "vegetarian"], "visibility": "connections" }
```
- `visibility` mặc định `public`; nhận `public` hoặc `connections`.
- Kiểm tra recipe thuộc `req.user.id` (`Recipe.findById(recipe_id, req.user.id)`); nếu không có → 404 `Recipe not found`.
- Build snapshot từ recipe; insert; trả `201`:
```json
{ "success": true, "message": "Recipe shared to community", "data": { "post": { "id": "uuid" } } }
```
- Lưu ý: `Recipe.findByUserId` trộn dữ liệu demo (`demo@gourmet.com`); recipe demo không thuộc user nên không share được (đúng logic `findById`).

#### (3) `GET /api/community/posts/:id`
- Không được xem (bài `connections`, viewer không phải author và không có connection `accepted` với author) → `404` (không lộ sự tồn tại).
- Trả `{ success: true, data: { post: { ...đầy đủ snapshot..., author, viewer } } }`.

#### (4) `PUT /api/community/posts/:id`
Body: `{ caption?, body?, tags?, visibility?, refresh_snapshot? }` (ít nhất 1 trường).
- Owner-only; người khác → `404`/`403`.
- Nếu `refresh_snapshot: true` và `recipe_id` còn tồn tại → build lại snapshot, set `edited_at`. Nếu recipe đã bị xóa → 400 `Original recipe no longer exists`.
- Trả `{ success: true, message: "Post updated", data: { post } }`.

#### (5) `DELETE /api/community/posts/:id`
- Owner-only; soft delete: `deleted_at = NOW(), status = 'removed'`.
- Ẩn khỏi feed/detail/comments/cooks; counters giữ nguyên.

#### (6)–(8) Like / Save / Import
- **Like:** transaction
  ```sql
  INSERT INTO post_likes (post_id, user_id) VALUES ($1,$2) ON CONFLICT (post_id, user_id) DO NOTHING RETURNING id;
  ```
  có row → tăng `likes_count`, `liked=true`; không → `DELETE ... WHERE post_id=$1 AND user_id=$2` + giảm `likes_count`, `liked=false`. Không cho like post không được xem (`404`). Notification `post_like` cho tác giả nếu không tự like.
- **Save:** tương tự với `post_saves` + `saves_count`; không tạo notification.
- **Import:** transaction đọc post + snapshot → tạo recipe mới của user hiện tại + `recipe_ingredients` + `recipe_nutrition` → trả `201 { success: true, message: "Recipe saved to your collection", data: { recipe } }`. Không giới hạn số lần import (có thể thêm `recipes.imported_from_post_id` nếu muốn chống trùng/chống lặp; tuỳ chọn). Post `connections` không được xem → `404`.

#### (9)–(12) Comments
- `GET /api/community/posts/:id/comments?page=1&limit=20`: trả `comments` (top-level, kèm `replies: []` gom theo `parent_id`), `author { id, name, avatar_url }`, `is_owner`; tổng theo post `comments_count`. Kiểm tra quyền xem post trước.
- `POST /api/community/posts/:id/comments`: body `{ body: 1..1000, parent_id? }`. Nếu có `parent_id`: phải tồn tại, `post_id` cùng post, `parent_id.parent_id IS NULL` (giới hạn reply 1 cấp) → sai trả 400. Tăng `comments_count` (chỉ comment published). Notification: reply → báo chủ comment cha (`comment_reply`), ngược lại báo chủ post (`post_comment`); bỏ qua nếu tự comment.
- `PUT /api/community/comments/:id`: owner, set `body`, `edited_at=NOW()`, trả comment cập nhật.
- `DELETE /api/community/comments/:id`: owner; soft delete (`deleted_at`, `status='removed'`); nếu là top-level → giảm `comments_count`; replies bị ẩn theo (query lọc `parent.deleted_at IS NULL`).

#### (13)–(18) Cooks & Connections
- `GET /api/community/cooks?search=&sort=popular|new&page=1&limit=12`:
  - Chỉ trả `id, name, bio, avatar_url, posts_count, connections_count, connection { status, connection_id, is_requester }` (không email).
  - `popular`: `connections_count DESC, posts_count DESC`; `new`: `users.created_at DESC`, với `connections_count` = số connection `accepted` liên quan tới user đó.
  - Tuỳ chọn chỉ liệt kê user có ít nhất 1 post `public`/`published` để danh sách chất lượng hơn.
- `GET /api/community/cooks/:id`:
  - `{ cook: { id, name, bio, avatar_url, connection }, posts: [...bài được phép xem], stats: { posts_count, connections_count }, has_hidden_connections_posts: bool }`.
  - Quy tắc xem: bài `public` ai cũng thấy (kể cả chưa kết nối); bài `connections` chỉ hiện với author và người có connection `accepted` với author. Nếu có bài `connections` bị ẩn với viewer, trả cờ `has_hidden_connections_posts: true` để FE hiện gợi ý kết nối (không lộ nội dung).
  - `connection.status`: `none` (chưa có quan hệ / row `rejected`), `pending` (kèm `is_requester`: `true` = mình đã gửi → hiện Pending; `false` = họ đã gửi mình → hiện Accept/Decline), `accepted` (Connected).
- `POST /api/community/cooks/:id/connect` — body `{ note? }` (string, max 300, có thể rỗng):
  - Tự gửi cho mình (`:id` = viewer) → `400` `Cannot connect with yourself`.
  - Tra row hiện có giữa 2 người (bất kể chiều) và xử lý:
    - chưa có → INSERT `status='pending'`, `requester_id=viewer`, `recipient_id=target`, `note`; tạo notification `connection_request` cho target → `201`.
    - `accepted` → `409` `Already connected`.
    - `pending` và viewer là requester → `409` `Connection request already sent`.
    - `pending` và target là requester → `409` `This user already sent you a connection request`.
    - `rejected` → UPDATE row cũ: `requester_id=viewer`, `recipient_id=target`, `status='pending'`, `note`, `responded_at=NULL`; tạo notification `connection_request` cho target → `201`.
  - Response `201`: `{ success: true, message: "Connection request sent", data: { connection: { id, status: "pending", is_requester: true } } }`.
- `PATCH /api/community/connections/:id/respond` — body `{ action: 'accepted' | 'rejected' }`:
  - Không tìm thấy row → `404`; viewer không phải `recipient_id` → `403` `Not authorized`; row không ở trạng thái `pending` → `409` `Request already handled`.
  - Set `status = action`, `responded_at = NOW()`.
  - Nếu `accepted`: tạo notification `connection_accepted` cho requester. Nếu `rejected`: không tạo notification.
  - Response `200`: `{ success: true, message: "Connection accepted" | "Connection request declined", data: { connection: { id, status, responded_at } } }`.
- `DELETE /api/community/connections/:id`:
  - `pending`: chỉ `requester_id` được hủy (recipient muốn từ chối thì dùng respond `rejected`); người khác → `403`.
  - `accepted`: một trong hai bên (`requester_id` hoặc `recipient_id`) được hủy kết nối.
  - `rejected`: `requester_id` được xóa row.
  - Người không liên quan → `404` (không lộ row) hoặc `403`; row không tồn tại → `404`.
  - Hard delete row. Response `200`: `{ success: true, message: "Request cancelled" | "Connection removed" }`.
- `GET /api/community/connections?type=incoming|outgoing|accepted&page=1&limit=20` (default `type=accepted`):
  - `incoming`: row `pending` có `recipient_id = viewer` → item gồm `connection_id, note, created_at, user { id, name, bio, avatar_url }` (người gửi).
  - `outgoing`: row `pending` có `requester_id = viewer` → item gồm `connection_id, note, created_at, user { ... }` (người nhận).
  - `accepted`: row `accepted` mà viewer là một trong hai bên → `connection_id, responded_at, user { ... }` (người còn lại).
  - Trả envelope phân trang `{ items, page, limit, total, totalPages }` (không trả email).

#### (19)–(22) Notifications
- `GET /api/notifications?unread=true&page=1&limit=20`: mỗi item gồm `id, type, is_read, created_at, actor: { id, name, avatar_url }, entity_type, entity_id, post_preview?`.
  - `post_like`, `post_comment`, `comment_reply`: `entity_type='post'` (hoặc `'comment'` cho reply), `entity_id` là id post → FE điều hướng `/community/posts/:id`.
  - `connection_request`, `connection_accepted`: `entity_type='user'`, `entity_id = actor.id` → FE điều hướng `/community/cooks/:id`.
- `GET /api/notifications/unread-count` → `{ success: true, data: { count: 3 } }`.
- `POST /api/notifications/:id/read` → kiểm tra `user_id = req.user.id` (không thì 404); set `is_read=true`.
- `POST /api/notifications/read-all` → set tất cả của user.

### 6.4 Validation (Joi) – `backend/middleware/schemas/communitySchemas.js`

| Schema | Trường | Rule |
|---|---|---|
| `createPostSchema` | `recipe_id` | UUID required |
| | `caption` | string trim 3–200 required |
| | `body` | string max 2000 optional, allow '' |
| | `tags` | array string max 5 item, mỗi item 1–30, dedupe/lowercase |
| | `visibility` | `public` \| `connections`, default `public` |
| `updatePostSchema` | caption/body/tags/visibility như trên (optional) + `refresh_snapshot` boolean | `.or('caption','body','tags','visibility','refresh_snapshot')` |
| `feedQuerySchema` | `tab` (`discover\|connections\|saved`), `search` max 100, `cuisine_type`, `difficulty`, `dietary_tag`, `max_total_time` int 0–1000, `sort`, `page` int≥1, `limit` int 1–30 | validate query bằng `validateQuery` |
| `createCommentSchema` | `body` 1–1000 required, `parent_id` UUID optional | |
| `updateCommentSchema` | `body` 1–1000 | |
| `connectRequestSchema` | `note` string max 300 optional, allow '' | trim |
| `respondConnectionSchema` | `action` enum `accepted` \| `rejected` required | |
| `connectionsQuerySchema` | `type` enum `incoming` \| `outgoing` \| `accepted` (default `accepted`), `page`, `limit` (1–30) | validate query bằng `validateQuery` |
| `paginationQuerySchema` | `page`, `limit`, `search` | dùng cho cooks/notifications |
| `uuidParam` | kiểm tra `:id` là UUID | tránh PostgreSQL `invalid input syntax for type uuid` → 400 |

Ghi chú: `validateBody` hiện có sẽ `stripUnknown` và sanitize HTML cho string/array/object → phù hợp; **không** dùng `validateBody` cho query vì nó ghi đè `req.body`; viết thêm `validateQuery(schema)` tương tự (gán `req.query = value`, sanitize string nhẹ nếu cần). Có thể thêm `validateParams` hoặc middleware `uuidParam('id')` cho mọi route có `:id`.

### 6.5 Business rules & edge cases

| Tình huống | Hành vi |
|---|---|
| Chia sẻ recipe không thuộc user | 404 `Recipe not found` |
| Recipe bị xóa sau khi share | Post vẫn tồn tại với snapshot; `recipe_id=NULL`; `refresh_snapshot` trả 400 |
| Post `connections` xem bởi người chưa kết nối (none/pending/rejected) | 404 khi mở detail; không xuất hiện ở discover/connections/saved; không like/save/comment/import được |
| Vào profile cook khi chưa kết nối | Vẫn thấy các bài `public`; bài `connections` bị ẩn + gợi ý kết nối; hiện Accept/Decline nếu cook đã gửi lời mời cho viewer |
| Tự gửi lời mời kết nối cho mình | 400 `Cannot connect with yourself` |
| Gửi lời mời khi đã `accepted` | 409 `Already connected` |
| Gửi lời mời khi đã có row `pending` | 409 (message khác nhau tuỳ ai là requester); nếu người kia đã gửi mình thì FE hiện Accept/Decline |
| Người nhận Decline (`rejected`) | Lưu status `rejected`, không tạo notification; API trả `connection.status='none'` cho hai bên; người gửi được gửi lại (row cũ UPDATE về `pending`, không tạo trùng) |
| Respond connection không phải recipient | 403 `Not authorized` |
| Respond connection không tồn tại / không phải pending | 404 / 409 |
| Hủy khi `pending` | Chỉ requester được hủy (DELETE); recipient dùng respond `rejected` |
| Hủy kết nối khi `accepted` | Một trong hai bên được xóa row; bài `connections` của hai bên lập tức bị ẩn với nhau |
| Like/save lặp (double click) | Unique constraint + `ON CONFLICT DO NOTHING`; counters luôn khớp (transaction) |
| Tự like/comment | Cho phép hành động nhưng **không** tạo notification |
| Sửa/xóa post/comment của người khác | 403/404 |
| Reply vào reply (cấp 3) | 400 (chỉ hỗ trợ 1 cấp) |
| Reply với `parent_id` của post khác | 400 |
| Xóa comment cha | Soft delete cha; replies bị ẩn theo |
| Xóa post | Soft delete; biến mất khỏi feed/detail; like/save/comment giữ DB (có thể dọn định kỳ) |
| User bị xóa tài khoản | `ON DELETE CASCADE` xóa post/like/comment/connection/notification của họ; notification có actor bị xóa → `actor_id=NULL` |
| `limit` vượt 30 / `page` âm | Kẹp về [1, 30] và ≥1 |
| `sort` lạ | Fallback `recent` (không lỗi SQL) |
| Chuỗi tìm kiếm chứa `%`/`_` | Escape trước khi bọc `%...%` |

### 6.6 Security checklist

- [ ] Mọi route `/api/community*`, `/api/notifications*` gắn `authMiddleware` ở đầu router.
- [ ] Kiểm tra ownership bằng `WHERE id = $1 AND user_id = $2` trong mọi UPDATE/DELETE post/comment.
- [ ] Connection: chỉ `recipient_id` được respond; chỉ `requester_id` được hủy lời mời `pending`; chỉ người trong cuộc được hủy kết nối `accepted`; chặn tự kết nối và cặp trùng 2 chiều (unique index + check 2 chiều khi INSERT).
- [ ] Kiểm tra quyền xem post (visibility + connection `accepted`) trước khi trả detail hoặc cho like/save/import/comment.
- [ ] Không select `email`, `password_hash`, `reset_token` khi trả người dùng khác.
- [ ] Whitelist `sort`, `tab`, `visibility`, `status`, `type`; không nội suy input vào SQL.
- [ ] `validateBody` + `validateQuery` + `uuidParam` cho mọi request.
- [ ] `communityWriteLimiter` (ví dụ 30 request / 10 phút / user cho POST-PUT-PATCH-DELETE community, kể cả gửi lời mời kết nối để hạn chế spam) — đặt trong `middleware/security.js` hoặc router, tránh vượt `globalLimiter` 100 req/15 phút toàn cục.
- [ ] Không trả stack trace; `next(error)` về handler chung trong `server.js`.

### 6.7 Cấu trúc file backend mới

```
backend/
├── controllers/
│   ├── communityController.js        # feed, create/get/update/delete post, like, save, import
│   ├── communityCommentController.js # list/create/update/delete comment
│   ├── cookController.js             # cooks list/detail
│   ├── connectionController.js       # connect (gửi lời mời), respond, remove, list
│   └── notificationController.js     # list, unread-count, read, read-all
├── models/
│   ├── CommunityPost.js              # create, findById, findFeed, update, softDelete, toggleLike, toggleSave, getSnapshotForImport, canView
│   ├── CommunityComment.js           # listByPost, create, update, softDelete
│   ├── Connection.js                 # sendRequest, respond, remove, list, getRelation, getRelationMap, isConnected
│   └── Notification.js               # create(actor, recipient...), list, markRead, markAllRead, unreadCount
├── routes/
│   ├── community.js                  # /feed, /posts..., /comments..., /cooks..., /connections...
│   └── notifications.js              # /api/notifications
├── middleware/
│   └── schemas/communitySchemas.js   # Joi schemas (post, comment, connection, query, params)
├── utils/
│   └── recipeSnapshot.js             # buildRecipeSnapshot(recipe), mapSnapshotToRecipeCreate(snapshot)
└── migrations/community_schema.sql   # DDL cho DB đang chạy
```

Chỉnh sửa file hiện có:
- `backend/config/schema.sql`: thêm DDL mục 5.2 + trigger.
- `backend/server.js`: mount `app.use('/api/community', communityRoutes)`, `app.use('/api/notifications', notificationRoutes)` trước 404 handler.
- `backend/middleware/validate.js`: thêm `validateQuery` / `validateParams`.
- `backend/middleware/security.js`: thêm `communityWriteLimiter` (tuỳ chọn).
- `backend/controllers/recipeController.js`: tách `normalizeRecipePayload` ra `utils/recipePayload.js` để import dùng chung.
- `backend/run-migration.js` / `backend/package.json`: hỗ trợ chạy migration community (`migrate:community`).

---

## 7. Thiết kế Frontend

### 7.1 Routes (`frontend/src/App.jsx`)

| Route | Page | Ghi chú |
|---|---|---|
| `/community` | `pages/Community.jsx` | Feed + tabs + filters (bọc `ProtectedRoute`) |
| `/community/posts/:id` | `pages/CommunityPost.jsx` | Chi tiết bài chia sẻ + comments |
| `/community/cooks/:id` | `pages/CookProfile.jsx` | Profile công khai + nút kết nối |
| `/community/notifications` | `pages/Notifications.jsx` | Danh sách thông báo |

### 7.2 Pages

1. **`Community.jsx`** (bố cục giống `MyRecipes.jsx`: `<Sidebar />` + wrapper `max-w-7xl mx-auto px-4 ... py-8`, nền `bg-gray-50`)
   - Header: tiêu đề "Community" + subtitle + nút **"Share a Recipe"** (mở modal chọn recipe của tôi).
   - Tabs: `Discover` | `Connections` | `Saved` | `Cooks`.
   - Thanh lọc: search input, select cuisine, select difficulty, select dietary tag, sort `Newest`/`Popular`.
   - Feed: grid `md:grid-cols-2 lg:grid-cols-3` `PostCard`; trạng thái loading (spinner cam), rỗng (empty state + CTA), lỗi (`toast.error` + retry).
   - `Pagination` dùng lại (`color="orange"`).
   - Tab Cooks: grid `CookCard` + ô search riêng + filter chips `All` | `Requests (n)` | `Connected`.
     - `Requests`: gọi `GET /community/connections?type=incoming` (và `outgoing`) → mỗi lời mời đến có `Accept` / `Decline`; lời mời đã gửi có `Cancel`.
     - `Connected`: gọi `GET /community/connections?type=accepted` → danh sách người đã kết nối, nút `Disconnect`.
2. **`CommunityPost.jsx`**
   - Nạp `GET /community/posts/:id`; 404 → thông báo + link về `/community`.
   - Bố cục 2 cột (desktop): cột trái `RecipeSnapshot` (tên món, mô tả, metadata thời gian/khẩu phần/calo, tags, nguyên liệu, các bước, nutrition); cột phải: author card + `ConnectButton` (trạng thái kết nối với tác giả), nút Like/Save/Import, caption/body, `CommentSection`.
   - Nút **"Save to My Recipes"** gọi `/import` → toast + `navigate('/recipes/' + newId)`.
   - Nếu `viewer.is_author`: menu Edit (modal sửa) và Delete (`ConfirmDialog`, `variant="delete"`).
3. **`CookProfile.jsx`**
   - Header: avatar (img hoặc chữ cái đầu), tên, bio, stats (posts / connections), `ConnectButton` theo trạng thái kết nối:
     - `none` → **Connect** (mở `ConnectNoteModal`)
     - `pending` + `is_requester` → **Pending** (bấm để hủy lời mời)
     - `pending` + không phải requester → **Accept** / **Decline**
     - `accepted` → **Connected** (bấm để hủy kết nối)
   - Nếu có bài `connections` bị ẩn: dòng nhắc *"This cook has connections-only recipes. Connect to see them."*
   - Danh sách post được phép xem (`PostCard`).
4. **`Notifications.jsx`**
   - Danh sách item (actor + hành động + thời gian `formatDistanceToNow` từ `date-fns`), click → điều hướng tới post (like/comment/reply) hoặc cook profile (connection_request/connection_accepted) và mark read; nút "Mark all as read".
   - `Sidebar` thêm mục "Community" (icon `UsersRound`/`ChefHat`) và `NotificationBell` (badge chưa đọc, fetch khi mount + khi focus; polling nhẹ 60s tuỳ chọn).

### 7.3 Components mới (`frontend/src/components/community/`)

| Component | Props chính | Chức năng |
|---|---|---|
| `PostCard.jsx` | `post`, `onLike`, `onSave` | Card công thức: ảnh (nếu `image_url`) hoặc fallback, caption, author, tags cuisine/difficulty/dietary, meta thời gian/calo, stats like/comment/save, nút Like/Save (optimistic), link "View details" |
| `ShareRecipeModal.jsx` | `isOpen`, `onClose`, `recipes`, `presetRecipeId?`, `onShared` | Chọn recipe, caption, body, tags (chip), visibility radio `Public` / `Connections` (kèm chú thích *"Only people you're connected with can see this post"* cho `connections`), preview tên món; gọi `POST /community/posts` |
| `EditPostModal.jsx` | `post`, `isOpen`, `onClose`, `onUpdated` | Sửa caption/body/tags/visibility, checkbox "Refresh recipe snapshot" (`refresh_snapshot`) |
| `RecipeSnapshot.jsx` | `snapshot`, `compact?` | Render nguyên liệu, các bước, nutrition, tags |
| `CommentSection.jsx` | `postId`, `commentsCount`, `currentUser` | List comment + replies, form thêm, reply, sửa/xóa của mình |
| `CommentItem.jsx` | `comment`, `onReply`, `onEdit`, `onDelete` | 1 comment + replies |
| `ConnectButton.jsx` | `userId`, `connection`, `onChange` | Nút kết nối theo trạng thái: `Connect` / `Pending` (bấm hủy nếu mình là requester) / `Accept` + `Decline` (nếu họ gửi mình) / `Connected` (bấm hủy kết nối); nhãn tiếng Anh |
| `ConnectNoteModal.jsx` | `isOpen`, `onClose`, `userName`, `onConfirm`, `loading` | Modal ghi chú ngắn (tuỳ chọn, max 300 ký tự) trước khi gửi lời mời kết nối |
| `CookCard.jsx` | `cook` | Avatar chữ cái, tên, bio, stats (posts, connections), `ConnectButton` theo trạng thái kết nối |
| `FeedFilters.jsx` | `filters`, `onChange` | Search + select cuisine/difficulty/dietary + sort |
| `NotificationBell.jsx` | — | Icon chuông + badge chưa đọc |

Style: bám theme hiện tại (`bg-white rounded-xl border border-gray-200`, nút chính `bg-orange-500 hover:bg-orange-600 text-white`, active sidebar `bg-orange-100 text-orange-700`, text `gray-900/600/500`, badge `orange-100/700`), icon `lucide-react`, toast `react-hot-toast`, ngày giờ `date-fns`. Riêng nút `Connect` dùng tông cam chủ đạo; `Accept` xanh lá, `Decline` đỏ nhạt, `Pending` xám/amber, `Connected` xám (hover đỏ nhạt để hủy kết nối).

### 7.4 Điểm tích hợp với tính năng hiện có

| File | Thay đổi |
|---|---|
| `frontend/src/App.jsx` | Import + thêm 4 route `/community*` bọc `ProtectedRoute` |
| `frontend/src/components/Sidebar.jsx` | Thêm `SidebarNavLink` "Community", thêm `NotificationBell` cạnh avatar |
| `frontend/src/pages/RecipeDetail.jsx` | Thêm nút "Share to Community" ở cụm action; state mở `ShareRecipeModal` với `presetRecipeId = recipe.id` |
| `frontend/src/pages/MyRecipes.jsx` | (Tuỳ chọn) thêm icon Share nhỏ trên `RecipeCard` |
| `frontend/src/pages/RecipeGenerator.jsx` | (Tuỳ chọn) sau khi lưu recipe mới hiện CTA "Share now" |
| `frontend/src/services/api.js` | Không sửa bắt buộc; có thể thêm `communityService.js` để gom hàm gọi API |

Lưu ý gọi API:
- Dùng `api.get('/community/feed', { params: {...} })`; với POST không có body phải `api.post(url, {})` để đáp ứng `requireJsonContentType`.
- Với `PATCH` cũng phải gửi `Content-Type: application/json` (body `{ action }`).
- Nếu `avatar_url` null → dùng initial chữ cái (như `Sidebar.jsx`), không gọi dịch vụ ngoài.
- Khi một hành động kết nối thành công (Connect / Accept / Decline / Cancel / Disconnect), cập nhật state cục bộ từ `data.connection` trả về thay vì gọi lại toàn bộ danh sách; refresh trang vẫn đúng vì trạng thái lấy từ server.

### 7.5 Trạng thái UI/UX cần có

- **Loading:** spinner cam (`border-orange-500`) khi tải feed/detail.
- **Empty:** "No posts yet — share your first recipe!"; tab Saved rỗng: "Save posts to cook later"; tab Connections rỗng: gợi ý sang tab Cooks để gửi lời mời kết nối; tab Cooks rỗng: "No cooks found".
- **Error:** toast + inline notice; nút Retry.
- **Optimistic feedback:** like/save đổi trạng thái & đếm ngay, rollback nếu API lỗi. Nút kết nối hiển thị loading (spinner) trong lúc gọi API, disable tránh double click.
- **Phân quyền hiển thị:** ẩn Edit/Delete nếu không phải author.
- **Rõ nghĩa Connection 2 chiều:** nút đổi theo 4 trạng thái (`Connect`, `Pending`, `Accept/Decline`, `Connected`); card/profile hiện `Accept/Decline` khi đối phương đã gửi lời mời; gợi ý "Connect to see them" khi bài `connections` bị ẩn; chú thích visibility trong modal chia sẻ. Sau khi bị Decline, phía người gửi trở về `Connect` và có thể gửi lại.
- **Responsive:** mobile 1 cột; Sidebar mobile đã có sẵn.

---

## 8. Kế hoạch triển khai theo giai đoạn

### Phase 1A — Database & Backend API (ước lượng 2–3 ngày làm việc)

1. **DB**
   - [ ] Viết DDL mục 5.2 vào `backend/config/schema.sql` + chạy thử `npm run migrate` trên DB dev.
   - [ ] Tạo `backend/migrations/community_schema.sql`; cập nhật `run-migration.js` / `package.json` thêm `migrate:community`; chạy trên DB hiện có.
   - [ ] (Tuỳ chọn) Seed vài post demo trong `seed.js`.
2. **Utils & Validation**
   - [ ] `backend/utils/recipeSnapshot.js`: `buildRecipeSnapshot(recipe)`, `snapshotToRecipePayload(snapshot)`.
   - [ ] `backend/utils/recipePayload.js`: tách `normalizeRecipePayload`.
   - [ ] `backend/middleware/validate.js`: thêm `validateQuery`, `validateParams`/`uuidParam`.
   - [ ] `backend/middleware/schemas/communitySchemas.js`: các schema mục 6.4.
3. **Models** (raw SQL, transaction qua `db.pool.connect()`, giống `Recipe.create`)
   - [ ] `models/CommunityPost.js`: `create`, `findById`, `findFeed` (discover/connections/saved + filters + whitelist sort), `update`, `softDelete`, `toggleLike`, `toggleSave`, `getSnapshotForImport`, `canView`.
   - [ ] `models/CommunityComment.js`: `listByPost`, `create`, `update`, `softDelete`, đếm/kiểm tra parent.
   - [ ] `models/Connection.js`: `sendRequest` (INSERT hoặc UPDATE row `rejected`), `respond`, `remove`, `list` (incoming/outgoing/accepted), `getRelation`, `getRelationMap`, `isConnected`.
   - [ ] `models/Notification.js`: `create`, `listByUser`, `unreadCount`, `markRead`, `markAllRead`.
4. **Controllers**
   - [ ] `controllers/communityController.js`: 8 handler mục 6.2 (1–8).
   - [ ] `controllers/communityCommentController.js`: 4 handler (9–12).
   - [ ] `controllers/cookController.js`: 2 handler (13–14).
   - [ ] `controllers/connectionController.js`: 4 handler (15–18).
   - [ ] `controllers/notificationController.js`: 4 handler (19–22).
5. **Routes & server**
   - [ ] `routes/community.js`, `routes/notifications.js`; gắn `authMiddleware`, validate, rate limiter.
   - [ ] `server.js`: mount `/api/community`, `/api/notifications`.
6. **Smoke test thủ công** bằng curl/Postman: tạo post từ recipe, feed, like, save, import, comment, gửi lời mời → accept/reject → hủy kết nối, notification.

### Phase 1B — Frontend (ước lượng 2–3 ngày làm việc)

1. [ ] `components/community/PostCard.jsx` + `RecipeSnapshot.jsx` + `ConnectButton.jsx` + `ConnectNoteModal.jsx` + `CookCard.jsx`.
2. [ ] `pages/Community.jsx` (tabs, filters, feed, pagination, empty/loading/error, tab Cooks với Requests/Connected).
3. [ ] `components/community/ShareRecipeModal.jsx` + `EditPostModal.jsx`.
4. [ ] `pages/CommunityPost.jsx` + `CommentSection.jsx` + `CommentItem.jsx`.
5. [ ] `pages/CookProfile.jsx` (nút kết nối 4 trạng thái, gợi ý connections-only).
6. [ ] `pages/Notifications.jsx` + `NotificationBell.jsx`.
7. [ ] `App.jsx` routes; `Sidebar.jsx` nav; `RecipeDetail.jsx` nút Share.
8. [ ] Chạy `npm run lint`, `npm run build`; kiểm tra responsive desktop/mobile.

### Phase 1C — Testing, tài liệu, QA (ước lượng 1 ngày)

1. [ ] Dựng nền test backend trong `backend/__tests__/` (mục 9.1).
2. [ ] Manual QA checklist mục 9.2.
3. [ ] Cập nhật docs: `docs/PROJECT_STRUCTURE.md`, `docs/DATABASE_SCHEMA.md`, `docs/API_DOCUMENTATION.md`/`docs/api-reference.md`, `docs/USER_FLOWS.md`, `README.md`, `docs/tasks.md`.

### Phase 2 — DM 1-1 & Realtime (ước lượng 3–4 ngày) — chưa làm trong MVP

- **Dependencies cần duyệt:** backend `socket.io`; frontend `socket.io-client`.
- **Schema:**
  - `conversations (id, user_low_id, user_high_id, last_message_at, created_at, UNIQUE(user_low_id, user_high_id), CHECK (user_low_id < user_high_id))`.
  - `messages (id, conversation_id, sender_id, body, read_at, created_at, deleted_at)`, index `messages(conversation_id, created_at DESC)`.
  - `user_blocks (blocker_id, blocked_id, created_at, UNIQUE(blocker_id, blocked_id), CHECK (blocker_id <> blocked_id))`.
- **Gate nhắn tin:** không bị block; cho phép nếu **đã có connection `accepted`** hoặc đã từng có hội thoại; kiểm tra ở mọi endpoint.
- **REST:** `GET /api/messages/conversations`, `GET /api/messages/:conversationId?before=`, `POST /api/messages/:userId`, `POST /api/messages/:conversationId/read`, `POST /api/community/cooks/:id/block`, `DELETE /api/community/cooks/:id/block`.
- **Socket:** `http.createServer(app)` trong `server.js`; xác thực JWT ở handshake; room `user:<uuid>`; emit `message:new`, `typing:start|stop`, `message:read`, `notification:new`; CORS dùng `allowedOrigins` hiện có; frontend thêm `VITE_SOCKET_URL` (mặc định `VITE_API_URL` bỏ `/api`), `socket.js` singleton như JAT; fallback polling 15–30s nếu socket lỗi.
- **UI:** `ChatWidget.jsx` (drawer phải dưới, danh sách hội thoại + cửa sổ chat, typing indicator, unread badge), nút "Message" trên `CookProfile`/`CommunityPost` khi đủ điều kiện (đã `accepted`); trang `/community/messages`; nút Block/Unblock.

### Phase 3 — Nhóm chủ đề & nâng cao (ước lượng 5+ ngày) — tuỳ chọn

- `groups`, `group_members`, `group_join_requests` rút gọn từ ue-connect (bỏ events/resources/suggestions/RBAC chi tiết); `community_posts.group_id` nullable; feed lọc theo group; role nhóm `owner|moderator|member` (chỉ trong phạm vi nhóm); join policy `open|approval_required`.
- Full-text search: `tsvector` + GIN + `ts_rank` (lưu ý tiếng Việt cần `unaccent`/dictionary).
- Upload ảnh (S3/Cloudinary + multer), bộ sưu tập, chia sẻ meal plan, email digest.

---

## 9. Testing & Acceptance Criteria

### 9.1 Backend tests (Jest + Supertest)

> Hiện `backend` có `jest.config.js` + `npm test` nhưng chưa có test nào; tạo `backend/__tests__/community.test.js` (và `community.validation.test.js` không cần DB). Chiến lược DB test: PostgreSQL test riêng (`TEST_DATABASE_URL`) hoặc chạy trong transaction rollback; nếu CI chưa có DB thì tối thiểu test unit cho Joi schema + helper `buildRecipeSnapshot` + kiểm tra route trả 401 khi thiếu token.

Danh sách case bắt buộc:

1. **Auth:** tất cả endpoint trả 401 khi không có token.
2. **Share post:** tạo post từ recipe của mình → 201, snapshot khớp recipe, counters = 0; `visibility` mặc định `public`, nhận `public`/`connections`, giá trị khác → 400; `recipe_id` của user khác/không tồn tại → 404; thiếu `caption`/`recipe_id` → 400 kèm `errors`; `tags` > 5 hoặc caption > 200 → 400.
3. **Feed:** discover chỉ có post `public`, `published`, chưa xóa; post `connections` không xuất hiện ở discover với người chưa kết nối; sau khi connection `accepted` → xuất hiện ở tab `connections` của cả hai bên; khi chỉ `pending`/`rejected` → không xuất hiện; chính tác giả xem được ở detail; tab saved chỉ trả post viewer đã save và chỉ post viewer được xem; filters search/cuisine/difficulty/dietary/max_total_time lọc đúng; `sort=popular` đúng; `sort` lạ fallback; `limit=100` kẹp 30; `page=0` → 1.
4. **Post detail/update/delete:** detail trả đủ snapshot + viewer state (gồm `connection`); người khác PUT/DELETE → 403/404; owner sửa caption/tags; `refresh_snapshot` cập nhật snapshot; recipe đã xóa → 400; delete post → ẩn khỏi feed, GET detail 404; bài `connections` với người chưa kết nối → 404.
5. **Like/Save toggle:** like lần 1 `liked=true, likes_count=1`; lần 2 `liked=false, likes_count=0`; gọi đồng thời không tạo bản ghi trùng; like post không được xem → 404; notification `post_like` cho tác giả; tự like không tạo notification.
6. **Import recipe:** tạo recipe mới thuộc user hiện tại đủ ingredients/nutrition/instructions; recipe gốc không đổi; import post `connections` khi chưa kết nối → 404.
7. **Comments:** tạo comment → 201, `comments_count` +1; reply hợp lệ → 201 + notification `comment_reply`; `parent_id` không tồn tại/khác post/là reply cấp 2 → 400; sửa/xóa comment người khác → 403/404; xóa comment mình → ẩn, giảm `comments_count` nếu top-level, replies ẩn theo; body rỗng/>1000 → 400.
8. **Connections / Cooks:**
   - Gửi lời mời → 201, row `pending`, notification `connection_request` cho người nhận; tự gửi cho mình → 400; gửi lại khi đang `pending` → 409 (cả 2 chiều); khi đã `accepted` → 409.
   - Recipient accept → `accepted`, `responded_at` có giá trị, notification `connection_accepted` cho requester; recipient reject → `rejected`, không tạo notification; API `GET /cooks/:id` trả `connection.status='none'` cho requester sau khi bị reject; requester gửi lại → row cũ chuyển về `pending` (không tạo row thứ 2, unique index giữ).
   - Non-recipient gọi respond → 403; respond row không tồn tại → 404; respond row đã `accepted`/`rejected` → 409.
   - Hủy `pending` bởi requester → 200; bởi recipient/người khác → 403/404; hủy kết nối `accepted` bởi một trong hai bên → 200, sau đó bài `connections` của nhau bị ẩn; `GET /connections` phân loại `incoming`/`outgoing`/`accepted` đúng.
   - `GET /cooks` không chứa `email`, `password_hash`; tìm kiếm theo tên; `GET /cooks/:id` trả `connection` đúng chiều (`is_requester`), `posts` chỉ gồm bài được phép xem, có cờ `has_hidden_connections_posts` khi phù hợp; `connections_count` đúng.
9. **Notifications:** list + unread-count + mark read (không đọc được thông báo người khác → 404) + read-all.
10. **Validation params:** UUID sai định dạng → 400 (không phải 500).

### 9.2 Manual QA checklist (UI)

- [ ] Từ `/recipes/:id` bấm "Share to Community" → modal hiện đúng tên món; chọn `Public` hoặc `Connections`; submit → toast + post xuất hiện đầu feed discover (với `public`).
- [ ] Sửa recipe gốc sau khi share → post giữ snapshot cũ; bấm "Refresh recipe snapshot" trong Edit modal → snapshot đổi.
- [ ] Like/save trên card và detail cập nhật đếm tức thì; refresh trang giữ nguyên trạng thái.
- [ ] Import → nhảy tới `/recipes/:newId`, recipe hiển thị đủ nguyên liệu/dinh dưỡng; xuất hiện trong `/recipes`.
- [ ] Kết nối 2 chiều: A bấm Connect trên card B → nhập note (tuỳ chọn) → nút A thành `Pending`; tài khoản B thấy `Accept` / `Decline` trên card/profile A.
  - B bấm Accept → cả hai thành `Connected`; tab `Connections` của A có bài của B và ngược lại.
  - B bấm Decline → phía A trở về `Connect`, gửi lại được; không có thông báo nào cho việc từ chối.
  - A bấm `Pending` → hủy lời mời; bấm `Connected` → hủy kết nối, cả hai không còn thấy bài `connections` của nhau.
- [ ] Post `connections`: tài khoản B chưa kết nối A không thấy ở discover, mở URL trực tiếp báo không tìm thấy; vào trang A thấy gợi ý *"This cook has connections-only recipes. Connect to see them."*; sau khi kết nối → B thấy bài trong tab `Connections` và mở detail được.
- [ ] Comment/reply/edit/delete hoạt động; đếm comment đúng; reply lồng 1 cấp.
- [ ] Xóa post: dùng `ConfirmDialog`, biến mất khỏi feed, mở lại URL cũ ra thông báo không tìm thấy.
- [ ] Chuông thông báo: badge tăng sau khi user khác like/comment, gửi lời mời kết nối, hoặc chấp nhận lời mời; đánh dấu đọc giảm badge; click điều hướng đúng post/cook profile.
- [ ] Responsive 375px / 768px / 1280px; không tràn ngang; Sidebar mobile hoạt động.
- [ ] `npm run lint` và `npm run build` frontend pass; backend `npm test` pass.

### 9.3 Definition of Done (Phase 1)

- [ ] DB migration chạy được cả DB mới (`schema.sql`) lẫn DB đang chạy (`community_schema.sql`); không có cột `role`, không có bảng `user_follows`.
- [ ] 22 endpoint Phase 1 hoạt động đúng contract, có validate + phân quyền + trả lỗi chuẩn envelope.
- [ ] Luồng connection 2 chiều đầy đủ: gửi lời mời, accept, reject, gửi lại sau reject, hủy lời mời, hủy kết nối; quyền xem bài `connections` đúng ở feed/detail/profile/import/comment.
- [ ] 4 trang + 11 component FE hoàn chỉnh, tích hợp Sidebar/App/RecipeDetail; không lỗi console; build/lint pass.
- [ ] Bộ test backend Phase 1 pass; checklist QA thủ công pass.
- [ ] Tài liệu API/DB/cấu trúc được cập nhật; không có thông tin nhạy cảm (email/password) bị lộ qua API community.

---

## 10. Rủi ro & lưu ý

| Rủi ro | Mức độ | Giảm thiểu |
|---|---|---|
| Bê nguyên scope ue-connect → phình to, trễ hạn | Cao | Giữ đúng MVP mục 3.2; chỉ tham chiếu mô hình dữ liệu, không bê tính năng |
| `migrate.js` chỉ chạy `config/schema.sql`; DB production không tự có bảng mới | Cao | Bổ sung `migrations/community_schema.sql` + script chạy riêng; nhắc chạy trước khi deploy |
| `requireJsonContentType` chặn POST/PATCH thiếu JSON header | Trung bình | Luôn gọi `api.post(url, {})` / `api.patch(url, body)` đúng cách |
| `validateBody` không áp dụng cho query → lỗi/bỏ qua filter | Trung bình | Thêm `validateQuery`; controller parse an toàn |
| Lỗi UUID không hợp lệ gây 500 từ PostgreSQL | Trung bình | `uuidParam`/`validateParams` cho mọi `:id` |
| Đếm like/save/comment lệch do race condition | Trung bình | Transaction + unique + `ON CONFLICT DO NOTHING`; có thể thêm câu lệnh reconcile sau này |
| Tạo connection trùng 2 chiều (A→B và B→A) hoặc trùng sau khi reject | Trung bình | Unique index theo cặp không thứ tự `(LEAST, GREATEST)` + tìm row theo cả 2 chiều trước khi INSERT; row `rejected` được UPDATE về `pending` |
| Người dùng bối rối vì không còn follow 1 chiều / không biết lời mời đang chờ | Trung bình | Nút kết nối 4 trạng thái rõ ràng; khu vực Requests trong tab Cooks; thông báo `connection_request`/`connection_accepted`; gợi ý khi bài `connections` bị ẩn |
| Spam lời mời kết nối / spam tương tác | Trung bình | `communityWriteLimiter` theo user; chưa có block trong Phase 1 (block ở Phase 2); có thể thêm giới hạn số lời mời đang chờ nếu cần |
| Lộ dữ liệu cá nhân (`email`) | Cao | Query chiếu cột cố định; test case kiểm tra response không có email |
| Post snapshot làm lộ recipe riêng tư ngoài ý muốn | Trung bình | Chỉ tạo post khi user chủ động; snapshot chỉ chứa nội dung công thức; hiển thị rõ visibility trước khi đăng |
| `globalLimiter` 100 req/15 phút bị bão bởi thao tác feed/like | Trung bình | Tối ưu số request (gộp viewer state + connection state vào feed), cân nhắc nâng limit cho GET hoặc limiter riêng |
| Realtime Phase 2 trên Render free (ngủ/spin-down) hoặc Vercel → WS | Trung bình | Fallback polling; cấu hình `VITE_SOCKET_URL`, CORS whitelist |
| Chưa có nền test backend | Trung bình | Dựng test cho community trước khi mở rộng; không cần refactor toàn bộ |

---

## 11. Giả định khi triển khai (có thể điều chỉnh nếu cần)

| # | Giả định | Ghi chú |
|---|---|---|
| 1 | UI Phase 1 dùng nhãn tiếng Anh | Nhất quán với app hiện tại; i18n để sau |
| 2 | Reply comment giới hạn 1 cấp | Đủ dùng, tránh render cây phức tạp |
| 3 | "Bạn bè" = connection đã `accepted` | Chỉ dùng để gate DM ở Phase 2, không có bảng riêng |
| 4 | Chỉ user đã đăng ký mới xem được Community (không có trang public cho khách) | Đơn giản, bảo mật hơn; có thể mở public sau nếu muốn |
| 5 | Import recipe không giới hạn số lần | Có thể thêm `imported_from_post_id` nếu cần chống trùng |
| 6 | Lời mời bị từ chối được phép gửi lại | API coi row `rejected` như `none`; gửi lại sẽ tái sử dụng row cũ (về `pending`), không tạo row mới |
| 7 | Hủy kết nối = xóa row (hard delete) | Không lưu lịch sử kết nối; hai bên trở lại như chưa từng kết nối |
| 8 | `bio`/`avatar_url` chỉ hiển thị ở MVP | Chưa có API/UI chỉnh sửa hồ sơ; đặt qua seed/SQL nếu muốn, mặc định NULL và avatar fallback chữ cái đầu |

---

## 12. Phụ lục: mapping tính năng tham chiếu → Recipe-Generator

| Tính năng tham chiếu | Nguồn | Áp dụng vào Recipe-Generator | Giai đoạn |
|---|---|---|---|
| Member directory + search | JAT `Community.jsx` / `MemberCard` | Tab "Cooks" + `CookCard` (ẩn email) | Phase 1 |
| Connect request/accept/reject + bulk status | JAT `connectionController`, `ConnectButton` | **Giữ nguyên mô hình connection 2 chiều**: `connections` (pending/accepted/rejected) + `ConnectButton`/`ConnectNoteModal`; trạng thái kết nối gộp vào feed/cooks query | Phase 1 |
| Chat realtime + unread | JAT `ChatPanel` + socket | DM + Socket.IO + polling fallback (gate bằng connection `accepted`) | Phase 2 |
| Experience post + helpful + comments | JAT `interviewExperience*`, `ExperienceCard`, `ShareModal` | **Recipe post** + like/save/import/comment | Phase 1 |
| Feed post chuẩn hóa (like/save/edit/delete) | ue-connect `Post`, `PostLike`, `PostSave` | `community_posts`, `post_likes`, `post_saves` | Phase 1 |
| Comments có `parent_id` | ue-connect `Comment` | `post_comments.parent_id` (1 cấp) | Phase 1 |
| UserFollow | ue-connect `UserFollow` | Không áp dụng (đã chọn connection 2 chiều theo JAT) | — |
| Notifications | cả hai | `notifications` + bell/page | Phase 1 (realtime Phase 2) |
| Communities/Clubs, join policy, roles, join requests | ue-connect `Community*` | Rút gọn thành Groups (owner/moderator/member, open/approval) | Phase 3 |
| Conversations/messages/participants/status | ue-connect `Conversation*`, `Message*` | `conversations` + `messages` đơn giản | Phase 2 |
| Blocked users | ue-connect `BlockedUser` | `user_blocks` (người dùng tự chặn, phục vụ DM) | Phase 2 |
| Events/RSVP, Resources, Suggestions, Mentor, Opportunity, PermissionGrant | ue-connect | **Không áp dụng** | — |

---

**Kết luận:** MVP Phase 1 gồm 6 bảng mới (`connections`, `community_posts`, `post_likes`, `post_saves`, `post_comments`, `notifications`) + 2 cột `users` (`bio`, `avatar_url`), 22 endpoint, 4 trang và 11 component — khối lượng vừa sức cho một dự án môn học/đồ án, giữ đúng tinh thần ứng dụng nấu ăn và không phá vỡ kiến trúc hiện có. Quan hệ người dùng dùng **Connection 2 chiều** (gửi lời mời → `pending` → `accepted` / `rejected`, có hủy lời mời, từ chối và gửi lại), có **cả bookmark lẫn import recipe**; còn **DM 1-1 + Socket.IO + block user** được tách sang Phase 2 để giảm rủi ro.
