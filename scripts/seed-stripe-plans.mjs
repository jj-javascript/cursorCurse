#!/usr/bin/env node

/**
 * Creates Stripe products/prices for Ideata AI plans and seeds Convex.
 *
 * Usage:
 *   STRIPE_SECRET_KEY=sk_test_... \
 *   CONVEX_URL=https://your-deployment.convex.cloud \
 *   node scripts/seed-stripe-plans.mjs
 *
 * Optional: set CONVEX_DEPLOYMENT or run from a project with `npx convex run`.
 */

import Stripe from "stripe";
import { execSync } from "node:child_process";

const stripeSecret = process.env.STRIPE_SECRET_KEY?.trim();
if (!stripeSecret) {
  console.error("Missing STRIPE_SECRET_KEY");
  process.exit(1);
}

const stripe = new Stripe(stripeSecret);

const PLAN_DEFINITIONS = [
  {
    key: "pro",
    name: "Ideata Pro",
    type: "personal",
    amount: 1200,
    features: [
      "Unlimited AI style transfer",
      "Color scheme transformation",
      "Speech-to-visual generation",
      "Personal board AI features",
    ],
  },
  {
    key: "team",
    name: "Ideata Team",
    type: "org",
    amount: 4900,
    seatLimit: 5,
    features: [
      "AI features for all org members",
      "Up to 5 seats",
      "Organization & team boards",
      "14-day free trial",
    ],
  },
  {
    key: "business",
    name: "Ideata Business",
    type: "org",
    amount: 14900,
    seatLimit: 25,
    features: [
      "AI features for all org members",
      "Up to 25 seats",
      "Priority support",
      "14-day free trial",
    ],
  },
];

async function findOrCreateProduct(name) {
  const products = await stripe.products.list({ limit: 100, active: true });
  const existing = products.data.find((product) => product.name === name);
  if (existing) return existing;
  return stripe.products.create({
    name,
    description: `${name} subscription for Ideata AI features`,
  });
}

async function findOrCreatePrice(productId, amount) {
  const prices = await stripe.prices.list({
    product: productId,
    active: true,
    limit: 100,
  });
  const existing = prices.data.find(
    (price) =>
      price.unit_amount === amount &&
      price.recurring?.interval === "month" &&
      price.currency === "usd"
  );
  if (existing) return existing;
  return stripe.prices.create({
    product: productId,
    unit_amount: amount,
    currency: "usd",
    recurring: { interval: "month" },
  });
}

async function main() {
  const seededPlans = [];

  for (const plan of PLAN_DEFINITIONS) {
    const product = await findOrCreateProduct(plan.name);
    const price = await findOrCreatePrice(product.id, plan.amount);
    seededPlans.push({
      stripeProductId: product.id,
      stripePriceId: price.id,
      name: plan.key === "pro" ? "Pro" : plan.key === "team" ? "Team" : "Business",
      type: plan.type,
      seatLimit: plan.seatLimit,
      monthlyPrice: plan.amount,
      features: plan.features,
    });
    console.log(`✓ ${plan.name}: ${price.id}`);
  }

  const command = `npx convex run seedPlans:seedPlans '${JSON.stringify({ plans: seededPlans })}'`;
  console.log("\nSeeding Convex plans table...");
  execSync(command, { stdio: "inherit" });

  console.log("\nAdd these to your Convex environment variables:");
  for (const plan of seededPlans) {
    const envKey =
      plan.name === "Pro"
        ? "STRIPE_PRO_PRICE_ID"
        : plan.name === "Team"
          ? "STRIPE_TEAM_PRICE_ID"
          : "STRIPE_BUSINESS_PRICE_ID";
    console.log(`${envKey}=${plan.stripePriceId}`);
  }

  console.log("\nRegister Stripe webhook:");
  console.log("https://<your-convex-deployment>.convex.site/stripe-webhook");
  console.log(
    "Events: checkout.session.completed, customer.subscription.updated, customer.subscription.deleted, invoice.payment_failed"
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
