import { DeviceFrame } from "../components/DeviceFrame";
import { Flow } from "../components/Flow";
import { jobs, profile } from "../lib/jobs";

export default function Page() {
  return (
    <DeviceFrame>
      <Flow jobs={jobs} profile={profile} />
    </DeviceFrame>
  );
}
