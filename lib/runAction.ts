import { toast } from "sonner";
import { errorMessage } from "@/lib/errorMessage";

// Waits for a mutation and shows the result. Returns whether it worked, so a
// view knows if it can close its dialog.
export async function runAction<T>(
  action: Promise<T>,
  success: string | ((result: T) => string),
) {
  try {
    const result = await action;
    toast.success(typeof success === "string" ? success : success(result));
    return true;
  } catch (e) {
    toast.error(errorMessage(e, "Something went wrong. Please try again."));
    return false;
  }
}
