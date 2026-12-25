import QRCode from "qrcode";

export async function downloadFormQr(form, publicUrl) {
  const qrSrc = await QRCode.toDataURL(publicUrl, { width: 240, margin: 1 });
  const link = document.createElement("a");
  const safeName = (form.title || "form").replace(/[^\w-]+/g, "-");
  link.href = qrSrc;
  link.download = `${safeName}-qr.png`;
  link.click();
}
