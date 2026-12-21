const photos = ["paneer", "rice", "thali", "salad", "samosa"];
export const locationImages = ["/photos/campus.jpg", "/photos/office.jpg", "/photos/gate.jpg"];

export function pickImage(images: string[], seed: string) {
  const hash = Array.from(seed).reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return images[hash % images.length];
}

export function restaurantPhoto(name: string) {
  if (name === "Charminar Biryani Point") return "/photos/rice.jpg";
  if (name === "Bowl House") return "/photos/paneer.jpg";
  if (name === "South Street Kitchen") return "/photos/thali.jpg";
  return pickImage(["/photos/dining.jpg", "/photos/kitchen.jpg", "/photos/table.jpg"], name);
}

export function menuPhoto(name: string) {
  if (name.includes("Biryani")) return "/photos/rice.jpg";
  const match = photos.find((key) => name.toLowerCase().includes(key));
  return match ? "/photos/" + match + ".jpg" : undefined;
}
