import { apiRequest } from "./api.js";

export async function fetchLoadoutCatalog(type) {
  const { [type === "character" ? "characters" : "weapons"]: items } = await apiRequest(
    type === "character" ? "/characters" : "/weapons",
    { authenticated: false },
  );
  return items;
}

export function fetchInventory() {
  return apiRequest("/inventory");
}

export function purchaseLoadoutItem(type, itemId) {
  return apiRequest("/inventory/purchase", {
    method: "POST",
    body: { type, itemId },
  });
}

export function equipLoadoutItem(type, itemId) {
  return apiRequest("/inventory/equip", {
    method: "PATCH",
    body: type === "character" ? { characterId: itemId } : { weaponId: itemId },
  });
}
