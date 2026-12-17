# Admin Panel Guide

Open `https://zeekaboo.com/admin/` and log in. The first owner account is created as described in README.md, section 5.

**Roles**
- **Owner** – everything.
- **Staff** – Dashboard, Orders, Products, Inventory, Categories, Customers, Discount codes, Pages and My account. Staff can't open **Settings** or **Admin users**: the menu hides them and the server refuses them.

On a phone, the ☰ button opens the menu.

---

## Dashboard
- **Totals:**
  - Total sales: all orders except cancelled ones, and how much of that is paid.
  - Total orders: with the number pending and completed (delivered).
  - Registered customers.
  - Products: with how many are shown in the store.
- **Today, last 7 days, last 30 days and average order value.** Days are counted in Pakistan time.
- **Sales chart** for the last 14 days.
- **Latest orders**, **orders by status** and **low stock**. Click any row to open it.
- **Alert boxes** at the top for new orders to confirm and bank transfers waiting to be checked.

## Orders
- **List** with search (order number, name, phone, city or email) and filters for status, payment and date range. Use **⬇ Download CSV** to export the current filtered list for Excel.
- **One order:**
  - Items and totals, customer details, and whether the customer was a registered account or a guest.
  - Payment screenshots, which only admins can see.
  - **Update order:**
    - Change the status: New → Confirmed → Packed → Shipped → Delivered, or Cancelled.
    - Change the payment status.
    - Add a note. The customer sees notes on their order page.
  - **Cancelling** asks for confirmation and returns the stock automatically.
  - **Refunded:** a "Return the items to stock" box appears. Tick it if the goods came back.
  - **History** is the timeline the customer also sees. **Status changes** records every change and who made it. **Payments** lists each payment and whether it was verified.
  - **🖨 Print invoice** prints the order without the menu. **WhatsApp customer** opens a chat with them.
- The customer gets an email when the status or payment changes, if they gave an email address.

## Products
- **List:**
  - Search by name or SKU, and filter by category, shown/hidden or low stock.
  - Change stock directly in the box. The change is logged in the inventory history.
  - The switch shows or hides a product in the store.
- **Add or edit a product:**
  - Name, description, price, "was price" (shows a sale price), stock and SKU.
  - Show in store, Top pick (home page), category, ages and badge.
  - Cartoon picture and colour, used when the product has no photo (the product page labels it "Illustration · photo coming soon").
  - **Product page details** (after the database update `009_catalog_v6.sql`): **brand**, **type** (groups toys inside the
    category in the menu and the filters, e.g. "Building blocks"), **key features** (one per line), **specifications**
    (one per line as `Label: value`), **search words** and an optional search-engine title and description.
- **Photos:**
  - Drag photos in, or choose up to 8 at a time, with a maximum of 12 per product. JPG, PNG, WebP or GIF, up to 8 MB each.
  - On a new product, the photos upload when you save it.
  - The first photo is the main one. Use ← → to reorder, ↻ to replace a photo with a new file, and ✕ to delete it.
  - Photos are checked, resized and saved as WebP automatically.
  - Under each photo, describe what it shows ("Red wooden train with three carriages"). It is read to blind visitors and
    used by search engines. Saved when you leave the box.
  - **Many toys at once:** Products → Import → photos named by SKU (`ZKC-BT-01.jpg` main photo, `ZKC-BT-01-2.jpg`…).
- **Delete** removes the product and its photos. Past orders keep the product's name and price. A toy that is in
  orders asks a second time: usually it is better to hide it (switch off "Show in shop").

## Inventory
- **Totals:** units in stock, stock value, low-stock count and sold-out count.
- **For each product:**
  - Current stock and units in open orders.
  - **Add or remove stock**: type `5` to add 5 or `-2` to remove 2, pick a reason (Stock received, Correction, Damaged/lost, Customer return) and press Save. You can't remove more units than are in stock.
- **Stock history:** every change. Sales and cancellations link to their order.
- **Automatic changes:** placing an order takes stock, cancelling returns it, and unpaid online orders return their stock after 24 hours. Customers can never order more than is in stock.
- The low-stock level is set in Settings → Delivery → "Low stock warning at".

## Categories
- Name, link name, description, cartoon picture and colour, two side pictures, order, and shown/hidden.
- **Photo (optional):** after saving a category, choose a photo. It replaces the cartoon on the home page category tile. Use Remove photo to go back to the cartoon.
- Deleting a category keeps its products, with no category.

## Brands
- Name, link name (`/brand/<link-name>`), short description, logo (only logos you may use), order, "On the home page"
  (shown first in "Shop by brand") and shown/hidden.
- Choose a product's brand in the product form, or add a `brand` column to the product CSV (a new brand name is added
  automatically).
- A brand appears in the shop (filters, brand page, home page) once it has at least one toy that is shown.
- Deleting a brand keeps its products, with no brand.
- Needs the database update `database/migrations/009_catalog_v6.sql`; until then this screen says so.

## Reviews of a product
- Customers can now write a review on a product page (stars, name, text, optional order number). Like the home page
  form, it is **not shown** until you publish it in Customers → Reviews. Published reviews with stars give the product
  its star rating (on the product page, product cards and for search engines).

## Customers
- A list of **registered** accounts with orders and total spent. Guest checkouts appear only in Orders.
- **One customer:** contact details, saved addresses, all their orders, total spent and last login.
- **Block / Unblock:** a blocked customer is logged out and can't log in. Their orders stay.

## Discount codes
- Code, percent or rupees off, minimum order, maximum uses, start and end dates, and active.
- A code's used count goes up with each order that uses it.

## Pages
- Edit the text of Shipping, Returns, Privacy, Terms, Contact and About. Leave an empty line between paragraphs.
- **+ Add page** creates a new page at `/page/link-name` (for example `/page/gift-wrapping`).

## Settings (owner only)
- **Store:**
  - Name, tagline, WhatsApp number, phone, email, address, Google Maps search and opening hours.
  - Social links (must start with https://).
  - Top-bar messages.
- **Home page slides (banners):**
  - Up to 6 slides. Each has a colour theme, picture style, small label, heading and coloured word, text, button text and link, and sticker.
  - Optionally add a photo instead of the cartoons.
  - Reorder slides with ↑ ↓ and delete them with ✕.
- **Search engines:** the page title and description used by Google.
- **Payments:**
  - Switch Cash on Delivery, PayFast and bank transfer on or off.
  - Enter your bank, JazzCash and Easypaisa account details. Bank transfer only appears at checkout when these are filled in.
  - The page shows whether PayFast is connected. See docs/PAYMENT_GATEWAYS.md.
- **Delivery:**
  - Karachi fee, other cities fee and the free-delivery amount.
  - Delivery times.
  - Cities offered at checkout (one per line).
  - Low-stock warning level.
- **Server:** shows whether order emails and WhatsApp are on, and where photos are stored.

## Admin users (owner only)
- Add an admin with a name, email, password (10+ characters) and role (Owner or Staff).
- **Make owner / Make staff**, **Switch off / Switch on**, and **New password** for other admins. There must always be at least one active owner, and you can't remove your own owner access.

## My account
- Change your name and login email, and your password (10+ characters).

---

**Daily routine**
1. Open the Dashboard and look at the alerts.
2. Confirm new orders. Call or WhatsApp the customer if needed.
3. Check bank transfers: compare the transaction ID with your bank app, then set Payment to **Paid**.
4. Update the status as you pack and ship. Add the courier tracking number as a note.
5. Keep an eye on Low stock, and add stock in Inventory when new items arrive.
