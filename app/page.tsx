import Game from "@/components/Game";
import MuteButton from "@/components/MuteButton";
import Toasts from "@/components/Toasts";

export default function Home() {
  return (
    <main className="min-h-screen">
      <Game />
      <MuteButton />
      <Toasts />
    </main>
  );
}
