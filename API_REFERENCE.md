# Enterprise Operations Manager - API Reference Documentation

## Base URL
```
Production: https://api.enterprise-ops.com/v1
Development: http://localhost:3000/api/v1
```

## Authentication

All API requests require authentication using JWT tokens.

### Headers
```
Authorization: Bearer <jwt_token>
Content-Type: application/json
```

---

## 1. Authentication & Authorization

### POST /auth/login
Authenticate user and receive JWT token.

**Request Body:**
```json
{
  "email": "admin@example.com",
  "password": "securePassword123"
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "user_123",
      "name": "John Doe",
      "email": "admin@example.com",
      "role": "admin",
      
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

### POST /auth/logout
Invalidate current session.

**Response (200):**
```json
{
  "success": true,
  "message": "Logged out successfully"
}
```

### POST /auth/refresh
Refresh access token using refresh token.

**Request Body:**
```json
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

---

## 2. User Management

### GET /users
Retrieve all users with pagination and filtering.

**Query Parameters:**
- `page` (number): Page number (default: 1)
- `limit` (number): Items per page (default: 20)
- `search` (string): Search by name, email, or role
- `role` (string): Filter by role
- `status` (string): Filter by status (active/inactive)

**Response (200):**
```json
{
  "success": true,
  "data": {
    "users": [
      {
        "id": "user_123",
        "name": "John Doe",
        "email": "john@example.com",
        "phone": "+91 98765 43210",
        "role": "Administrator",
        "status": "active",
        "createdAt": "2024-01-15T10:30:00Z",
        "updatedAt": "2024-09-17T08:45:00Z"
      }
    ],
    "pagination": {
      "total": 156,
      "page": 1,
      "limit": 20,
      "totalPages": 8
    }
  }
}
```

### POST /users
Create a new user.

**Required Permission:** `users.create`

**Request Body:**
```json
{
  "name": "Jane Smith",
  "email": "jane@example.com",
  "phone": "+91 98765 43211",
  "password": "securePassword123",
  "role": "Seller",
  "status": "active"
}
```

