# Tóm tắt thay đổi — GourmetAI Community (Phase 1 MVP)

Ngày thực hiện: 2026-12-21
Phạm vi: triển khai Phase 1 – MVP "GourmetAI Community" theo `community-feature-plan.md` (kết nối 2 chiều `pending / accepted / rejected`, chia sẻ recipe dạng snapshot, like/save/comment/reply 1 cấp/import, cooks & connections, thông báo in-app).

> Lưu ý về nguyên tắc "chỉ thêm, không sửa code cũ": toàn bộ code nghiệp vụ mới nằm trong các file mới. Các file cũ chỉ được **chèn thêm** import / route / DDL / nút giao diện / script; không xóa hay đổi logic hiện có. Danh sách chỉnh sửa nhỏ này được ghi rõ ở mục 2.

---

## 1. File mới thêm

### Backend (`Recipe-Generator/backend/`)

| File | Chức năng |
|---|---|
| `migrations/community_schema.sql` | Migration Phase 1 (idempotent): thêm `users.bio` (không dùng `avatar_url`); tạo bảng `connections`, `community_posts`, `post_likes`, `post_saves`, `post_comments`, `notifications`; unique index cặp kết nối 2 chiều; GIN index tags; trigger `updated_at` (tái sử dụng `update_updated_at_column()`). |
| `migrate-community.js` | Script chạy riêng migration community (dùng bởi `npm run migrate:community`), có SSL cho Neon. |
| `utils/recipePayload.js` | Bản sao helper `normalizeRecipePayload` (không sửa `recipeController.js`) để chuẩn hóa recipe khi import từ snapshot. |
| `utils/recipeSnapshot.js` | `buildRecipeSnapshot(recipe)` (luôn build server-side từ DB) và `snapshotToRecipePayload(snapshot)`. |
| `middleware/communityRateLimit.js` | `communityWriteLimiter`: giới hạn thao tác ghi community/notifications (120 req / 10 phút / user hoặc IP; bỏ qua GET/HEAD/OPTIONS và môi trường test). |
| `middleware/schemas/communitySchemas.js` | Joi schemas: `createPostSchema`, `updatePostSchema`, `feedQuerySchema`, `createCommentSchema`, `updateCommentSchema`, `connectRequestSchema`, `respondConnectionSchema`, `connectionsQuerySchema`, `cooksQuerySchema`, `paginationQuerySchema`, `notificationsQuerySchema`; clamp page/limit, whitelist sort/tab/type/visibility, tags lowercase + dedupe tối đa 5. |
| `models/CommunityPost.js` | Tạo post, feed (`discover / connections / saved`), filter/search (escape `%`, `_`), sort `recent / popular`, visibility rule (`public` / `connections`), update, soft delete, toggle like/save trong transaction, đồng bộ counters, tạo notification. |
| `models/CommunityComment.js` | Danh sách comment + replies 1 cấp, tạo comment/reply (kiểm tra `parent_id` cùng post, chặn reply cấp 2), sửa/xóa mềm, cập nhật `comments_count` (xóa comment cha giảm cả replies). |
| `models/Connection.js` | `getRelation`, `getRelationMap`, `isConnected`, `sendRequest` (tạo mới / reuse row `rejected` → `pending`, chống trùng 2 chiều, chặn tự kết nối), `respond`, `remove` (hard delete; phân quyền requester/recipient), `list` (`incoming / outgoing / accepted`). Row `rejected` được chuẩn hóa thành `none` ở API. |
| `models/Notification.js` | Tạo notification (bỏ qua self-action), danh sách + phân trang + lọc `unread`, đếm chưa đọc, mark read, mark all read. |
| `controllers/communityController.js` | Feed, tạo/xem/sửa/xóa post, like, save, import (tạo recipe mới cho user hiện tại từ snapshot). |
| `controllers/communityCommentController.js` | List/create/update/delete comment. |
| `controllers/cookController.js` | `GET /cooks` (chỉ user có ít nhất 1 post public, kèm `posts_count`, `connections_count`, `connection`), `GET /cooks/:id` (profile, posts được phép xem, `has_hidden_connections_posts`). |
| `controllers/connectionController.js` | Gửi lời mời, phản hồi (`accepted` / `rejected`), hủy lời mời / hủy kết nối, danh sách connections. |
| `controllers/notificationController.js` | List notifications, unread-count, mark read, mark all read. |
| `routes/community.js` | Router `/api/community` (authMiddleware + communityWriteLimiter + validateBody/validateQuery/uuidParam). |
| `routes/notifications.js` | Router `/api/notifications` (authMiddleware + communityWriteLimiter + uuidParam). |
| `__tests__/community.test.js` | Unit tests Joi schemas, `validateQuery`/`uuidParam`, snapshot↔import roundtrip, kiểm tra 401 cho các route community/notifications. |

