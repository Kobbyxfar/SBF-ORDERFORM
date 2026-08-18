import { Settings as SettingsIcon, Lock } from "lucide-react";

export default function Placeholder({ label, restricted }) {
  return (
    <div className="flex-1 flex items-center justify-center bg-gray-50 p-6">
      <div className="text-center">
        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-3 ${restricted ? "bg-red-100 text-red-600" : "bg-violet-100 text-violet-600"}`}>
          {restricted ? <Lock size={20} /> : <SettingsIcon size={22} />}
        </div>
        <div className="text-[15px] font-semibold text-gray-800">{label}</div>
        <div className="text-[13px] text-gray-500 mt-1">{restricted ? "This section is restricted to the UK Team, Manager, and Admin roles." : "This section isn't built out yet in the prototype."}</div>
      </div>
    </div>
  );
}
