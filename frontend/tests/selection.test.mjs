import { test } from "node:test";
import assert from "node:assert/strict";
import { pickupMatchesCart, wouldReplaceCart } from "../src/features/cart/selection.ts";

const selection = { restaurantId: "a", deliveryLocationId: "gate", slotId: "dinner", deliveryDate: "2026-12-22" };

test("pickup belongs to the restaurant in the cart", () => {
  assert.equal(pickupMatchesCart("a", selection, "2026-12-22"), true);
  assert.equal(pickupMatchesCart("b", selection, "2026-12-22"), false);
});

test("incomplete or stale pickup needs reselection", () => {
  for (const field of ["slotId", "deliveryLocationId", "restaurantId"]) {
    assert.equal(pickupMatchesCart("a", { ...selection, [field]: null }, "2026-12-21"), false);
  }
  assert.equal(pickupMatchesCart("a", selection, "2026-12-23"), false);
});

test("only a nonempty cart from another restaurant needs confirmation", () => {
  assert.equal(wouldReplaceCart("a", 1, "b"), true);
  assert.equal(wouldReplaceCart("a", 1, "a"), false);
  assert.equal(wouldReplaceCart("a", 0, "b"), false);
});