**Response (201):**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "user_124",
      "name": "Jane Smith",
      "email": "jane@example.com",
      "phone": "+91 98765 43211",
      "role": "Seller",
      "status": "active",
      "createdAt": "2024-09-17T10:00:00Z"
    }
  }
}
```

### PUT /users/:id
Update user information.

**Required Permission:** `users.update`

**Request Body:**
```json
{
  "name": "Jane Smith Updated",
  "phone": "+91 98765 43299",
  "role": "Manager",
  "status": "active"
}
```

### DELETE /users/:id
Delete a user.

**Required Permission:** `users.delete`

**Response (200):**
```json
{
  "success": true,
  "message": "User deleted successfully"
}
```

---

## 3. Role Management

### GET /roles
Retrieve all roles.

**Required Permission:** `roles.view`

**Response (200):**
```json
{
  "success": true,
  "data": {
    "roles": [
      {
        "id": "role_1",
        "name": "Administrator",
        "description": "Full system access",
        "permissions": ["users.view", "users.create", "..."],
        "userCount": 3,
        "createdAt": "2024-01-01T00:00:00Z"
      }
    ]
  }
}
```

### POST /roles
Create a new role.

**Required Permission:** `roles.manage`

**Request Body:**
```json
{
  "name": "Stock Manager",
  "description": "Manages inventory and stock",
  "permissions": [
    "products.view",
    "stock.view",
    "stock.manage",
    "stock.adjust"
  ]
}
```

### PUT /roles/:id
Update role and permissions.

**Required Permission:** `roles.manage`

**Request Body:**
```json
{
  "name": "Stock Manager",
  "description": "Updated description",
  "permissions": ["products.view", "stock.view", "stock.manage"]
}
```

---

## 4. Staff Management

### GET /staff
Retrieve all staff members.

**Query Parameters:**
- `role` (string): Filter by role (Manager/Seller/Delivery Partner)
- `status` (string): Filter by status
- `availability` (string): Filter by availability (available/busy/offline)

**Response (200):**
```json
{
  "success": true,
  "data": {
    "staff": [
      {
        "id": "staff_1",
        "name": "Charlie Brown",
        "email": "charlie@company.com",
        "phone": "+91 98765 33333",
        "role": "Delivery Partner",
        "status": "active",
        "availability": "available",
        "activeDeliveries": 0,
        "createdAt": "2024-03-01T00:00:00Z"
      }
    ]
  }
}
```

### POST /staff
Add new staff member.

**Request Body:**
```json
{
  "name": "New Staff",
  "email": "staff@company.com",
  "phone": "+91 98765 00000",
  "role": "Seller",
  "status": "active"
}
```

### PATCH /staff/:id/availability
Update delivery partner availability.

**Request Body:**
```json
{
  "availability": "busy"
}
```

---

## 5. Stock Management

### GET /stock
Retrieve stock inventory.

**Required Permission:** `stock.view`

**Query Parameters:**
- `search` (string): Search by name, SKU, or category
- `status` (string): Filter by status (active/low-stock/out-of-stock)
- `category` (string): Filter by category

**Response (200):**
```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": "stock_1",
        "sku": "SKU001",
        "name": "Rice (Basmati)",
        "category": "Grains",
        "quantity": 500,
        "unit": "kg",
        "minStock": 100,
        "price": 120,
        "lastUpdated": "2024-09-17T10:00:00Z",
        "status": "active"
      }
    ]
  }
}
```

### POST /stock/adjust
Adjust stock levels.

**Required Permission:** `stock.adjust`

**Request Body:**
```json
{
  "productId": "stock_1",
  "type": "add",
  "quantity": 100,
  "reason": "Purchase from supplier",
  "notes": "Batch #12345"
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "adjustment": {
      "id": "adj_1",
      "productId": "stock_1",
      "type": "add",
      "quantity": 100,
      "previousQuantity": 500,
      "newQuantity": 600,
      "reason": "Purchase from supplier",
      "performedBy": "user_123",
      "timestamp": "2024-09-17T10:00:00Z"
    }
  }
}
```

### GET /stock/:id/history
Get stock adjustment history.

**Response (200):**
```json
{
  "success": true,
  "data": {
    "history": [
      {
        "id": "adj_1",
        "type": "add",
        "quantity": 100,
        "previousQuantity": 400,
        "newQuantity": 500,
        "reason": "Purchase",
        "performedBy": "Admin",
        "timestamp": "2024-09-15T10:00:00Z"
      }
    ]
  }
}
```

---

## 6. Pricing Management

### GET /pricing
Retrieve product pricing.

**Required Permission:** `pricing.view`

**Response (200):**
```json
{
  "success": true,
  "data": {
    "products": [
      {
        "id": "product_1",
        "sku": "SKU001",
        "name": "Rice (Basmati)",
        "currentPrice": 120,
        "previousPrice": 115,
        "lastChanged": "2024-09-10T00:00:00Z",
        "changedBy": "admin@example.com"
      }
    ]
  }
}
```

### PUT /pricing/:id
Update product price.

**Required Permission:** `pricing.update`

**Request Body:**
```json
{
  "newPrice": 125,
  "reason": "Market adjustment",
  "effectiveDate": "2024-09-20T00:00:00Z"
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "priceUpdate": {
      "productId": "product_1",
      "previousPrice": 120,
      "newPrice": 125,
      "change": 5,
      "changePercentage": 4.17,
      "updatedBy": "user_123",
      "timestamp": "2024-09-17T10:00:00Z"
    }
  }
}
```

### GET /pricing/:id/history
Get price change history.

**Response (200):**
```json
{
  "success": true,
  "data": {
    "history": [
      {
        "price": 115,
        "effectiveDate": "2024-08-01T00:00:00Z",
        "changedBy": "user_123"
      },
      {
        "price": 120,
        "effectiveDate": "2024-09-10T00:00:00Z",
        "changedBy": "user_123"
      }
    ]
  }
}
```

### Wholesale bundle pricing

Each product has **retail pricing** (`sellingPrice`, per unit) and optionally **one wholesale bundle**
(`bundleSize` units sold together at `bundlePrice`). Both are admin-managed; buyers can buy single units or
bundles of the same product. All prices are computed server-side; clients never send a price.

**Bundle fields** on `PUT /pricing/:id` and on product create/update (`POST /products`, `PUT /products/:id`):

| Field | Type | Notes |
|-------|------|-------|
| `bundleSize` | integer >= 2 | Units per bundle. Send with `bundlePrice`. |
| `bundlePrice` | number > 0 | Price of one bundle. |
| `bundleDisplayPrice` | number > 0, optional | Bundle MRP shown struck through. Defaults to `displayPrice x bundleSize`. |

Send `null` (or `''` on multipart product forms) for `bundleSize` and `bundlePrice` to remove the bundle.
Setting only one of size/price, or a size below 2, returns `400`. Every change is recorded in price history
(`previousBundlePrice`, `newBundlePrice`, `previousBundleSize`, `newBundleSize`).

**`bundle` object** returned on products, cart items and pricing rows (`null` when the product has no bundle):

```json
{
  "size": 3,
  "price": 1768,
  "displayPrice": 1950,
  "perUnitPrice": 589.33,
  "discountPercent": 9.33,
  "savingsVsRetail": 74
}
```

Admin pricing responses additionally include `marginPercent` and `belowMarginFloor`, plus raw
`bundleSize`, `bundlePrice`, `bundleDisplayPrice`, `bundleMarginPercent`; `GET /pricing/stats` adds
`lowMarginBundleCount`. Cost and margin are never included in buyer responses.

**Cart and orders**

- `POST /cart`, `PUT /cart/:productId` accept `purchaseType`: `"unit"` (default) or `"bundle"`.
  For a bundle line `quantity` is the number of bundles. A product without a bundle rejects `"bundle"` with `400`.
- `DELETE /cart/:productId?purchaseType=bundle` removes the bundle line (the unit line is the default).
- The same product can be in the cart as a unit line and as a bundle line. Cart items include
  `purchaseType`, `unitsRequired` (`quantity x bundleSize` for bundles), `linePrice`, and `bundleUnavailable`
  (true if the admin removed the bundle after it was added; such a line blocks checkout until removed).
- Save for later / move to wishlist apply to unit lines only; bundle lines return `400`.
- `min_order_quantity` applies to unit lines only.
- Order items carry `purchaseType` and `bundleSize`; `unitPrice` is the bundle price at order time (a snapshot,
  so later bundle changes never alter placed orders). Stock is deducted in **units**
  (`quantity x bundleSize`, summed per product across unit and bundle lines) and restored the same way on cancel.
  Delivery and supervisor views show the units to pick.

---

## 7. Order Management

### GET /orders
Retrieve orders.

**Required Permission:** `orders.view`

**Query Parameters:**
- `status` (string): Filter by status
- `customer` (string): Filter by customer
- `dateFrom` (date): From date
- `dateTo` (date): To date

**Response (200):**
```json
{
  "success": true,
  "data": {
    "orders": [
      {
        "id": "ORD-2026-000245",
        "customer": {
          "id": "cust_123",
          "name": "John Doe",
          "email": "john@example.com"
        },
        "items": [
          {
            "productId": "prod_1",
            "productName": "Rice (Basmati)",
            "quantity": 50,
            "unitPrice": 120,
            "total": 6000
          }
        ],
        "totalAmount": 6000,
        "status": "confirmed",
        "paymentStatus": "paid",
        "deliveryStatus": "pending",
        "createdAt": "2024-09-17T10:00:00Z"
      }
    ]
  }
}
```

### POST /orders
Create new order.

**Request Body:**
```json
{
  "customerId": "cust_123",
  "items": [
    {
      "productId": "prod_1",
      "quantity": 50
    }
  ],
  "deliveryAddress": {
    "name": "John Doe",
    "phone": "+91 98765 43210",
    "addressLine": "123 Main St",
    "city": "Mumbai",
    "state": "Maharashtra",
    "postalCode": "400001"
  }
}
```

### PATCH /orders/:id/status
Update order status.

**Required Permission:** `orders.process`

**Request Body:**
```json
{
  "status": "processing",
  "notes": "Order being prepared"
}
```

---

## 8. Delivery Management

### GET /deliveries
Retrieve deliveries.

**Required Permission:** `delivery.view`

**Query Parameters:**
- `status` (string): Filter by status
- `partnerId` (string): Filter by delivery partner

**Response (200):**
```json
{
  "success": true,
  "data": {
    "deliveries": [
      {
        "id": "DEL-001",
        "orderId": "ORD-2026-000245",
        "customer": {
          "name": "John Doe",
          "phone": "+91 98765 43210",
          "address": "123 Main St, Mumbai"
        },
        "partner": {
          "id": "staff_3",
          "name": "Charlie Brown"
        },
        "status": "in_progress",
        "amount": 15000,
        "assignedAt": "2024-09-17T09:00:00Z",
        "acceptedAt": "2024-09-17T09:05:00Z",
        "startedAt": "2024-09-17T10:00:00Z"
      }
    ]
  }
}
```

### POST /deliveries/:id/assign
Assign delivery to partner.

**Required Permission:** `delivery.assign`

**Request Body:**
```json
{
  "partnerId": "staff_3"
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "delivery": {
      "id": "DEL-001",
      "orderId": "ORD-2026-000245",
      "partnerId": "staff_3",
      "status": "assigned",
      "assignedAt": "2024-09-17T10:00:00Z"
    }
  }
}
```

### PATCH /deliveries/:id/status
Update delivery status.

**Request Body:**
```json
{
  "status": "completed",
  "notes": "Delivered successfully",
  "proofOfDelivery": "signature_url_or_otp"
}
```

---

## 9. Debt & Payables Management

### GET /debts
Retrieve debts and payables.

**Required Permission:** `debt.view`

**Query Parameters:**
- `status` (string): Filter by status (pending/partial/cleared)
- `overdue` (boolean): Show only overdue debts

**Response (200):**
```json
{
  "success": true,
  "data": {
    "debts": [
      {
        "id": "DBT001",
        "description": "Supplier Payment - ABC Foods",
        "originalAmount": 100000,
        "paidAmount": 60000,
        "remainingAmount": 40000,
        "status": "partial",
        "dueDate": "2024-10-01T00:00:00Z",
        "createdAt": "2024-09-01T00:00:00Z"
      }
    ],
    "summary": {
      "totalPending": 90000,
      "totalCleared": 150000,
      "overdueCount": 2
    }
  }
}
```

### POST /debts
Create new debt record.

**Required Permission:** `debt.manage`

**Request Body:**
```json
{
  "description": "Supplier Payment - XYZ Ltd",
  "amount": 75000,
  "dueDate": "2024-10-15T00:00:00Z",
  "notes": "Monthly supplier payment"
}
```

### POST /debts/:id/payment
Record debt payment.

**Required Permission:** `debt.manage`

**Request Body:**
```json
{
  "amount": 20000,
  "paymentDate": "2024-09-17T00:00:00Z",
  "paymentMethod": "Bank Transfer",
  "referenceNumber": "TXN123456",
  "notes": "Partial payment"
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "payment": {
      "id": "pay_1",
      "debtId": "DBT001",
      "amount": 20000,
      "previousBalance": 40000,
      "newBalance": 20000,
      "paymentDate": "2024-09-17T00:00:00Z",
      "recordedBy": "user_123"
    }
  }
}
```

---

## 10. Reports

### POST /reports
Generate and save a new report with analytics data.

**Required Permission:** `reports.generate`

**Request Body:**
```json
{
  "type": "sales",
  "startDate": "2024-09-01",
  "endDate": "2024-09-15",
  "filters": {}
}
```

**Valid Report Types:**
- `daily_operations` - Daily order summary, stock movements, deliveries, revenue
- `sales` - Revenue analysis, top products, sales trends, payment methods
- `stock` - Inventory value, low stock alerts, turnover rates, movements
- `delivery` - Delivery metrics, partner performance, time analysis
- `staff_performance` - Staff workload, availability, performance metrics
- `debt` - Outstanding debts, aging analysis, payment history
- `financial_summary` - Revenue, costs, profit margins, period comparisons

**Response (201):**
```json
{
  "success": true,
  "message": "Report generated successfully",
  "data": {
    "report": {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "title": "Sales Report - 2024-09-01 to 2024-09-15",
      "type": "sales",
      "dateRangeStart": "2024-09-01T00:00:00Z",
      "dateRangeEnd": "2024-09-15T23:59:59Z",
      "filters": {},
      "status": "completed",
      "metadata": {
        "summary": { "total_orders": 125, "total_revenue": 245000 },
        "topProducts": [...],
        "dailyTrend": [...]
      },
      "generatedBy": "user_123",
      "createdAt": "2024-09-17T10:00:00Z"
    }
  }
}
```

### GET /reports
Get all reports with filtering and pagination.

**Required Permission:** `reports.view`

**Query Parameters:**
- `type` (string): Filter by report type
- `status` (string): Filter by status (pending/processing/completed/failed)
- `startDate` (string): Filter reports with date range start after this date
- `endDate` (string): Filter reports with date range end before this date
- `page` (number): Page number (default: 1)
- `limit` (number): Items per page (default: 20, max: 100)
- `sortBy` (string): Sort field (created_at/title/type/status)
- `sortOrder` (string): Sort order (ASC/DESC)

**Response (200):**
```json
{
  "success": true,
  "message": "Reports retrieved successfully",
  "data": {
    "reports": [
      {
        "id": "550e8400-e29b-41d4-a716-446655440000",
        "title": "Sales Report - 2024-09-01 to 2024-09-15",
        "type": "sales",
        "dateRangeStart": "2024-09-01T00:00:00Z",
        "dateRangeEnd": "2024-09-15T23:59:59Z",
        "filters": {},
        "status": "completed",
        "generatedBy": "user_123",
        "scheduledReportId": null,
        "createdAt": "2024-09-17T10:00:00Z",
        "updatedAt": "2024-09-17T10:00:00Z"
      }
    ],
    "pagination": {
      "currentPage": 1,
      "totalPages": 5,
      "totalReports": 95,
      "reportsPerPage": 20,
      "hasNextPage": true,
      "hasPrevPage": false
    }
  }
}
```

### GET /reports/:id
Get a specific report by ID with full analytics data.

**Required Permission:** `reports.view`

**Response (200):**
```json
{
  "success": true,
  "message": "Report retrieved successfully",
  "data": {
    "report": {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "title": "Sales Report - 2024-09-01 to 2024-09-15",
      "type": "sales",
      "dateRangeStart": "2024-09-01T00:00:00Z",
      "dateRangeEnd": "2024-09-15T23:59:59Z",
      "filters": {},
      "status": "completed",
      "metadata": {
        "summary": {
          "total_orders": 125,
          "total_revenue": 245000,
          "average_order_value": 1960,
          "unique_customers": 87
        },
        "ordersByStatus": [...],
        "topProducts": [...],
        "dailyTrend": [...],
        "paymentMethods": [...],
        "topCategories": [...]
      },
      "generatedBy": "user_123",
      "scheduledReportId": null,
      "createdAt": "2024-09-17T10:00:00Z",
      "updatedAt": "2024-09-17T10:00:00Z"
    }
  }
}
```

### DELETE /reports/:id
Delete a report.

**Required Permission:** `reports.generate`

**Response (200):**
```json
{
  "success": true,
  "message": "Report deleted successfully",
  "data": {
    "reportId": "550e8400-e29b-41d4-a716-446655440000"
  }
}
```

### GET /reports/:id/download
Download a report as JSON file.

**Required Permission:** `reports.export`

**Query Parameters:**
- `format` (string): Export format (json/csv/pdf) - currently only json supported

**Response:** Binary file download with appropriate Content-Type header

### POST /reports/analytics
Get quick analytics without saving as a report.

**Required Permission:** `reports.view`

**Request Body:**
```json
{
  "type": "sales",
  "startDate": "2024-09-01",
  "endDate": "2024-09-15",
  "filters": {}
}
```

**Response (200):**
```json
{
  "success": true,
  "message": "Analytics calculated successfully",
  "data": {
    "type": "sales",
    "dateRangeStart": "2024-09-01T00:00:00Z",
    "dateRangeEnd": "2024-09-15T23:59:59Z",
    "analytics": {
      "summary": { "total_orders": 125, "total_revenue": 245000 },
      "ordersByStatus": [...],
      "topProducts": [...],
      "dailyTrend": [...]
    }
  }
}
```

---

## 11. Scheduled Reports

### POST /scheduled-reports
Create a new scheduled report.

**Required Permission:** `reports.generate`

**Request Body:**
```json
{
  "title": "Weekly Sales Summary",
  "reportType": "sales",
  "frequency": "weekly",
  "filters": {}
}
```

**Valid Frequencies:**
- `daily` - Runs every day at 1 AM
- `weekly` - Runs every Monday at 1 AM
- `monthly` - Runs on 1st of each month at 1 AM

**Response (201):**
```json
{
  "success": true,
  "message": "Scheduled report created successfully",
  "data": {
    "scheduledReport": {
      "id": "schedule_123",
      "title": "Weekly Sales Summary",
      "reportType": "sales",
      "frequency": "weekly",
      "filters": {},
      "lastRun": null,
      "nextRun": "2024-09-23T01:00:00Z",
      "isActive": true,
      "createdBy": "user_123",
      "createdAt": "2024-09-17T10:00:00Z"
    }
  }
}
```

### GET /scheduled-reports
Get all scheduled reports.

**Required Permission:** `reports.view`

**Query Parameters:**
- `reportType` (string): Filter by report type
- `isActive` (boolean): Filter by active status

**Response (200):**
```json
{
  "success": true,
  "message": "Scheduled reports retrieved successfully",
  "data": {
    "scheduledReports": [
      {
        "id": "schedule_123",
        "title": "Weekly Sales Summary",
        "reportType": "sales",
        "frequency": "weekly",
        "filters": {},
        "lastRun": "2024-09-16T01:00:00Z",
        "nextRun": "2024-09-23T01:00:00Z",
        "isActive": true,
        "createdBy": "user_123",
        "createdAt": "2024-09-10T10:00:00Z",
        "updatedAt": "2024-09-16T01:05:00Z"
      }
    ],
    "total": 5
  }
}
```

### GET /scheduled-reports/:id
Get a specific scheduled report with generated reports history.

**Required Permission:** `reports.view`

**Response (200):**
```json
{
  "success": true,
  "message": "Scheduled report retrieved successfully",
  "data": {
    "scheduledReport": {
      "id": "schedule_123",
      "title": "Weekly Sales Summary",
      "reportType": "sales",
      "frequency": "weekly",
      "filters": {},
      "lastRun": "2024-09-16T01:00:00Z",
      "nextRun": "2024-09-23T01:00:00Z",
      "isActive": true,
      "createdBy": "user_123",
      "createdAt": "2024-09-10T10:00:00Z",
      "updatedAt": "2024-09-16T01:05:00Z"
    },
    "generatedReports": [
      {
        "id": "report_456",
        "title": "Weekly Sales Summary - 2024-09-09 to 2024-09-15",
        "type": "sales",
        "dateRangeStart": "2024-09-09T00:00:00Z",
        "dateRangeEnd": "2024-09-15T23:59:59Z",
        "status": "completed",
        "createdAt": "2024-09-16T01:00:00Z"
      }
    ]
  }
}
```

### PATCH /scheduled-reports/:id
Update a scheduled report.

**Required Permission:** `reports.generate`

**Request Body (all fields optional):**
```json
{
  "title": "Daily Sales Summary",
  "frequency": "daily",
  "filters": {},
  "isActive": false
}
```

**Response (200):**
```json
{
  "success": true,
  "message": "Scheduled report updated successfully",
  "data": {
    "scheduledReport": {
      "id": "schedule_123",
      "title": "Daily Sales Summary",
      "reportType": "sales",
      "frequency": "daily",
      "filters": {},
      "lastRun": "2024-09-16T01:00:00Z",
      "nextRun": "2024-09-18T01:00:00Z",
      "isActive": false,
      "createdBy": "user_123",
      "createdAt": "2024-09-10T10:00:00Z",
      "updatedAt": "2024-09-17T10:30:00Z"
    }
  }
}
```

### DELETE /scheduled-reports/:id
Delete a scheduled report.

**Required Permission:** `reports.generate`

**Response (200):**
```json
{
  "success": true,
  "message": "Scheduled report deleted successfully",
  "data": {
    "scheduledReportId": "schedule_123"
  }
}
```

### POST /scheduled-reports/:id/toggle
Toggle scheduled report active status.

**Required Permission:** `reports.generate`

**Response (200):**
```json
{
  "success": true,
  "message": "Scheduled report enabled successfully",
  "data": {
    "scheduledReport": {
      "id": "schedule_123",
      "isActive": true
    }
  }
}
```

### POST /scheduled-reports/:id/run
Manually trigger a scheduled report to run immediately.

**Required Permission:** `reports.generate`

**Response (200):**
```json
{
  "success": true,
  "message": "Report generation started",
  "data": {
    "message": "Scheduled report execution triggered",
    "scheduledReportId": "schedule_123"
  }
}
```

---

## 12. Dashboard & Analytics

### GET /dashboard/stats
Get dashboard statistics.

**Response (200):**
```json
{
  "success": true,
  "data": {
    "revenue": {
      "total": 2545000,
      "change": 12,
      "period": "month"
    },
    "orders": {
      "total": 1284,
      "change": 8,
      "pending": 23
    },
    "lowStockItems": 3,
    "activeDeliveries": 12,
    "pendingDebts": 90000
  }
}
```

---

## Error Responses

All endpoints return consistent error format:

**400 Bad Request:**
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request data",
    "details": [
      {
        "field": "email",
        "message": "Invalid email format"
      }
    ]
  }
}
```

