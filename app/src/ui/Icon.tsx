import { ICONS, type IconName } from "./icons";

/** A Lucide icon at the design system's 1.5 stroke. Paths are static, from our own icon set. */
export function Icon({ name, size = 22 }: { name: IconName; size?: number }) {
  return (
    <span className="es-i">
      <svg
        className="es-icon"
        xmlns="http://www.w3.org/2000/svg"
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        dangerouslySetInnerHTML={{ __html: ICONS[name] }}
      />
    </span>
  );
}

export type { IconName };
