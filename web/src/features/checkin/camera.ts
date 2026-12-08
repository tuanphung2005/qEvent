type CameraSupport = { supported: true } | { supported: false; message: string };

/**
 * `getUserMedia` is gated to secure contexts. The demo runs on plain HTTP by
 * IP, where `navigator.mediaDevices` is undefined and no permission prompt can
 * even appear, so explain that instead of blaming the user's camera.
 */
export function cameraSupport(): CameraSupport {
  const secure = typeof window !== "undefined" && window.isSecureContext;
  if (secure && typeof navigator.mediaDevices?.getUserMedia === "function") {
    return { supported: true };
  }

  return {
    supported: false,
    message:
      "Trình duyệt chỉ mở camera trên trang HTTPS (hoặc localhost). Bản demo đang chạy HTTP theo địa chỉ IP nên camera bị chặn trước khi kịp hỏi quyền — hãy dán nội dung mã QR vào ô bên dưới hoặc truy cập bằng tên miền có HTTPS.",
  };
}

export function cameraErrorMessage(error: unknown): string {
  const name =
    typeof error === "object" && error !== null && "name" in error ? String(error.name) : "";

  switch (name) {
    case "NotAllowedError":
      return "Bạn đã từ chối quyền camera. Cấp lại quyền trong cài đặt trang của trình duyệt rồi thử lại, hoặc dán nội dung mã QR vào ô bên dưới.";
    case "NotFoundError":
      return "Không tìm thấy camera trên thiết bị này. Dán nội dung mã QR vào ô bên dưới để soát vé.";
    case "NotReadableError":
      return "Camera đang được ứng dụng khác sử dụng. Đóng ứng dụng đó rồi thử lại, hoặc dán nội dung mã QR vào ô bên dưới.";
    default:
      return "Không mở được camera. Cấp quyền camera cho trình duyệt hoặc dán nội dung mã QR vào ô bên dưới.";
  }
}
