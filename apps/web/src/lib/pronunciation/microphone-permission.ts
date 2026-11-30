import type { MicrophonePermission } from "@/types/pronunciation";

/**
 * Reads the permission without prompting. Browsers that cannot query the
 * microphone permission (older Firefox, some WebViews) report "prompt", so the
 * reader shows its explanation first and the browser asks after that.
 */
export async function queryMicrophonePermission(): Promise<MicrophonePermission> {
  if (typeof navigator === "undefined" || !navigator.permissions?.query) return "prompt";

  try {
    const status = await navigator.permissions.query({ name: "microphone" as PermissionName });
    return status.state;
  } catch {
    return "prompt";
  }
}

/** Shows the browser's prompt, then releases the microphone right away. */
export async function requestMicrophonePermission(): Promise<MicrophonePermission> {
  if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) return "denied";

  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach((track) => track.stop());

    return "granted";
  } catch {
    return "denied";
  }
}