**401 Unauthorized:**
```json
{
  "success": false,
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Authentication required"
  }
}
```

**403 Forbidden:**
```json
{
  "success": false,
  "error": {
    "code": "FORBIDDEN",
    "message": "Insufficient permissions",
    "requiredPermission": "users.delete"
  }
}
```

**404 Not Found:**
```json
{
  "success": false,
  "error": {
    "code": "NOT_FOUND",
    "message": "Resource not found"
  }
}
```

**500 Internal Server Error:**
```json
{
  "success": false,
  "error": {
    "code": "INTERNAL_ERROR",
    "message": "An unexpected error occurred",
    "requestId": "req_xyz123"
  }
}
```

---

## Rate Limiting

- 1000 requests per hour per API key
- 100 requests per minute per IP
- Rate limit headers included in responses:
  - `X-RateLimit-Limit`
  - `X-RateLimit-Remaining`
  - `X-RateLimit-Reset`

---

## Webhooks (Optional)

Subscribe to events:
- `order.created`
- `order.completed`
- `delivery.completed`
- `delivery.failed`
- `stock.low`
- `debt.overdue`

**Webhook Payload:**
```json
{
  "event": "order.completed",
  "timestamp": "2024-09-17T10:00:00Z",
  "data": {
    "orderId": "ORD-2026-000245",
    "status": "completed"
  }
}
```

