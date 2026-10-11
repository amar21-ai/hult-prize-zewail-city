// Shared result type and error mapping for admin server actions.
export type ActionResult =
  | { ok: true; id?: string; message?: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

export type SaveIntent = "save" | "draft" | "publish";

export function friendlyDbError(error: { code?: string; message: string }): string {
  if (error.code === "23505") {
    if (error.message.includes("academy_sessions_unique_number")) {
      return "That session number is already used in this track and season.";
    }
    return "Something with the same name or link already exists.";
  }
  if (error.code === "42501") return "You don't have permission to do that.";
  if (error.code === "23503") return "This is still linked to something else. Remove the link first.";
  if (error.code === "P0001") return error.message; // raised by our triggers, already readable
  console.error("[admin]", error);
  return "Something went wrong while saving. Try again.";
}
