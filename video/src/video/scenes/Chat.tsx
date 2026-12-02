import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { clamp, Sticker } from "../parts";
import { UI } from "../theme";

/* A WhatsApp-style dark chat, sized for the phone frame's 296 x 632 screen. */

export interface Msg {
  at: number; // frame it arrives (in the phone's local time)
  me?: boolean;
  from?: string; // sender name, shown in group chats
  fromColor?: string;
  text?: string;
  sticker?: string;
}

export interface ChatSpec {
  name: string;
  sub: string; // "online" or the member list
  avatar: string; // initials
  avatarColor: string;
  group?: boolean;
  msgs: Msg[];
}

const W = {
  bg: "#0b141a",
  header: "#1f2c34",
  incoming: "#202c33",
  outgoing: "#005c4b",
  ink: "#e9edef",
  muted: "#8696a0",
  green: "#00a884",
  tick: "#53bdeb",
};

const TEXT_W = 196; // max text width inside a bubble
const LINE = 18;

function textLines(text: string) {
  // ~6.9px per character at 13px Inter
  const words = text.split(" ");
  let lines = 1;
  let w = 0;
  for (const word of words) {
    const ww = word.length * 6.9 + 3.6;
    if (w + ww > TEXT_W && w > 0) {
      lines++;
      w = ww;
    } else w += ww;
  }
  return lines;
}

function msgHeight(m: Msg, group: boolean) {
  if (m.sticker) return 118 + (group && !m.me ? 16 : 0);
  return textLines(m.text ?? "") * LINE + 22 + (group && !m.me ? 16 : 0);
}