---

## Pagination

All list endpoints support pagination:

**Query Parameters:**
- `page`: Page number (default: 1)
- `limit`: Items per page (default: 20, max: 100)

**Response includes:**
```json
{
  "pagination": {
    "total": 156,
    "page": 1,
    "limit": 20,
    "totalPages": 8,
    "hasNext": true,
    "hasPrev": false
  }
}
```

---

## Sorting & Filtering

**Sort Parameter:**
```
?sort=createdAt:desc,name:asc
```

**Filter Parameters:**
```
?status=active&role=Seller&search=john
```

---

**End of API Reference**


---

## Product Management API

### GET /products/buyer
Get active products for buyers (public endpoint).

**Query Parameters:**
- `page` (number): Page number (default: 1)
- `limit` (number): Items per page (default: 20)
- `search` (string): Search by product name or SKU
- `categoryTags` (string|array): Filter by category tags (comma-separated or JSON array)
- `priceMin` (number): Minimum price filter
- `priceMax` (number): Maximum price filter
- `sortBy` (string): Sort field (created_at, name, price, quantity) (default: created_at)
- `sortOrder` (string): Sort order (ASC, DESC) (default: DESC)

**Response (200):**
```json
{
  "success": true,
  "message": "Products retrieved successfully",
  "data": [
    {
      "id": "uuid",
      "sku": "PROD-001",
      "name": "Premium Product",
      "description": "High quality product",
      "categoryTags": ["Electronics", "Premium"],
      "quantity": 100,
      "unit": "pcs",
      "minStock": 10,
      "maxStock": 500,
      "minOrderQuantity": 1,
      "price": 99.99,
      "status": "active",
      "primaryImageUrl": "https://res.cloudinary.com/...",
      "images": [
        {
          "id": "uuid",
          "url": "https://res.cloudinary.com/...",
          "publicId": "products/xxx",
          "displayOrder": 0,
          "isPrimary": true
        }
      ],
      "stockStatus": "healthy",
      "lowStockPercentage": 20.0,
      "createdAt": "2024-01-15T10:30:00Z",
      "updatedAt": "2024-01-16T14:20:00Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 150,
    "pages": 8
  }
}
```

