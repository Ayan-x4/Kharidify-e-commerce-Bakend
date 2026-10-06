# Kharidify — E-Commerce Backend

The backend API for **Kharidify**, a clothing-store application with a customer [storefront](../Frontend) and an [admin dashboard](../Admin). Built with Node.js, Express, and MongoDB, it handles accounts, product images, saved carts, orders, and Stripe Checkout.

## Features

- **Customer authentication:** Registration and login with email validation, bcrypt password hashing, and JSON Web Tokens (JWT).
- **Admin authentication:** Login with credentials configured through environment variables, plus middleware for admin-only operations.
- **Product catalog:** Add products, upload up to four images to Cloudinary, list products, retrieve a single product, and remove products.
- **Saved carts:** Store product quantities by product ID and size for each authenticated customer.
- **Cash on delivery:** Create orders and clear the customer's saved cart.
- **Stripe Checkout:** Create hosted checkout sessions and handle the storefront's payment-result callback.
- **Order management:** Retrieve customer order history, list all orders for admins, and update order status.

Razorpay is installed and has a registered route, but its order handler is currently a placeholder.

## Tech Stack

| Technology | Purpose |
| --- | --- |
| Node.js with ES modules | Server runtime and module system |
| Express 5 | HTTP server, routing, and JSON request parsing |
| MongoDB and Mongoose 9 | Persistence and document schemas |
| bcrypt | Password hashing and comparison |
| jsonwebtoken | Customer and admin authentication tokens |
| validator | Registration email validation |
| Multer | Multipart product-image uploads |
| Cloudinary | Product-image storage and hosted image URLs |
| Stripe | Hosted payment checkout |
| dotenv | Load environment variables from `.env` |
| cors | Cross-origin access for the storefront and admin dashboard |
| Nodemon | Restart the server during development |

## Getting Started

### Prerequisites

- **Node.js 20.19.0 or newer**, as required by the current Mongoose and MongoDB driver dependencies.
- npm.
- A running local MongoDB instance or a MongoDB Atlas cluster.
- A Cloudinary account for product-image uploads.
- A Stripe secret key. The Stripe client is initialized when the server loads, so this value is needed even when testing cash-on-delivery orders only.

Run the following commands from the `Backend` directory.

### 1. Install dependencies

```bash
npm ci
```

### 2. Configure environment variables

Create a `.env` file alongside `package.json` and `server.js`:

```env
PORT=4000
MONGODB_URL=mongodb://127.0.0.1:27017

JWT_SECRET=replace_with_a_long_random_secret
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=replace_with_your_admin_password

CLOUDINARY_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_SECRET_KEY=your_cloudinary_api_secret

STRIPE_SECRET_KEY=sk_test_replace_with_your_stripe_secret_key
```

Replace the sample values with your own configuration. `.env` is already excluded by `.gitignore`.

| Variable | Purpose |
| --- | --- |
| `PORT` | Server port; defaults to `4000` when omitted |
| `MONGODB_URL` | Base MongoDB connection URI; the connector appends `/e-commerce` |
| `JWT_SECRET` | Signing and verification secret for customer and admin tokens |
| `ADMIN_EMAIL` | Email accepted by the admin login endpoint |
| `ADMIN_PASSWORD` | Password accepted by the admin login endpoint |
| `CLOUDINARY_NAME` | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Cloudinary API key |
| `CLOUDINARY_SECRET_KEY` | Cloudinary API secret |
| `STRIPE_SECRET_KEY` | Stripe secret API key used to create Checkout sessions |

**MongoDB URI format:** `config/mongodb.js` connects using `${MONGODB_URL}/e-commerce`. Supply a base URI without a database path, trailing slash, or query string. For Atlas, the base URI can use the form `mongodb+srv://<username>:<password>@<cluster-host>`. To use a full URI with query parameters, adjust the connection construction in `config/mongodb.js` first.

### 3. Start the backend

Development mode with automatic restarts:

```bash
npm run server
```

Standard start:

```bash
npm start
```

The default base URL is **[http://localhost:4000](http://localhost:4000)**. The server logs `Server start on port : 4000`, and a successful MongoDB connection logs `DB connected`.

### 4. Check the API

```bash
curl http://localhost:4000/
```

Expected response:

```text
Api working
```

This root endpoint confirms the HTTP server is responding; it does not check the database or external services.

### 5. Connect the storefront and admin dashboard

Set the following value in both `Frontend/.env` and `Admin/.env`:

```env
VITE_BACKEND_URL=http://localhost:4000
```

Use the backend base URL without a trailing slash, and restart the Vite servers after changing it. The storefront uses port `5173` and the admin dashboard uses port `5174` in their Vite configurations. Cross-origin requests are enabled through `app.use(cors())` in `server.js`.

## Available Commands

| Command | Description |
| --- | --- |
| `npm ci` | Install the dependencies recorded in `package-lock.json` |
| `npm run server` | Run `server.js` with Nodemon for development |
| `npm start` | Run `server.js` with Node.js |

## Project Structure

```text
Backend/
├── config/
│   ├── cloudinary.js          # Cloudinary configuration
│   └── mongodb.js             # MongoDB connection
├── controllers/
│   ├── cartController.js      # Saved-cart retrieval and updates
│   ├── orderController.js     # Orders, Stripe checkout, and order status
│   ├── productController.js   # Product catalog and image uploads
│   └── userController.js      # Customer registration/login and admin login
├── middleware/
│   ├── adminAuth.js           # Verify admin tokens
│   ├── auth.js                # Verify customer tokens and set userId
│   └── multer.js              # Disk-backed upload handling
├── models/
│   ├── orderModel.js          # Order schema
│   ├── productModel.js        # Product schema
│   └── userModel.js           # User schema, including cartData
├── routes/
│   ├── cartRoute.js           # /api/cart
│   ├── orderRoute.js          # /api/order
│   ├── productRoute.js        # /api/product
│   └── userRoute.js           # /api/user
├── .env                      # Local configuration, ignored by Git
├── .gitignore
├── package.json
├── package-lock.json
├── README.md
└── server.js                 # App setup, middleware, route mounting, startup
```

## Authentication and Request Format

Send JSON requests with `Content-Type: application/json`, except when uploading a product, which requires `multipart/form-data`.

Protected endpoints read the JWT from a custom **`token`** header:

```http
Content-Type: application/json
token: <your-jwt>
```

- **Customer token:** Returned by `/api/user/register` or `/api/user/login`. Customer middleware derives `userId` from the token and adds it to the request body.
- **Admin token:** Returned by `/api/user/admin`. Use it for product creation/removal and admin order operations.
- For protected POST endpoints with no input fields, send an empty JSON object: `{}`.

Admin credentials come from `.env`; there is no admin-registration endpoint.

### Response conventions

Most endpoints return a boolean `success` flag with a `message` or a data field such as `products`, `product`, `cartData`, or `orders`.

Customer registration and login currently use the key **`sucess`** (as spelled in the code):

```json
{
  "sucess": true,
  "token": "<customer-jwt>"
}
```

Successful admin login uses `success`, while admin-login failures use `sucess`. Some customer-authentication failures also return the string `"false"` rather than the boolean `false`. Controller and authentication errors generally return JSON with HTTP `200`, so inspect the response body when handling results.

## API Reference

All paths below are relative to the backend base URL.

### Server and accounts

| Method | Endpoint | Access | Request body | Result |
| --- | --- | --- | --- | --- |
| GET | `/` | Public | — | Plain text: `Api working` |
| POST | `/api/user/register` | Public | `name`, `email`, `password` | Customer token |
| POST | `/api/user/login` | Public | `email`, `password` | Customer token |
| POST | `/api/user/admin` | Public | `email`, `password` | Admin token |

Registration requires a valid email, an email not already registered, and a password of at least eight characters. Passwords are hashed with bcrypt before storage.

### Products

| Method | Endpoint | Access | Request body | Result |
| --- | --- | --- | --- | --- |
| GET | `/api/product/list` | Public | — | `success`, `products` |
| POST | `/api/product/single` | Public | `productId` | `success`, `product` |
| POST | `/api/product/add` | Admin | Multipart fields described below | `success`, `message` |
| POST | `/api/product/remove` | Admin | `id` | `success`, `message` |

Product creation accepts these multipart fields:

| Field | Format |
| --- | --- |
| `name` | Product name |
| `description` | Product description |
| `price` | Numeric value; converted to a number by the controller |
| `category` | String; the dashboard uses `Men`, `Women`, and `Kids` |
| `subCategory` | String; the dashboard uses `Topwear`, `Bottomwear`, and `Winterwear` |
| `sizes` | JSON-encoded array, such as `["S","M","L"]` |
| `bestseller` | String `"true"` or `"false"` |
| `image1`–`image4` | Image files; at most one file per field |

Multer stores incoming files on disk, then the controller uploads them to Cloudinary and saves their secure URLs in the product's `image` array. `date` is generated by the server.

### Cart

All cart endpoints require a customer token.

| Method | Endpoint | Request body | Result |
| --- | --- | --- | --- |
| POST | `/api/cart/get` | `{}` | `success`, `cartData` |
| POST | `/api/cart/add` | `itemId`, `size` | Increment that product/size quantity by one |
| POST | `/api/cart/update` | `itemId`, `size`, `quantity` | Set that product/size quantity |

`cartData` is stored on the user document and maps product IDs to sizes and quantities:

```json
{
  "<product-id>": {
    "M": 2,
    "L": 1
  }
}
```

The storefront uses a quantity of `0` to remove an item from its displayed cart; the backend update handler stores that quantity.

### Orders and payments

| Method | Endpoint | Access | Request body | Result |
| --- | --- | --- | --- | --- |
| POST | `/api/order/place` | Customer | `items`, `amount`, `address` | Create a cash-on-delivery order |
| POST | `/api/order/stripe` | Customer | `items`, `amount`, `address` | `success`, `session_url` |
| POST | `/api/order/verifyStripe` | Customer | `orderId`, `success` | Update or delete the pending order |
| POST | `/api/order/userorders` | Customer | `{}` | `success`, `orders` for the authenticated customer |
| POST | `/api/order/list` | Admin | `{}` | `success`, `orders` for all customers |
| POST | `/api/order/status` | Admin | `orderId`, `status` | `success`, `message` |
| POST | `/api/order/razorpay` | Customer | — | Placeholder; the handler sends no response |

New orders start with status `Order Placed`. The admin dashboard offers `Order Placed`, `Packing`, `Shipped`, `Out for delivery`, and `Delivered`; the backend currently stores the supplied status string without an enum restriction.

## Request Examples

These examples use the default local URL. Replace token and product-ID placeholders with values returned by your API. Multi-line commands use Bash syntax.

### Register a customer

```bash
curl -X POST http://localhost:4000/api/user/register \
  -H 'Content-Type: application/json' \
  -d '{"name":"Ayan","email":"ayan@example.com","password":"example-password-123"}'
```

### Add a product as an admin

First obtain an admin token by posting your configured `email` and `password` to `/api/user/admin`, then send:

```bash
curl -X POST http://localhost:4000/api/product/add \
  -H 'token: <admin-jwt>' \
  -F 'name=Classic Cotton T-Shirt' \
  -F 'description=Everyday cotton T-shirt' \
  -F 'price=499' \
  -F 'category=Men' \
  -F 'subCategory=Topwear' \
  -F 'sizes=["S","M","L","XL"]' \
  -F 'bestseller=true' \
  -F 'image1=@/path/to/product.jpg'
```

Let your HTTP client set the multipart content type and boundary when uploading files.

### Add an item to the saved cart

```bash
curl -X POST http://localhost:4000/api/cart/add \
  -H 'Content-Type: application/json' \
  -H 'token: <customer-jwt>' \
  -d '{"itemId":"<product-id>","size":"M"}'
```

### Order payload

Use this JSON body for `/api/order/place` or `/api/order/stripe`, with a customer token. Replace the sample product details with an actual catalog item.

```json
{
  "items": [
    {
      "_id": "<product-id>",
      "name": "Classic Cotton T-Shirt",
      "price": 499,
      "image": ["https://res.cloudinary.com/your-cloud/image/upload/product.jpg"],
      "size": "M",
      "quantity": 2
    }
  ],
  "amount": 1008,
  "address": {
    "firstName": "Ayan",
    "lastName": "Khan",
    "email": "ayan@example.com",
    "street": "123 Example Road",
    "city": "New Delhi",
    "state": "Delhi",
    "zipcode": "110001",
    "country": "India",
    "phone": "9999999999"
  }
}
```

The example total is `499 × 2 + 10` delivery charge. The storefront submits product details with the selected `size` and `quantity`; the backend saves the supplied `items`, `amount`, and `address`.

## Payment Flow

### Cash on delivery

1. The authenticated customer posts order details to `/api/order/place`.
2. The backend saves an order with `paymentMethod: "COD"` and `payment: false`.
3. The customer's saved cart is cleared, and the API returns `Order Placed` in its message.

### Stripe Checkout

1. The customer posts order details to `/api/order/stripe`. Include an `Origin` header identifying the storefront when calling this endpoint outside a browser, for example `Origin: http://localhost:5173`.
2. The backend saves a pending order with `paymentMethod: "Stripe"`, builds line items from the submitted products, and adds a delivery charge.
3. The API returns `session_url`, and the storefront redirects the customer to Stripe Checkout.
4. Stripe redirects to a URL built from the request's `Origin` header:
   - Success: `<origin>/verify?success=true&orderId=<order-id>`
   - Cancellation: `<origin>/verify?success=false&orderId=<order-id>`
5. The storefront posts `orderId` and the string `success` to `/api/order/verifyStripe` with the customer token.
6. If `success` is exactly `"true"`, the backend marks the order as paid and clears the cart. Otherwise, it deletes the order.

The current verification handler uses the submitted callback value; it does not retrieve the Stripe session or process a Stripe webhook.

Currency and Stripe delivery charges are defined in `controllers/orderController.js`:

```js
const currency = 'inr'
const deliveryCharge = 10
```

Prices are converted to Stripe's smallest currency unit by multiplying by `100`. Keep the delivery charge consistent with `delivery_fee` in `Frontend/src/context/Shopcontext.jsx`.

## Data Models

| Model | Stored fields |
| --- | --- |
| User | `name`, unique `email`, hashed `password`, `cartData` (defaults to `{}`) |
| Product | `name`, `description`, `price`, `image`, `category`, `subCategory`, `sizes`, `bestseller`, `date` |
| Order | `userId`, `items`, `amount`, `address`, `status`, `paymentMethod`, `payment`, `date` |

MongoDB also generates `_id` values. Product and order dates are stored as numeric timestamps generated with `Date.now()` when created.

## Deployment

- Set the environment variables on your hosting platform and provide a reachable MongoDB instance.
- Use `npm ci` to install dependencies and `npm start` as the start command. The backend runs directly from JavaScript source.
- The server uses the hosting platform's `PORT` value when provided.
- Set `VITE_BACKEND_URL` in both client applications to the deployed backend URL before building them.
- Ensure the deployed storefront serves its `/verify` route, since Stripe return URLs are derived from the storefront's request origin.

## Related Applications

- [Frontend](https://github.com/Ayan-x4/Kharidify-e-commerce-Frontend) — Customer-facing Kharidify storefront.
- [Admin](https://github.com/Ayan-x4/Kharidify-e-commerce-Admin) — Product and order management dashboard.