### Frontend (`Recipe-Generator/frontend/src/`)

| File | Chức năng |
|---|---|
| `services/communityService.js` | Gom toàn bộ hàm gọi API community/notifications (dùng `api` sẵn có; POST/PATCH gửi JSON body) + `notifyBellRefresh()`. |
| `components/community/PostCard.jsx` | Card post: ảnh/fallback, author, caption, tags, meta thời gian/khẩu phần/calo, nút Like/Save optimistic, số lượt thích/comment/save, link chi tiết. |
| `components/community/RecipeSnapshot.jsx` | Render snapshot công thức: header, tags, ingredients, instructions, nutrition. |
| `components/community/ShareRecipeModal.jsx` | Modal chọn recipe, caption, notes, tags (comma, max 5), chọn visibility `Public` / `Connections` kèm giải thích; hỗ trợ `presetRecipeId` và danh sách `recipes` truyền vào. |
| `components/community/EditPostModal.jsx` | Sửa caption/body/tags/visibility, checkbox "Refresh recipe snapshot". |
| `components/community/CommentSection.jsx` | Tải danh sách comment, form thêm comment, reply, sửa, xóa (ConfirmDialog), cập nhật `comments_count` qua callback. |
| `components/community/CommentItem.jsx` | Hiển thị 1 comment + replies, thời gian `formatDistanceToNow`, nút Reply/Edit/Delete cho chủ comment. |
| `components/community/ConnectButton.jsx` | Nút kết nối theo trạng thái: `Connect` (mở modal ghi chú) / `Pending` (bấm hủy nếu mình gửi) / `Accept` + `Decline` (nếu đối phương gửi) / `Connected` (bấm hủy kết nối). Có loading/disable chống double click. |
| `components/community/ConnectNoteModal.jsx` | Modal nhập ghi chú ngắn (tối đa 300 ký tự) trước khi gửi lời mời. |
| `components/community/CookCard.jsx` | Card đầu bếp: avatar chữ cái đầu, tên, bio, số recipes/connections, nút kết nối. |
| `components/community/FeedFilters.jsx` | Ô search + select cuisine/difficulty/dietary/sort + max total time. |
| `components/community/NotificationBell.jsx` | Chuông thông báo + badge chưa đọc; tự làm mới khi mount, focus, sự kiện `notifications:refresh`, polling nhẹ 60s. |
| `pages/Community.jsx` | Trang `/community`: tabs `Discover / Connections / Saved / Cooks`, filters, grid PostCard, phân trang, empty/loading/error states; tab Cooks có chips `All / Requests (n) / Connected` và xử lý lời mời/kết nối. |
| `pages/CommunityPost.jsx` | Trang `/community/posts/:id`: snapshot công thức, author card + ConnectButton, Like/Save, Import "Save to My Recipes", Edit/Delete cho author, CommentSection; xử lý 404/không có quyền xem. |
| `pages/CookProfile.jsx` | Trang `/community/cooks/:id`: profile, stats, ConnectButton, gợi ý "This cook has connections-only recipes. Connect to see them.", danh sách post được phép xem. |
| `pages/Notifications.jsx` | Trang `/community/notifications`: danh sách thông báo, lọc unread, mark read khi click + điều hướng đúng post/cook, Mark all as read, phân trang. |

---

## 2. File hiện có được chỉnh sửa (chỉ chèn thêm)

| File | Thay đổi |
|---|---|
| `backend/config/schema.sql` | **Append** DDL Phase 1 (bảng + index + trigger) vào cuối file; không sửa DDL cũ. |
| `backend/middleware/validate.js` | **Append** thêm `validateQuery(schema)`, `uuidParam(paramName)`, `validateParams(schema)`; giữ nguyên `validateBody` và `commonRules`. |
| `backend/server.js` | Thêm import `communityRoutes`, `notificationRoutes` và mount `/api/community`, `/api/notifications` trước 404 handler. |
| `backend/package.json` | Thêm script `"migrate:community": "node migrate-community.js"`. |
| `frontend/src/App.jsx` | Thêm import 4 page và 4 route được bọc `ProtectedRoute`: `/community`, `/community/posts/:id`, `/community/cooks/:id`, `/community/notifications` (đặt trước route mặc định `*`). |
| `frontend/src/components/Sidebar.jsx` | Thêm link điều hướng "Community" (icon `UsersRound`), thêm `NotificationBell` cạnh khu vực avatar (desktop + mobile). Chỉ bọc thêm thẻ `div`, không đổi logic cũ. |
| `frontend/src/pages/RecipeDetail.jsx` | Thêm nút **"Share to Community"** cạnh nút xóa, state mở `ShareRecipeModal` với `presetRecipeId={recipe.id}`; sau khi chia sẻ điều hướng tới `/community/posts/:id`. |