### GET /products/admin/all
Get all products with advanced filtering (admin only).

**Authentication:** Required (Admin role)

**Query Parameters:**
- All parameters from buyer endpoint plus:
- `status` (string): Filter by status (active, inactive)
- `stockStatus` (string): Filter by stock status (low, out, healthy)

**Response:** Same structure as buyer endpoint

### GET /products/:id
Get single product by ID.

**Response (200):**
```json
{
  "success": true,
  "message": "Product retrieved successfully",
  "data": {
    "id": "uuid",
    "sku": "PROD-001",
    "name": "Premium Product",
    "description": "High quality product",
    "categoryTags": ["Electronics", "Premium"],
    "quantity": 100,
    "unit": "pcs",
    "minStock": 10,
    "maxStock": 500,
    "minOrderQuantity": 1,
    "price": 99.99,
    "status": "active",
    "primaryImageUrl": "https://res.cloudinary.com/...",
    "images": [
      {
        "id": "uuid",
        "url": "https://res.cloudinary.com/...",
        "publicId": "products/xxx",
        "displayOrder": 0,
        "isPrimary": true
      }
    ],
    "stockStatus": "healthy",
    "lowStockPercentage": 20.0,
    "createdAt": "2024-01-15T10:30:00Z",
    "updatedAt": "2024-01-16T14:20:00Z"
  }
}
```

### POST /products
Create new product with optional images.

**Authentication:** Required (Admin role)

**Content-Type:** multipart/form-data

**Form Fields:**
- `sku` (string, required): Unique SKU
- `name` (string, required): Product name
- `description` (string, optional): Product description
- `categoryTags` (string|array, optional): Category tags (JSON array or comma-separated)
- `quantity` (number, optional): Initial quantity (default: 0)
- `unit` (string, optional): Unit of measure (default: "unit")
- `minStock` (number, optional): Minimum stock threshold (default: 0)
- `maxStock` (number, optional): Maximum stock capacity
- `minOrderQuantity` (number, optional): Minimum order quantity (default: 1)
- `price` (number, required): Product price
- `status` (string, optional): Product status (active, inactive) (default: "active")
- `images` (files[], optional): Product images (max 10, 5MB each)

**Response (201):**
```json
{
  "success": true,
  "message": "Product created successfully",
  "data": {
    "id": "uuid",
    "sku": "PROD-001",
    "name": "Premium Product",
    ...
  }
}
```

**Error Response (409 - Duplicate SKU):**
```json
{
  "success": false,
  "message": "Product with this SKU already exists",
  "error": "DUPLICATE_SKU"
}
```

### PUT /products/:id
Update product with optional new images.

**Authentication:** Required (Admin role)

**Content-Type:** multipart/form-data

**Form Fields:** Same as create, but all optional except what's being updated

**Response (200):**
```json
{
  "success": true,
  "message": "Product updated successfully",
  "data": { ... }
}
```

### DELETE /products/:id
Soft delete product (set status to inactive).

**Authentication:** Required (Admin role)

**Response (200):**
```json
{
  "success": true,
  "message": "Product deleted successfully",
  "data": {
    "id": "uuid",
    "status": "inactive",
    ...
  }
}
```

### PATCH /products/bulk/status
Bulk update product status.

**Authentication:** Required (Admin role)

**Request Body:**
```json
{
  "productIds": ["uuid1", "uuid2", "uuid3"],
  "status": "active"
}
```

**Response (200):**
```json
{
  "success": true,
  "message": "Successfully updated 3 products",
  "data": [
    {
      "id": "uuid1",
      "sku": "PROD-001",
      "name": "Product 1",
      "status": "active"
    },
    ...
  ]
}
```

### GET /products/stats/dashboard
Get product statistics for dashboard.

**Authentication:** Required (Admin role)

**Response (200):**
```json
{
  "success": true,
  "message": "Product statistics retrieved successfully",
  "data": {
    "totalProducts": 150,
    "inStockCount": 120,
    "lowStockCount": 15,
    "outOfStockCount": 15,
    "totalInventoryValue": 125000.50,
    "categoriesCount": 8
  }
}
```

### GET /products/alerts/low-stock
Get products below 10% of max stock.

**Authentication:** Required (Admin role)

**Response (200):**
```json
{
  "success": true,
  "message": "Low stock products retrieved successfully",
  "data": [
    {
      "id": "uuid",
      "sku": "PROD-001",
      "name": "Low Stock Product",
      "quantity": 5,
      "maxStock": 100,
      "stockPercentage": 5.0,
      ...
    }
  ],
  "count": 15
}
```

### GET /products/categories
Get all unique category tags.

**Response (200):**
```json
{
  "success": true,
  "message": "Category tags retrieved successfully",
  "data": ["Electronics", "Premium", "Office Supplies", "Furniture"]
}
```

### GET /products/export/csv
Export products to CSV file.

**Authentication:** Required (Admin role)

**Query Parameters:** Same as GET /products/admin/all (for filtering)

**Response (200):**
- Content-Type: text/csv
- File download with name: products-{timestamp}.csv

