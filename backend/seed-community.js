/**
 * Mock data seeder for the Community feature (Phase 1).
 *
 * What it creates (all accounts use the email domain @mock.gourmetai.com):
 *   - 16 mock chefs (chef01..chef16@mock.gourmetai.com) with bios
 *   - 38 recipe posts (35 public + 3 connections-only) with full snapshots
 *   - Likes, saves, comments and replies across the posts
 *   - A reviewer account (reviewer@mock.gourmetai.com) with:
 *       * 3 accepted connections, 3 incoming + 2 outgoing pending requests
 *       * 8 liked posts, 11 saved posts
 *       * 16 notifications (10 unread)
 *
 * Pagination checkpoints for the reviewer account (seeded data only; totals may
 * be higher if the database already contains posts/cooks from real users):
 *   - Discover tab:    35 public posts  -> 4 pages at limit 9 (9/9/9/8)
 *   - Connections tab: 12 posts         -> 2 pages at limit 9 (9/3)
 *   - Saved tab:       11 saved posts   -> 2 pages at limit 9 (9/2)
 *   - Cooks tab:       16 cooks         -> 2 pages at limit 12 (12/4)
 *   - Notifications:   16 items         -> 2 pages at limit 12 (12/4)
 *   - Featured post:   24 top-level comments (+4 replies) -> exceeds the
 *                      frontend comment fetch (page 1, limit 20)
 *
 * Usage (from Recipe-Generator/backend):
 *   npm run seed:community
 *   npm run seed:community -- --user=you@example.com   # attach reviewer
 *                                                      # relations to an existing account
 *
 * The script is idempotent: every run deletes previously seeded mock accounts
 * (cascade removes their posts, likes, saves, comments, connections and
 * notifications) and recreates them inside a single transaction.
 */
import bcrypt from 'bcryptjs';
import db from './config/db.js';
import CommunityPost from './models/CommunityPost.js';
import CommunityComment from './models/CommunityComment.js';
import Notification from './models/Notification.js';

// NOTE: must be a real TLD — the login schema rejects reserved TLDs like
// ".local" with "email must be a valid email" before the password is checked.
const MOCK_EMAIL_DOMAIN = 'mock.gourmetai.com';
// Domains used by older versions of this script, cleaned up on every run.
const LEGACY_MOCK_EMAIL_DOMAINS = ['mock.gourmetai.local'];
const MOCK_PASSWORD = 'Mock@12345';
const REVIEWER_EMAIL = `reviewer@${MOCK_EMAIL_DOMAIN}`;
const TOTAL_CHEFS = 16;
const CONNECTED_CHEFS = 3; // chefs 0..2 are accepted connections of the reviewer
const FEED_LIMIT = 9;
const COOKS_LIMIT = 12;
const NOTIFICATIONS_LIMIT = 12;
const FEATURED_COMMENT_COUNT = 24;

const CHEFS = [
  { name: 'Nguyễn Minh Anh', bio: 'Mê mì Quảng và những món nấu cuối tuần cho cả nhà.' },
  { name: 'Trần Bảo Châu', bio: 'Thích thử công thức Ý, Pháp và trang trí đĩa ăn thật đẹp.' },
  { name: 'Lê Quốc Khánh', bio: 'Đầu bếp nghiệp dư, chuyên món nướng và bữa tối nhanh gọn.' },
  { name: 'Phạm Thu Hà', bio: 'Nấu ăn lành mạnh, nhiều rau củ, ít đường nhưng vẫn đậm vị.' },
  { name: 'Hoàng Gia Bảo', bio: 'Ăn chay linh hoạt 3 năm, chia sẻ món chay dễ nấu mỗi ngày.' },
  { name: 'Vũ Ngọc Lan', bio: 'Mẹ hai nhỏ, yêu bếp và luôn tìm công thức 30 phút cho ngày bận rộn.' },
  { name: 'Đặng Tuấn Kiệt', bio: 'Tín đồ ẩm thực châu Á, đặc biệt là ramen và món xào lửa lớn.' },
  { name: 'Bùi Mai Phương', bio: 'Thích làm bánh, tráng miệng và chụp ảnh món ăn.' },
  { name: 'Đỗ Hải Yến', bio: 'Học nấu ăn qua từng bữa tối, thích chia sẻ công thức dễ làm.' },
  { name: 'Ngô Thanh Tùng', bio: 'Chuyên gia bếp than, món nướng và các loại sốt ướp tự pha.' },
  { name: 'Dương Kim Oanh', bio: 'Bếp chay thanh đạm, thích nguyên liệu theo mùa.' },
  { name: 'Lý Đức Thịnh', bio: 'Thích món Việt truyền thống nấu theo kiểu ông bà ngày xưa.' },
  { name: 'Elena Rossi', bio: 'From Naples, living in Hanoi. Pasta, pizza and slow-cooked sauces.' },
  { name: 'Kenji Tanaka', bio: 'Home cook sharing simple Japanese meals and lunchbox ideas.' },
  { name: 'Priya Sharma', bio: 'Spice lover. Family curry recipes with a plant-based twist.' },
  { name: 'Marco Fernández', bio: 'Tacos, salsas and everything grilled on a cast-iron skillet.' }
];

/**
 * 38 recipe blueprints. Ingredients use the compact "name|quantity|unit" form.
 * Order is intentionally mixed so consecutive posts come from different cuisines.
 */
