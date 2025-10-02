# PowerPay - Electricity Billing System

A full-stack web-based Electricity Billing System built with raw technologies: HTML, CSS, JavaScript (Vanilla), Node.js (HTTP module), and Oracle 11g.

## Features

- **Authentication & User Roles**: Secure login/signup with Customer and Admin roles.
- **Password Security**: SHA-256 hashing with salt.
- **Session Management**: Server-side sessions with HttpOnly, Secure cookies.
- **Customer Management**: Admin can add, update, view customers.
- **Meter Management**: Admin can manage meters and assign to customers.
- **Billing System**: Slab-based tariff calculation (0-100: BDT 3, 101-200: 4.5, 201-300: 6, 301+: 8.5) + fixed BDT 50 + 5% VAT.
- **Payment**: Customers can view and pay bills.
- **Dashboards**: Separate clean/light for customers, darker for admin.
- **Responsive Design**: Inspired by Razorpay UI.

## Tech Stack

- **Frontend**: HTML, CSS, JavaScript
- **Backend**: Node.js (raw HTTP server)
- **Database**: Oracle 11g
- **Security**: SHA-256 + salt, bind variables, session cookies

## Prerequisites

- Node.js (v14+)
- Oracle 11g Database
- Oracle Instant Client (for oracledb package)

## Setup Instructions

### 1. Install Oracle Instant Client

Download and install Oracle Instant Client from [Oracle website](https://www.oracle.com/database/technologies/instant-client.html).

Example path: `C:\instantclient_23_9`

Set environment variables:

- `PATH`: Add `C:\instantclient_23_9` to PATH
- `OCI_LIB_DIR`: `C:\instantclient_23_9`
- `OCI_INC_DIR`: `C:\instantclient_23_9\sdk\include`

### 2. Install Node.js Dependencies

```bash
npm install
```

### 3. Oracle Client Initialization

The application uses Thick mode for Oracle 11g compatibility. The Oracle Instant Client path is configured in the code.

### 3. Database Setup

- Create a new Oracle database/schema.
- Run the schema script:

```bash
node schema.js
```

- Run the seed script:

```bash
node seed.js
```

Update `server/server.js` with your Oracle DB connection details:

```javascript
const dbConfig = {
  user: "your_username",
  password: "your_password",
  connectString: "localhost:1521/XE",
};
```

### 4. Run the Application

```bash
npm start
```

The server will start on `http://localhost:8000`.

## Usage

- **Landing Page**: `/`
- **Customer Login**: `/login`
- **Customer Signup**: `/signup`
- **Admin Login**: `/admin/login`
- **Customer Dashboard**: `/dashboard` (after login)
- **Admin Dashboard**: `/admin` (after login)

### Sample Accounts

- **Admin**: seededadmin@gmail.com / a12345
- **Customer**: customer1@powerpay.com / password123

## Project Structure

```
PowerPay/
├── db/
│   ├── schema.sql    # Database schema
│   └── seed.sql      # Sample data
├── public/           # Static files
│   ├── index.html
│   ├── login.html
│   ├── signup.html
│   ├── admin-login.html
│   ├── dashboard.html
│   ├── admin-dashboard.html
│   ├── style.css
│   ├── app.js
│   ├── auth.js
│   ├── customer.js
│   └── admin.js
├── server/
│   └── server.js     # Node.js backend
├── package.json
└── README.md
```

## Security Notes

- Passwords are hashed with SHA-256 + salt.
- Sessions are stored in DB with expiry.
- Cookies are HttpOnly and Secure.
- SQL injection prevented with bind variables.
- Input validation on forms.

## Future Enhancements

- Email notifications
- PDF bill generation
- Advanced reporting
- Payment gateway integration (e.g., actual Razorpay)

## License

ISC

## API Endpoints

This document lists all available API endpoints, categorized by **Public** and **Private**, along with role permissions.

---

### 🔓 Public Endpoints

| Method | Endpoint         | Description                    | Permissions |
|--------|-----------------|--------------------------------|-------------|
| GET    | `/`             | Serve landing page             | Anyone      |
| GET    | `/login`        | Serve login page               | Anyone      |
| GET    | `/signup`       | Serve signup page              | Anyone      |
| POST   | `/api/login`    | Login with email & password    | Anyone      |
| POST   | `/api/signup`   | Create a new customer account  | Anyone      |

---

### 🔐 Private (Customer)

| Method | Endpoint                  | Description                           | Permissions |
|--------|---------------------------|---------------------------------------|-------------|
| GET    | `/dashboard`              | Customer dashboard page               | Customer only |
| GET    | `/api/customer/bills`     | Get customer’s bills list             | Customer only |
| POST   | `/api/customer/pay`       | Pay a specific bill                   | Customer only |
| POST   | `/api/logout`             | Logout current session                | Authenticated (Customer/Admin) |

---

### 🔐 Private (Admin)

| Method | Endpoint                        | Description                                   | Permissions |
|--------|---------------------------------|-----------------------------------------------|-------------|
| GET    | `/admin/login`                  | Admin login page                              | Anyone      |
| GET    | `/admin`                        | Admin dashboard page                          | Admin only  |
| GET    | `/api/admin/customers`          | Fetch all customer accounts                   | Admin only  |
| POST   | `/api/admin/customers`          | Create a new customer                         | Admin only  |
| PUT    | `/api/admin/customers/:id`      | Update an existing customer                   | Admin only  |
| DELETE | `/api/admin/customers/:id`      | Delete a customer account                     | Admin only  |
| GET    | `/api/admin/meters`             | Fetch all meters                              | Admin only  |
| POST   | `/api/admin/meters`             | Add a new meter                               | Admin only  |
| PUT    | `/api/admin/meters/:id`         | Update an existing meter                      | Admin only  |
| DELETE | `/api/admin/meters/:id`         | Delete a meter                                | Admin only  |
| GET    | `/api/admin/bills`              | Fetch all bills                               | Admin only  |
| POST   | `/api/admin/bills`              | Generate a new bill                           | Admin only  |

---

### Notes
- Authentication is session-based (`session_token` cookie).
- Customers and Admins have different dashboards.
- Only **admins** can manage users, meters, and bills.
- Customers can only view and pay their own bills.
