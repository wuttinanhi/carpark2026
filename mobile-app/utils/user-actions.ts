import type { UserShareable } from "@carpark/shared";
import { Linking } from "react-native";

/**
 * Formats a user's full display name with a username fallback when names are blank.
 * @param user Shareable user profile fields.
 */
export function getUserDisplayName(
  user: Pick<UserShareable, "firstname" | "lastname" | "username">,
): string {
  const fullName = `${user.firstname} ${user.lastname}`.trim();
  return fullName.length > 0 ? fullName : user.username;
}

/**
 * Builds up to two uppercase initials from a user's first/last name or username.
 * @param user Shareable user profile fields.
 */
export function getUserInitials(
  user: Pick<UserShareable, "firstname" | "lastname" | "username">,
): string {
  const first = user.firstname.trim().charAt(0);
  const last = user.lastname.trim().charAt(0);
  const combined = `${first}${last}`.toUpperCase();
  if (combined.length > 0) {
    return combined;
  }
  return user.username.trim().slice(0, 2).toUpperCase() || "?";
}

/**
 * Opens the device phone dialer for the given phone number.
 * @param phoneNumber Target phone number string.
 * @param onError Callback invoked with a display message if dialing cannot start.
 */
export async function openPhoneDialer(
  phoneNumber: string,
  onError: (message: string) => void,
): Promise<void> {
  const sanitized = phoneNumber.trim();
  if (!sanitized) {
    onError("No phone number is available for this user.");
    return;
  }

  const telUrl = `tel:${sanitized}`;
  try {
    const supported = await Linking.canOpenURL(telUrl);
    if (!supported) {
      onError("Phone calling is not supported on this device.");
      return;
    }
    await Linking.openURL(telUrl);
  } catch {
    onError("Unable to open the phone dialer.");
  }
}
