import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import spines from "../assets/shelf-spines.svg";
import type { IconName } from "./Icon";
import { IconButton } from "./kit";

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
}: {
  title: string;
  left?: "back" | Action | null;
  right?: Action;
  hero?: ReactNode;
  sub?: ReactNode;
  extra?: ReactNode;
  heroLeft?: boolean;
}) {
  const navigate = useNavigate();
  const back = () => (window.history.length > 1 ? navigate(-1) : navigate("/"));
  return (
    <div className="hdr-wrap">
      <header className="es-header">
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

/** The Shelf tab's header: whose shelf this is and what is on it, over the spines illustration. */
export function ShelfHeader({ name, sub, children }: { name: string; sub: string; children?: ReactNode }) {
  return (
    <div className="hdr-wrap">
      <header className="es-header">
        <img className="es-header__bg" src={spines} alt="" />
        <div className="es-header__bar">
          <span />
          <p className="es-header__brand">Exam Shelf</p>
          <span />
        </div>
        <h1 className="es-header__greeting">{name ? `${name}'s shelf` : "Your shelf"}</h1>
        <p className="es-header__sub">{sub || "\u00a0"}</p>
        {children}
      </header>
    </div>
  );
}