const RECIPE_CATALOG = [
  {
    name: 'Phở Bò Hà Nội',
    description: 'Nước dùng xương bò ninh thơm quế hồi, bánh phở mềm và thịt bò tái thái mỏng.',
    cuisine_type: 'Vietnamese',
    difficulty: 'medium',
    prep_time: 20,
    cook_time: 180,
    servings: 4,
    dietary_tags: ['high-protein', 'dairy-free'],
    ingredients: [
      'Xương bò|1500|g', 'Bánh phở tươi|400|g', 'Thịt bò tái|300|g', 'Hành tây|2|củ',
      'Gừng|1|củ', 'Quế|2|thanh', 'Hoa hồi|3|bông', 'Nước mắm|3|tbsp', 'Rau thơm|100|g', 'Chanh|1|quả'
    ],
    instructions: [
      'Chần xương bò 3 phút rồi rửa sạch, ninh với gừng nướng và gia vị trong 3 giờ.',
      'Vớt bọt liên tục để nước dùng trong, nêm nước mắm và muối vừa ăn.',
      'Trần bánh phở 30 giây, xếp ra bát cùng thịt bò tái thái mỏng.',
      'Chan nước dùng thật nóng, thêm hành ngò, chanh và ớt tùy thích.'
    ],
    nutrition: { calories: 480, protein: 34, carbs: 52, fats: 12, fiber: 2.5 },
    caption: 'Nồi phở bò ninh ba tiếng cho cả nhà những ngày trời se lạnh 🍜',
    body: 'Bí quyết là nướng gừng hành thật thơm trước khi cho vào nồi nước dùng. Mình ninh lửa nhỏ và vớt bọt kỹ để nước trong veo.',
    tags: ['pho', 'vietnamese', 'winter']
  },
  {
    name: 'Spaghetti Carbonara',
    description: 'Mì Ý sốt trứng, phô mai Pecorino và guanciale giòn theo kiểu La Mã.',
    cuisine_type: 'Italian',
    difficulty: 'medium',
    prep_time: 10,
    cook_time: 15,
    servings: 2,
    dietary_tags: ['high-protein'],
    ingredients: [
      'Spaghetti|200|g', 'Trứng gà|3|quả', 'Phô mai Pecorino|60|g', 'Guanciale|100|g',
      'Tiêu đen|1|tsp', 'Muối|1|tsp'
    ],
    instructions: [
      'Luộc mì al dente trong nước muối, giữ lại 1 chén nước luộc.',
      'Chiên guanciale đến khi giòn, không cần thêm dầu.',
      'Đánh trứng với Pecorino và tiêu đen, trộn nhanh với mì nóng và nước luộc.',
      'Thêm guanciale, nêm thêm phô mai và tiêu, dùng ngay.'
    ],
    nutrition: { calories: 620, protein: 28, carbs: 68, fats: 27, fiber: 2.2 },
    caption: 'Carbonara chuẩn Ý: không kem, chỉ trứng, Pecorino và guanciale giòn tan 🍝',
    body: 'Mẹo quan trọng nhất là tắt bếp trước khi trộn trứng để sốt mịn mà không bị vón.',
    tags: ['pasta', 'italian', 'dinner']
  },
  {
    name: 'Tacos Bò Nướng Chanh Xanh',
    description: 'Bắp bò nướng chảo gang đậm vị chanh xanh, cuốn bánh tortilla ngô.',
    cuisine_type: 'Mexican',
    difficulty: 'easy',
    prep_time: 15,
    cook_time: 15,
    servings: 4,
    dietary_tags: ['gluten-free', 'dairy-free', 'high-protein'],
    ingredients: [
      'Bắp bò|500|g', 'Bánh tortilla ngô|8|cái', 'Chanh xanh|2|quả', 'Hành tím|1|củ',
      'Ngò rí|50|g', 'Ớt bột|1|tsp', 'Dầu ô liu|2|tbsp', 'Muối|1|tsp'
    ],
    instructions: [
      'Ướp bắp bò với nước cốt chanh, ớt bột, muối và dầu ô liu trong 10 phút.',
      'Nướng thịt trên chảo gang lửa lớn mỗi mặt 4-5 phút, nghỉ 5 phút rồi thái lát.',
      'Hâm nóng bánh tortilla, xếp thịt, hành tím và ngò rí.',
      'Vắt thêm chanh và dùng kèm salsa nếu thích.'
    ],
    nutrition: { calories: 410, protein: 32, carbs: 24, fats: 20, fiber: 4.5 },
    caption: 'Tacos bò nướng chảo gang cho bữa tối 30 phút, thơm mùi chanh xanh 🌮',
    body: 'Mình thích dùng bánh tortilla ngô để giữ độ giòn và vị ngô tự nhiên. Có thể thay bắp bò bằng ức gà.',
    tags: ['tacos', 'mexican', 'quick']
  },
  {
    name: 'Butter Chicken',
    description: 'Ức gà ướp sữa chua, sốt cà chua kem bơ đậm đà kiểu Ấn Độ.',
    cuisine_type: 'Indian',
    difficulty: 'medium',
    prep_time: 20,
    cook_time: 30,
    servings: 4,
    dietary_tags: ['gluten-free', 'high-protein'],
    ingredients: [
      'Ức gà|600|g', 'Sữa chua Hy Lạp|150|g', 'Bơ|50|g', 'Kem tươi|150|ml',
      'Sốt cà chua|400|g', 'Garam masala|2|tsp', 'Gừng băm|1|tbsp', 'Tỏi băm|3|tép', 'Muối|1|tsp'
    ],
    instructions: [
      'Ướp gà với sữa chua, gừng, tỏi và garam masala ít nhất 15 phút.',
      'Nướng hoặc áp chảo gà đến khi chín vàng nhẹ.',
      'Phi bơ với garam masala, thêm sốt cà chua và kem tươi, đun nhỏ lửa 10 phút.',
      'Cho gà vào sốt, đun thêm 5 phút và nêm muối vừa ăn.'
    ],
    nutrition: { calories: 520, protein: 40, carbs: 18, fats: 32, fiber: 3 },
    caption: 'Butter Chicken sốt cà chua kem bơ, ăn với cơm hoặc naan đều hết nồi 🧈',
    body: 'Mình dùng sữa chua Hy Lạp để gà mềm mà không bị ngấy. Nếu thích cay hơn có thể thêm ớt bột.',
    tags: ['curry', 'indian', 'dinner']
  },
  {
    name: 'Mapo Tofu Chay',
    description: 'Đậu hũ non sốt tương đậu cay tê, thay thịt băm bằng nấm đông cô.',
    cuisine_type: 'Chinese',
    difficulty: 'easy',
    prep_time: 10,
    cook_time: 15,
    servings: 3,
    dietary_tags: ['vegetarian', 'dairy-free'],
    ingredients: [
      'Đậu hũ non|400|g', 'Nấm đông cô|100|g', 'Tương đậu Tứ Xuyên|2|tbsp', 'Tương ớt đậu|1|tbsp',
      'Tỏi băm|3|tép', 'Gừng băm|1|tsp', 'Bột bắp|1|tbsp', 'Hành lá|50|g', 'Dầu mè|1|tsp'
    ],
    instructions: [
      'Cắt đậu hũ thành khối vuông, chần nước sôi 2 phút cho chắc.',
      'Phi tỏi, gừng với dầu mè, thêm nấm đông cô xào chín.',
      'Cho tương đậu, tương ớt và 200 ml nước, đun sôi rồi thả đậu hũ vào.',
      'Hòa bột bắp với nước để tạo độ sánh, rắc hành lá và tắt bếp.'
    ],
    nutrition: { calories: 290, protein: 18, carbs: 16, fats: 18, fiber: 5 },
    caption: 'Mapo Tofu bản chay cay tê, nóng hổi, ăn với cơm trắng là chuẩn bài 🌶️',
    body: 'Phiên bản chay thay thịt băm bằng nấm đông cô, vẫn giữ trọn vị cay tê đặc trưng.',
    tags: ['tofu', 'chinese', 'vegetarian']
  },
  {
    name: 'Ramen Miso Gà',
    description: 'Nước dùng miso đậm đà, gà mềm, trứng lòng đào và nấm kim châm.',
    cuisine_type: 'Japanese',
    difficulty: 'medium',
    prep_time: 20,
    cook_time: 35,
    servings: 4,
    dietary_tags: ['high-protein', 'dairy-free'],
    ingredients: [
      'Mì ramen tươi|400|g', 'Ức gà|400|g', 'Tương miso|4|tbsp', 'Nước dùng gà|1500|ml',
      'Trứng|4|quả', 'Hành lá|50|g', 'Nấm kim châm|150|g', 'Gừng|1|củ', 'Tỏi|3|tép', 'Dầu mè|1|tbsp'
    ],
    instructions: [
      'Luộc gà với gừng và hành lá trong 15 phút, vớt ra thái lát.',
      'Phi tỏi với dầu mè, thêm tương miso và nước dùng, khuấy đều tay.',
      'Nấu mì ramen theo hướng dẫn trên gói, vớt ra bát.',
      'Chan nước dùng, thêm gà, trứng lòng đào, nấm kim châm và hành lá.'
    ],
    nutrition: { calories: 560, protein: 38, carbs: 62, fats: 16, fiber: 3.5 },
    caption: 'Ramen miso gà nước dùng đậm đà, trứng lòng đào tự làm tại nhà 🍜',
    body: 'Trứng lòng đào luộc 6 phút 30 giây rồi ngâm nước đá sẽ có lòng đỏ mềm mịn.',
    tags: ['ramen', 'japanese', 'soup']
  },
  {
    name: 'Pad Thai Tôm',
    description: 'Bánh phở xào sốt me chua ngọt, tôm sú, giá đỗ và đậu phộng rang.',
    cuisine_type: 'Thai',
    difficulty: 'medium',
    prep_time: 20,
    cook_time: 15,
    servings: 3,
    dietary_tags: ['dairy-free', 'gluten-free'],
    ingredients: [
      'Bánh phở khô|250|g', 'Tôm sú|300|g', 'Giá đỗ|150|g', 'Đậu phộng rang|50|g',
      'Trứng|2|quả', 'Nước me|3|tbsp', 'Nước mắm|2|tbsp', 'Đường thốt nốt|2|tbsp', 'Hẹ lá|50|g', 'Chanh|1|quả'
    ],
    instructions: [
      'Ngâm bánh phở trong nước ấm 20 phút đến khi mềm dẻo.',
      'Pha sốt từ nước me, nước mắm và đường thốt nốt.',
      'Xào tôm với lửa lớn, đẩy sang một bên rồi đổ trứng vào tráng nhanh.',
      'Cho bánh phở và sốt vào đảo đều, thêm giá đỗ, hẹ lá rồi tắt bếp.',
      'Bày ra đĩa, rắc đậu phộng rang và dùng kèm chanh.'
    ],
    nutrition: { calories: 510, protein: 30, carbs: 72, fats: 14, fiber: 4 },
    caption: 'Pad Thai tôm chua ngọt cân bằng, đảo lửa lớn 5 phút là xong 🍤',
    body: 'Ngâm bánh phở vừa mềm tới, không ngâm quá lâu để sợi mì không bị nát khi xào.',
    tags: ['padthai', 'thai', 'seafood']
  },
  {
    name: 'Ratatouille Nướng',
    description: 'Rau củ nướng xếp lớp kiểu Pháp, ngọt tự nhiên và thơm mùi húng quế.',
    cuisine_type: 'French',
    difficulty: 'easy',
    prep_time: 20,
    cook_time: 40,
    servings: 4,
    dietary_tags: ['vegan', 'vegetarian', 'gluten-free', 'dairy-free'],
    ingredients: [
      'Cà tím|1|quả', 'Bí ngòi|2|quả', 'Cà chua|4|quả', 'Ớt chuông đỏ|1|quả',
      'Hành tây|1|củ', 'Tỏi|4|tép', 'Dầu ô liu|3|tbsp', 'Húng quế|20|g', 'Muối|1|tsp', 'Tiêu đen|0.5|tsp'
    ],
    instructions: [
      'Thái tất cả rau củ thành lát mỏng đều nhau.',
      'Xếp rau xen kẽ trong khuôn tròn, rưới dầu ô liu và nêm muối tiêu.',
      'Nướng ở 190°C trong 35-40 phút đến khi rau mềm và hơi xém cạnh.',
      'Rắc húng quế tươi và dùng nóng hoặc để nguội.'
    ],
    nutrition: { calories: 190, protein: 5, carbs: 28, fats: 9, fiber: 7 },
    caption: 'Ratatouille nướng đầy màu sắc, món chay nhẹ nhàng mà vẫn đủ vị cho bữa tối 🍆',
    body: 'Xếp rau thật đều tay để mọi lát đều chín cùng lúc. Món này ăn nguội còn ngon hơn.',
    tags: ['ratatouille', 'french', 'vegan']
  },
  {
    name: 'Salad Hy Lạp',
    description: 'Cà chua bi, dưa chuột, phô mai Feta và ô liu Kalamata trộn dầu ô liu.',
    cuisine_type: 'Mediterranean',
    difficulty: 'easy',
    prep_time: 15,
    cook_time: 0,
    servings: 4,
    dietary_tags: ['vegetarian', 'gluten-free', 'low-carb'],
    ingredients: [
      'Cà chua bi|300|g', 'Dưa chuột|2|quả', 'Phô mai Feta|150|g', 'Ô liu Kalamata|80|g',
      'Hành tím đỏ|1|củ', 'Dầu ô liu|3|tbsp', 'Giấm rượu vang|1|tbsp', 'Oregano khô|1|tsp', 'Muối|0.5|tsp'
    ],
    instructions: [
      'Rửa sạch rau, cắt cà chua bi đôi và dưa chuột thành khối vừa ăn.',
      'Thái mỏng hành tím đỏ rồi ngâm nước đá 5 phút để bớt hăng.',
      'Trộn dầu ô liu, giấm, oregano và muối thành nước sốt.',
      'Cho rau, ô liu vào âu, rưới sốt và bày phô mai Feta lên trên.'
    ],
    nutrition: { calories: 240, protein: 8, carbs: 16, fats: 17, fiber: 4 },
    caption: 'Salad Hy Lạp thanh mát, phô mai Feta và ô liu Kalamata đúng điệu 🫒',
    body: 'Không cần bật bếp cho món này: chỉ 15 phút trộn là có ngay bát salad tươi mát.',
    tags: ['salad', 'mediterranean', 'no-cook']
  },
  {
    name: 'Gỏi Cuốn Tôm Thịt',
    description: 'Tôm luộc, thịt ba chỉ, bún và rau thơm cuộn bánh tráng, chấm tương đậu phộng.',
    cuisine_type: 'Vietnamese',
    difficulty: 'easy',
    prep_time: 25,
    cook_time: 5,
    servings: 4,
    dietary_tags: ['gluten-free', 'dairy-free'],
    ingredients: [
      'Bánh tráng|12|cái', 'Tôm tươi|200|g', 'Thịt ba chỉ|200|g', 'Bún tươi|200|g',
      'Rau xà lách|100|g', 'Húng quế|30|g', 'Bắp chuối|100|g', 'Hẹ|50|g', 'Tương đậu phộng|4|tbsp', 'Đậu phộng rang|30|g'
    ],
    instructions: [
      'Luộc tôm và thịt ba chỉ đến khi chín, để nguội rồi thái mỏng.',
      'Nhúng bánh tráng qua nước ấm cho mềm.',
      'Xếp rau, bún, thịt và tôm vào bánh, cuộn chặt tay.',
      'Pha nước chấm tương đậu phộng với chút nước ấm và đậu phộng rang.'
    ],
    nutrition: { calories: 310, protein: 22, carbs: 38, fats: 8, fiber: 2 },
    caption: 'Gỏi cuốn tôm thịt cuốn tại bàn, chấm tương đậu phộng béo ngậy 🥬',
    body: 'Luộc tôm với chút muối và gừng để tôm có màu đỏ đẹp và thơm hơn.',
    tags: ['goicuon', 'vietnamese', 'fresh']
  },
  {
    name: 'Margherita Pizza',
    description: 'Đế pizza mỏng giòn, sốt cà chua, Mozzarella và lá húng quế tươi.',
    cuisine_type: 'Italian',
    difficulty: 'medium',
    prep_time: 25,
    cook_time: 15,
    servings: 2,
    dietary_tags: ['vegetarian'],
    ingredients: [
      'Bột bánh mì|300|g', 'Men nở khô|5|g', 'Nước ấm|180|ml', 'Sốt cà chua|150|g',
      'Phô mai Mozzarella|200|g', 'Lá húng quế|20|g', 'Dầu ô liu|2|tbsp', 'Muối|1|tsp'
    ],
    instructions: [
      'Nhào bột với men, nước ấm, dầu và muối đến khi mịn, ủ 60 phút.',
      'Cán bột thành đế tròn mỏng, phết sốt cà chua.',
      'Rải Mozzarella lên trên và nướng ở 240°C trong 10-12 phút.',
      'Thêm lá húng quế tươi và rưới chút dầu ô liu trước khi dùng.'
    ],
    nutrition: { calories: 540, protein: 22, carbs: 72, fats: 18, fiber: 3 },
    caption: 'Pizza Margherita đế mỏng giòn, Mozzarella tan chảy và húng quế tươi 🍕',
    body: 'Nướng ở nhiệt độ cao nhất có thể để đế pizza phồng và giòn rìa.',
    tags: ['pizza', 'italian', 'vegetarian']
  },
  {
    name: 'Xôi Xoài',
    description: 'Xôi nếp dẻo chan nước cốt dừa ngọt dịu, ăn kèm xoài chín và mè rang.',
    cuisine_type: 'Thai',
    difficulty: 'easy',
    prep_time: 15,
    cook_time: 30,
    servings: 4,
    dietary_tags: ['vegan', 'vegetarian', 'gluten-free', 'dairy-free'],
    ingredients: [
      'Gạo nếp|300|g', 'Xoài chín|2|quả', 'Nước cốt dừa|200|ml',
      'Đường thốt nốt|3|tbsp', 'Mè rang|2|tbsp', 'Muối|0.5|tsp'
    ],
    instructions: [
      'Ngâm gạo nếp 2 giờ rồi hấp chín trong 25 phút.',
      'Đun nước cốt dừa với đường thốt nốt và muối đến khi tan.',
      'Trộn gạo nếp với 2/3 phần nước cốt dừa, để thấm 10 phút.',
      'Bày xôi với xoài thái lát, rưới phần nước cốt dừa còn lại và rắc mè rang.'
    ],
    nutrition: { calories: 390, protein: 6, carbs: 76, fats: 9, fiber: 2.5 },
    caption: 'Xôi xoài nước cốt dừa cho ngày cuối tuần ngọt ngào 🥭',
    body: 'Chọn xoài chín cát để có vị ngọt tự nhiên, không cần thêm quá nhiều đường.',
    tags: ['dessert', 'thai', 'vegan']
  },
  {
    name: 'Bún Chả Hà Nội',
    description: 'Thịt ba chỉ và thịt băm viên nướng thơm, chan nước chấm chua ngọt.',
    cuisine_type: 'Vietnamese',
    difficulty: 'medium',
    prep_time: 25,
    cook_time: 25,
    servings: 4,
    dietary_tags: ['dairy-free', 'high-protein'],
    ingredients: [
      'Thịt heo ba chỉ|300|g', 'Thịt heo băm|300|g', 'Bún tươi|400|g', 'Nước mắm|3|tbsp',
      'Đường|2|tbsp', 'Giấm|2|tbsp', 'Chanh|1|quả', 'Tỏi|3|tép', 'Ớt|2|quả', 'Rau thơm|100|g'
    ],
    instructions: [
      'Ướp thịt ba chỉ và thịt băm với nước mắm, đường, tỏi và hành tím 15 phút.',
      'Nướng thịt trên than hoa hoặc chảo gang đến khi chín vàng hai mặt.',
      'Pha nước chấm từ nước mắm, đường, giấm, chanh, tỏi, ớt và nước ấm.',
      'Bày bún, rau thơm và thịt nướng, chan nước chấm và dùng ngay.'
    ],
    nutrition: { calories: 450, protein: 30, carbs: 50, fats: 15, fiber: 2 },
    caption: 'Bún chả nướng thơm lừng, nước chấm chua ngọt đúng vị Hà Nội 🍢',
    body: 'Nướng thịt bằng chảo gang vẫn cho mùi thơm khói rất ổn nếu không có bếp than.',
    tags: ['buncha', 'vietnamese', 'grill']
  },
  {
    name: 'Risotto Nấm',
    description: 'Cơm Ý Arborio dẻo quánh, nấm hương xào bơ và phô mai Parmesan.',
    cuisine_type: 'Italian',
    difficulty: 'medium',
    prep_time: 10,
    cook_time: 30,
    servings: 2,
    dietary_tags: ['vegetarian', 'gluten-free'],
    ingredients: [
      'Gạo Arborio|180|g', 'Nấm hương|150|g', 'Nước dùng rau củ|800|ml', 'Hành tím|1|củ',
      'Rượu vang trắng|50|ml', 'Bơ|30|g', 'Phô mai Parmesan|50|g', 'Dầu ô liu|2|tbsp'
    ],
    instructions: [
      'Phi hành tím với dầu ô liu, thêm nấm thái lát xào mềm.',
      'Cho gạo Arborio vào đảo 2 phút cho hạt gạo trong viền.',
      'Đổ rượu vang và khuấy đến khi bay hơi, sau đó thêm nước dùng từng vá.',
      'Khi cơm chín mềm, tắt bếp và trộn bơ, Parmesan.'
    ],
    nutrition: { calories: 470, protein: 14, carbs: 68, fats: 16, fiber: 3 },
    caption: 'Risotto nấm kem bơ kiểu Ý, khuấy tay liên tục là bí quyết thành công 🍄',
    body: 'Thêm nước dùng từng vá và khuấy đều để hạt gạo tiết tinh bột tạo độ dẻo.',
    tags: ['risotto', 'italian', 'vegetarian']
  },
  {
    name: 'Guacamole & Nachos',
    description: 'Bơ nghiền chanh xanh trộn cà chua, hành tím, ngò rí, ăn kèm nachos giòn.',
    cuisine_type: 'Mexican',
    difficulty: 'easy',
    prep_time: 10,
    cook_time: 5,
    servings: 4,
    dietary_tags: ['vegan', 'vegetarian', 'gluten-free'],
    ingredients: [
      'Bơ|3|quả', 'Cà chua bi|150|g', 'Hành tím đỏ|0.5|củ', 'Ngò rí|30|g',
      'Chanh xanh|1|quả', 'Muối|1|tsp', 'Ớt jalapeño|1|quả', 'Bánh tortilla ngô|8|cái'
    ],
    instructions: [
      'Nghiền bơ với nước cốt chanh và muối, giữ lại vài miếng nhỏ để có kết cấu.',
      'Thái hạt lựu cà chua, hành tím, ớt jalapeño và ngò rí.',
      'Trộn đều tất cả rồi nếm lại gia vị.',
      'Cắt bánh tortilla thành tam giác, nướng giòn 8 phút ở 180°C và dùng kèm guacamole.'
    ],
    nutrition: { calories: 320, protein: 7, carbs: 38, fats: 17, fiber: 9 },
    caption: 'Guacamole tươi mát ăn kèm nachos giòn rụm cho buổi tối xem phim 🥑',
    body: 'Giữ lại một hạt bơ trong âu để guacamole lâu bị thâm.',
    tags: ['guacamole', 'mexican', 'snack']
  },
  {
    name: 'Cà Ri Rau Củ Coconut',
    description: 'Khoai lang, đậu gà và cà rốt om nước cốt dừa với bột cà ri rang thơm.',
    cuisine_type: 'Indian',
    difficulty: 'easy',
    prep_time: 15,
    cook_time: 25,
    servings: 4,
    dietary_tags: ['vegan', 'vegetarian', 'gluten-free', 'dairy-free'],
    ingredients: [
      'Khoai lang|300|g', 'Đậu gà|250|g', 'Cà rốt|2|củ', 'Nước cốt dừa|400|ml',
      'Bột cà ri|2|tbsp', 'Hành tây|1|củ', 'Tỏi|3|tép', 'Gừng|1|đốt', 'Dầu dừa|2|tbsp', 'Rau mùi|20|g'
    ],
    instructions: [
      'Thái khối khoai lang, cà rốt và hành tây.',
      'Phi tỏi, gừng với dầu dừa, thêm bột cà ri rang thơm 30 giây.',
      'Cho rau củ, đậu gà và nước cốt dừa vào, đun nhỏ lửa 20 phút.',
      'Nêm nếm và rắc rau mùi tươi trước khi dùng với cơm.'
    ],
    nutrition: { calories: 430, protein: 11, carbs: 52, fats: 22, fiber: 9 },
    caption: 'Cà ri rau củ nước cốt dừa béo nhẹ, ăn cùng cơm hoặc bánh mì đều ngon 🥥',
    body: 'Rang bột cà ri trước khi thêm nước cốt dừa sẽ dậy mùi thơm hơn hẳn.',
    tags: ['curry', 'indian', 'vegan']
  },
  {
    name: 'Gà Kung Pao',
    description: 'Gà xào lửa lớn với ớt khô, đậu phộng rang và sốt chua ngọt sánh.',
    cuisine_type: 'Chinese',
    difficulty: 'medium',
    prep_time: 15,
    cook_time: 15,
    servings: 3,
    dietary_tags: ['high-protein', 'dairy-free'],
    ingredients: [
      'Ức gà|400|g', 'Đậu phộng rang|60|g', 'Ớt khô|6|quả', 'Hành lá|50|g',
      'Tỏi|3|tép', 'Gừng|1|tsp', 'Nước tương|2|tbsp', 'Giấm đen|1|tbsp', 'Đường|1|tbsp', 'Bột bắp|1|tbsp'
    ],
    instructions: [
      'Thái gà thành khối vuông, ướp nước tương và bột bắp 10 phút.',
      'Pha sốt từ nước tương, giấm đen, đường và chút nước.',
      'Xào gà lửa lớn đến khi săn vàng, thêm tỏi, gừng, ớt khô.',
      'Đổ sốt vào đảo nhanh cho sệt lại, thêm đậu phộng và hành lá.'
    ],
    nutrition: { calories: 420, protein: 36, carbs: 20, fats: 22, fiber: 3 },
    caption: 'Gà Kung Pao cay ngọt, đậu phộng giòn tan, cơm nóng bao nhiêu cũng hết 🥜',
    body: 'Đậu phộng cho vào cuối cùng để giữ độ giòn. Có thể giảm ớt khô nếu không ăn cay.',
    tags: ['kungpao', 'chinese', 'stirfry']
  },
  {
    name: 'Teriyaki Cá Hồi',
    description: 'Cá hồi áp chảo phủ sốt tamari mật ong bóng đẹp, rắc mè trắng.',
    cuisine_type: 'Japanese',
    difficulty: 'easy',
    prep_time: 10,
    cook_time: 15,
    servings: 2,
    dietary_tags: ['high-protein', 'dairy-free', 'gluten-free'],
    ingredients: [
      'Cá hồi phi lê|300|g', 'Nước tương tamari|3|tbsp', 'Mật ong|1|tbsp', 'Rượu mirin|2|tbsp',
      'Gừng băm|1|tsp', 'Tỏi băm|1|tép', 'Mè trắng|1|tsp', 'Hành lá|20|g', 'Dầu mè|1|tbsp'
    ],
    instructions: [
      'Pha sốt teriyaki từ tamari, mật ong, mirin, gừng và tỏi.',
      'Áp chảo cá hồi với dầu mè mỗi mặt 3 phút.',
      'Đổ sốt vào chảo, đun nhỏ lửa và rưới liên tục lên cá đến khi sốt sánh.',
      'Rắc mè trắng và hành lá, dùng với cơm nóng.'
    ],
    nutrition: { calories: 380, protein: 34, carbs: 12, fats: 20, fiber: 1 },
    caption: 'Cá hồi teriyaki sốt bóng đẹp, bữa tối giàu đạm chỉ 25 phút 🐟',
    body: 'Dùng tamari thay nước tương thường để món ăn hoàn toàn không chứa gluten.',
    tags: ['teriyaki', 'japanese', 'salmon']
  },
  {
    name: 'Tom Yum Gà',
    description: 'Canh chua cay thơm sả, lá chanh, nấm rơm và thịt gà mềm.',
    cuisine_type: 'Thai',
    difficulty: 'easy',
    prep_time: 15,
    cook_time: 20,
    servings: 4,
    dietary_tags: ['gluten-free', 'dairy-free', 'low-carb'],
    ingredients: [
      'Ức gà|350|g', 'Nấm rơm|150|g', 'Sả|2|cây', 'Lá chanh|6|lá', 'Riềng|1|nhánh',
      'Ớt|3|quả', 'Nước mắm|2|tbsp', 'Nước cốt chanh|2|tbsp', 'Cà chua bi|150|g', 'Ngò rí|20|g'
    ],
    instructions: [
      'Đập dập sả, riềng và lá chanh, cho vào nồi nước 1.2 lít đun sôi 5 phút.',
      'Thả gà thái lát và nấm rơm vào, nấu đến khi gà chín.',
      'Thêm cà chua bi, nước mắm và ớt, đun thêm 2 phút.',
      'Tắt bếp, thêm nước cốt chanh và ngò rí rồi thưởng thức nóng.'
    ],
    nutrition: { calories: 210, protein: 28, carbs: 10, fats: 6, fiber: 2 },
    caption: 'Tom Yum gà chua cay thơm sả, ấm bụng mà cực kỳ nhẹ nhàng 🌿',
    body: 'Cho nước cốt chanh sau khi tắt bếp để giữ vị chua thanh, không bị đắng.',
    tags: ['tomyum', 'thai', 'soup']
  },
  {
    name: 'Cơm Tấm Sườn Nướng',
    description: 'Sườn heo ướp sả mật ong nướng vàng, ăn kèm cơm tấm và trứng ốp la.',
    cuisine_type: 'Vietnamese',
    difficulty: 'medium',
    prep_time: 20,
    cook_time: 30,
    servings: 4,
    dietary_tags: ['dairy-free', 'high-protein'],
    ingredients: [
      'Sườn heo|500|g', 'Gạo tấm|300|g', 'Sả băm|2|tbsp', 'Tỏi băm|2|tbsp',
      'Nước mắm|3|tbsp', 'Đường|2|tbsp', 'Mật ong|1|tbsp', 'Dưa leo|1|quả', 'Cà chua|1|quả', 'Trứng|2|quả'
    ],
    instructions: [
      'Ướp sườn với sả, tỏi, nước mắm, đường và mật ong 20 phút.',
      'Nướng sườn ở 200°C trong 25 phút, trở mặt giữa chừng.',
      'Nấu cơm tấm và chiên trứng ốp la.',
      'Bày cơm với sườn nướng, dưa leo, cà chua và nước mắm chua ngọt.'
    ],
    nutrition: { calories: 590, protein: 34, carbs: 62, fats: 23, fiber: 2 },
    caption: 'Cơm tấm sườn nướng mật ong, thơm mùi sả, ăn sáng hay ăn tối đều ghiền 🍚',
    body: 'Nướng sườn trên vỉ để thịt chín đều và có lớp cạnh hơi cháy thơm.',
    tags: ['comtam', 'vietnamese', 'grill']
  },
  {
    name: 'Cà Ri Gà Xanh',
    description: 'Đùi gà om sốt cà ri xanh Thái với nước cốt dừa, cà tím và măng tây.',
    cuisine_type: 'Thai',
    difficulty: 'medium',
    prep_time: 20,
    cook_time: 25,
    servings: 4,
    dietary_tags: ['gluten-free', 'dairy-free', 'high-protein'],
    ingredients: [
      'Đùi gà|600|g', 'Sốt cà ri xanh|3|tbsp', 'Nước cốt dừa|400|ml', 'Cà tím Thái|2|quả',
      'Măng tây|100|g', 'Lá húng quế Thái|20|g', 'Nước mắm|1|tbsp', 'Đường thốt nốt|1|tsp', 'Dầu thực vật|1|tbsp'
    ],
    instructions: [
      'Phi sốt cà ri xanh với dầu trong 1 phút cho thơm.',
      'Cho gà vào đảo săn, thêm nước cốt dừa và đun nhỏ lửa 15 phút.',
      'Thêm cà tím và măng tây, nấu thêm 5 phút.',
      'Nêm nước mắm, đường thốt nốt và rắc húng quế Thái.'
    ],
    nutrition: { calories: 480, protein: 36, carbs: 18, fats: 30, fiber: 5 },
    caption: 'Cà ri xanh gà Thái thơm nồng, ăn với cơm trắng hoặc bún đều hợp 🍛',
    body: 'Sốt cà ri xanh mình mua sẵn ở siêu thị, chỉ cần phi thơm là món ăn đã thơm lừng.',
    tags: ['curry', 'thai', 'dinner']
  },
  {
    name: 'Crème Brûlée',
    description: 'Lòng kem vani mịn mượt với lớp đường nâu khè giòn tan trên mặt.',
    cuisine_type: 'French',
    difficulty: 'medium',
    prep_time: 20,
    cook_time: 35,
    servings: 4,
    dietary_tags: ['vegetarian', 'gluten-free'],
    ingredients: [
      'Kem tươi|400|ml', 'Lòng đỏ trứng|5|quả', 'Đường|80|g', 'Vani|1|que', 'Đường nâu|4|tsp'
    ],
    instructions: [
      'Đun kem tươi với vani đến khi sôi nhẹ quanh viền nồi.',
      'Đánh lòng đỏ với đường, từ từ rót kem nóng vào và khuấy đều.',
      'Lọc hỗn hợp, rót vào khuôn và nướng cách thủy ở 150°C trong 30 phút.',
      'Làm lạnh ít nhất 2 giờ, rắc đường nâu và khè mặt đến khi giòn.'
    ],
    nutrition: { calories: 360, protein: 7, carbs: 28, fats: 25, fiber: 0 },
    caption: 'Crème Brûlée mặt đường giòn rụm, lòng kem mịn tan trong miệng 🍮',
    body: 'Nướng cách thủy ở nhiệt độ thấp để mặt kem không bị rỗ. Dùng khò gas để khè đường.',
    tags: ['dessert', 'french', 'cremebrulee']
  },
  {
    name: 'Bánh Xèo Giòn',
    description: 'Bánh xèo bột gạo nước cốt dừa giòn rụm, nhân tôm thịt và giá đỗ.',
    cuisine_type: 'Vietnamese',
    difficulty: 'medium',
    prep_time: 15,
    cook_time: 20,
    servings: 3,
    dietary_tags: ['gluten-free', 'dairy-free'],
    ingredients: [
      'Bột gạo|200|g', 'Nước cốt dừa|200|ml', 'Bột nghệ|1|tsp', 'Hành lá|30|g',
      'Tôm tươi|150|g', 'Thịt ba chỉ|150|g', 'Giá đỗ|150|g', 'Rau sống|100|g', 'Nước mắm|2|tbsp', 'Dầu ăn|2|tbsp'
    ],
    instructions: [
      'Pha bột gạo, nước cốt dừa, bột nghệ, hành lá và chút muối, để nghỉ 15 phút.',
      'Xào sơ tôm và thịt ba chỉ với chút nước mắm.',
      'Tráng bột mỏng trong chảo nóng, thêm nhân và giá đỗ, đậy nắp 2 phút.',
      'Mở nắp, chiên thêm đến khi rìa bánh giòn rồi gấp đôi lại.'
    ],
    nutrition: { calories: 420, protein: 20, carbs: 46, fats: 18, fiber: 3 },
    caption: 'Bánh xèo miền Tây vỏ giòn tan, cuốn rau sống chấm nước mắm chua ngọt 🥞',
    body: 'Để bột nghỉ 15 phút giúp bánh giòn hơn. Chảo phải thật nóng trước khi tráng bột.',
    tags: ['banhxeo', 'vietnamese', 'crispy']
  },
  {
    name: 'Dal Tadka Đậu Lăng',
    description: 'Đậu lăng vàng nấu mềm với nghệ, phủ sốt hành cà chua và dầu hạt thì là.',
    cuisine_type: 'Indian',
    difficulty: 'easy',
    prep_time: 10,
    cook_time: 25,
    servings: 4,
    dietary_tags: ['vegan', 'vegetarian', 'gluten-free', 'dairy-free'],
    ingredients: [
      'Đậu lăng vàng|250|g', 'Nước|800|ml', 'Hành tây|1|củ', 'Cà chua|2|quả',
      'Tỏi|3|tép', 'Gừng|1|tsp', 'Bột nghệ|0.5|tsp', 'Hạt thì là|1|tsp', 'Ớt bột|0.5|tsp', 'Dầu thực vật|2|tbsp'
    ],
    instructions: [
      'Vo sạch đậu lăng, nấu với nước và bột nghệ trong 20 phút đến khi mềm.',
      'Phi hành tây, tỏi, gừng với dầu, thêm cà chua và ớt bột xào mềm.',
      'Đổ phần sốt vào nồi đậu lăng, khuấy đều và nêm muối.',
      'Rang hạt thì là với chút dầu nóng rồi rưới lên trên trước khi dùng.'
    ],
    nutrition: { calories: 310, protein: 16, carbs: 48, fats: 6, fiber: 11 },
    caption: 'Dal tadka đậu lăng vàng mềm bùi, món chay giàu đạm cho ngày se lạnh 🥣',
    body: 'Rang hạt thì là với dầu nóng rồi rưới lên mặt dal sẽ dậy mùi thơm rất đặc trưng.',
    tags: ['dal', 'indian', 'vegan']
  },
  {
    name: 'Lasagna Bò Sốt Cà Chua',
    description: 'Ba lớp vỏ lasagna, sốt bò cà chua, Ricotta và Mozzarella nướng vàng.',
    cuisine_type: 'Italian',
    difficulty: 'hard',
    prep_time: 40,
    cook_time: 50,
    servings: 6,
    dietary_tags: ['high-protein'],
    ingredients: [
      'Vỏ lasagna|12|tấm', 'Thịt bò xay|500|g', 'Sốt cà chua|600|g', 'Hành tây|1|củ',
      'Tỏi|3|tép', 'Phô mai Ricotta|250|g', 'Phô mai Mozzarella|200|g', 'Parmesan|60|g', 'Dầu ô liu|2|tbsp', 'Muối|1|tsp'
    ],
    instructions: [
      'Xào hành tỏi với dầu, thêm thịt bò xay đảo đến khi chín tơi.',
      'Đổ sốt cà chua vào, nêm muối và đun nhỏ lửa 15 phút.',
      'Xếp lớp vỏ lasagna, sốt bò, Ricotta, Mozzarella; lặp lại 3 lớp.',
      'Rắc Parmesan lên trên và nướng ở 190°C trong 35-40 phút đến khi vàng.'
    ],
    nutrition: { calories: 610, protein: 38, carbs: 48, fats: 30, fiber: 4 },
    caption: 'Lasagna bò sốt cà chua phô mai kéo sợi, nướng cả khuôn cho cả nhà 🧀',
    body: 'Không cần luộc trước vỏ lasagna nếu dùng loại no-boil, chỉ cần thêm chút nước vào sốt.',
    tags: ['lasagna', 'italian', 'bake']
  },
  {
    name: 'Enchiladas Gà Sốt Cà Chua',
    description: 'Bánh tortilla cuộn gà xé, hành ớt, phủ sốt enchilada và phô mai Cheddar.',
    cuisine_type: 'Mexican',
    difficulty: 'medium',
    prep_time: 25,
    cook_time: 25,
    servings: 4,
    dietary_tags: ['high-protein'],
    ingredients: [
      'Bánh tortilla bột mì|8|cái', 'Ức gà|400|g', 'Sốt enchilada|400|g', 'Phô mai Cheddar|150|g',
      'Hành tây|1|củ', 'Ớt chuông|1|quả', 'Dầu ô liu|1|tbsp', 'Ngò rí|20|g'
    ],
    instructions: [
      'Luộc gà chín, xé nhỏ; xào hành tây và ớt chuông với dầu.',
      'Trộn gà với rau củ và 1/3 lượng sốt enchilada.',
      'Cuộn nhân vào bánh tortilla, xếp vào khuôn và phủ sốt còn lại.',
      'Rắc phô mai Cheddar, nướng 180°C trong 20 phút, rắc ngò rí.'
    ],
    nutrition: { calories: 520, protein: 38, carbs: 46, fats: 22, fiber: 4 },
    caption: 'Enchiladas gà phô mai tan chảy, nướng một khuôn cho cả gia đình 🌯',
    body: 'Có thể dùng gà nướng còn dư từ hôm trước để tiết kiệm thời gian.',
    tags: ['enchiladas', 'mexican', 'bake']
  },
  {
    name: 'Mì Xào Rau Củ Giòn',
    description: 'Mì trứng xào lửa lớn với bông cải, cà rốt, ớt chuông và nấm hương.',
    cuisine_type: 'Chinese',
    difficulty: 'easy',
    prep_time: 10,
    cook_time: 10,
    servings: 2,
    dietary_tags: ['vegan', 'vegetarian', 'dairy-free'],
    ingredients: [
      'Mì trứng|200|g', 'Bông cải xanh|150|g', 'Cà rốt|1|củ', 'Ớt chuông|1|quả',
      'Nấm hương|100|g', 'Tỏi|3|tép', 'Nước tương|2|tbsp', 'Dầu mè|1|tbsp', 'Hành lá|30|g'
    ],
    instructions: [
      'Luộc mì 2 phút, xả nước lạnh và để ráo.',
      'Phi tỏi với dầu mè, cho rau củ thái lát vào xào lửa lớn 3 phút.',
      'Thêm mì và nước tương, đảo đều 2 phút.',
      'Rắc hành lá và dùng nóng.'
    ],
    nutrition: { calories: 380, protein: 14, carbs: 58, fats: 11, fiber: 6 },
    caption: 'Mì xào rau củ giòn rụm, dọn sạch tủ lạnh trong 20 phút 🥦',
    body: 'Xào lửa thật lớn và không đảo quá lâu để rau củ giữ độ giòn.',
    tags: ['noodles', 'chinese', 'quick']
  },
  {
    name: 'Sườn Chua Ngọt',
    description: 'Sườn non chiên vàng om sốt nước tương giấm đường sánh bóng, rắc mè.',
    cuisine_type: 'Chinese',
    difficulty: 'medium',
    prep_time: 15,
    cook_time: 25,
    servings: 4,
    dietary_tags: ['dairy-free', 'high-protein'],
    ingredients: [
      'Sườn non|500|g', 'Nước tương|2|tbsp', 'Giấm đen|2|tbsp', 'Đường|2|tbsp',
      'Rượu nấu ăn|1|tbsp', 'Gừng|3|lát', 'Tỏi|3|tép', 'Mè trắng|1|tsp', 'Dầu ăn|2|tbsp', 'Hành lá|30|g'
    ],
    instructions: [
      'Chần sườn 2 phút rồi rửa sạch, để ráo.',
      'Chiên sườn với dầu đến khi vàng đều các mặt.',
      'Thêm gừng, tỏi, nước tương, giấm, đường, rượu và 200 ml nước.',
      'Đun nhỏ lửa 20 phút đến khi sốt sánh, rắc mè và hành lá.'
    ],
    nutrition: { calories: 470, protein: 32, carbs: 20, fats: 28, fiber: 1 },
    caption: 'Sườn chua ngọt sốt sánh bóng, ăn với cơm nóng là hết nồi 🍖',
    body: 'Tỉ lệ nước tương - giấm - đường 1:1:1 là công thức mình luôn dùng.',
    tags: ['pork', 'chinese', 'dinner']
  },
  {
    name: 'Cơm Cà Ri Nhật',
    description: 'Thịt bò mềm, khoai tây, cà rốt om viên cà ri Nhật, dùng kèm cơm trắng.',
    cuisine_type: 'Japanese',
    difficulty: 'easy',
    prep_time: 15,
    cook_time: 30,
    servings: 4,
    dietary_tags: ['dairy-free'],
    ingredients: [
      'Thịt bò mềm|400|g', 'Khoai tây|2|củ', 'Cà rốt|1|củ', 'Hành tây|1|củ',
      'Viên cà ri Nhật|4|viên', 'Nước|800|ml', 'Cơm trắng|3|chén', 'Dầu ăn|1|tbsp'
    ],
    instructions: [
      'Thái khối thịt bò, khoai tây, cà rốt và hành tây.',
      'Xào hành tây cho thơm rồi thêm thịt bò đảo săn.',
      'Thêm khoai tây, cà rốt và nước, đun sôi rồi hạ lửa nấu 20 phút.',
      'Tắt bếp, hòa viên cà ri vào nồi, khuấy đến khi sánh và dùng với cơm.'
    ],
    nutrition: { calories: 560, protein: 30, carbs: 72, fats: 18, fiber: 4 },
    caption: 'Cơm cà ri Nhật nồi đầy ắp, thơm ngọt vị rau củ, trẻ con cũng mê 🍛',
    body: 'Tắt bếp rồi mới hòa viên cà ri để không bị vón cục.',
    tags: ['curry', 'japanese', 'family']
  },
  {
    name: 'Tempura Rau Củ',
    description: 'Cà tím, bí ngòi, khoai lang và nấm chiên bột tempura giòn xốp.',
    cuisine_type: 'Japanese',
    difficulty: 'medium',
    prep_time: 20,
    cook_time: 15,
    servings: 4,
    dietary_tags: ['vegetarian', 'dairy-free'],
    ingredients: [
      'Bột tempura|150|g', 'Nước đá lạnh|220|ml', 'Cà tím|1|quả', 'Bí ngòi|1|quả',
      'Ớt chuông|1|quả', 'Nấm hương|100|g', 'Khoai lang|1|củ', 'Dầu ăn|500|ml', 'Muối|0.5|tsp'
    ],
    instructions: [
      'Thái rau củ thành lát mỏng dài vừa ăn.',
      'Trộn bột tempura với nước đá thật lạnh, chỉ khuấy sơ đến khi hòa.',
      'Nhúng rau củ vào bột rồi chiên ngập dầu ở 175°C đến khi vàng giòn.',
      'Vớt ra giấy thấm dầu và dùng ngay với sốt chấm.'
    ],
    nutrition: { calories: 280, protein: 6, carbs: 38, fats: 12, fiber: 4 },
    caption: 'Tempura rau củ vỏ giòn xốp, chấm sốt chua ngọt là món khai vị hết sảy 🍤',
    body: 'Nước đá và không khuấy bột quá kỹ là hai bí quyết để lớp vỏ tempura giòn xốp.',
    tags: ['tempura', 'japanese', 'fried']
  },
  {
    name: 'Onigiri Cá Ngừ',
    description: 'Cơm Nhật nắm tam giác với nhân cá ngừ mayo, bọc rong biển nori.',
    cuisine_type: 'Japanese',
    difficulty: 'easy',
    prep_time: 20,
    cook_time: 15,
    servings: 4,
    dietary_tags: ['dairy-free'],
    ingredients: [
      'Gạo Nhật|300|g', 'Cá ngừ ngâm dầu|150|g', 'Mayonnaise|2|tbsp', 'Nước tương|1|tsp',
      'Rong biển nori|4|tấm', 'Mè trắng|1|tbsp', 'Muối|0.5|tsp'
    ],
    instructions: [
      'Vo gạo và nấu cơm mềm vừa, để hơi nguội.',
      'Trộn cá ngừ với mayonnaise và nước tương.',
      'Nắm cơm thành hình tam giác, cho nhân cá ngừ vào giữa.',
      'Bọc rong biển nori quanh một cạnh và rắc mè trắng.'
    ],
    nutrition: { calories: 330, protein: 18, carbs: 48, fats: 8, fiber: 1 },
    caption: 'Onigiri cá ngừ mayo cho bữa trưa văn phòng gọn nhẹ mà chắc bụng 🍙',
    body: 'Thoa chút nước muối lên tay khi nắm cơm để cơm không dính và có vị mặn nhẹ.',
    tags: ['onigiri', 'japanese', 'lunchbox']
  },
  {
    name: 'Coq au Vin',
    description: 'Đùi gà om rượu vang đỏ với nấm hương, cà rốt, tỏi và thảo mộc.',
    cuisine_type: 'French',
    difficulty: 'hard',
    prep_time: 30,
    cook_time: 60,
    servings: 6,
    dietary_tags: ['dairy-free', 'high-protein'],
    ingredients: [
      'Đùi gà|6|cái', 'Rượu vang đỏ|500|ml', 'Nấm hương|200|g', 'Hành tây|2|củ',
      'Cà rốt|2|củ', 'Tỏi|4|tép', 'Bột mì|2|tbsp', 'Bơ|30|g', 'Thyme|3|cành', 'Lá nguyệt quế|2|lá'
    ],
    instructions: [
      'Áp chảo gà với bơ đến khi vàng đều các mặt rồi gắp ra.',
      'Xào hành tây, cà rốt, tỏi và nấm trong nồi.',
      'Rắc bột mì, đổ rượu vang đỏ vào khuấy đều, thêm gà và thảo mộc.',
      'Đậy nắp, om lửa nhỏ 50 phút đến khi gà mềm và sốt sánh.'
    ],
    nutrition: { calories: 520, protein: 38, carbs: 16, fats: 30, fiber: 2 },
    caption: 'Coq au Vin om rượu vang đỏ kiểu Pháp, thịt gà mềm rục thơm nồng 🍷',
    body: 'Chọn rượu vang đỏ khô mà bạn thích uống, vị món ăn sẽ phụ thuộc vào rượu.',
    tags: ['french', 'chicken', 'slowcook']
  },
  {
    name: 'Hummus & Pita',
    description: 'Đậu gà xay mịn với tahini, chanh, tỏi, dùng kèm bánh pita nướng nóng.',
    cuisine_type: 'Mediterranean',
    difficulty: 'easy',
    prep_time: 15,
    cook_time: 0,
    servings: 4,
    dietary_tags: ['vegan', 'vegetarian', 'dairy-free'],
    ingredients: [
      'Đậu gà nấu chín|400|g', 'Tahini|3|tbsp', 'Nước cốt chanh|2|tbsp', 'Tỏi|2|tép',
      'Dầu ô liu|3|tbsp', 'Nước đá lạnh|3|tbsp', 'Muối|0.5|tsp', 'Bột thì là|0.5|tsp', 'Bánh pita|4|cái', 'Hạt mè rang|1|tsp'
    ],
    instructions: [
      'Xay đậu gà, tahini, nước cốt chanh, tỏi và muối trong máy xay.',
      'Thêm nước đá từng thìa cho đến khi hỗn hợp mịn và bông.',
      'Cho hummus ra đĩa, tạo vòng xoáy và rưới dầu ô liu.',
      'Rắc bột thì là, hạt mè và dùng kèm bánh pita nướng nóng.'
    ],
    nutrition: { calories: 350, protein: 14, carbs: 42, fats: 15, fiber: 10 },
    caption: 'Hummus mịn bông ăn kèm pita nướng, món khai vị Trung Đông dễ gây nghiện 🫓',
    body: 'Dùng nước đá lạnh thay nước thường khi xay sẽ giúp hummus bông và mịn hơn.',
    tags: ['hummus', 'mediterranean', 'snack']
  },
  {
    name: 'Gà Nướng Chanh & Thảo Mộc',
    description: 'Đùi gà ướp chanh vàng, tỏi, oregano, hương thảo nướng da giòn.',
    cuisine_type: 'Mediterranean',
    difficulty: 'easy',
    prep_time: 20,
    cook_time: 25,
    servings: 4,
    dietary_tags: ['gluten-free', 'dairy-free', 'high-protein', 'low-carb'],
    ingredients: [
      'Đùi gà|600|g', 'Chanh vàng|2|quả', 'Tỏi|4|tép', 'Oregano khô|2|tsp',
      'Hương thảo|3|cành', 'Dầu ô liu|3|tbsp', 'Mật ong|1|tbsp', 'Muối|1|tsp', 'Tiêu đen|0.5|tsp'
    ],
    instructions: [
      'Trộn nước cốt chanh, tỏi băm, thảo mộc, dầu ô liu, mật ong, muối và tiêu.',
      'Ướp gà với hỗn hợp trong ít nhất 15 phút.',
      'Nướng gà ở 200°C trong 25 phút đến khi da vàng giòn.',
      'Trang trí với lát chanh và hương thảo tươi.'
    ],
    nutrition: { calories: 390, protein: 34, carbs: 8, fats: 25, fiber: 1 },
    caption: 'Gà nướng chanh thảo mộc thơm lừng, da giòn và thịt mọng nước 🍋',
    body: 'Ướp gà qua đêm trong tủ lạnh sẽ thấm vị hơn, chỉ cần bỏ ra nhiệt độ phòng 15 phút trước khi nướng.',
    tags: ['chicken', 'mediterranean', 'grill']
  },
  {
    name: 'Súp Ngô Taco',
    description: 'Súp ngô ngọt nấu nước dùng rau củ với đậu đen, cà chua và bột taco.',
    cuisine_type: 'Mexican',
    difficulty: 'easy',
    prep_time: 10,
    cook_time: 20,
    servings: 4,
    dietary_tags: ['vegetarian', 'gluten-free'],
    ingredients: [
      'Ngô ngọt|300|g', 'Đậu đen|200|g', 'Cà chua|2|quả', 'Hành tây|1|củ',
      'Ớt chuông|1|quả', 'Nước dùng rau củ|800|ml', 'Bột taco|2|tsp', 'Dầu ô liu|1|tbsp', 'Ngò rí|20|g', 'Chanh xanh|1|quả'
    ],
    instructions: [
      'Phi hành tây với dầu, thêm bột taco rang thơm.',
      'Cho cà chua, ớt chuông, ngô và nước dùng vào, đun sôi rồi nấu 12 phút.',
      'Thêm đậu đen và nêm muối tiêu.',
      'Múc ra bát, thêm ngò rí và vắt chanh xanh.'
    ],
    nutrition: { calories: 280, protein: 12, carbs: 46, fats: 6, fiber: 10 },
    caption: 'Súp ngô taco ấm nóng, ngọt tự nhiên từ ngô và đậu đen bùi bùi 🌽',
    body: 'Có thể thêm phô mai bào hoặc kem chua lên trên nếu không ăn chay thuần.',
    tags: ['soup', 'mexican', 'vegetarian']
  },
  {
    name: 'Cá Kho Tộ',
    description: 'Cá lóc kho nước mắm đường thốt nốt sệt màu cánh gián, thơm tiêu ớt.',
    cuisine_type: 'Vietnamese',
    difficulty: 'medium',
    prep_time: 15,
    cook_time: 45,
    servings: 4,
    dietary_tags: ['dairy-free', 'high-protein', 'gluten-free'],
    ingredients: [
      'Cá lóc|600|g', 'Nước mắm|3|tbsp', 'Đường thốt nốt|2|tbsp', 'Nước màu|1|tsp',
      'Hành tím|3|củ', 'Tỏi|3|tép', 'Ớt|2|quả', 'Tiêu đen|1|tsp', 'Dầu ăn|1|tbsp', 'Hành lá|30|g'
    ],
    instructions: [
      'Cắt cá thành khoanh dày, ướp nước mắm, đường, nước màu, hành tỏi và tiêu 15 phút.',
      'Xếp hành tím lát mỏng xuống đáy nồi, đặt cá lên trên.',
      'Thêm nước xâm xấp mặt cá, đun sôi rồi hạ lửa nhỏ.',
      'Kho 40 phút đến khi nước sốt sệt lại, thêm ớt và hành lá.'
    ],
    nutrition: { calories: 360, protein: 36, carbs: 14, fats: 18, fiber: 1 },
    caption: 'Cá kho tộ đậm đà màu cánh gián, ăn với cơm trắng những ngày mưa 🐟',
    body: 'Dùng nồi đất hoặc chảo gang để cá kho thơm hơn và nước sốt keo lại đẹp mắt.',
    tags: ['cakho', 'vietnamese', 'family']
  },
  {
    name: 'Cơm Chiên Dương Châu',
    description: 'Cơm nguội xào tơi với trứng, tôm, lạp xưởng, đậu Hà Lan và cà rốt.',
    cuisine_type: 'Chinese',
    difficulty: 'easy',
    prep_time: 10,
    cook_time: 10,
    servings: 3,
    dietary_tags: ['dairy-free', 'high-protein'],
    ingredients: [
      'Cơm nguội|3|chén', 'Trứng|3|quả', 'Tôm tươi|150|g', 'Lạp xưởng|100|g',
      'Đậu Hà Lan|80|g', 'Cà rốt|1|củ', 'Hành lá|40|g', 'Nước tương|1|tbsp', 'Dầu ăn|2|tbsp', 'Muối|0.5|tsp'
    ],
    instructions: [
      'Cắt hạt lựu cà rốt, lạp xưởng và hành lá.',
      'Xào trứng lửa lớn cho chín tơi rồi cho ra đĩa.',
      'Xào tôm, lạp xưởng, đậu Hà Lan và cà rốt 3 phút.',
      'Cho cơm nguội vào đảo tơi, thêm trứng, nước tương, muối và hành lá.'
    ],
    nutrition: { calories: 480, protein: 24, carbs: 58, fats: 16, fiber: 3 },
    caption: 'Cơm chiên dương châu hạt cơm tơi vàng, dọn sạch cơm nguội trong 20 phút 🍳',
    body: 'Cơm nguội để trong tủ lạnh qua đêm là yếu tố quyết định hạt cơm tơi ngon.',
    tags: ['friedrice', 'chinese', 'quick']
  },
  {
    name: 'Bánh Mì Chả Cá',
    description: 'Cá lóc ướp nghệ sả chiên giòn kẹp bánh mì, dưa leo và rau thơm.',
    cuisine_type: 'Vietnamese',
    difficulty: 'medium',
    prep_time: 20,
    cook_time: 15,
    servings: 2,
    dietary_tags: ['dairy-free', 'high-protein'],
    ingredients: [
      'Bánh mì giòn|2|ổ', 'Cá lóc phi lê|300|g', 'Bột nghệ|1|tsp', 'Sả băm|1|tbsp',
      'Tỏi băm|1|tbsp', 'Nước mắm|1|tbsp', 'Dưa leo|1|quả', 'Rau thơm|50|g', 'Mayonnaise|2|tbsp', 'Dầu ăn|2|tbsp'
    ],
    instructions: [
      'Ướp cá với bột nghệ, sả, tỏi, nước mắm và chút muối 10 phút.',
      'Chiên cá đến khi vàng giòn hai mặt rồi tách miếng vừa ăn.',
      'Nướng bánh mì cho giòn, phết mayonnaise.',
      'Kẹp cá, dưa leo và rau thơm vào bánh mì, dùng nóng.'
    ],
    nutrition: { calories: 520, protein: 34, carbs: 58, fats: 20, fiber: 3 },
    caption: 'Bánh mì chả cá giòn rụm, thơm mùi sả và nghệ, sáng nào cũng muốn ăn 🥖',
    body: 'Chiên cá thật giòn rồi mới kẹp vào bánh để bánh không bị mềm.',
    tags: ['banhmi', 'vietnamese', 'streetfood']
  }
];

