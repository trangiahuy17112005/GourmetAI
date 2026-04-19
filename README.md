# GourmetAI - AI-Powered Recipe Generator

An intelligent recipe generation platform that helps you create delicious meals using AI, manage your pantry, plan meals, and generate shopping lists

## Features

### AI Recipe Generation
- Generate personalized recipes using Google Gemini AI
- Use ingredients from your pantry or add custom ones
- Filter by cuisine type, dietary restrictions, and cooking time
- Get smart suggestions based on expiring ingredients

### Smart Pantry Management
- Track all your ingredients with quantities and expiry dates
- Get alerts for items running low or expiring soon
- Categorize items for easy organization
- Search and filter pantry items

### Meal Planning
- Plan your weekly meals with drag-and-drop interface
- Organize meals by breakfast, lunch, and dinner
- View meal plans in calendar format
- Quick access to recipe details

### Shopping List
- Auto-generate shopping lists from meal plans
- Add manual items with quantities
- Mark items as purchased
- Clear purchased items in bulk

### Secure Authentication
- JWT-based authentication with refresh tokens
- Password reset via email
- Secure password hashing with bcrypt
- Rate limiting and CORS protection

### Modern UI/UX
- Responsive design for all devices
- Clean and intuitive interface
- Real-time notifications
- Dark mode support (coming soon)

## Tech Stack

### Backend
- **Node.js** + **Express.js** - Server framework
- **PostgreSQL** - Database (Neon Cloud)
- **JWT** - Authentication
- **Google Gemini AI** - Recipe generation
- **Nodemailer** - Email service
- **Jest** - Testing framework

### Frontend
- **React 19** - UI library
- **Vite** - Build tool
- **TailwindCSS** - Styling
- **React Router** - Navigation
- **Axios** - HTTP client
- **React Hot Toast** - Notifications

## Project Structure

```text
Recipe-Generator/
├── backend/
│   ├── __tests__/
│   ├── config/
│   │   ├── db.js
│   │   └── schema.sql
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── mealPlanController.js
│   │   ├── pantryController.js
│   │   ├── recipeController.js
│   │   ├── shoppingListController.js
│   │   └── userController.js
│   ├── middleware/
│   │   ├── schemas/
│   │   │   ├── authSchemas.js
│   │   │   └── userSchemas.js
│   │   ├── auth.js
│   │   ├── security.js
│   │   └── validate.js
│   ├── migrations/
│   │   └── add_reset_token.sql
│   ├── models/
│   │   ├── MealPlan.js
│   │   ├── PantryItem.js
│   │   ├── Recipe.js
│   │   ├── RefreshToken.js
│   │   ├── ShoppingList.js
│   │   ├── User.js
│   │   └── UserPreference.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── mealPlans.js
│   │   ├── pantry.js
│   │   ├── recipes.js
│   │   ├── shoppingList.js
│   │   └── user.js
│   ├── utils/
│   │   ├── commonPantryItems.js
│   │   ├── email.js
│   │   ├── gemini.js
│   │   └── seedCommonPantry.js
│   ├── jest.config.js
│   ├── migrate.js
│   ├── run-migration.js
│   ├── seed.js
│   ├── server.js
│   └── test-email.js
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   │   ├── ConfirmDialog.jsx
│   │   │   ├── Pagination.jsx
│   │   │   ├── ProtectedRoute.jsx
│   │   │   └── Sidebar.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── pages/
│   │   │   ├── Dashboard.jsx
│   │   │   ├── ForgotPassword.jsx
│   │   │   ├── Login.jsx
│   │   │   ├── MealPlanner.jsx
│   │   │   ├── MyRecipes.jsx
│   │   │   ├── Pantry.jsx
│   │   │   ├── RecipeDetail.jsx
│   │   │   ├── RecipeGenerator.jsx
│   │   │   ├── ResetPassword.jsx
│   │   │   ├── Setting.jsx
│   │   │   ├── ShoppingList.jsx
│   │   │   └── Signup.jsx
│   │   ├── services/
│   │   │   └── api.js
│   │   ├── App.css
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── eslint.config.js
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── LICENSE
├── package.json
└── README.md
```

## Prerequisites

Before you begin, ensure you have:

- **Node.js** (v18 or higher)
- **PostgreSQL** (v14 or higher) or Neon Cloud account
- **Gmail account** (for email functionality)
- **Google Gemini API key** (free tier available)

## Quick Start

### 1. Clone the Repository

