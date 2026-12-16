// Design-system parts as React components. Class names come from bundle.css (es-*) and the
// screen parts from screens.css; nothing here invents a new visual treatment.
import { Children, isValidElement, useRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { colorVar } from "../lib/classes";
import { useLiquidThumb } from "../lib/liquid";
import { Icon, type IconName } from "./Icon";

export function cx(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(" ");
}

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  quiet?: boolean;
  sm?: boolean;
  block?: boolean;
  busy?: boolean;
};

export function Button({ quiet, sm, block, busy, className, children, disabled, ...rest }: BtnProps) {
  return (
    <button
      type="button"
      className={cx("es-btn", quiet && "es-btn--quiet", sm && "es-btn--sm", block && "es-btn--block", className)}
      aria-busy={busy || undefined}
      aria-disabled={disabled || busy || undefined}
      disabled={disabled}
      {...rest}
    >
      {busy && <span className="es-spinner" aria-hidden="true" />}
      {children}
    </button>
  );
}

export function IconButton({
  icon,
  label,
  ghost = true,
  size,
  className,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { icon: IconName; label: string; ghost?: boolean; size?: number }) {
  return (
    <button type="button" className={cx("es-icon-btn", ghost && "es-icon-btn--ghost", className)} aria-label={label} {...rest}>
      <Icon name={icon} size={size} />
    </button>
  );
}

export function Disc({ code, color, size, label }: { code: string; color: string; size?: "sm" | "lg"; label?: string }) {
  return (
    <span className={cx("es-disc", `es-disc--${color}`, size && `es-disc--${size}`)} aria-label={label} aria-hidden={label ? undefined : true}>
      {code}
    </span>
  );
}

export function Chip({
  pressed,
  mono,
  onClick,
  children,
  disabled,
  ...rest
}: { pressed?: boolean; mono?: boolean; onClick?: () => void; children: ReactNode; disabled?: boolean } & Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "onClick"
>) {
  return (
    <button type="button" className={cx("es-chip", mono && "es-chip--mono")} aria-pressed={!!pressed} onClick={onClick} disabled={disabled} {...rest}>
      {children}
    </button>
  );
}

/**
 * A row of chips. A single-choice row (the default) slides one ink thumb under the pressed chip;
 * `multi` rows, where several chips can be on, fill each chip on its own.
 */
export function Chips({ children, wrap, label, className, multi }: { children: ReactNode; wrap?: boolean; label?: string; className?: string; multi?: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const thumb = useRef<HTMLSpanElement>(null);
  const pressed = Children.toArray(children)
    .map((c) => (isValidElement<{ pressed?: boolean }>(c) && c.props.pressed ? "1" : "0"))
    .join("");
  useLiquidThumb(root, thumb, '.es-chip[aria-pressed="true"]', multi ? null : pressed);
  return (
    <div ref={root} className={cx("chips", wrap && "chips--wrap", !multi && "chips--liquid", className)} role="group" aria-label={label}>
      {!multi && <span className="chips__thumb" ref={thumb} aria-hidden="true" />}
      {children}
    </div>
  );
}

export function Section({ title, sub, link, id }: { title: string; sub?: string; link?: ReactNode; id?: string }) {
  return (
    <>
      <div className="es-pad es-section">
        <div>
          <h2 className="es-section__title" id={id}>
            {title}
          </h2>
          {sub && <p className="es-section__sub">{sub}</p>}
        </div>
        {link}
      </div>
      <div className="sp-3" />
    </>
  );
}

export function SectionLink({ to, children, onClick }: { to?: string; children: ReactNode; onClick?: () => void }) {
  if (to)
    return (
      <Link className="es-link" to={to}>
        {children}
      </Link>
    );
  return (
    <button type="button" className="es-link" onClick={onClick}>
      {children}
    </button>
  );
}

export function ListCard({ children, label, pad = true, labelId }: { children: ReactNode; label?: string; pad?: boolean; labelId?: string }) {
  const inner = (
    <div className="es-list">
      {label && (
        <span className="es-list__label" id={labelId}>
          {label}
        </span>
      )}
      <div className="es-list__card">{children}</div>
    </div>
  );
  return pad ? <div className="es-pad">{inner}</div> : inner;
}

export function Row({
  label,
  icon,
  lead,
  value,
  chev = true,
  danger,
  to,
  onClick,
}: {
  label: ReactNode;
  icon?: IconName;
  lead?: ReactNode;
  value?: ReactNode;
  chev?: boolean;
  danger?: boolean;
  to?: string;
  onClick?: () => void;
}) {
  const body = (
    <>
      {lead ??
        (icon && (
          <span className="es-row__icon">
            <Icon name={icon} size={18} />
          </span>
        ))}
      <span className="es-row__label">{label}</span>
      {value != null && <span className="es-row__value">{value}</span>}
      {chev && (
        <span className="es-row__chev">
          <Icon name="chevron-right" size={18} />
        </span>
      )}
    </>
  );
  const cls = cx("es-row", danger && "es-row--danger");
  if (to)
    return (
      <Link className={cls} to={to}>
        {body}
      </Link>
    );
  return (
    <button type="button" className={cls} onClick={onClick}>
      {body}
    </button>
  );
}

export function Kv({ k, v }: { k: ReactNode; v: ReactNode }) {
  return (
    <div className="kv">
      <span>{k}</span>
      <b>{v}</b>
    </div>
  );
}

export function EmptyState({ icon, title, children, action }: { icon: IconName; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="es-card es-empty">
      <div className="es-empty__icon">
        <Icon name={icon} />
      </div>
      <h2>{title}</h2>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

export function Field({
  label,
  help,
  invalid,
  id,
  children,
  filled,
}: {
  label: string;
  help?: ReactNode;
  invalid?: boolean;
  id: string;
  children: ReactNode;
  filled?: boolean;
}) {
  return (
    <div className={cx("es-field", filled && "es-field--filled")} data-invalid={invalid || undefined}>
      <label className="es-field__label" htmlFor={id}>
        {label}
      </label>
      <span className="es-field__control">{children}</span>
      {help && (
        <span className="es-field__help" id={`${id}-help`}>
          {invalid && <Icon name="circle-x" size={14} />} {help}
        </span>
      )}
    </div>
  );
}

/** The flat placeholder shape the Shelf spec asks for while loading: no spinner, no shimmer. */
export function Placeholder({ h, w = "100%", r = "var(--radius-lg)" }: { h: number; w?: number | string; r?: string }) {
  return <div className="placeholder" style={{ height: h, width: w, borderRadius: r }} aria-hidden="true" />;
}

export function ScoreBlock({ percent, cls = "es-test__score", label = "best", none = "not taken" }: { percent: number | null; cls?: string; label?: string; none?: string }) {
  return (
    <div className={cls}>
      <b>{percent == null ? "—" : `${Math.round(Number(percent))}%`}</b>
      <span>{percent == null ? none : label}</span>
    </div>
  );
}

export function Meter({ got, of }: { got: number; of: number }) {
  const w = of > 0 ? Math.round((got / of) * 100) : 0;
  return (
    <div className="meter" role="img" aria-label={`${got} of ${of}`}>
      <i style={{ width: `${w}%` }} />
    </div>
  );
}

/** One topic's score. In a weakest-first list, `lead` marks the topic to drill: its bar is the only full-ink one. */
export function TopicRow({ name, got, of, lead }: { name: string; got: number; of: number; lead?: boolean }) {
  return (
    <div className="topic" data-lead={lead || undefined}>
      <span className="topic__name">{name}</span>
      <span className="topic__val">
        {got} / {of}
      </span>
      <Meter got={got} of={of} />
    </div>
  );
}

export function Band({ color }: { color: string }) {
  return <div className="es-paper__band" style={{ background: colorVar(color) }} />;
}