### DELETE /products/:id/images/:imageId
Delete product image.

**Authentication:** Required (Admin role)

**Response (200):**
```json
{
  "success": true,
  "message": "Image deleted successfully"
}
```

### PATCH /products/:id/images/:imageId/primary
Set image as primary.

**Authentication:** Required (Admin role)

**Response (200):**
```json
{
  "success": true,
  "message": "Primary image updated successfully"
}
```

### PUT /products/:id/images/reorder
Reorder product images.

**Authentication:** Required (Admin role)

**Request Body:**
```json
{
  "imageOrder": [
    { "id": "uuid1", "displayOrder": 0 },
    { "id": "uuid2", "displayOrder": 1 },
    { "id": "uuid3", "displayOrder": 2 }
  ]
}
```

**Response (200):**
```json
{
  "success": true,
  "message": "Images reordered successfully"
}
```

---

## Wishlist API

### GET /wishlist
Get user's wishlist with product details.

**Authentication:** Required

**Response (200):**
```json
{
  "success": true,
  "message": "Wishlist retrieved successfully",
  "data": [
    {
      "wishlistId": "uuid",
      "addedAt": "2024-01-15T10:30:00Z",
      "product": {
        "id": "uuid",
        "sku": "PROD-001",
        "name": "Product Name",
        "description": "Product description",
        "categoryTags": ["Electronics"],
        "quantity": 100,
        "unit": "pcs",
        "minOrderQuantity": 1,
        "price": 99.99,
        "status": "active",
        "primaryImageUrl": "https://...",
        "stockStatus": "healthy",
        "images": [...]
      }
    }
  ],
  "count": 5
}
```

### POST /wishlist
Add product to wishlist.

**Authentication:** Required

**Request Body:**
```json
{
  "productId": "uuid"
}
```

**Response (201):**
```json
{
  "success": true,
  "message": "Product added to wishlist",
  "data": {
    "id": "uuid",
    "userId": "uuid",
    "productId": "uuid",
    "createdAt": "2024-01-15T10:30:00Z"
  }
}
```

**Response (200 - Already exists):**
```json
{
  "success": true,
  "message": "Product already in wishlist",
  "data": {
    "alreadyExists": true
  }
}
```

### DELETE /wishlist/:productId
Remove product from wishlist.

**Authentication:** Required

**Response (200):**
```json
{
  "success": true,
  "message": "Product removed from wishlist",
  "data": {
    "id": "uuid",
    "userId": "uuid",
    "productId": "uuid"
  }
}
```

### GET /wishlist/check/:productId
Check if product is in wishlist.

**Authentication:** Required

**Response (200):**
```json
{
  "success": true,
  "data": {
    "isInWishlist": true
  }
}
```

### GET /wishlist/count
Get wishlist item count.

**Authentication:** Required

**Response (200):**
```json
{
  "success": true,
  "data": {
    "count": 5
  }
}
```

### DELETE /wishlist
Clear entire wishlist.

**Authentication:** Required

**Response (200):**
```json
{
  "success": true,
  "message": "Cleared 5 items from wishlist",
  "data": {
    "deletedCount": 5
  }
}
```

---

## Image Upload API

### POST /uploads/image
Upload single image to Cloudinary.

**Authentication:** Required

**Content-Type:** multipart/form-data

**Form Fields:**
- `image` (file, required): Image file (jpeg, jpg, png, gif, webp, max 5MB)
- `folder` (string, optional): Cloudinary folder name (default: "products")

**Response (200):**
```json
{
  "success": true,
  "message": "Image uploaded successfully",
  "data": {
    "url": "https://res.cloudinary.com/...",
    "publicId": "products/xxx",
    "width": 1920,
    "height": 1080,
    "format": "jpg",
    "size": 245678
  }
}
```

### POST /uploads/images
Upload multiple images to Cloudinary (max 10).

**Authentication:** Required

**Content-Type:** multipart/form-data

**Form Fields:**
- `images` (files[], required): Image files (max 10, 5MB each)
- `folder` (string, optional): Cloudinary folder name (default: "products")

**Response (200):**
```json
{
  "success": true,
  "message": "Successfully uploaded 3 images",
  "data": [
    {
      "url": "https://res.cloudinary.com/...",
      "publicId": "products/xxx1",
      "width": 1920,
      "height": 1080,
      "format": "jpg",
      "size": 245678
    },
    ...
  ]
}
```

### DELETE /uploads/image/:publicId
Delete image from Cloudinary.

**Authentication:** Required

**URL Parameter:**
- `publicId` (string, URL-encoded): Cloudinary public ID

**Response (200):**
```json
{
  "success": true,
  "message": "Image deleted successfully",
  "data": {
    "publicId": "products/xxx"
  }
}
```

---

## Error Responses

### 400 Bad Request - Validation Error
```json
{
  "success": false,
  "message": "Validation error",
  "errors": [
    {
      "field": "sku",
      "message": "SKU is required"
    },
    {
      "field": "price",
      "message": "Price must be a number"
    }
  ]
}
```

### 401 Unauthorized
```json
{
  "success": false,
  "message": "Authentication required. Missing Bearer token in Authorization header.",
  "error": "MISSING_TOKEN"
}
```

### 403 Forbidden
```json
{
  "success": false,
  "message": "Forbidden. Requires one of the following roles: admin",
  "error": "INSUFFICIENT_PERMISSIONS"
}
```

### 404 Not Found
```json
{
  "success": false,
  "message": "Product not found"
}
```

### 409 Conflict
```json
{
  "success": false,
  "message": "Product with this SKU already exists",
  "error": "DUPLICATE_SKU"
}
```

### 500 Internal Server Error
```json
{
  "success": false,
  "message": "Failed to create product",
  "error": "Error details..."
}
```


---

## 10. Address Management

### Overview
The Address Management API allows users to manage delivery addresses with support for:
- Multiple addresses per user
- Default address selection
- Geolocation coordinates (latitude/longitude)
- Shop/location images for easy identification
- Complete address validation

### GET /addresses
Retrieve all delivery addresses for the authenticated user.

**Authentication Required:** Yes

**Response (200):**
```json
{
  "success": true,
  "message": "Addresses retrieved successfully",
  "data": {
    "addresses": [
      {
        "id": "addr_123abc",
        "userId": "user_456def",
        "name": "John Doe",
        "phone": "9876543210",
        "addressLine1": "123 Main Street",
        "addressLine2": "Near Central Park",
        "city": "Mumbai",
        "state": "Maharashtra",
        "postalCode": "400001",
        "isDefault": true,
        "latitude": 19.0760,
        "longitude": 72.8777,
        "imageUrl": "https://res.cloudinary.com/demo/image/upload/v1/addresses/shop_front.jpg",
        "createdAt": "2026-09-15T10:30:00.000Z",
        "updatedAt": "2026-09-20T14:25:00.000Z"
      }
    ],
    "count": 1
  }
}
```

