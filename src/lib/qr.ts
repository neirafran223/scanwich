import QRCode from "qrcode";

// Genera el QR como imagen (data URL) lista para usar en un <img>.
export function generarQr(url: string): Promise<string> {
  return QRCode.toDataURL(url, {
    errorCorrectionLevel: "M",
    margin: 1,
    width: 360,
  });
}
