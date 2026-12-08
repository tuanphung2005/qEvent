import { afterEach, describe, expect, it, vi } from "vitest";
import { cameraErrorMessage, cameraSupport } from "../camera";

function setSecureContext(value: boolean) {
  Object.defineProperty(window, "isSecureContext", { value, configurable: true });
}

afterEach(() => {
  vi.unstubAllGlobals();
  Reflect.deleteProperty(window, "isSecureContext");
});

describe("cameraSupport", () => {
  it("explains HTTPS instead of blaming the camera on plain HTTP", () => {
    setSecureContext(false);

    const support = cameraSupport();

    expect(support.supported).toBe(false);
    if (!support.supported) {
      expect(support.message).toContain("HTTPS");
      expect(support.message).toContain("dán nội dung mã QR");
    }
  });

  it("requires both a secure context and getUserMedia", () => {
    setSecureContext(true);
    vi.stubGlobal("navigator", {});
    expect(cameraSupport().supported).toBe(false);

    vi.stubGlobal("navigator", { mediaDevices: { getUserMedia: vi.fn() } });
    expect(cameraSupport().supported).toBe(true);
  });
});

describe("cameraErrorMessage", () => {
  it("maps permission and device failures", () => {
    expect(cameraErrorMessage(new DOMException("Denied", "NotAllowedError"))).toContain(
      "từ chối quyền camera",
    );
    expect(cameraErrorMessage(new DOMException("Missing", "NotFoundError"))).toContain(
      "Không tìm thấy camera",
    );
    expect(cameraErrorMessage(new DOMException("Busy", "NotReadableError"))).toContain(
      "ứng dụng khác",
    );
  });

  it("keeps a generic fallback for unknown errors", () => {
    expect(cameraErrorMessage(new Error("boom"))).toContain("Không mở được camera");
  });
});