Không sửa: `recipeController.js`, `api.js`, `AuthContext`, các trang/route cũ khác. Không thêm dependency mới.

---

## 3. Database & Migration

- Đã thêm DDL vào `backend/config/schema.sql` (cho DB mới chạy `npm run migrate`).
- Đã tạo `backend/migrations/community_schema.sql` (idempotent, chạy an toàn nhiều lần).
- Đã chạy thành công `npm run migrate:community` trên DB cấu hình trong `backend/.env` (các bảng `connections`, `community_posts`, `post_likes`, `post_saves`, `post_comments`, `notifications` và cột `users.bio` đã sẵn sàng).
- Migration tái sử dụng hàm `update_updated_at_column()` có sẵn; có `CREATE OR REPLACE FUNCTION` để đảm bảo chạy độc lập được.
- Ràng buộc quan trọng:
  - `connections`: `CHECK (requester_id <> recipient_id)`, `status IN ('pending','accepted','rejected')`, unique index trên cặp không thứ tự `(LEAST(...), GREATEST(...))`.
  - `community_posts`: `visibility IN ('public','connections')`, `status IN ('published','hidden','removed')`; `recipe_id ... ON DELETE SET NULL` để post vẫn giữ snapshot khi recipe gốc bị xóa.
  - `notifications.type IN ('post_like','post_comment','comment_reply','connection_request','connection_accepted')`.

---

## 4. API đã triển khai (22 endpoint)

Base: `/api/community` và `/api/notifications` (tất cả yêu cầu JWT Bearer).

- Feed & posts: `GET /community/feed`, `POST /community/posts`, `GET /community/posts/:id`, `PUT /community/posts/:id`, `DELETE /community/posts/:id`, `POST /community/posts/:id/like`, `POST /community/posts/:id/save`, `POST /community/posts/:id/import`.
- Comments: `GET/POST /community/posts/:id/comments`, `PUT/DELETE /community/comments/:id`.
- Cooks & connections: `GET /community/cooks`, `GET /community/cooks/:id`, `POST /community/cooks/:id/connect`, `GET /community/connections`, `PATCH /community/connections/:id/respond`, `DELETE /community/connections/:id`.
- Notifications: `GET /notifications`, `GET /notifications/unread-count`, `POST /notifications/:id/read`, `POST /notifications/read-all`.

Đặc điểm đã kiểm thử:
- Snapshot luôn build từ DB (`Recipe.findById(recipe_id, req.user.id)`), client không gửi snapshot.
- Post `connections` chỉ hiển thị với author hoặc user có connection `accepted`; người khác nhận `404` khi xem/like/save/comment/import.
- Tab `Discover` chỉ post public; `Connections` gồm post public + connections của người đã kết nối; `Saved` chỉ post viewer đã lưu và còn quyền xem.
- Kết nối 2 chiều: `pending` (requester/recipient), `accepted`, `rejected` → API trả `none`; gửi lại sau khi bị từ chối sẽ reuse row cũ (UPDATE về `pending`, không tạo trùng). Hủy `pending` chỉ requester; hủy `accepted` một trong hai bên; row `rejected` requester xóa được.
- Notifications không tạo khi tự like/comment; reject không tạo notification; `connection_accepted` gửi cho requester; `comment_reply` gửi cho chủ comment cha.
- Comment chỉ reply 1 cấp; `parent_id` phải cùng post; xóa comment cha ẩn replies và trừ đúng `comments_count`.
- Validate Joi + `uuidParam` (UUID sai trả 400 thay vì lỗi SQL 500); search escape `%`/`_`; `limit` kẹp 1–30, `page` ≥ 1; sort/tab/visibility/type whitelist.
- Response không trả `email`, `password_hash`, `reset_token` của người dùng khác.
- Rate limit ghi community bật; vượt giới hạn trả 429.

---

## 5. Kết quả kiểm thử

| Hạng mục | Kết quả |
|---|---|
| Backend unit tests (`cd backend && npm test`) | **PASS** — 13 test files, 124 tests passed (bao gồm `__tests__/community.test.js`). |
| Backend integration smoke test với DB thật (script tạm, đã xóa sau khi chạy) | **PASS** — đã kiểm tra: tạo post public/connections, ẩn/hiện theo visibility, feed discover/connections/saved, search escape `%`/`_`, filters + sort popular, cooks list/detail, gửi lời mời/trùng chiều/tự kết nối, reject → none → gửi lại reuse row, cancel pending, accept, Already connected, disconnect, like/unlike/save, comment/reply cấp 2 bị chặn, sửa/xóa comment & decrement counter, import recipe, refresh_snapshot, thông báo + mark read/read-all, soft delete post, 401/403/404/409/400 cho các case phân quyền và input sai. |
| Frontend ESLint (`cd frontend && npm run lint`) | **PASS** — 0 errors; còn 8 warnings có sẵn từ các file cũ (không phải file mới). |
| Frontend production build (`cd frontend && npm run build`) | **PASS** — Vite build thành công. |

