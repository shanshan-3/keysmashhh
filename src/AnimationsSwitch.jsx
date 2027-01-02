import Switch from "./Switch.jsx";
import { useAnimations, useTypingEffects } from "./motion.js";

export default function AnimationsSwitch() {
  const { supported, on, toggle } = useAnimations();
  const effects = useTypingEffects();
  if (!supported) return null;
  return (
    <>
      <Switch label="Animations" checked={on} onChange={toggle} />
      {on && (
        <Switch
          label="Typing effects"
          checked={effects.on}
          onChange={effects.toggle}
        />
      )}
    </>
  );
}