**Notes:**
- Addresses are ordered with default address first, then by creation date (newest first)
- `latitude`, `longitude`, and `imageUrl` are optional fields
- `addressLine2` is optional

---

### GET /addresses/:id
Retrieve a specific address by ID.

**Authentication Required:** Yes

**Path Parameters:**
- `id` (string, required): Address ID

**Response (200):**
```json
{
  "success": true,
  "message": "Address retrieved successfully",
  "data": {
    "id": "addr_123abc",
    "userId": "user_456def",
    "name": "John Doe",
    "phone": "9876543210",
    "addressLine1": "123 Main Street",
    "addressLine2": "Near Central Park",
    "city": "Mumbai",
    "state": "Maharashtra",
    "postalCode": "400001",
    "isDefault": true,
    "latitude": 19.0760,
    "longitude": 72.8777,
    "imageUrl": "https://res.cloudinary.com/demo/image/upload/v1/addresses/shop_front.jpg",
    "createdAt": "2026-09-15T10:30:00.000Z",
    "updatedAt": "2026-09-20T14:25:00.000Z"
  }
}
```

**Error Responses:**
- `404 Not Found`: Address not found or doesn't belong to user

---

### GET /addresses/default
Retrieve the user's default delivery address.

**Authentication Required:** Yes

**Response (200):**
```json
{
  "success": true,
  "message": "Default address retrieved successfully",
  "data": {
    "id": "addr_123abc",
    "userId": "user_456def",
    "name": "John Doe",
    "phone": "9876543210",
    "addressLine1": "123 Main Street",
    "city": "Mumbai",
    "state": "Maharashtra",
    "postalCode": "400001",
    "isDefault": true,
    "latitude": 19.0760,
    "longitude": 72.8777,
    "imageUrl": "https://res.cloudinary.com/demo/image/upload/v1/addresses/shop_front.jpg",
    "createdAt": "2026-09-15T10:30:00.000Z",
    "updatedAt": "2026-09-20T14:25:00.000Z"
  }
}
```

**Error Responses:**
- `404 Not Found`: No default address found

---

### POST /addresses
Create a new delivery address.

**Authentication Required:** Yes

**Request Body:**
```json
{
  "name": "John Doe",
  "phone": "9876543210",
  "addressLine1": "123 Main Street",
  "addressLine2": "Near Central Park",
  "city": "Mumbai",
  "state": "Maharashtra",
  "postalCode": "400001",
  "isDefault": false,
  "latitude": 19.0760,
  "longitude": 72.8777,
  "imageUrl": "https://res.cloudinary.com/demo/image/upload/v1/addresses/shop_front.jpg"
}
```

**Required Fields:**
- `name` (string): Recipient name
- `phone` (string): 10-digit phone number
- `addressLine1` (string): Primary address line
- `city` (string): City name
- `state` (string): State name (from Indian states list)
- `postalCode` (string): 6-digit PIN code

**Optional Fields:**
- `addressLine2` (string): Secondary address line
- `isDefault` (boolean): Set as default address (default: false for subsequent addresses, true for first address)
- `latitude` (number): Latitude coordinate (-90 to 90)
- `longitude` (number): Longitude coordinate (-180 to 180)
- `imageUrl` (string): Shop/location image URL (must be valid HTTP/HTTPS URL)

**Validation Rules:**
- Phone: Must be exactly 10 digits
- Postal Code: Must be exactly 6 digits
- Geolocation: Both latitude and longitude must be provided together
- Image URL: Must be a valid HTTP/HTTPS URL if provided
- First address: Automatically set as default regardless of `isDefault` value

**Response (201):**
```json
{
  "success": true,
  "message": "Address created successfully",
  "data": {
    "id": "addr_789xyz",
    "userId": "user_456def",
    "name": "John Doe",
    "phone": "9876543210",
    "addressLine1": "123 Main Street",
    "addressLine2": "Near Central Park",
    "city": "Mumbai",
    "state": "Maharashtra",
    "postalCode": "400001",
    "isDefault": true,
    "latitude": 19.0760,
    "longitude": 72.8777,
    "imageUrl": "https://res.cloudinary.com/demo/image/upload/v1/addresses/shop_front.jpg",
    "createdAt": "2026-10-01T15:45:00.000Z",
    "updatedAt": "2026-10-01T15:45:00.000Z"
  }
}
```

**Error Responses:**
- `400 Bad Request`: Validation errors

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    "Phone number must be valid (10 digits)",
    "Postal code must be 6 digits",
    "Both latitude and longitude must be provided together"
  ]
}
```

**Example: Upload Image First**
```bash
# Step 1: Upload shop image
POST /uploads/image
Content-Type: multipart/form-data

Form Data:
- image: [file]
- folder: "addresses"

Response:
{
  "success": true,
  "data": {
    "url": "https://res.cloudinary.com/demo/image/upload/v1/addresses/shop123.jpg"
  }
}

