export default function Switch({ label, checked, onChange }) {
  return (
    <button
      type="button"
      className="switch"
      role="switch"
      aria-checked={checked}
      onClick={onChange}
    >
      {label}
      <span className="switch-track" aria-hidden="true" />
    </button>
  );
}