const COMMENT_BODIES = [
  'Món này nhìn ngon quá, cuối tuần mình thử ngay!',
  'Công thức rõ ràng quá, cảm ơn bạn đã chia sẻ nhé.',
  'Mình vừa nấu thử, cả nhà khen hết lời.',
  'Có thể thay nguyên liệu chính bằng loại khác không bạn?',
  'Màu nước sốt đẹp quá, bí quyết là gì vậy?',
  'Đúng món mình đang tìm để nấu cho bữa tối nay.',
  'Lưu lại liền để cuối tuần trổ tài.',
  'Mình thích cách bạn trình bày các bước rất dễ theo.',
  'Ăn kèm cơm nóng hay bún đều hợp hết.',
  'Món này chắc hợp cho những ngày trời mát.',
  'Bao nhiêu người ăn vậy bạn, mình muốn nấu phần đôi.',
  'Nhìn phần dinh dưỡng cũng hợp lý nữa.',
  'Mình sẽ giảm bớt đường một chút cho hợp khẩu vị nhà mình.',
  'Cảm ơn bạn, mình học thêm được mẹo nướng thơm quá.',
  'Món chay mà nhìn đậm đà ghê.',
  'Chắc phải đi chợ mua nguyên liệu ngay thôi.',
  'Bạn dùng loại sốt nào vậy, mình muốn thử đúng vị.',
  'Lần đầu nấu mà thành công luôn, cảm ơn bạn!',
  'Thêm chút ớt tươi nữa là chuẩn bài.',
  'Mình thích những công thức 30 phút như thế này.',
  'Đã bookmark để làm cho cả nhà vào Chủ nhật.',
  'Nhìn hấp dẫn quá, mình đói bụng rồi đây.',
  'Bước cuối quan trọng thật, mình suýt bỏ qua.',
  'Cảm ơn bạn đã ghi rõ thời gian chuẩn bị và nấu.',
  'Món này chắc chắn sẽ có mặt trong thực đơn tuần sau của mình.'
];