# Step 2: Create address with image URL
POST /addresses
{
  "name": "Shop Name",
  "phone": "9876543210",
  "addressLine1": "123 Market Road",
  "city": "Delhi",
  "state": "Delhi",
  "postalCode": "110001",
  "imageUrl": "https://res.cloudinary.com/demo/image/upload/v1/addresses/shop123.jpg"
}
```

---

### PUT /addresses/:id
Update an existing address. Supports partial updates.

**Authentication Required:** Yes

**Path Parameters:**
- `id` (string, required): Address ID

**Request Body (all fields optional):**
```json
{
  "name": "Updated Name",
  "phone": "9999999999",
  "addressLine1": "456 New Street",
  "addressLine2": "Updated Landmark",
  "city": "Bangalore",
  "state": "Karnataka",
  "postalCode": "560001",
  "isDefault": false,
  "latitude": 12.9716,
  "longitude": 77.5946,
  "imageUrl": "https://res.cloudinary.com/demo/image/upload/v2/addresses/updated.jpg"
}
```

**Notes:**
- Only provided fields will be updated
- Validation applies to provided fields only
- Setting `isDefault: true` will unset other default addresses

**Response (200):**
```json
{
  "success": true,
  "message": "Address updated successfully",
  "data": {
    "id": "addr_123abc",
    "userId": "user_456def",
    "name": "Updated Name",
    "phone": "9999999999",
    "addressLine1": "456 New Street",
    "addressLine2": "Updated Landmark",
    "city": "Bangalore",
    "state": "Karnataka",
    "postalCode": "560001",
    "isDefault": false,
    "latitude": 12.9716,
    "longitude": 77.5946,
    "imageUrl": "https://res.cloudinary.com/demo/image/upload/v2/addresses/updated.jpg",
    "createdAt": "2026-09-15T10:30:00.000Z",
    "updatedAt": "2026-10-01T16:00:00.000Z"
  }
}
```

**Error Responses:**
- `400 Bad Request`: Validation errors
- `404 Not Found`: Address not found or doesn't belong to user

---

### PATCH /addresses/:id/default
Set an address as the default delivery address.

**Authentication Required:** Yes

**Path Parameters:**
- `id` (string, required): Address ID

**Response (200):**
```json
{
  "success": true,
  "message": "Default address updated successfully",
  "data": {
    "id": "addr_123abc",
    "userId": "user_456def",
    "name": "John Doe",
    "phone": "9876543210",
    "addressLine1": "123 Main Street",
    "city": "Mumbai",
    "state": "Maharashtra",
    "postalCode": "400001",
    "isDefault": true,
    "latitude": 19.0760,
    "longitude": 72.8777,
    "imageUrl": "https://res.cloudinary.com/demo/image/upload/v1/addresses/shop_front.jpg",
    "createdAt": "2026-09-15T10:30:00.000Z",
    "updatedAt": "2026-10-01T16:15:00.000Z"
  }
}
```

**Notes:**
- Automatically unsets previous default address
- Only one default address per user

**Error Responses:**
- `404 Not Found`: Address not found or doesn't belong to user

---

### DELETE /addresses/:id
Delete an address.

**Authentication Required:** Yes

**Path Parameters:**
- `id` (string, required): Address ID

**Response (200):**
```json
{
  "success": true,
  "message": "Address deleted successfully",
  "data": {
    "success": true,
    "message": "Address deleted successfully",
    "deletedAddressId": "addr_123abc"
  }
}
```

**Notes:**
- If deleting the default address and other addresses exist, the most recently created address becomes default
- Users can only delete their own addresses

**Error Responses:**
- `404 Not Found`: Address not found or doesn't belong to user

---

### GET /addresses/count
Get the count of addresses for the authenticated user.

**Authentication Required:** Yes

**Response (200):**
```json
{
  "success": true,
  "data": {
    "count": 3
  }
}
```

---

### Address Geolocation Features

#### Capturing Location
Use the browser's Geolocation API to capture coordinates:

```javascript
// Frontend implementation example
navigator.geolocation.getCurrentPosition(
  (position) => {
    const latitude = position.coords.latitude;
    const longitude = position.coords.longitude;
    const accuracy = position.coords.accuracy;
    
    // Use in address form
    addressData.latitude = latitude;
    addressData.longitude = longitude;
  },
  (error) => {
    console.error('Geolocation error:', error.message);
  },
  {
    enableHighAccuracy: true,
    timeout: 10000,
    maximumAge: 0
  }
);
```

#### Map Integration
Generate map links from coordinates:

```javascript
// Google Maps URL
const mapUrl = `https://www.google.com/maps?q=${latitude},${longitude}`;

// OpenStreetMap URL
const osmUrl = `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}&zoom=15`;
```

---

### Address Image Upload

#### Upload Workflow
1. **Upload Image** to `/uploads/image` endpoint with `folder: "addresses"`
2. **Receive Image URL** from Cloudinary
3. **Create/Update Address** with the received `imageUrl`

#### Image Requirements
- **Formats:** JPG, JPEG, PNG, WebP
- **Max Size:** 5MB
- **Recommended:** 
  - Resolution: 1200x800 pixels or higher
  - Aspect Ratio: 3:2 or 16:9
  - Clear, well-lit photos of shop front or location

#### Example Upload
```bash
# Using cURL
curl -X POST https://api.example.com/api/v1/uploads/image \
  -H "Authorization: Bearer <token>" \
  -F "image=@shop_front.jpg" \
  -F "folder=addresses"
```

---

### Indian States List

Supported states for address validation:
- Andhra Pradesh
- Arunachal Pradesh
- Assam
- Bihar
- Chhattisgarh
- Goa
- Gujarat
- Haryana
- Himachal Pradesh
- Jharkhand
- Karnataka
- Kerala
- Madhya Pradesh
- Maharashtra
- Manipur
- Meghalaya
- Mizoram
- Nagaland
- Odisha
- Punjab
- Rajasthan
- Sikkim
- Tamil Nadu
- Telangana
- Tripura
- Uttar Pradesh
- Uttarakhand
- West Bengal
- Andaman and Nicobar Islands
- Chandigarh
- Dadra and Nagar Haveli and Daman and Diu
- Delhi
- Jammu and Kashmir
- Ladakh
- Lakshadweep
- Puducherry

---

### Address Usage in Order Flow

#### Checkout Process
1. User selects or creates delivery address
2. Address validation occurs
3. Address ID included in order placement
4. Address data snapshot stored with order

#### Order Placement
```json
POST /orders
{
  "addressId": "addr_123abc",
  "paymentMethod": "COD",
  "notes": "Please deliver before 6 PM"
}
```

#### Order Response (includes address snapshot)
```json
{
  "success": true,
  "data": {
    "id": "order_456def",
    "orderNumber": "ORD-2026-10-001",
    "deliveryAddress": {
      "name": "John Doe",
      "phone": "9876543210",
      "addressLine1": "123 Main Street",
      "addressLine2": "Near Central Park",
      "city": "Mumbai",
      "state": "Maharashtra",
      "postalCode": "400001",
      "latitude": 19.0760,
      "longitude": 72.8777,
      "imageUrl": "https://res.cloudinary.com/demo/image/upload/v1/addresses/shop_front.jpg"
    },
    "items": [...],
    "totalAmount": 1250.00,
    "orderStatus": "pending"
  }
}
```

---

### Best Practices

#### Security
- ✅ Always authenticate requests
- ✅ Users can only access their own addresses
- ✅ Validate all input fields server-side
- ✅ Sanitize image URLs

#### Performance
- ✅ Cache address list on client
- ✅ Invalidate cache on CRUD operations
- ✅ Use pagination for large address lists
- ✅ Optimize image sizes before upload

#### User Experience
- ✅ Auto-select default address in checkout
- ✅ Show address with map preview
- ✅ Allow inline address creation during checkout
- ✅ Provide clear validation error messages
- ✅ Request geolocation permission appropriately

#### Data Quality
- ✅ Validate phone numbers and postal codes
- ✅ Ensure geolocation coordinates are complete
- ✅ Verify image URLs are accessible
- ✅ Keep address data up to date

---

### Error Codes

| Code | Message | Description |
|------|---------|-------------|
| 400 | Validation failed | Required fields missing or invalid format |
| 401 | Unauthorized | Authentication token missing or invalid |
| 404 | Address not found | Address doesn't exist or doesn't belong to user |
| 500 | Server error | Internal server error occurred |

---

### Rate Limiting

- **Address CRUD operations:** 100 requests per minute per user
- **Address listing:** 200 requests per minute per user
- **Image upload:** 20 requests per minute per user

---

### Changelog

#### Version 1.1 (October 2026)
- ✅ Added geolocation support (latitude, longitude)
- ✅ Added shop/location image support
- ✅ Enhanced validation for geolocation completeness
- ✅ Added default address management
- ✅ Improved error messages

#### Version 1.0 (September 2026)
- ✅ Initial address CRUD operations
- ✅ Basic validation
- ✅ Default address selection

