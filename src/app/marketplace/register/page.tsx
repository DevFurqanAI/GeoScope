import { RegisterBusiness } from "@/components/marketplace/RegisterBusiness";
import { mapConfig } from "@/config/env";

export default function RegisterPage() {
  const map = mapConfig();
  return <RegisterBusiness tileUrl={map.tileUrl} attribution={map.attribution} />;
}
