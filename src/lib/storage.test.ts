import { describe, expect, it } from "vitest";
import { detectImageType, keyFromUrl, publicUrl, storageConfig } from "./storage";

describe("storage", () => {
  const cfg = storageConfig({ BUCKET_NAME: "gopharmacy-media-1", BUCKET_REGION: "ap-south-1" })!;

  it("reads the Amplify S3 integration's variables, and is off without them", () => {
    expect(cfg).toEqual({ bucket: "gopharmacy-media-1", region: "ap-south-1", endpoint: undefined });
    expect(storageConfig({})).toBeNull();
    expect(storageConfig({ BUCKET_NAME: "b" })).toBeNull();
  });

  it("builds public URLs and only recognises its own photo keys", () => {
    const key = "pharmacists/8ffc49e6-f040-4b1b-81da-78f003d6cd26/0b8f7c1e-2f0a-4c7e-9a52-3c1d2e4f5a6b.jpg";
    const url = publicUrl(cfg, key);
    expect(url).toBe(`https://gopharmacy-media-1.s3.ap-south-1.amazonaws.com/${key}`);
    expect(keyFromUrl(cfg, url)).toBe(key);
    expect(keyFromUrl(cfg, "https://example.com/photo.jpg")).toBeNull();
    expect(keyFromUrl(cfg, publicUrl(cfg, "private/secret.txt"))).toBeNull();
    expect(keyFromUrl(cfg, publicUrl(cfg, "pharmacists/../x.jpg"))).toBeNull();
  });

  it("recognises JPEG, PNG and WebP by their bytes, nothing else", () => {
    expect(detectImageType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))?.ext).toBe("jpg");
    expect(detectImageType(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))?.ext).toBe("png");
    expect(detectImageType(new TextEncoder().encode("RIFF\0\0\0\0WEBPVP8 "))?.ext).toBe("webp");
    expect(detectImageType(new TextEncoder().encode("<svg onload=alert(1)>"))).toBeNull();
    expect(detectImageType(new TextEncoder().encode("%PDF-1.7"))).toBeNull();
  });
});
