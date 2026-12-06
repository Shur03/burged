"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { categories, currency, doorPhotos, type Door } from "@/lib/doors";
import { DoorPhoto } from "./door-photo";
import { Icon } from "./ui";

const cardPhotoSizes = "(max-width: 620px) 100vw, (max-width: 900px) 50vw, 400px";

function DoorCard({ door }: { door: Door }) {
  const photos = doorPhotos(door);
  const [hovered, setHovered] = useState(false);
  const [frame, setFrame] = useState(0);
  const cycleLength = (photos.length - 1) * 2;
  const position = cycleLength > 0 ? frame % cycleLength : 0;
  const active = hovered ? Math.min(position, cycleLength - position) : 0;
  const href = `/doors/${door.id}`;
  const linkLabel = `${door.title} дэлгэрэнгүй`;

  useEffect(() => {
    if (!hovered || cycleLength <= 0) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const timer = window.setInterval(() => {
      if (!reducedMotion.matches) setFrame((current) => (current + 1) % cycleLength);
    }, 1200);
    return () => window.clearInterval(timer);
  }, [hovered, cycleLength]);

  return <article className="door-card" onPointerEnter={(event) => {
    if (event.pointerType === "mouse" && photos.length > 1) setHovered(true);
  }} onPointerLeave={() => {
    setHovered(false);
    setFrame(0);
  }}>
    <Link href={href} className="card-photo" aria-label={linkLabel}>
      {photos.length > 1 ? <div className="card-photo-track" aria-hidden="true" style={{ transform: `translateX(${-active * 100}%)` }}>
        {photos.map((image) => <div className="card-photo-slide" key={image}>
          <DoorPhoto door={{ title: door.title, image }} sizes={cardPhotoSizes} />
        </div>)}
      </div> : <DoorPhoto door={door} sizes={cardPhotoSizes} />}
      <span className="category-tag">{door.sample ? "Жишээ бараа" : door.category}</span>
    </Link>
    <div className="card-body">
      <h3><Link href={href}>{door.title}</Link></h3>
      <p>{door.description}</p>
      <span className="card-size"><Icon name="ruler" size={18} />{door.size}</span>
      <div className="card-bottom">
        <strong>{currency(door.price)}</strong>
        <Link href={href} aria-label={linkLabel}>Дэлгэрэнгүй</Link>
      </div>
    </div>
  </article>;
}

export function Catalog({ doors }: { doors: Door[] }) {
  const [category, setCategory] = useState("Бүгд");
  const [query, setQuery] = useState("");
  const tokens = query.trim().toLocaleLowerCase("mn").split(/\s+/).filter(Boolean);
  const visible = doors.filter((door) => {
    const searchable = [door.title, door.description, door.category, door.size, door.opening,
      ...door.specifications, ...door.benefits].join(" ").toLocaleLowerCase("mn");
    return (category === "Бүгд" || door.category === category)
      && tokens.every((token) => searchable.includes(token));
  });

  return <>
    <div className="catalog-controls">
      <div className="filters" role="group" aria-label="Хаалганы төрөл">
        {["Бүгд", ...categories].map((item) => <button key={item} type="button" aria-pressed={category === item}
          onClick={() => setCategory(item)}>{item}</button>)}
      </div>
      <label className="search"><Icon name="search" size={19} />
        <input type="search" placeholder="Хаалга хайх…" aria-label="Хаалга хайх" value={query} onChange={(event) => setQuery(event.target.value)} />
      </label>
    </div>
    {visible.length ? <div className="door-grid">
      {visible.map((door) => <DoorCard key={door.id} door={door} />)}
    </div> : <div className="empty" role="status">
      <Icon name="search" size={27} />
      <h3>Хаалга олдсонгүй</h3>
      {(query || category !== "Бүгд") && <button className="button outline" onClick={() => { setCategory("Бүгд"); setQuery(""); }}>Шүүлт цэвэрлэх</button>}
    </div>}
  </>;
}
