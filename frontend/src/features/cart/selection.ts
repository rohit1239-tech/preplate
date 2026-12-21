export function pickupMatchesCart(
  cartRestaurantId: string | undefined,
  selection: { restaurantId?: string; deliveryLocationId: string | null; slotId: string | null; deliveryDate: string },
  earliestDate: string,
) {
  return Boolean(
    cartRestaurantId && cartRestaurantId === selection.restaurantId &&
    selection.deliveryLocationId && selection.slotId && selection.deliveryDate >= earliestDate,
  );
}

export function wouldReplaceCart(currentId: string | undefined, itemCount: number, nextId: string) {
  return Boolean(itemCount && currentId && currentId !== nextId);
}