---

## 6. Cách chạy / sử dụng

```bash
# Backend
cd Recipe-Generator/backend
npm run migrate:community   # chỉ cần chạy 1 lần cho DB hiện có (idempotent)
npm run dev                 # hoặc npm start
npm test                    # chạy Vitest

# Frontend
cd Recipe-Generator/frontend
npm run dev                 # mở http://localhost:5173
npm run lint
npm run build
```

Đường dẫn UI mới:
- `/community` — Feed 4 tab: Discover / Connections / Saved / Cooks.
- `/community/posts/:id` — Chi tiết bài chia sẻ + comments + import.
- `/community/cooks/:id` — Profile đầu bếp + kết nối.
- `/community/notifications` — Danh sách thông báo.
- Nút **"Share to Community"** xuất hiện trên trang chi tiết recipe (`/recipes/:id`) và nút **"Share a Recipe"** trên trang Community.
- Chuông thông báo + badge chưa đọc nằm trên Sidebar; mục "Community" đã được thêm vào menu.

---

## 7. Chưa nằm trong Phase 1 (không triển khai)

- Không Socket.IO / realtime; không DM 1-1 (conversations/messages); không nhóm; không upload ảnh; không bảng `user_blocks`; không cột `role`; không bảng `user_follows`; không follow 1 chiều; không lộ email.
- Không thêm dependency mới cho frontend/backend.
- Không sửa các phần khác ngoài phạm vi Community Phase 1.

---

## 8. Bổ sung sau Phase 1

### Chỉnh sửa bio người dùng
- **Backend**
  - `backend/middleware/schemas/userSchemas.js`: `updateProfileSchema` nhận thêm `bio` (string, trim, cho phép rỗng để xóa bio, tối đa 280 ký tự); `.or('name', 'email', 'bio')`.
  - `backend/models/User.js`: `findById` trả thêm `bio`; `update` cập nhật `bio = COALESCE($3, bio)` và trả `bio` trong kết quả.
  - `backend/controllers/userController.js`: `updateProfile` đọc `bio` từ `req.body` và truyền vào `User.update`.
  - Không cần migration mới (cột `users.bio VARCHAR(280)` đã có từ migration community).
- **Frontend**
  - `frontend/src/pages/Setting.jsx`: thêm textarea **Bio** (tối đa 280 ký tự, có bộ đếm `x/280`) trong mục Profile Information; load `bio` từ `GET /users/profile`; gửi `{ name, bio }` khi Save Profile.
  - `frontend/src/pages/CookProfile.jsx`: khi xem profile của chính mình hiển thị link **Edit bio** cạnh tên → điều hướng sang `/setting`.
- **Kiểm thử**
  - Thêm `backend/__tests__/userProfile.test.js` kiểm tra schema bio (trim, rỗng, 280/281 ký tự, bắt buộc ít nhất 1 trường).
  - Backend `npm test`: 14 files / 129 tests pass; frontend `npm run lint` 0 errors, `npm run build` thành công.

### Các điều chỉnh nhỏ khác
- Caption bài chia sẻ: tối đa 200 ký tự, không bắt buộc, không yêu cầu tối thiểu 3 ký tự.
- Bỏ dropdown lọc **All Diets** khỏi FeedFilters (backend vẫn hỗ trợ query `dietary_tag`).
- `ConnectButton`: tách badge **Pending** và nút **Cancel** riêng; style lại Accept/Decline/Cancel/Connected theo tông cam + viền xám của web.

### Sửa lỗi sau rà soát
- Link **Edit bio** ở `CookProfile.jsx` dùng `/setting`, khớp với route Settings trong `App.jsx`.
- `backend/utils/recipePayload.js`: `normalizeRecipePayload` giữ lại `image_url`, nên recipe import từ Community không bị mất ảnh.
- `CookProfile.jsx`: sau khi Accept/Disconnect/Cancel đều refetch profile (silent) và ẩn ngay post `connections` khi không còn kết nối; `CommunityPost.jsx` refetch post nếu rời kết nối khi đang xem post connections-only.
- `cookController.js`: `stats.posts_count` chỉ đếm post public với người chưa kết nối; đếm tất cả post published với chính chủ/người đã kết nối.
- `Connection.js` + `connectionController.js`: gửi kết nối tới user không tồn tại trả 404 `User not found` thay vì 500.
- `Notification.js` + `Notifications.jsx`: ẩn notification gắn với post đã xóa/ẩn hoặc actor đã bị xóa khỏi danh sách, số unread và điều hướng (fallback về `/community`).
