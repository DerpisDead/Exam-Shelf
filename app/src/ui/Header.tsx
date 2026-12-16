import { Fragment, useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import type { ClassRow } from "../data/queries";
import { animate, EASE_OUT, takeShelfIntro } from "../lib/motion";
import { useNavigate } from "../lib/nav";
import spines from "../assets/shelf-spines.svg";
import type { IconName } from "./Icon";
import { IconButton } from "./kit";
import { HeaderArt } from "./ShelfArt";

type Action = { icon: IconName; label: string; onClick?: () => void };

/** Titled header (design system Header): back, title, one action, optional hero and sub line. */
export function Header({
  title,
  left = "back",
  right,
  hero,
  sub,
  extra,
  heroLeft,
  onBack,
}: {
  onBack?: () => void;
  title: string;
  left?: "back" | Action | null;
  right?: Action;
  hero?: ReactNode;
  sub?: ReactNode;
  extra?: ReactNode;
  heroLeft?: boolean;
}) {
  const navigate = useNavigate();
  const back = onBack ?? (() => (window.history.length > 1 ? navigate(-1) : navigate("/")));
  const ref = useRef<HTMLElement>(null);
  const leftAction = left === "back" ? { icon: "arrow-left" as IconName, label: "Back", onClick: back } : left || undefined;
  return (
    <div className="hdr-wrap">
      <GlassBar watch={ref} title={title} left={leftAction} right={right} />
      <header className="es-header" ref={ref}>
        <img className="es-header__bg" src={spines} alt="" />
        <div className="es-header__bar">
          {left === "back" ? (
            <IconButton icon="arrow-left" label="Back" onClick={back} />
          ) : left ? (
            <IconButton icon={left.icon} label={left.label} onClick={left.onClick} />
          ) : (
            <span />
          )}
          <h1 className="es-header__title">{title}</h1>
          {right ? <IconButton icon={right.icon} label={right.label} onClick={right.onClick} /> : <span />}
        </div>
        {hero && <p className={heroLeft ? "es-header__hero es-header__hero--left" : "es-header__hero"}>{hero}</p>}
        {sub && <p className="es-header__sub">{sub}</p>}
        {extra}
      </header>
    </div>
  );
}

/** The Shelf tab's header: whose shelf this is and what is on it, over the student's own books. */
export function ShelfHeader({ name, sub, classes, children }: { name: string; sub: string; classes?: ClassRow[]; children?: ReactNode }) {
  const greeting = useRef<HTMLHeadingElement>(null);
  const header = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    if (!takeShelfIntro()) return;
    greeting.current?.querySelectorAll("span").forEach((w, i) =>
      animate(w, [{ opacity: 0, filter: "blur(6px)", transform: "translateY(6px)" }, { opacity: 1, filter: "blur(0)", transform: "none" }], {
        duration: 440,
        delay: 300 + i * 70,
        easing: EASE_OUT,
        fill: "backwards",
      }),
    );
  }, []);
  const words = (name ? `${name}'s shelf` : "Your shelf").split(" ");
  return (
    <div className="hdr-wrap shelf-hdr">
      <GlassBar watch={header} title={name ? `${name}'s shelf` : "Your shelf"} />
      <header className="es-header" ref={header}>
        <HeaderArt classes={classes} />
        <div className="es-header__bar">
          <span />
          <p className="es-header__brand">Exam Shelf</p>
          <span />
        </div>
        <h1 className="es-header__greeting" ref={greeting}>
          {words.map((w, i) => (
            <Fragment key={i}>
              {i > 0 && " "}
              <span style={{ display: "inline-block" }}>{w}</span>
            </Fragment>
          ))}
        </h1>
        <p className="es-header__sub">{sub || "\u00a0"}</p>
        {children}
      </header>
    </div>
  );
}

/**
 * Once the dark header has scrolled away, a slim glass bar slides down with the screen's title
 * (and its back and action buttons), so you always know where you are and can get out.
 */
function GlassBar({ watch, title, left, right }: { watch: RefObject<HTMLElement | null>; title: string; left?: Action; right?: Action }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = watch.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setOn(!e.isIntersecting), { rootMargin: "-64px 0px 0px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [watch]);
  return (
    <div className="glassbar" data-on={on || undefined} aria-hidden={!on} inert={!on}>
      <div className="glassbar__bar">
        {left ? <IconButton icon={left.icon} label={left.label} onClick={left.onClick} /> : <span />}
        <p className="glassbar__title">{title}</p>
        {right ? <IconButton icon={right.icon} label={right.label} onClick={right.onClick} /> : <span />}
      </div>
    </div>
  );
}
