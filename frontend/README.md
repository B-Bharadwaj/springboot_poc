# Order POC frontend

A React (Vite) app for demoing the Spring Boot API: a dashboard-style UI with a light and a dark theme. The design decisions, tokens and components are described in [DESIGN.md](DESIGN.md).

## Run

1. Start the backend from the project root (it listens on port 8081):

   ```
   ./mvnw spring-boot:run
   ```

2. In another terminal, start the frontend:

   ```
   cd frontend
   npm install
   npm run dev
   ```

3. Open http://localhost:5173: a visitor lands on the public shop (`/shop`, no login needed). http://localhost:5173/overview is the public tour of what is implemented.

The Vite dev server forwards every `/api/...` request to `http://localhost:8081`, so the browser only talks to port 5173 and the backend needs no CORS setup.

`npm run build` writes a production build to `dist/`.

## How to read the demo

The UI no longer prints endpoints on the pages; the table below maps every action to its call. To watch the calls live, open the browser DevTools Network tab, or read the backend terminal: in the dev profile each call prints one `[REQ]` line with the user and role, then the SQL it ran, then one `[RES]` line with the status and time. Some actions make two calls on purpose: placing an order, saving or archiving a product reloads the product list afterwards.

## Page → user action → endpoint → expected status

| Page | User action | Endpoint | Expected status |
|---|---|---|---|
| Overview (public, no login) | Open `/overview`, filter rows, expand or collapse sections | none, the content is static | no API calls; a logged-out visitor sees "Sign in", a signed-in one "Open the app" |
| Shop (public, no login) | Open `/shop` (a visitor opening `/` is sent here) | `GET /api/products` (with the token, if there is one) | 200; a guest gets name, price, description and In stock or Out of stock, never a number |
| Shop | Search by name / Up to price | `GET /api/products/search?name=X`, `GET /api/products/cheap?maxPrice=N` | 200, public |
| Shop | Add to cart, change quantities in the cart drawer | none, the cart is kept in localStorage (`cart`) | survives reloads and signing in |
| Shop | Checkout as a guest | none, goes to `/login?returnTo=/order` | blue "Sign in to place your order"; after signing in you land on Place order with the cart |
| Login | Sign in with a correct password | `POST /api/auth/login` | 200, then back to the `returnTo` page (for example `/order`), else the Dashboard: `GET /api/products` 200 and `GET /api/orders/page?page=0&size=5&sort=createdAt,desc` 200 |
| Login | Sign in with a wrong password | `POST /api/auth/login` | 401 |
| Login | Register a new user | `POST /api/auth/register` | 201 |
| Login | Register with invalid fields | `POST /api/auth/register` | 400 (errors under inputs) |
| Login | Register an email already used | `POST /api/auth/register` | 409 |
| Forgot password | Send reset link, known or unknown email | `POST /api/auth/forgot-password` | 200, same message either way |
| Forgot password | Send with the email `abc` | `POST /api/auth/forgot-password` | 400 (error under the input) |
| Reset password | Update from the emailed link | `POST /api/auth/reset-password` | 200, then Login with a green banner |
| Reset password | Password shorter than 8 | `POST /api/auth/reset-password` | 400 (error under the input) |
| Reset password | Reused, expired or made-up link | `POST /api/auth/reset-password` | 400 "Invalid or expired reset token" |
| Dashboard | Open the page; the orders call repeats every 30 s by itself, but only while an order shown is PLACED or SHIPPED | `GET /api/products`, `GET /api/orders/page?page=0&size=5&sort=createdAt,desc` | 200, 200 |
| Products | Open the page | `GET /api/products` | 200; a USER sees In stock, "Only N left" or Out of stock, an ADMIN the number and Low stock |
| Products | Search by name (contains, any case) | `GET /api/products/search?name=X` | 200 |
| Products | Up to price (inclusive) | `GET /api/products/cheap?maxPrice=N` | 200 |
| Products | ADMIN: Save a new product | `POST /api/products` | 201 (400 if invalid) |
| Products | ADMIN: Save an edited product | `PUT /api/products/{id}` | 200 (400 if invalid) |
| Products | ADMIN: Archive a product (hidden from the shop, old orders keep it) | `DELETE /api/products/{id}` | 204 (404 if unknown or already archived) |
| Place order (USER only) | Open the page (the checkout for the shop's cart) | `GET /api/products` | 200; cart lines get the current name and price, a product that no longer exists leaves the cart with a toast |
| Place order (USER only) | Place a valid order | `POST /api/orders` | 201, the cart is emptied, then `GET /api/products` 200 |
| Place order (USER only) | Minus on a quantity of 1, or type 0 and leave the box | none, the line just leaves the cart | a toast says what was removed |
| Place order (USER only) | More than the stock | `POST /api/orders` | 409 "Not enough stock for product '<name>'" (no numbers) |
| Place order | ADMIN: type `/order` in the address bar | none, the page redirects | Dashboard with the toast "Admins manage orders; users place them" (the API itself answers an ADMIN's `POST /api/orders` with 403) |
| Orders | Open, change page, size or sort; then every 30 s by itself while an order shown is PLACED or SHIPPED | `GET /api/orders/page?page=0&size=5&sort=createdAt,desc` | 200 |
| Orders | Search by Order ID (everyone) | `GET /api/orders/page?page=0&size=5&sort=createdAt,desc&orderId=N` | 200; a USER gets an empty page for an id that is not theirs |
| Orders | Search by Ordered by (ADMIN only) | `GET /api/orders/page?page=0&size=5&sort=createdAt,desc&userName=X` | 200; name contains X, any case |
| Demo tools (ADMIN only in the UI) | Run slow / Run fast | `GET /api/orders/slow`, `GET /api/orders/fast` | 200 (the page is ADMIN-only in the UI) |
| Demo tools | Delete product 999999 | `DELETE /api/products/999999` | 404 |
| Demo tools | Page with an invalid sort | `GET /api/orders/page?sort=nonsense` | 400 |
| Demo tools | Call orders with no token | `GET /api/orders/page` (no header) | 401, you stay logged in (products are public, so they would give 200) |

## Demo script

You need one USER account (register in the app; users place the orders) and one ADMIN account (admins manage orders but do not place them; an existing user whose role is ADMIN in the database).

1. **Start on the public Overview:** log out (or use a private window) and open `/overview`. It has no sidebar: a light top bar with the Order POC brand, a theme toggle and one "Sign in" button. The hero, the "At a glance" counters (16 endpoints, 5 entities, 7 Flyway migrations, 2 roles, 3 profiles), the contents, the request journey and the sections follow; filter rows, use Expand all / Collapse all, and "Back to top". A blue note says "Sign in to try the live screens", and every in-app "Where to see it" entry is a plain label (Demo tools always reads "Admin only"), except the public Shop, which stays a link, and Swagger UI, which opens in a new tab. Every sign-in screen (login, register, forgot and reset password) has a quiet "Continue shopping" link under the form and exactly one overview link, "Take a tour": in the branded panel on wide screens, and under the form on phones and tablets, where the panel hides it.
2. **Browse the shop as a guest:** open `/`; with no session it goes to `/shop`. The top bar has the brand, "Shop", a cart button with the item count, the theme toggle, "Sign in" and "Register". Each card shows the tile, name, price, description and "In stock" or "Out of stock", never a number: BlueArmor C50 has 4 units, which is low, but a guest still sees "In stock". Search by name, use "Up to" a price and "Sort by". "Add to cart" is disabled on an out-of-stock product. Add two products, reload the page: the cart count is still there. Open the cart: each line has a stepper (minus at 1 removes the line), a trash button and a running total. Click "Checkout": you land on Sign in with the blue message "Sign in to place your order".
3. **Register with bad data:** on the Register tab, submit an empty name, the email `abc` and the password `123`. An error appears under each field, and the strength hint says "Too short". Then register properly. The app switches to Sign in and shows a green message; the address still carries `returnTo=/order`.
4. **Wrong password:** sign in with a wrong password. "Invalid email or password" appears in red above the button (401). The eye button shows or hides the password.
5. **Sign in as the USER:** because you came from Checkout, you land on Place order with the cart from the shop. Open the Dashboard: product count and your own order count, plus your five newest orders, all counted in the browser from `GET /api/products` and `GET /api/orders/page` (an ADMIN also gets a Low stock card, counted from `availability` LOW_STOCK). The top bar shows the email and a grey USER badge; click it for the menu with Logout. The moon or sun button switches the theme and remembers it. The Products page has no Add, Edit or Archive buttons. The sidebar has no Overview link; its "Order POC" brand goes to the Dashboard. Open `/overview` from the address bar: it still has no sidebar, the button now reads "Open the app", and the "Where to see it" entries are links. Open `/shop`: it now shows "Dashboard" and your user menu, and BlueArmor C50 reads "Only 4 left" (the backend sends `stockLeft` to a USER only for a low product).
6. **Search and filter:** each product has a coloured tile and a stock badge (a USER sees In stock, "Only N left" or Out of stock and no other number; an ADMIN sees the number and an amber Low stock badge). The tile shows the model code when the name ends with one (C10 for "BlueArmor C10"), otherwise the initials. Search part of a product name (any case), or enter "Up to" a price (inclusive). A chip shows the active filter and "Showing 3 of 5 products" counts the list; "Clear filter" shows everything again. "Sort by" (or a click on the Product or Price header) sorts the list in the browser. On a phone the table rows turn into cards.
7. **Place an order:** the app starts with sample BlueArmor products but no orders. Place order is the checkout: it shows the cart from the shop under "Your order", and Add in the product list puts more in the same cart. Each line has a quantity stepper and the order a running total. Click "Place order". A confirmation shows both numbers ("Order placed. Order ID 1, your order no 1": the Order ID is the reference for support, the order no counts per user, so every user starts at 1), the PLACED status with a three-step progress line (Placed, Shipped, Delivered), the items and the total; the cart is emptied (the shop's cart button shows 0). To see the numbering: log out, register a second user, place an order there too; its order no is also 1, because each user has their own count, but its Order ID is new.
8. **Removing lines:** add two products, then click the minus button on a line that has quantity 1: the line leaves the order and a toast says "Removed <product> from your order". Typing 0 in a quantity box and pressing Enter or leaving the box does the same; an empty box goes back to the previous quantity, and the trash button also removes a line. With no lines the order shows "The order is empty", the total is hidden and Place order is disabled.
9. **Not enough stock (409):** the app never limits quantities to the stock; the backend decides. Set 50 for BlueArmor C50 and place the order: the backend's 409 message "Not enough stock for product 'BlueArmor C50'" appears in red above the button, with no numbers (the backend log keeps them).
10. **Orders:** open Orders. Each status has its own colour (PLACED indigo, SHIPPED amber, DELIVERED green; an old row with another status, such as NEW, is grey). Change "Rows per page" and "Sort", page through with Previous and Next ("Page 1 of 3"), and click a row or its arrow to see the progress line, the items, line totals and total. The table has the columns Order ID (the database id, the reference for support), Ordered by (the user's name), Order no (1, 2, 3, per user), Status, Created, Items and Total, for both roles; neither number has a #. A USER sees only their own orders; an ADMIN sees everyone's. Above the table, type an Order ID (digits only: a pasted "#87" becomes 87) and press Search or Enter: you go back to page 1 with the same sort and page size, a chip shows "Order ID 87", and Clear removes it. An id that is not yours, or does not exist, shows "No orders match your search" with a Clear button, the same as any other miss. The silent refresh keeps the search, the page and the open row.
11. **Watch an order move by itself:** this is the order you placed in step 7. Log in, open Orders, expand it and do not click anything. It is PLACED when you place it. In the dev profile it becomes SHIPPED after about 1 minute and DELIVERED after about 2 minutes (prod: 10 and 20). A backend timer, started when the order was placed, checks every 15 seconds and stops itself once no order is PLACED or SHIPPED, and the page re-fetches silently every 30 seconds while an order shown is PLACED or SHIPPED, so each change shows up within about 45 seconds of its time. The pill changes colour and the progress line fills in, while the page, sort, page size and the open row stay as they are. The "Live, auto-refreshing every 30 s" dot next to the title has a pause button and shows only while polling. When every order shown is DELIVERED (or there are none) the timer is off, no requests are made and the text reads "All orders delivered" (or "No orders in progress"). Polling starts again when a reload or refresh shows an in-progress order, for example after you place one. Refreshing also pauses while the browser tab is hidden; when you come back it refreshes at once only if an order is in progress and the last load is more than 30 seconds old. The Dashboard's recent orders refresh the same way. In the backend terminal, one line such as `Order statuses advanced: 1 shipped, 0 delivered` appears only when something changed.
12. **Demo tools are for admins:** a USER has no "Demo tools" link in the sidebar, and the Overview page shows "Admin only" as plain text instead of links to it. Typing `/demo` in the address bar sends a USER back to the Dashboard with the toast "That page is for admins" (the backend still enforces its own rules).
13. **Log out, then sign in as the ADMIN:** the badge is indigo, and "Add product", Edit and Archive appear. Add a product with an empty name and price 0 to see the field errors inside the dialog, then save a valid one (a green toast confirms it). Edit it, then archive it: a confirmation dialog appears first, and the product disappears from the list, the shop and the search. Archiving a product that is used in an order works too: the old order still shows it. Admins manage orders and do not place them: there is no "Place order" link in the sidebar and no Place order button on the Dashboard or Orders page, and typing `/order` sends you back to the Dashboard with the toast "Admins manage orders; users place them" (the backend answers an ADMIN's `POST /api/orders` with 403).
14. **Demo tools as ADMIN:** the sidebar now has "Demo tools", and the Dashboard also shows a Low stock card, and Products shows the number and the amber Low stock badge. In the shop an ADMIN has no cart and no "Add to cart": each card shows the exact units and Low stock, and "Manage products" leads to the Products page. The Dashboard's order card reads "All orders" and the Orders page is titled "All orders" with the subtitle "Orders placed by users"; both count every user's orders, and with none yet they say "No orders have been placed yet" with no button. Searching as the ADMIN: with orders from the two users of step 7, type the second user's Order ID and Search: exactly that order is shown. Clear, then type part of the first user's name in "Ordered by" (any case, for example "ali" for Alice): only their orders are shown, with chips for each filter; both fields together must both match. Run slow and fast: two bars on one scale show the times, with a sentence comparing them (slow = lazy loading, fast = join fetch; compare the SQL in the backend log too). "Delete product 999999" (the archive call) gives 404, "Page with an invalid sort" gives 400, and "Call orders with no token" gives 401 while you stay logged in (products are public now, so that call would give 200).
15. **Session expiry:** in DevTools (Application → Session Storage), change the `token` value to any other text, or wait 60 minutes for it to expire. Then click any link. You land on /login with "Session expired, please log in again", and after signing in you return to the page you were on.
16. **Forgot password:** this needs the mail login in `application-local.yml` and a USER whose email is a real inbox you can read. Log out, click "Forgot password?" on the sign-in form and send a reset link for that email. Then try an email with no account: the message is the same, so nobody can tell which emails exist.
17. **Reset password:** open the "Reset your password" email and click the link. Enter a 5-character password to see the 400 error under the input, and two different passwords to see "Passwords do not match" (checked in the browser, no call made). Then set a valid password. You land on the sign-in page with "Password updated. Please log in.", and only the new password works.
18. **Single use:** click the same link again and submit. A red message says "Invalid or expired reset token". Links also expire after 15 minutes, and asking for a new link disables the older ones.
