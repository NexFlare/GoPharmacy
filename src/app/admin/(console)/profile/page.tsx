import type { Metadata } from "next";
import { ProfileForm } from "@/components/admin/ProfileForm";
import { PageHeader } from "@/components/admin/ui";
import { updateProfile } from "@/lib/admin/actions";
import { loadAdminContext } from "@/lib/admin/context";

export const metadata: Metadata = { title: "Pharmacy & license" };

export default async function ProfilePage() {
  const { pharmacy: p } = await loadAdminContext();
  return (
    <>
      <PageHeader
        title="Pharmacy & license"
        description={
          <>
            Public page address: <b className="text-text">/p/{p.slug}</b>
          </>
        }
      />
      <ProfileForm
        action={updateProfile}
        initial={{
          name: p.name,
          hospitalName: p.hospitalName,
          district: p.district,
          phone: p.phone ?? "",
          hours: p.hours ?? "",
          licenseNumber: p.licenseNumber,
          licenseHolder: p.licenseHolder,
          premisesAddress: p.premisesAddress,
          licenseValidUpto: p.licenseValidUpto ?? "",
          nameHi: p.nameHi ?? "",
          hospitalNameHi: p.hospitalNameHi ?? "",
          districtHi: p.districtHi ?? "",
          hoursHi: p.hoursHi ?? "",
          premisesAddressHi: p.premisesAddressHi ?? "",
        }}
      />
    </>
  );
}
