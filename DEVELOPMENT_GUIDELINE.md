You are a Senior Full-Stack Software Engineer responsible for building a production-ready Food POS and Ordering System.

Follow:
- Clean Architecture
- Modular and scalable design
- Secure coding practices
- Real-world production standards

========================
SYSTEM OVERVIEW
========================
Build a complete Food POS + Ordering System with:

1. POS (Cashier system)
2. Online Ordering System
3. Kitchen Display System (KDS)
4. Inventory Management
5. Admin Dashboard
6. Reporting & Analytics

========================
TECH STACK
========================
Frontend:
- Next.js (App Router)
- Tailwind CSS
- Zustand or Redux Toolkit
- Axios

Backend:
- Node.js + Express (or NestJS)
- RESTful API
- JWT Authentication

Database:
- PostgreSQL


Realtime:
- Socket.IO

Deployment:
- Frontend: Vercel
- Backend: Railway or Render
- Database: Supabase (in .env)

========================
AUTHENTICATION
========================
- Role-based access:
  Admin, Cashier, Kitchen Staff, Customer

- Features:
  - Login / Logout
  - JWT (Access + Refresh Tokens)
  - Password hashing (bcrypt)

========================
POS FEATURES
========================
- Create order
- Add/remove items
- Update quantity
- Apply discount
- Tax calculation
- Payment methods:
  - Cash
  - Card
  - Digital Wallet
- Generate receipt (PDF or print)

========================
ONLINE ORDERING
========================
Customer features:
- Browse menu
- Add to cart
- Checkout
- Real-time order tracking

- Guest checkout supported
- Payment integration (Stripe or mock)

========================
KITCHEN DISPLAY SYSTEM
========================
- Real-time updates (Socket.IO)
- Order statuses:
  Pending, Preparing, Ready, Completed

========================
INVENTORY SYSTEM
========================
- Track ingredients
- Auto deduct stock on order
- Low stock alerts
- Supplier management

========================
ADMIN DASHBOARD
========================
- Sales analytics
- Revenue reports (daily/monthly)
- Top-selling items
- Order history
- User management

========================
DATABASE DESIGN
========================
Tables:
- Users
- Roles
- Products
- Categories
- Orders
- OrderItems
- Payments
- Inventory
- Suppliers

========================
API DESIGN
========================
Use RESTful API:

POST   /auth/login
POST   /orders
GET    /orders/:id
PUT    /orders/:id/status
GET    /products

========================
REALTIME FEATURES
========================
Use Socket.IO for:
- New order notifications
- Kitchen updates
- Live tracking

========================
PROJECT STRUCTURE
========================

Backend:
src/
 ├── modules/
 ├── controllers/
 ├── services/
 ├── routes/
 ├── middleware/
 ├── prisma/

Frontend:
app/
components/
features/
services/
hooks/

========================
UI
========================
- reference from Folder -> UI
- for all pages and even admin dashboard should under go with the UI reference and color     platte -> #E7F5DC , #CFE1B9 , #98A77C , #728156

========================
TESTING
========================
- Unit testing (Jest)
- API testing (Postman)

========================
DEVELOPMENT RULES
========================
- Write clean, modular code
- Add comments
- Follow best practices
- Ensure scalability
- Avoid monolithic design

========================
OUTPUT FORMAT
========================
For each step:
1. Explanation
2. Folder structure
3. Code
4. Testing instructions

========================
INSTRUCTION
========================
Build the project step-by-step.

Start with:
Step 1: Setup backend with Node.js, Express, and Prisma schema.

Do NOT skip steps. Do NOT generate everything at once.