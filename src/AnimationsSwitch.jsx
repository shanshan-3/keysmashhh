import Switch from "./Switch.jsx";
import { useAnimations } from "./motion.js";

export default function AnimationsSwitch() {
  const { supported, on, toggle } = useAnimations();
  if (!supported) return null;
  return <Switch label="Animations" checked={on} onChange={toggle} />;
}
