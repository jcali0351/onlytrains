# Opening the train shop

The shop (shop.html, product.html, cart.html, order.html, shop-admin.html on onlytrains.tenshisystems.com) is live but
**closed**: people can browse 1,779 trains and fill a cart, and checkout switches on by itself once the secrets below are
set on the shop's server. Nothing is stocked: Printful prints and ships each order, Stripe takes the payment, and the profit
is the difference. It is the Only Bridges shop ported to trains, with its own server and its own Printful store.

- Server: the Cloudflare Worker **onlytrains-shop** (`tools/shop-worker`), https://onlytrains-shop.jcali0351.workers.dev,
  with its own D1 database `onlytrains-shop`.
- Products: T-shirts, hoodies, mugs (white and black), fridge magnets, stickers, ornaments, posters, framed posters, canvas
  prints, jigsaw puzzles and the Trains of the World 2027 calendar, at the same prices as the bridge shop.

## 1. Printful: a store called "Only Trains"

1. In Printful: Stores → **Add store** → **Manual order platform / API**. Name it exactly **Only Trains**.
2. A token for the server:
   - If the bridge shop's token is an **account-level** token (it sees every store), you can use the same token here: the
     server picks the store named "Only Trains" by itself.
   - Otherwise go to developers.printful.com → **Your tokens** → **Create token**, give it access to the Only Trains store,
     scopes *orders*, *webhooks*, *shipping rates* (or all), and copy it (it's shown once).

## 2. Stripe (the same account as the bridge shop)

1. Developers → **API keys**: the same **Secret key** the bridge shop uses (`sk_live_…`) works.
2. Developers → **Webhooks** → **Add endpoint** (a new one; the bridge shop's stays as it is):
   - URL: `https://onlytrains-shop.jcali0351.workers.dev/store/stripe`
   - Events: `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired`
   - Copy this endpoint's own **Signing secret** (`whsec_…`).

   Stripe sends every checkout event to both endpoints. Each shop only acts on its own orders and simply answers "received"
   to the other's, so nothing is fulfilled twice.

## 3. Put the secrets on the server

In PowerShell, from `tools\shop-worker` in this repo, run each line and type or paste the value at the prompt (never put
them in a file, and don't pipe them in: piping adds an invisible character):

```
npx.cmd wrangler secret put STRIPE_KEY
npx.cmd wrangler secret put STRIPE_WEBHOOK_SECRET
npx.cmd wrangler secret put PRINTFUL_KEY
npx.cmd wrangler secret put PRINTFUL_HOOK
npx.cmd wrangler secret put MODKEY
```

- PRINTFUL_HOOK: any long random string you make up (at least 16 letters and digits); it keeps Printful's notifications private.
- MODKEY: the password for shop-admin.html (make one up; it only opens the shop's order list).
- Optional, for order and shipping emails to customers: `npx.cmd wrangler secret put RESEND_KEY` (the Resend key the bridge
  site uses works). The sender is `Only Trains <shop@onlytrains.tenshisystems.com>`; that domain must be verified in Resend,
  or set `MAIL_FROM` under `[vars]` in `wrangler.toml` to an address on a domain Resend has verified, and run `npx.cmd wrangler deploy`.
  Without RESEND_KEY the shop still works; customers see their order on its page and Stripe sends the receipt.

Check it: https://onlytrains-shop.jcali0351.workers.dev/store/config should say `"open":true`. With an account-level token
the server uses the Printful store named "Only Trains"; to name it outright instead, put the store's id (the number in its
Printful dashboard address) in `npx.cmd wrangler secret put PRINTFUL_STORE`.

## 4. Switch on shipping notifications

Open https://onlytrains.tenshisystems.com/shop-admin.html, enter the MODKEY and press **Register the Printful webhook**.
From then on the shop marks orders shipped and emails customers their tracking number.

## 5. Your first orders

Orders arrive at Printful as **drafts**: nothing is printed or charged until you confirm them, in Printful's Orders page or
with **Confirm for printing** in shop-admin.html. Check the first print files there (each is an SVG drawn by the server).
When you're happy, switch to automatic production by adding this to `tools/shop-worker/wrangler.toml` under `[vars]` and
running `npx.cmd wrangler deploy`:

```
STORE_CONFIRM = "auto"
```

## Good to know

- **Prices** are in `tools/build_store.py` (PRODUCTS, SHIRT_PRICE, HOODIE_PRICE). It refuses any price less than $5 above
  Printful's cost. After a change: `python tools/build_store.py`, `npx.cmd wrangler deploy` in tools/shop-worker, commit, push,
  and run `tools/cms_shop.js` in a tab signed in to the CMS (instructions at the top of that file).
- **Sales tax (Stripe Tax)** is calculated on every order from the shipping address, with a tax code per item (shirts and
  hoodies as clothing, everything else as general goods, and shipping). It uses the Stripe Tax settings and registrations
  you already have for the bridge shop. Until Tax is set up, orders go through without tax; `STRIPE_TAX = "0"` under
  `[vars]` turns it off.
- **The designs** are drawn from each train's record by `tools/store/art.src.js`: elevation and end views of steam and tank
  engines (laid out from the wheel arrangement), diesel hood and cab units, electric locomotives, high-speed trains,
  multiple units and trams, in blueprint, line drawing and badge styles. Customers can't upload pictures or words. After
  changing the art: `python tools/build_store.py`, bump `ART_V` in `tools/shop-worker/store.js`, deploy the Worker and run
  the installer.
- **The trains**: 1,206 famous world trains and 573 U.S. locomotive records, each linked to its page on the site (the list
  is in data/site/store/catalog.json; `python tools/build_store.py` rebuilds it from data/world/famous.json and data/wd/stock.json).
- **Refunds and reprints**: refund in Stripe; ask Printful for a reprint of damaged or misprinted items.