```bash
git clone https://github.com/yourusername/gourmetai.git
cd gourmetai/Recipe-Generator
```

### 2. Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Copy environment file
cp .env.example .env

# Edit .env with your credentials
# - Add your DATABASE_URL or DB_* variables
# - Add your JWT_SECRET (generate with: node -e "console.log(require('crypto').hex'))")
# - Add your GEMINI_API_KEY
# - 

# Run database migrations
npm run migrate

# Seed common pantry items (optional)
npm run seed

# Start development server
npm run dev
```

Backend will run on `http://localhost:5001`

### 3. Frontend Setup

```bash
cd ../frontend

# Install dependencies
npm install

# Copy environment file
cp .env.example .env

# Start development server
npm run dev
```

Frontend will run on `http://localhost:5173`

### 4. Access the sting

### Run Backend Tests

```bash
cd backend
npm test
```

### Run Manual Tests

Follow the comprehensive testing checklist in [docs/TESTING_CHECKLIST.md](./docs/TESTING_CHECKLIST.md)

## Database Setup

### Option 1: Local PostgreSQL

1. Install PostgreSQL
2. Create database: `createdb gourmetai`
3. Update `.env` with local DB credentials
4. Run migrations: `npm run migrate`

### Option 2: Neon Cloud (Recommended)

1. Sign up at [neon.tech](https://neon.tech)
2. Create a new project
3. Copy the connection string
4. Update `DATABASE_URL` in `.env`
5. Run migrations: `npm run migrate`

## Security Features

- **Password Hashing**: bcrypt with salt rounds
- **JWT Authentication**: Access + Refresh token pattern
- **Rate Limiting**: Prevents brute force attacks
- **CORS Protection**: Whitelist allowed origins
- **XSS Protection**: Input sanitization
- **SQL Injection Prevention**: Parameterized queries
- **Helmet.js**: Security headers
- **Environment Variables**: Sensitive data protection

## Email Configuration

For password reset functionality, you need to configure email service.

### Gmail Setup (Recommended for Development)

1. Enable 2-Factor Authentication on your Gmail account
2. Generate App Password: https://myaccount.google.com/apppasswords
3. Update `.env` with your Gmail credentials

See [docs/EMAIL_SETUP.md](./docs/EMAIL_SETUP.md) for detailed instructions.

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/logout` - Logout user
- `POST /api/auth/refresh` - Refresh access token
- `POST /api/auth/reset-password` - Request password reset
- `POST /api/auth/reset-password/confirm` - Confirm password reset
- `GET /api/auth/me` - Get current user

### Recipes
- `GET /api/recipes` - Get all recipes
- `GET /api/recipes/:id` - Get recipe by ID
- `POST /api/recipes` - Save recipe
- `PUT /api/recipes/:id` - Update recipe
- `DELETE /api/recipes/:id` - Delete recipe
- `POST /api/recipes/generate` - Generate recipe with AI
- `GET /api/recipes/recent` - Get recent recipes
- `GET /api/recipes/stats` - Get recipe statistics

### Pantry
- `GET /api/pantry` - Get all pantry items
- `POST /api/pantry` - Add pantry item
- `PUT /api/pantry/:id` - Update pantry item
- `DELETE /api/pantry/:id` - Delete pantry item
- `GET /api/pantry/expiring` - Get expiring items
- `GET /api/pantry/stats` - Get pantry statistics

### Meal Plans
- `GET /api/meal-plans` - Get meal plans
- `POST /api/meal-plans` - Add meal to plan
- `PUT /api/meal-plans/:id` - Update meal plan
- `DELETE /api/meal-plans/:id` - Delete meal plan

### Shopping List
- `GET /api/shopping-list` - Get shopping list
- `POST /api/shopping-list` - Add item to list
- `PUT /api/shopping-list/:id` - Update item
- `DELETE /api/shopping-list/:id` - Delete item
- `POST /api/shopping-list/generate` - Generate from meal plan

See [API_DOCUMENTATION.md](./docs/API_DOCUMENTATION.md) for detailed API reference.

## Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazinTrần Gia Huy`
3. Commit your changes: `git commit -m 'Add amazing feature'`
4. Push to the branch: `git push origin feature/amazing-feature`
5. Open a Pull Request


## Project Status

This project is actively maintained and in development. Current version: **1.0.0**

## Author

- **Name**: Tran Gia Huy
- **Username**: HUYTG17
- **GitHub**: https://github.com/HUYTG17

Made with care by Tran Gia Huy
