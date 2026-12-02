import { AbsoluteFill, Img, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { PhoneFrame } from "@/components/snap-cn/phone-frame";
import { C, DISPLAY, easeInOut, easeOut } from "../theme";
import { clamp, Sfx, Words } from "../parts";
import { ChatScreen, type ChatSpec } from "./Chat";
import { Glow } from "./Intro";

/**
 * 9.5 – 21.5 s · Phones full of chats where people flex Claude Pro with the
 * stickers. Every message lands with its own sound (ting for incoming, a soft
 * whup for sent). Then the camera pulls back to reveal more phones, and the
 * caption names the apps it works in.
 */

// Each phone's local start frame; message `at` values are in that phone's time.
const PHONES: { x: number; scale: number; rot: number; start: number; z: number; chat: ChatSpec }[] = [
  {
    x: -860,
    scale: 1.0,
    rot: 16,
    start: 214,
    z: 0,
    chat: {
      name: "Hackathon team",
      sub: "Dev, Tara, you",
      avatar: "HT",
      avatarColor: "#8fc4ff",
      group: true,
      msgs: [
        { at: -100, from: "Dev", fromColor: "#f1c86b", text: "demo in 10 minutes" },
        { at: -100, me: true, sticker: "magic" },
        { at: -100, me: true, text: "Claude Pro finished it" },
        { at: 40, from: "Tara", fromColor: "#c59cff", sticker: "fireworks" },
      ],
    },
  },
  {
    x: 860,
    scale: 1.0,
    rot: -16,
    start: 218,
    z: 0,
    chat: {
      name: "Rohan",
      sub: "online",
      avatar: "R",
      avatarColor: "#9ad48a",
      msgs: [
        { at: -100, text: "which plan are you on?" },
        { at: -100, me: true, text: "Claude Pro, obviously" },
        { at: -100, me: true, sticker: "vibing" },
        { at: 44, sticker: "thumbs-up" },
      ],
    },
  },
  {
    x: -440,
    scale: 1.12,
    rot: 12,
    start: 8,
    z: 1,
    chat: {
      name: "Dev Squad",
      sub: "Riya, Kabir, Neel, you",
      avatar: "DS",
      avatarColor: "#f4a37d",
      group: true,
      msgs: [
        { at: 40, from: "Riya", fromColor: "#f1c86b", text: "standup in 5. who's shipping today?" },
        { at: 94, me: true, sticker: "rocket" },
        { at: 116, me: true, text: "me + Claude Pro. already shipped" },
        { at: 184, from: "Kabir", fromColor: "#8fc4ff", sticker: "party" },
      ],
    },
  },
  {
    x: 440,
    scale: 1.12,
    rot: -12,
    start: 14,
    z: 1,
    chat: {
      name: "Design crew",
      sub: "Meera, Sana, you",
      avatar: "DC",
      avatarColor: "#c59cff",
      group: true,
      msgs: [
        { at: 58, from: "Meera", fromColor: "#9ad48a", text: "client wants it by tonight" },
        { at: 98, me: true, sticker: "coding-coffee" },
        { at: 122, me: true, text: "relax. I have Claude Pro" },
        { at: 214, from: "Sana", fromColor: "#f4a37d", sticker: "trophy" },
      ],
    },
  },
  {
    x: 0,
    scale: 1.22,
    rot: 0,
    start: 0,
    z: 2,
    chat: {
      name: "Aman",
      sub: "online",
      avatar: "A",
      avatarColor: "#f1c86b",
      msgs: [
        { at: 30, me: true, text: "just upgraded to Claude Pro" },
        { at: 60, text: "no way. prove it" },
        { at: 82, me: true, sticker: "trophy" },
        { at: 146, sticker: "in-love" },
        { at: 170, text: "wait, where'd you get these??" },
        { at: 200, me: true, text: "claudie. free sticker pack" },
      ],
    },
  },
];

const BRANDS = ["whatsapp", "telegram", "discord", "slack", "imessage"];

export function Phones() {
  const f = useCurrentFrame();
  const enter = interpolate(f, [0, 14], [0, 1], clamp);
  const exit = interpolate(f, [344, 360], [1, 0], clamp);
  // push in gently, then pull back to reveal the outer phones
  const cam = interpolate(f, [0, 200, 236, 300, 360], [1.02, 1.07, 1.07, 0.84, 0.82], { ...clamp, easing: easeInOut });
  const camY = interpolate(f, [200, 300], [40, 70], { ...clamp, easing: easeInOut });
  const cap1 = interpolate(f, [228, 240], [1, 0], clamp);
  const cap2 = interpolate(f, [246, 262], [0, 1], { ...clamp, easing: easeOut });

  // every message's sound, in scene time
  const sounds = PHONES.flatMap((p) =>
    p.chat.msgs.filter((m) => m.at >= 0).map((m, i) => ({ at: p.start + m.at, me: !!m.me, alt: i % 2 === 1, side: p.z < 2 }))
  );

  return (
    <AbsoluteFill style={{ background: C.bg, opacity: enter * exit, overflow: "hidden" }}>
      <Glow color="rgba(0,168,132,0.10)" size={1500} />

      <AbsoluteFill style={{ transform: `translateY(${camY}px) scale(${cam})` }}>
        {PHONES.map((p, i) => (
          <AbsoluteFill key={i} style={{ transform: `translateX(${p.x}px)`, zIndex: p.z }}>
            <AbsoluteFill style={{ transform: `perspective(2200px) rotateY(${p.rot}deg)` }}>
              <Sequence from={p.start} layout="none">
                <PhoneFrame
                  mode="dark"
                  bezelColor="#101012"
                  screenColor="#0b141a"
                  scale={p.scale}
                  entrance="rise"
                  floatAmplitude={4}
                  shadow="0 40px 90px rgba(0,0,0,0.55)"
                >
                  <ChatScreen chat={p.chat} />
                </PhoneFrame>
              </Sequence>
            </AbsoluteFill>
          </AbsoluteFill>
        ))}
      </AbsoluteFill>

      {/* caption */}
      <div style={{ position: "absolute", top: 54, left: 0, right: 0, textAlign: "center", fontFamily: DISPLAY, color: C.ink }}>
        <div style={{ position: "absolute", left: 0, right: 0, fontSize: 52, fontWeight: 500, opacity: cap1, letterSpacing: "-0.01em" }}>
          <Words text="Flex it in every chat." start={10} stagger={3} />
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, opacity: cap2, transform: `translateY(${(1 - cap2) * 16}px)`, display: "flex", alignItems: "center", justifyContent: "center", gap: 18, fontSize: 40, fontWeight: 500 }}>
          <span>Works in</span>
          {BRANDS.map((b, i) => {
            const s = interpolate(f, [252 + i * 4, 266 + i * 4], [0, 1], { ...clamp, easing: easeOut });
            return (
              <span key={b} style={{ width: 54, height: 54, borderRadius: 14, background: "#fff", display: "grid", placeItems: "center", transform: `scale(${s})` }}>
                <Img src={staticFile(`brands/${b}.svg`)} style={{ width: 36, height: 36, objectFit: "contain" }} />
              </span>
            );
          })}
          <span style={{ color: C.muted }}>& anywhere you paste</span>
        </div>
      </div>

      {sounds.map((s, i) => (
        <Sfx key={i} at={s.at} src={s.me ? "send" : s.alt ? "ting2" : "ting"} volume={s.me ? 0.5 : s.side ? 0.42 : 0.6} />
      ))}
      <Sfx at={236} src="whoosh" volume={0.4} />
      {BRANDS.map((b, i) => (
        <Sfx key={b} at={254 + i * 4} src="pop" volume={0.18} />
      ))}
    </AbsoluteFill>
  );
}
