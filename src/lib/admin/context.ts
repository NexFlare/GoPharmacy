import { redirect } from "next/navigation";
import { getActivePharmacy, requireUser } from "@/lib/auth/current";

/** For admin pages: signed-in user and active pharmacy, or send them where they can fix it. */
export async function loadAdminContext() {
  const user = await requireUser();
  const pharmacy = await getActivePharmacy(user);
  if (!pharmacy) redirect(user.role === "admin" ? "/admin/pharmacies/new" : "/admin/no-pharmacy");
  return { user, pharmacy };
}
