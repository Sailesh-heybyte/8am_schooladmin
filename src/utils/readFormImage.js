const MAX_EDGE = 1400;
const MAX_DATA_URL_LENGTH = 900000;

function readAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Could not read this image."));
    reader.readAsDataURL(file);
  });
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Could not open this image."));
    image.src = src;
  });
}

export async function readFormImage(file) {
  if (!file || !String(file.type || "").startsWith("image/")) {
    throw new Error("Choose an image file.");
  }

  const source = await readAsDataUrl(file);
  const image = await loadImage(source);
  const scale = Math.min(1, MAX_EDGE / Math.max(image.width, image.height));
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  context.drawImage(image, 0, 0, width, height);

  const keepPng = file.type === "image/png" || file.type === "image/webp";
  const mime = keepPng ? "image/png" : "image/jpeg";
  let quality = 0.86;
  let result = canvas.toDataURL(mime, quality);

  while (!keepPng && result.length > MAX_DATA_URL_LENGTH && quality > 0.5) {
    quality -= 0.1;
    result = canvas.toDataURL(mime, quality);
  }

  if (result.length > MAX_DATA_URL_LENGTH) {
    result = canvas.toDataURL("image/jpeg", 0.72);
  }

  if (result.length > MAX_DATA_URL_LENGTH) {
    throw new Error("This image is too large. Choose a smaller image.");
  }

  return result;
}
