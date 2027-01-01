import { Clock, ScanLine } from "lucide-react";
import { MedicalDirectionIcon } from "@/components/services/MedicalDirectionIcon";
import type { ServiceItem } from "@/lib/types";

export function ServiceIcon({
  name,
  className = "h-5 w-5",
}: {
  name: ServiceItem["icon"];
  className?: string;
}) {
  switch (name) {
    case "none":
      return null;
    case "activity":
      return <MedicalDirectionIcon slug="vascular-surgery" className={className} />;
    case "heart-pulse":
      return <MedicalDirectionIcon slug="cardiology" className={className} />;
    case "waves":
      return <MedicalDirectionIcon slug="ultrasound-diagnostics" className={className} />;
    case "scan":
      return <ScanLine className={className} strokeWidth={1.65} aria-hidden="true" />;
    case "clock":
      return <Clock className={className} strokeWidth={1.65} aria-hidden="true" />;
    case "stethoscope":
      return <MedicalDirectionIcon slug="consultations" className={className} />;
    case "shield-check":
      return <MedicalDirectionIcon slug="urology" className={className} />;
    case "bone":
      return <MedicalDirectionIcon slug="traumatology" className={className} />;
    case "wind":
      return <MedicalDirectionIcon slug="skin-lesions" className={className} />;
    case "clipboard-check":
      return <MedicalDirectionIcon slug="gynecology" className={className} />;
    default:
      return <MedicalDirectionIcon slug="ultrasound-diagnostics" className={className} />;
  }
}
