import { Suspense } from "react";
import { Splash } from "@/components/splash";
import { WelcomeScreen } from "@/components/screens/welcome-screen";

export default function Page() {
  return (
    <Suspense fallback={<Splash />}>
      <WelcomeScreen />
    </Suspense>
  );
}