export function ChatScreen({ chat, time = "9:41" }: { chat: ChatSpec; time?: string }) {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();

  const typing = chat.msgs.some((m) => !m.me && f >= m.at - 22 && f < m.at);
  const typer = chat.msgs.find((m) => !m.me && f >= m.at - 22 && f < m.at);

  return (
    <div style={{ position: "absolute", inset: 0, background: W.bg, fontFamily: UI, color: W.ink, display: "flex", flexDirection: "column" }}>
      {/* status bar */}
      <div style={{ height: 46, flex: "none", background: W.header, display: "flex", alignItems: "flex-end", justifyContent: "space-between", padding: "0 22px 6px 26px", fontSize: 13, fontWeight: 600 }}>
        <span>{time}</span>
        <span style={{ display: "flex", gap: 5, alignItems: "center" }}>
          <svg width="16" height="10" viewBox="0 0 16 10">
            {[0, 1, 2, 3].map((i) => (
              <rect key={i} x={i * 4} y={8 - i * 2.4} width="3" height={2 + i * 2.4} rx="0.8" fill={W.ink} />
            ))}
          </svg>
          <svg width="22" height="11" viewBox="0 0 22 11">
            <rect x="0.5" y="0.5" width="19" height="10" rx="3" stroke={W.ink} strokeOpacity="0.5" fill="none" />
            <rect x="2" y="2" width="14" height="7" rx="1.6" fill={W.ink} />
            <rect x="20.5" y="3.5" width="1.5" height="4" rx="0.7" fill={W.ink} fillOpacity="0.5" />
          </svg>
        </span>
      </div>

      {/* header */}
      <div style={{ height: 54, flex: "none", background: W.header, display: "flex", alignItems: "center", gap: 9, padding: "0 12px 0 8px", borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
        <svg width="12" height="18" viewBox="0 0 12 18">
          <path d="M9.5 2L3 9l6.5 7" stroke={W.ink} strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <div style={{ width: 34, height: 34, borderRadius: "50%", background: chat.avatarColor, display: "grid", placeItems: "center", fontSize: 13, fontWeight: 700, color: "#111", flex: "none" }}>{chat.avatar}</div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 15, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{chat.name}</div>
          <div style={{ fontSize: 11.5, color: typing ? W.green : W.muted, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {typing ? (chat.group && typer?.from ? `${typer.from} is typing…` : "typing…") : chat.sub}
          </div>
        </div>
        <svg width="20" height="14" viewBox="0 0 20 14" style={{ marginRight: 10 }}>
          <rect x="1" y="2" width="12" height="10" rx="2.5" stroke={W.ink} strokeWidth="1.6" fill="none" />
          <path d="M14 6l5-3v8l-5-3z" fill={W.ink} />
        </svg>
        <svg width="16" height="16" viewBox="0 0 16 16">
          <path d="M3.6 1.5l2.3 2.7-1.2 2a8.5 8.5 0 004.9 4.9l2-1.2 2.7 2.3-1 2.2C7.5 14.6 1.4 8.5 1.4 2.5z" fill={W.ink} />
        </svg>
      </div>

      {/* messages, anchored to the bottom; each one grows in and pushes the rest up */}
      <div
        style={{
          flex: 1,
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
          justifyContent: "flex-end",
          padding: "0 9px 8px",
          backgroundImage: "radial-gradient(rgba(255,255,255,0.035) 1.2px, transparent 1.3px)",
          backgroundSize: "18px 18px",
        }}
      >
        <div style={{ alignSelf: "center", margin: "8px 0 6px", padding: "4px 10px", borderRadius: 7, background: "#182229", color: W.muted, fontSize: 11, fontWeight: 500 }}>TODAY</div>
        {chat.msgs.map((m, i) => {
          if (f < m.at) return null;
          const p = spring({ frame: f - m.at, fps, config: { damping: 16, stiffness: 210, mass: 0.7 } });
          const h = msgHeight(m, !!chat.group);
          const grow = interpolate(f - m.at, [0, 7], [0, 1], { ...clamp, easing: (t) => 1 - (1 - t) ** 3 });
          return (
            <div key={i} style={{ height: (h + 4) * grow, flex: "none", display: "flex", justifyContent: m.me ? "flex-end" : "flex-start", alignItems: "flex-end" }}>
              <div
                style={{
                  transformOrigin: m.me ? "100% 100%" : "0% 100%",
                  transform: `scale(${0.55 + 0.45 * p}) translateY(${(1 - p) * 10}px)`,
                  opacity: Math.min(1, p * 1.6),
                  marginBottom: 4,
                }}
              >
                {m.sticker ? <StickerMsg m={m} group={!!chat.group} /> : <Bubble m={m} group={!!chat.group} />}
              </div>
            </div>
          );
        })}
      </div>

      {/* input bar */}
      <div style={{ height: 58, flex: "none", display: "flex", alignItems: "center", gap: 7, padding: "0 8px 10px" }}>
        <div style={{ flex: 1, height: 40, borderRadius: 20, background: W.header, display: "flex", alignItems: "center", padding: "0 14px", color: W.muted, fontSize: 14, gap: 10 }}>
          <svg width="18" height="18" viewBox="0 0 18 18">
            <circle cx="9" cy="9" r="7.5" stroke={W.muted} strokeWidth="1.5" fill="none" />
            <circle cx="6.5" cy="7.5" r="1" fill={W.muted} />
            <circle cx="11.5" cy="7.5" r="1" fill={W.muted} />
            <path d="M5.8 10.6a3.6 3.6 0 006.4 0" stroke={W.muted} strokeWidth="1.4" fill="none" strokeLinecap="round" />
          </svg>
          Message
        </div>
        <div style={{ width: 40, height: 40, borderRadius: "50%", background: W.green, display: "grid", placeItems: "center", flex: "none" }}>
          <svg width="14" height="18" viewBox="0 0 14 18">
            <rect x="4" y="1" width="6" height="11" rx="3" fill="#0b141a" />
            <path d="M1.5 8.5a5.5 5.5 0 0011 0M7 14v3" stroke="#0b141a" strokeWidth="1.6" fill="none" strokeLinecap="round" />
          </svg>
        </div>
      </div>
    </div>
  );
}

function Meta({ me, onSticker = false }: { me?: boolean; onSticker?: boolean }) {
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 3,
        fontSize: 10,
        color: onSticker ? W.ink : W.muted,
        ...(onSticker ? { background: "rgba(11,20,26,0.65)", padding: "1px 6px", borderRadius: 8 } : {}),
      }}
    >
      9:41
      {me && (
        <svg width="15" height="9" viewBox="0 0 15 9">
          <path d="M1 4.8l2.6 2.6L9.2 1.6M6 7.4l.7.6 5.6-6.4" stroke={W.tick} strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </span>
  );
}

function Bubble({ m, group }: { m: Msg; group: boolean }) {
  return (
    <div
      style={{
        maxWidth: TEXT_W + 24,
        padding: "6px 9px 5px",
        borderRadius: m.me ? "10px 10px 3px 10px" : "10px 10px 10px 3px",
        background: m.me ? W.outgoing : W.incoming,
        boxShadow: "0 1px 1px rgba(0,0,0,0.25)",
        fontSize: 13,
        lineHeight: `${LINE}px`,
      }}
    >
      {group && !m.me && m.from && <div style={{ fontSize: 12, fontWeight: 600, color: m.fromColor ?? W.green, lineHeight: "16px" }}>{m.from}</div>}
      <span>{m.text}</span>
      <span style={{ float: "right", marginLeft: 10, marginTop: 4, lineHeight: "12px" }}>
        <Meta me={m.me} />
      </span>
    </div>
  );
}

function StickerMsg({ m, group }: { m: Msg; group: boolean }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: m.me ? "flex-end" : "flex-start" }}>
      {group && !m.me && m.from && <div style={{ fontSize: 12, fontWeight: 600, color: m.fromColor ?? W.green, marginLeft: 4, lineHeight: "16px" }}>{m.from}</div>}
      <div style={{ position: "relative" }}>
        <Sticker id={m.sticker!} size={112} style={{ filter: "drop-shadow(0 4px 8px rgba(0,0,0,0.4))" }} />
        <span style={{ position: "absolute", right: 2, bottom: 0 }}>
          <Meta me={m.me} onSticker />
        </span>
      </div>
    </div>
  );
}
