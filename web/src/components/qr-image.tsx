import QRCode from "qrcode";
import { useEffect, useState } from "react";

type QrImageProps = {
  value: string;
  size?: number;
  className?: string;
};

/** The rotating token is the secret; render it locally, never send it to an image API. */
export function QrImage({ value, size = 240, className }: QrImageProps) {
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setSrc(null);
    void QRCode.toDataURL(value, {
      width: size,
      margin: 1,
      errorCorrectionLevel: "M",
      color: { dark: "#0f172a", light: "#ffffff" },
    }).then((url) => {
      if (active) setSrc(url);
    });
    return () => {
      active = false;
    };
  }, [value, size]);

  if (!src) {
    return (
      <div
        className={`animate-pulse rounded-lg bg-secondary ${className ?? ""}`}
        style={{ width: size, height: size }}
        aria-label="Đang tạo mã QR"
      />
    );
  }

  return (
    <img
      src={src}
      width={size}
      height={size}
      alt="Mã QR vào cổng"
      className={`rounded-lg bg-white ${className ?? ""}`}
    />
  );
}