const REPLY_BODIES = [
  'Cảm ơn bạn nhiều, nhớ báo lại kết quả nhé!',
  'Mình nghĩ thay được, bạn cứ thử rồi chia sẻ lại nha.',
  'Bí quyết là nướng nguyên liệu trước cho thơm đó bạn.',
  'Mình nấu cho 4 người ăn vừa đủ no luôn.',
  'Cảm ơn bạn đã ghé xem bài viết!'
];

const mulberry32 = (seed) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const shuffle = (items, rng) => {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

const parseIngredient = (raw) => {
  const [name, quantity, unit] = String(raw).split('|');
  return {
    name: String(name || '').trim(),
    quantity: Number(quantity) || 1,
    unit: String(unit || '').trim()
  };
};

const toSnapshot = (recipe) => ({
  version: 1,
  name: recipe.name,
  description: recipe.description,
  cuisine_type: recipe.cuisine_type,
  difficulty: recipe.difficulty,
  prep_time: recipe.prep_time,
  cook_time: recipe.cook_time,
  servings: recipe.servings,
  instructions: recipe.instructions,
  dietary_tags: recipe.dietary_tags,
  ingredients: recipe.ingredients.map(parseIngredient),
  nutrition: recipe.nutrition,
  image_url: null
});

/**
 * Round-robin across chefs so the feed mixes authors:
 *   - rounds 0 and 1: 16 public posts each
 *   - round 2: 3 connections-only posts (chefs 0..2)
 *   - round 3: 3 public posts (chefs 0..2)
 * Total: 35 public + 3 connections-only = 38 posts.
 */
const buildPostSpecs = () => {
  const perChef = [];
  for (let c = 0; c < TOTAL_CHEFS; c++) {
    if (c < CONNECTED_CHEFS) {
      perChef.push([
        { chefIdx: c, visibility: 'public' },
        { chefIdx: c, visibility: 'public' },
        { chefIdx: c, visibility: 'connections' },
        { chefIdx: c, visibility: 'public' }
      ]);
    } else {
      perChef.push([
        { chefIdx: c, visibility: 'public' },
        { chefIdx: c, visibility: 'public' }
      ]);
    }
  }

  const maxPosts = Math.max(...perChef.map((list) => list.length));
  const specs = [];
  for (let round = 0; round < maxPosts; round++) {
    for (let c = 0; c < TOTAL_CHEFS; c++) {
      if (perChef[c][round]) specs.push(perChef[c][round]);
    }
  }
  return specs;
};

const getTargetEmail = () => {
  const index = process.argv.indexOf('--user');
  if (index !== -1 && process.argv[index + 1]) return process.argv[index + 1];
  const prefixed = process.argv.find((arg) => arg.startsWith('--user='));
  return prefixed ? prefixed.slice('--user='.length) : null;
};

const ensureCatalog = (postCount) => {
  if (RECIPE_CATALOG.length < postCount) {
    throw new Error(`Recipe catalog has ${RECIPE_CATALOG.length} items but ${postCount} posts are needed`);
  }
  if (new Set(RECIPE_CATALOG.map((recipe) => recipe.name)).size !== RECIPE_CATALOG.length) {
    throw new Error('Recipe catalog contains duplicate names');
  }
  const overlongCaption = RECIPE_CATALOG.find((recipe) => recipe.caption.length > 200);
  if (overlongCaption) {
    throw new Error(`Caption exceeds 200 characters: ${overlongCaption.name}`);
  }
};

const seed = async () => {
  const targetEmail = getTargetEmail();
  const client = await db.pool.connect();
  const summary = {};

  try {
    await client.query('BEGIN');

    const mockEmailPatterns = [MOCK_EMAIL_DOMAIN, ...LEGACY_MOCK_EMAIL_DOMAINS].map(
      (domain) => `%@${domain}`
    );
    const existingMock = await client.query(
      'SELECT id FROM users WHERE email LIKE ANY($1::text[])',
      [mockEmailPatterns]
    );
    const existingMockIds = existingMock.rows.map((row) => row.id);

    let viewer = null;
    if (targetEmail) {
      const existingUser = await client.query(
        'SELECT id, email, name FROM users WHERE email = $1',
        [targetEmail]
      );
      if (!existingUser.rows[0]) {
        throw new Error(`User not found: ${targetEmail}`);
      }
      viewer = existingUser.rows[0];

      if (existingMockIds.length > 0) {
        await client.query(
          'DELETE FROM notifications WHERE user_id = $1 AND actor_id = ANY($2::uuid[])',
          [viewer.id, existingMockIds]
        );
      }
    }

    if (existingMockIds.length > 0) {
      // Cascades remove posts, likes, saves, comments, connections and notifications.
      await client.query('DELETE FROM users WHERE id = ANY($1::uuid[])', [existingMockIds]);
    }

    const passwordHash = await bcrypt.hash(MOCK_PASSWORD, 10);

    const chefIds = [];
    for (let i = 0; i < CHEFS.length; i++) {
      const chef = CHEFS[i];
      const email = `chef${String(i + 1).padStart(2, '0')}@${MOCK_EMAIL_DOMAIN}`;
      const result = await client.query(
        `INSERT INTO users (email, password_hash, name, bio)
         VALUES ($1, $2, $3, $4)
         RETURNING id`,
        [email, passwordHash, chef.name, chef.bio]
      );
      chefIds.push(result.rows[0].id);
    }

    if (!viewer) {
      const result = await client.query(
        `INSERT INTO users (email, password_hash, name, bio)
         VALUES ($1, $2, $3, $4)
         RETURNING id, email, name`,
        [
          REVIEWER_EMAIL,
          passwordHash,
          'Demo Reviewer',
          'Tài khoản demo dùng để kiểm thử phân trang Community.'
        ]
      );
      viewer = result.rows[0];
    }

    const specs = buildPostSpecs();
    ensureCatalog(specs.length);

    const rng = mulberry32(20261222);
    const baseTime = Date.now() - 3 * 60 * 60 * 1000;
    const postMeta = [];

    for (let i = 0; i < specs.length; i++) {
      const spec = specs[i];
      const recipe = RECIPE_CATALOG[(i * 7) % RECIPE_CATALOG.length];
      const snapshot = toSnapshot(recipe);
      const createdAt = new Date(baseTime - i * 5 * 60 * 60 * 1000);

      const result = await client.query(
        `INSERT INTO community_posts
           (user_id, recipe_id, caption, body, snapshot, tags, visibility, status, created_at, updated_at)
         VALUES ($1, NULL, $2, $3, $4, $5, $6, 'published', $7, $7)
         RETURNING id`,
        [
          chefIds[spec.chefIdx],
          recipe.caption,
          recipe.body,
          JSON.stringify(snapshot),
          recipe.tags,
          spec.visibility,
          createdAt
        ]
      );

      postMeta.push({
        id: result.rows[0].id,
        authorId: chefIds[spec.chefIdx],
        createdAt,
        visibility: spec.visibility,
        recipeName: recipe.name,
        likerIds: [],
        commenterIds: []
      });
    }

    const otherChefIds = (authorId) => chefIds.filter((id) => id !== authorId);

    // Likes
    for (const post of postMeta) {
      const likeCount = 2 + Math.floor(rng() * 14); // 2..15
      const likers = shuffle(otherChefIds(post.authorId), rng).slice(0, likeCount);
      for (const likerId of likers) {
        await client.query(
          'INSERT INTO post_likes (post_id, user_id) VALUES ($1, $2) ON CONFLICT (post_id, user_id) DO NOTHING',
          [post.id, likerId]
        );
      }
      post.likerIds = likers;
    }

    // Saves by mock chefs
    for (const post of postMeta) {
      const saveCount = Math.floor(rng() * 5); // 0..4
      const savers = shuffle(otherChefIds(post.authorId), rng).slice(0, saveCount);
      for (const saverId of savers) {
        await client.query(
          'INSERT INTO post_saves (post_id, user_id) VALUES ($1, $2) ON CONFLICT (post_id, user_id) DO NOTHING',
          [post.id, saverId]
        );
      }
    }

    // Comments (+ replies on the featured post)
    for (let i = 0; i < postMeta.length; i++) {
      const post = postMeta[i];
      const topLevelCount = i === 0 ? FEATURED_COMMENT_COUNT : Math.floor(rng() * 4);
      const replyCount = i === 0 ? 4 : 0;
      // Shuffle once per post, then cycle through the pool so comments come from
      // several different chefs instead of always the first one.
      const commenterPool = shuffle(otherChefIds(post.authorId), rng);
      const pickCommenter = (index, offset = 0) => commenterPool[(index + offset) % commenterPool.length];

      for (let c = 0; c < topLevelCount; c++) {
        const commenterId = pickCommenter(c);
        const body = COMMENT_BODIES[(i * 5 + c) % COMMENT_BODIES.length];
        const createdAt = new Date(post.createdAt.getTime() + (c + 1) * 2 * 60 * 1000);
        const inserted = await client.query(
          `INSERT INTO post_comments (post_id, user_id, parent_id, body, status, created_at, updated_at)
           VALUES ($1, $2, NULL, $3, 'published', $4, $4)
           RETURNING id`,
          [post.id, commenterId, body, createdAt]
        );
        post.commenterIds.push(commenterId);

        if (c < replyCount) {
          const replierId = pickCommenter(c, 1);
          const replyBody = REPLY_BODIES[c % REPLY_BODIES.length];
          const replyCreatedAt = new Date(createdAt.getTime() + 60 * 1000);
          await client.query(
            `INSERT INTO post_comments (post_id, user_id, parent_id, body, status, created_at, updated_at)
             VALUES ($1, $2, $3, $4, 'published', $5, $5)`,
            [post.id, replierId, inserted.rows[0].id, replyBody, replyCreatedAt]
          );
        }
      }

      // A few posts get a single organic comment so notifications have real data.
      if (i !== 0 && i % 4 === 1) {
        const commenterId = shuffle(otherChefIds(post.authorId), rng)[0];
        const body = COMMENT_BODIES[(i * 3) % COMMENT_BODIES.length];
        const createdAt = new Date(post.createdAt.getTime() + 30 * 60 * 1000);
        await client.query(
          `INSERT INTO post_comments (post_id, user_id, parent_id, body, status, created_at, updated_at)
           VALUES ($1, $2, NULL, $3, 'published', $4, $4)`,
          [post.id, commenterId, body, createdAt]
        );
        post.commenterIds.push(commenterId);
      }
    }

    // Reviewer likes (8 public posts across the feed)
    const reviewerLikeIndexes = [0, 3, 6, 10, 16, 22, 29, 35];
    for (const postIndex of reviewerLikeIndexes) {
      await client.query(
        `INSERT INTO post_likes (post_id, user_id, created_at)
         VALUES ($1, $2, $3)
         ON CONFLICT (post_id, user_id) DO NOTHING`,
        [postMeta[postIndex].id, viewer.id, new Date(baseTime - postIndex * 30 * 60 * 1000)]
      );
    }

    // Reviewer saves (11 public posts -> Saved tab paginates at limit 9)
    const reviewerSaveIndexes = [1, 4, 7, 11, 13, 17, 19, 21, 25, 28, 36];
    for (const postIndex of reviewerSaveIndexes) {
      await client.query(
        `INSERT INTO post_saves (post_id, user_id, created_at)
         VALUES ($1, $2, $3)
         ON CONFLICT (post_id, user_id) DO NOTHING`,
        [postMeta[postIndex].id, viewer.id, new Date(baseTime - postIndex * 25 * 60 * 1000)]
      );
    }

    // Connections for the reviewer
    const insertConnection = async (requesterId, recipientId, status, note, hoursAgo, respondedHoursAgo = null) => {
      const createdAt = new Date(baseTime - hoursAgo * 60 * 60 * 1000);
      const respondedAt = respondedHoursAgo === null
        ? null
        : new Date(baseTime - respondedHoursAgo * 60 * 60 * 1000);
      await client.query(
        `INSERT INTO connections
           (requester_id, recipient_id, status, note, responded_at, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $6)
         ON CONFLICT DO NOTHING`,
        [requesterId, recipientId, status, note || null, respondedAt, createdAt]
      );
    };

    // Accepted connections: chefs 0, 1, 2 (their posts appear in Connections tab)
    await insertConnection(viewer.id, chefIds[0], 'accepted', 'Chào Minh Anh, mình muốn kết nối để học thêm món Việt!', 72, 70);
    await insertConnection(chefIds[1], viewer.id, 'accepted', 'Rất vui được kết nối với bạn!', 68, 66);
    await insertConnection(viewer.id, chefIds[2], 'accepted', 'Kết nối nhé, mình thích các món nướng của bạn.', 64, 62);

    // Incoming pending requests: chefs 3, 4, 5
    await insertConnection(chefIds[3], viewer.id, 'pending', 'Mình thấy bạn thích món lành mạnh, kết nối nhé!', 20);
    await insertConnection(chefIds[4], viewer.id, 'pending', 'Mình muốn chia sẻ vài công thức chay.', 16);
    await insertConnection(chefIds[5], viewer.id, 'pending', 'Kết nối để cùng trao đổi món cho gia đình nhé!', 12);

    // Outgoing pending requests: chefs 6, 7
    await insertConnection(viewer.id, chefIds[6], 'pending', 'Chào Tuấn Kiệt, mình rất thích món ramen của bạn!', 8);
    await insertConnection(viewer.id, chefIds[7], 'pending', 'Mình muốn học thêm công thức tráng miệng.', 5);

    // Keep counters consistent with the rows actually inserted
    await client.query(
      `UPDATE community_posts p
       SET likes_count = (SELECT COUNT(*)::int FROM post_likes pl WHERE pl.post_id = p.id),
           saves_count = (SELECT COUNT(*)::int FROM post_saves ps WHERE ps.post_id = p.id),
           comments_count = (
             SELECT COUNT(*)::int FROM post_comments pc
             WHERE pc.post_id = p.id AND pc.status = 'published' AND pc.deleted_at IS NULL
           )
       WHERE p.id = ANY($1::uuid[])`,
      [postMeta.map((post) => post.id)]
    );

    // Notifications for the reviewer (16 total -> 2 pages at limit 12)
    const addNotification = async (actorId, type, entityType, entityId, index, isRead) => {
      await client.query(
        `INSERT INTO notifications (user_id, actor_id, type, entity_type, entity_id, is_read, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [viewer.id, actorId, type, entityType, entityId, isRead, new Date(baseTime - index * 10 * 60 * 1000)]
      );
    };

    let notificationIndex = 0;
    const likeNotificationPosts = [0, 3, 6, 10, 16, 22];
    for (const postIndex of likeNotificationPosts) {
      const post = postMeta[postIndex];
      const actorId = post.likerIds[0];
      if (!actorId) continue;
      await addNotification(actorId, 'post_like', 'post', post.id, notificationIndex, notificationIndex >= 10);
      notificationIndex += 1;
    }

    const commentNotificationPosts = postMeta
      .map((post, index) => ({ post, index }))
      .filter(({ post }) => post.commenterIds.length > 0)
      .slice(0, 4);
    for (const { post } of commentNotificationPosts) {
      await addNotification(
        post.commenterIds[0],
        'post_comment',
        'post',
        post.id,
        notificationIndex,
        notificationIndex >= 10
      );
      notificationIndex += 1;
    }

    for (const chefIndex of [3, 4, 5]) {
      await addNotification(chefIds[chefIndex], 'connection_request', 'user', chefIds[chefIndex], notificationIndex, notificationIndex >= 10);
      notificationIndex += 1;
    }

    for (const chefIndex of [0, 1, 2]) {
      await addNotification(chefIds[chefIndex], 'connection_accepted', 'user', chefIds[chefIndex], notificationIndex, notificationIndex >= 10);
      notificationIndex += 1;
    }

    await client.query('COMMIT');

    summary.viewer = { id: viewer.id, email: viewer.email, name: viewer.name };
    summary.chefs = chefIds.length;
    summary.posts = postMeta.length;
    summary.publicPosts = postMeta.filter((post) => post.visibility === 'public').length;
    summary.connectionOnlyPosts = postMeta.filter((post) => post.visibility === 'connections').length;
    summary.featuredPost = { id: postMeta[0].id, name: postMeta[0].recipeName };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }

  return summary;
};

const verifyPagination = async (viewer) => {
  const results = [];

  const checkFeed = async (tab, limit) => {
    const firstPage = await CommunityPost.findFeed(viewer.id, { tab, limit, page: 1, sort: 'recent' });
    const totalPages = Math.ceil(firstPage.total / limit);
    const pageSizes = [];
    const uniqueIds = new Set();

    for (let page = 1; page <= totalPages; page++) {
      const { posts } = await CommunityPost.findFeed(viewer.id, { tab, limit, page, sort: 'recent' });
      pageSizes.push(posts.length);
      posts.forEach((post) => uniqueIds.add(post.id));
    }

    const paginationWorks =
      totalPages > 1 &&
      pageSizes.every((size) => size > 0 && size <= limit) &&
      uniqueIds.size === firstPage.total;

    return { tab, limit, total: firstPage.total, totalPages, pageSizes, uniqueAcrossPages: uniqueIds.size, paginationWorks };
  };

  results.push(await checkFeed('discover', FEED_LIMIT));
  results.push(await checkFeed('connections', FEED_LIMIT));
  results.push(await checkFeed('saved', FEED_LIMIT));

  const cooksResult = await db.query(
    `SELECT COUNT(*)::int AS total
     FROM users u
     WHERE u.id <> $1
       AND EXISTS (
         SELECT 1 FROM community_posts p
         WHERE p.user_id = u.id
           AND p.status = 'published'
           AND p.deleted_at IS NULL
           AND p.visibility = 'public'
       )`,
    [viewer.id]
  );
  const cooksTotal = cooksResult.rows[0].total;
  results.push({
    tab: 'cooks',
    limit: COOKS_LIMIT,
    total: cooksTotal,
    totalPages: Math.ceil(cooksTotal / COOKS_LIMIT),
    pageSizes: [Math.min(COOKS_LIMIT, cooksTotal), Math.max(0, cooksTotal - COOKS_LIMIT)],
    paginationWorks: Math.ceil(cooksTotal / COOKS_LIMIT) > 1
  });

  const featuredPost = await CommunityPost.findFeed(viewer.id, { tab: 'discover', limit: 1, page: 1, sort: 'recent' });
  const featured = featuredPost.posts[0];
  if (featured) {
    const commentsPage1 = await CommunityComment.listByPost(featured.id, viewer.id, { page: 1, limit: 20 });
    results.push({
      tab: 'comments (featured post)',
      limit: 20,
      total: commentsPage1.total,
      totalPages: Math.ceil(commentsPage1.total / 20),
      pageSizes: [commentsPage1.comments.length, Math.max(0, commentsPage1.total - 20)],
      paginationWorks: commentsPage1.total > 20,
      note: 'CommentSection.jsx currently only fetches page 1 (limit 20) and renders no Pagination UI'
    });
  }

  const notificationsPage1 = await Notification.listByUser(viewer.id, { page: 1, limit: NOTIFICATIONS_LIMIT });
  const notificationsTotal = notificationsPage1.total;
  results.push({
    tab: 'notifications',
    limit: NOTIFICATIONS_LIMIT,
    total: notificationsTotal,
    totalPages: Math.ceil(notificationsTotal / NOTIFICATIONS_LIMIT),
    pageSizes: [notificationsPage1.items.length, Math.max(0, notificationsTotal - NOTIFICATIONS_LIMIT)],
    paginationWorks: Math.ceil(notificationsTotal / NOTIFICATIONS_LIMIT) > 1
  });

  return results;
};

const run = async () => {
  try {
    const summary = await seed();

    console.log('\nCommunity mock data seeded successfully.');
    console.log(`Viewer account : ${summary.viewer.email} / ${MOCK_PASSWORD}`);
    console.log(`Mock chefs     : ${summary.chefs} (chef01..chef${String(summary.chefs).padStart(2, '0')}@${MOCK_EMAIL_DOMAIN}, same password)`);
    console.log(`Posts          : ${summary.posts} total (${summary.publicPosts} public, ${summary.connectionOnlyPosts} connections-only)`);
    console.log(`Featured post  : "${summary.featuredPost.name}" (${FEATURED_COMMENT_COUNT} top-level comments + 4 replies)`);

    const pagination = await verifyPagination(summary.viewer);
    console.log('\nPagination self-check (viewer = seeded reviewer):');
    for (const item of pagination) {
      console.log(
        `  - ${item.tab.padEnd(26)} total=${String(item.total).padStart(2)}  pages=${item.totalPages}  perPage=[${item.pageSizes.join(', ')}]  ${item.paginationWorks ? 'PASS' : 'CHECK'}${item.note ? `  (${item.note})` : ''}`
      );
    }

    const feedChecks = pagination.filter((item) => ['discover', 'connections', 'saved', 'cooks'].includes(item.tab));
    const allPass = feedChecks.every((item) => item.paginationWorks);
    console.log(`\nResult: ${allPass ? 'PASS - all feed tabs have more than one page' : 'CHECK - some tabs have only one page'}`);
  } catch (error) {
    console.error('Seed community failed:', error.message);
    process.exitCode = 1;
  } finally {
    await db.pool.end();
  }
};

run();
