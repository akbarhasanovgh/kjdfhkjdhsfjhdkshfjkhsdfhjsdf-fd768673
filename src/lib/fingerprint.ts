export async function generateFingerprint(): Promise<string> {
  const components: string[] = [];
  
  components.push(navigator.userAgent);
  components.push(navigator.language);
  components.push(screen.width + "x" + screen.height);
  components.push(screen.colorDepth.toString());
  components.push(new Date().getTimezoneOffset().toString());
  components.push(navigator.hardwareConcurrency?.toString() || "0");
  components.push(navigator.platform || "unknown");
  
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.textBaseline = "top";
    ctx.font = "14px 'Arial'";
    ctx.fillStyle = "#f60";
    ctx.fillRect(125, 1, 62, 20);
    ctx.fillStyle = "#069";
    ctx.fillText("fingerprint", 2, 15);
    components.push(canvas.toDataURL());
  }
  
  const fingerprint = components.join("|");
  const encoder = new TextEncoder();
  const data = encoder.encode(fingerprint);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map(b => b.toString(16).padStart(2, "0")).join("");
  
  return hashHex;
}

export function storeFingerprint(hash: string): void {
  try {
    localStorage.setItem("device_fp", hash);
  } catch {
  }
}

export function getStoredFingerprint(): string | null {
  try {
    return localStorage.getItem("device_fp");
  } catch {
    return null;
  }
}
