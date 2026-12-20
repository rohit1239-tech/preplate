import { persist } from "zustand/middleware";
import { create } from "zustand";
import { tomorrowIsoDate } from "@/lib/date";

interface OrderContextState {
  deliveryLocationId: string | null;
  deliveryDate: string;
  slotId: string | null;
  restaurantId?: string;
  setDeliveryLocation: (id: string | null, restaurantId?: string) => void;
  setDeliveryDate: (date: string) => void;
  setSlot: (id: string | null) => void;
  reset: () => void;
}

export const useOrderContextStore = create<OrderContextState>()(persist((set) => ({
  deliveryLocationId: null,
  deliveryDate: tomorrowIsoDate(),
  slotId: null,
  setDeliveryLocation: (deliveryLocationId, restaurantId) => set({ deliveryLocationId, restaurantId, slotId: null }),
  setDeliveryDate: (deliveryDate) => set({ deliveryDate }),
  setSlot: (slotId) => set({ slotId }),
  reset: () => set({ restaurantId: undefined, deliveryLocationId: null, deliveryDate: tomorrowIsoDate(), slotId: null }),
}), { name: "preplate-pickup", skipHydration: true }));
