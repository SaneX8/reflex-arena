export default function Instructions() {
  return (
    <div className="max-w-xl bg-white/5 border border-white/15 rounded-2xl p-6 shadow space-y-3">
      <h2 className="text-xl font-bold">How to Play</h2>

      <ul className="list-disc pl-5 space-y-1 text-white/80">
        <li>
          Enemy attacks with <b>ARC</b>, <b>BLADE</b> or <b>BOLT</b>.
        </li>
        <li>
          <b>Click</b> the matching stance icon (🔮 / ⚔️ / 🏹) – they pop up in
          random spots. Clicking the wrong one costs a heart.
        </li>
        <li>
          At the same time switch to the matching <b>gear</b>: ARC → STAFF,
          BLADE → SWORD, BOLT → BOW.
        </li>
        <li>The faster you react, the more XP you get (Perfect &gt; Good).</li>
        <li>
          Watch out for <b>feints</b>: a <b>shaking, dashed</b> attack is a
          fake that will change mid-swing. Wait for the real one – clicking the
          fake costs a heart.
        </li>
        <li>Too slow = lose a heart. Game ends at zero hearts.</li>
        <li>
          <b>Campaign:</b> 3 acts, each with 4 waves and a boss. Pick a{" "}
          <b>perk</b> after every wave (keys 1 / 2 / 3). Bosses have HP –
          Perfect hits deal 2 damage, Good hits 1.
        </li>
        <li>Beat the campaign to unlock Endless mode.</li>
      </ul>

      <div className="pt-3 text-sm text-white/80">
        <p className="font-semibold">Controls</p>
        <p>Mouse → click the stance icon</p>
        <p>A / S / D → Gear (staff / sword / bow)</p>
        <p>M → mute music</p>
      </div>
    </div>
  );
}
