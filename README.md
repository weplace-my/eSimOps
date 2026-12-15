# eSimOps

This is my eSIM catalogue and order management assessment project. It imports provider products, groups them into listings for the Website, Shopee, and Lazada, and lets me try the order, delivery, and refund flows with sample data.

## Pages

Start the app, then open a page below:


| Listing & Pricing | [http://localhost:3000/](http://localhost:3000/) | Browse grouped listings, edit names and prices, and add items to a mock order cart. |
| Incoming Orders | [http://localhost:3000/orders.html](http://localhost:3000/orders.html) | Filter orders, check delivery and profit, update order status, or request a mock refund. Each eSIM unit has its own QR link. |
| Refunds | [http://localhost:3000/refunds.html](http://localhost:3000/refunds.html) | Review refund requests and enter the buyer give-back and provider credit separately in RM. |
| Reports | [http://localhost:3000/reports.html](http://localhost:3000/reports.html) | View sales, costs, refunds, and profit by platform and order. The figures use mock order data. |
| Config | [http://localhost:3000/config.html](http://localhost:3000/config.html) | Set the backend URL, import CSV or JSON data, change pricing settings, and regenerate listings. |

Listing & Pricing is the home page. The other pages are linked in the navbar.

## Why I used these tools

The assessment asks for JavaScript or TypeScript and Prisma, so I chose Node.js with Express for the backend. Prisma defines the database models and migrations. I used SQLite so the project can run locally without setting up a separate database server.

I used Bootstrap 5 for the forms, datatables, navigation, and modals. A browser UI seemed easier to follow for importing products, editing listings, and trying orders than a CLI. The current UI is plain HTML and JavaScript. If I had more time, I would move it to Vue.js.

The other libraries are `multer` for file uploads, `csv-parse` for reading CSV files, DataTables for browsing listings, and QRCode.js for drawing the demo QR codes. Bootstrap, DataTables, Bootstrap Icons, and QRCode.js are loaded from CDNs.

## Database

I keep the provider catalogue, shop listings, and order history in separate tables. A listing variation connects one provider product to one platform listing. Each purchased unit gets its own row so that a quantity of two can have two QR codes and two delivery statuses.

```mermaid
erDiagram
    Product ||--o{ ListingVariation : supplies
    Listing ||--|{ ListingVariation : groups
    ListingVariation ||--o{ MarketplacePriceUpdate : records
    Order ||--|{ OrderItem : contains
    OrderItem ||--|{ OrderUnit : fulfills
    Product ||--o{ OrderItem : identifies
    ListingVariation ||--o{ OrderItem : purchased_as
    Order ||--|{ OrderUnit : tracks
    ListingVariation ||--o{ OrderUnit : fulfills_as
    Product ||--o{ OrderUnit : purchased_from
    Order ||--o| Refund : may_have
```

| Model | Purpose |
|---|---|
| `Product` | Imported provider product details and USD cost. |
| `PlatformConfig` | Markup, exchange rate, and commission setting for each platform. |
| `Listing` | A group of products for one platform, country, and plan type. |
| `ListingVariation` | A sellable data-and-days option mapped to one provider product, with its default price and optional price override. |
| `MarketplacePriceUpdate` | Records a price update. For this assessment, the update is simulated. |
| `Order` | Buyer, platform, order total, status, and delivery token. |
| `OrderItem` | The item and quantity on an order, with the price saved at purchase. |
| `OrderUnit` | One eSIM unit, including its cost, exchange rate, mock provider result, QR/LPA data, and delivery status. |
| `Refund` | Refund status, buyer give-back, and provider credit. Provider credit is stored in USD with its rate and shown in RM. |

Each order unit saves the cost and exchange rate used when it was created. Changing Config later won’t change the cost used for an old order.

## How I grouped the listings

The supplied file has 570 products for China, Thailand, Singapore, Vietnam, and Hong Kong & Macau. I group by country and plan type (daily pass or standard data plan). The grouping code lays data allowances and days out as a grid. If a platform limit is exceeded, it splits the grid into smaller groups. Every combination in a listing has a matching provider product, so no products need to be dropped.

With the default markup of **1.50** and USD-to-MYR rate of **4.00**, the generated listings are:

| Platform | Listings | Variations | Rule |
|---|---:|---:|---|
| Website (`WEB`) | 10 | 570 | No assessment SKU or price-ratio limit. |
| Shopee (`SP`) | 34 | 570 | Up to 2 variation tiers, 50 SKUs, and a maximum 7× price range per listing. |
| Lazada (`LZ`) | 11 | 570 | Up to 2 variation tiers and 60 SKUs per listing. No price-ratio limit in the assessment. |

All 570 products appear once on each platform. To print the listing names, data and day tiers, SKU counts, and price ranges, run:

```sh
npm run grouping:print --silent
```

The command uses the supplied product file and the default pricing settings. In the app, I can change markup and exchange rate separately for each platform. Grouping uses the updated settings and keeps existing manual price overrides.

### Example: China data plans on Shopee

The provider data has seven China data sizes and six durations for these plans. Putting every size and duration into one listing would make 42 variations, but the price range would be about **31.48×**, above Shopee's 7× limit. I split them into two listings:

| Listing | Data options | Days | Variations | Price range (RM) | Ratio |
|---|---|---|---:|---:|---:|
| China Data Plan · 1GB/3GB/5GB · 3–30 days | 1GB, 3GB, 5GB | 3, 5, 7, 10, 15, 30 | 18 | 7.32–31.44 | 4.30× |
| China Data Plan · 10GB/20GB/30GB/50GB · 3–30 days | 10GB, 20GB, 30GB, 50GB | 3, 5, 7, 10, 15, 30 | 24 | 43.92–230.40 | 5.25× |

For example, the first listing has 3 data options × 6 day options = 18 variations. Each variation maps to one provider product. Both listings stay under Shopee's 50-SKU and 7× price limits.

## Profit and other assumptions

The profit calculation uses the mock order amount as the paid amount in RM:

```text
Paid amount (RM)
- eSIM cost (USD converted using the rate saved with each unit)
- commission
- buyer give-back for a completed refund
+ provider credit for a completed refund
= profit (RM)
```

Commission is set to **0%** because I don’t have a confirmed rate. The app does not connect to Shopee escrow or Lazada finance transactions, so the paid amount and commission are not real settlement figures. Refunded orders are excluded from order and profit totals; completed buyer give-backs are shown separately.

Marketplace webhooks, provider purchases, listing price updates, and eSIM credentials are mocked. A successful mock purchase creates a sample LPA string and QR code. I assume the buyer scans the QR, then activates the eSIM through the page; the button marks that unit as delivered. This shows the flow but does not provision a real eSIM. Refunds are entered manually because the assessment says the provider has no refund API. Pending and completed refunds block QR display and activation.

## Run the project

You need Node.js and npm.

### Start from a clean checkout

Install packages, set up the local database, seed the provider products, then start the app:

```sh
npm install
cp .env.example .env
npx prisma generate
npx prisma migrate deploy
npm run seed
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The example environment uses `DATABASE_URL="file:./dev.db"` (the file at `prisma/dev.db`) and `PORT=3000`. Keep `.env` local.

The seed command imports `data/provider-products.json` and creates the default listings using the saved platform settings.

### Run the preloaded ZIP copy

The ZIP can include `prisma/dev.db` with sample records already in it. The current database has **570 products, 55 listings, 1,710 listing variations, 6 orders, 7 order items, 12 eSIM units, and 2 refunds**.

To use that database, install the packages, create `.env`, generate Prisma's client, and start the app. Don’t run the seed command unless you want to import and group the product data again.

```sh
npm install
cp .env.example .env
npx prisma generate
npm run dev
```

The ZIP should include `prisma/dev.db` and `.env.example`. Don’t include your local `.env` file.

## Tests
Run the tests with:

```sh
npm test
```

p/s: Not implemented

## What I would do next if have more time

- implement automated test for list grouping, order creation, multiple quantities, webhook duplicates, QR activation, or refunds.
- Use actual marketplace settlement and commission data in the reports.
- Confirm the QR delivery flow with a real eSIM provider.
- Move the frontend to Vue.js.
- Add polling or backup process to catch marketplace events missed by webhooks.
- Add logging to catch controller errors
