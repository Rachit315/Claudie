import React, { forwardRef, useImperativeHandle, useRef } from 'react';
import { playHop } from '../sound.js';

/*
 * The Claudie mark (exact paths from the Figma "Plugin icon"), split into parts
 * so it can come alive when clicked:
 *
 *   0ms    anticipation  squash down and wide, arms drop      (it's gathering itself)
 *   110ms  take-off      stretch tall, rise, arms fling up    + "boing"
 *   ~220ms apex          eyes blink, arms flap
 *   330ms  touchdown     squash on landing                     + soft thud
 *   330ms+ settle        small overshoot back to rest
 *
 * Every click restarts the hop from wherever it is (interruptible), and the
 * sound's landing thud is scheduled to the same millisecond as the touchdown.
 */

const HOP_MS = 640;
const LAND_AT = 0.52; // fraction of the timeline where the feet touch down
const EASE_OUT = 'cubic-bezier(0.23, 1, 0.32, 1)';
const EASE_IN = 'cubic-bezier(0.55, 0, 1, 0.45)';

function reducedMotion() {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

const ClaudieLogo = forwardRef(function ClaudieLogo({ width = 52, santa = false }, ref) {
  const svgRef = useRef(null);

  const hop = () => {
    const svg = svgRef.current;
    if (!svg) return;
    playHop({ landAt: (HOP_MS * LAND_AT) / 1000 });

    const $ = (sel) => svg.querySelector(sel);
    // restart cleanly if clicked mid-hop
    svg.getAnimations({ subtree: true }).forEach((a) => a.cancel());

    const blink = [
      { transform: 'scaleY(1)' },
      { transform: 'scaleY(1)', offset: 0.3 },
      { transform: 'scaleY(0.12)', offset: 0.38 },
      { transform: 'scaleY(1)', offset: 0.48 },
      { transform: 'scaleY(1)' },
    ];

    if (reducedMotion()) {
      // no travel: just a blink, so the click still feels acknowledged
      $('.cl-eyes').animate(blink, { duration: 420, easing: 'ease' });
      return;
    }

    $('.cl-body').animate(
      [
        { transform: 'translateY(0) scale(1, 1)', easing: EASE_OUT },
        { transform: 'translateY(1px) scale(1.12, 0.84)', offset: 0.17, easing: EASE_OUT }, // anticipation
        { transform: 'translateY(-15px) scale(0.92, 1.1)', offset: 0.34, easing: 'ease-out' }, // take-off
        { transform: 'translateY(-17px) scale(1, 1)', offset: 0.4, easing: EASE_IN }, // apex
        { transform: 'translateY(0) scale(1.14, 0.82)', offset: LAND_AT, easing: EASE_OUT }, // touchdown
        { transform: 'translateY(0) scale(0.97, 1.04)', offset: 0.72, easing: 'ease-in-out' }, // rebound
        { transform: 'translateY(0) scale(1, 1)' },
      ],
      { duration: HOP_MS }
    );

    const arm = (sign) => [
      { transform: 'rotate(0deg)', easing: EASE_OUT },
      { transform: `rotate(${sign * 14}deg)`, offset: 0.17, easing: EASE_OUT }, // tucked in
      { transform: `rotate(${sign * -48}deg)`, offset: 0.34 }, // flung up
      { transform: `rotate(${sign * -22}deg)`, offset: 0.42 }, // flap
      { transform: `rotate(${sign * -40}deg)`, offset: 0.48, easing: EASE_OUT },
      { transform: `rotate(${sign * 6}deg)`, offset: 0.62, easing: 'ease-in-out' },
      { transform: 'rotate(0deg)' },
    ];
    // screen rotation is clockwise-positive: the left arm swings up clockwise, the right one anticlockwise
    $('.cl-arm-l').animate(arm(-1), { duration: HOP_MS });
    $('.cl-arm-r').animate(arm(1), { duration: HOP_MS });

    // the feet leave last and land first
    $('.cl-legs').animate(
      [
        { transform: 'translateY(0)' },
        { transform: 'translateY(0)', offset: 0.2, easing: 'ease-out' },
        { transform: 'translateY(-13px)', offset: 0.36, easing: EASE_IN },
        { transform: 'translateY(0)', offset: LAND_AT - 0.02 },
        { transform: 'translateY(0)' },
      ],
      { duration: HOP_MS }
    );

    $('.cl-eyes').animate(blink, { duration: HOP_MS });
  };

  // the parent link owns the click (so the wordmark and Enter key trigger it too)
  useImperativeHandle(ref, () => ({ hop }));

  return (
    <svg
      ref={svgRef}
      className="claudie-logo"
      width={width}
      height={(width * 67) / 108}
      viewBox="10 37 108 67"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <filter id="claudie-logo-inner" x="24" y="38" width="82" height="56" filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
          <feFlood floodOpacity="0" result="BackgroundImageFix" />
          <feBlend mode="normal" in="SourceGraphic" in2="BackgroundImageFix" result="shape" />
          <feColorMatrix in="SourceAlpha" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0" result="hardAlpha" />
          <feOffset dx="2" dy="4" />
          <feGaussianBlur stdDeviation="2" />
          <feComposite in2="hardAlpha" operator="arithmetic" k2="-1" k3="1" />
          <feColorMatrix type="matrix" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 0.25 0" />
          <feBlend mode="normal" in2="shape" result="effect1_innerShadow" />
        </filter>
      </defs>
      <g className="cl-legs">
        <path d="M46 83H56V98C56 100.761 53.7614 103 51 103V103C48.2386 103 46 100.761 46 98V83Z" fill="white" />
        <path d="M72 83H82V98C82 100.761 79.7614 103 77 103V103C74.2386 103 72 100.761 72 98V83Z" fill="white" />
      </g>
      <g className="cl-body">
        <path className="cl-arm cl-arm-l" d="M25.0391 59.842L31.5997 67.3891L18.0149 79.1982C17.1813 79.9228 15.918 79.8345 15.1933 79.0009L11.257 74.4726C10.5323 73.639 10.6207 72.3757 11.4543 71.6511L25.0391 59.842Z" fill="white" />
        <path className="cl-arm cl-arm-r" d="M102.562 59.842L96.0019 67.3891L109.587 79.1982C110.42 79.9228 111.684 79.8345 112.408 79.0009L116.345 74.4726C117.069 73.639 116.981 72.3757 116.147 71.6511L102.562 59.842Z" fill="white" />
        <g filter="url(#claudie-logo-inner)">
          <rect x="24" y="38" width="80" height="52" rx="8" fill="#D87656" />
          <rect x="25" y="39" width="78" height="50" rx="7" stroke="#C8603C" strokeWidth="2" />
          <g className="cl-eyes">
            <rect x="48" y="57" width="10" height="14" rx="2" fill="white" />
            <rect x="70" y="57" width="10" height="14" rx="2" fill="white" />
          </g>
        </g>
        {santa && (
          // same pixel size as the stickers' hat, and part of the body so it hops along
          <g className="cl-hat" shapeRendering="crispEdges">
            <path d="M36 30h56v-6h-8v-6h-8v-6h-12v-5h12v-1H56v6h-8v6h-6v6h-6z" fill="#E5484D" />
            <path d="M56 6h20v5H56z" fill="#F47A7D" />
            <rect x="28" y="28" width="72" height="12" fill="#FFFFFF" />
            <rect x="28" y="36" width="72" height="4" fill="#DED4C4" />
            <rect x="74" y="0" width="14" height="13" fill="#FFFFFF" />
            <rect x="74" y="9" width="14" height="4" fill="#DED4C4" />
          </g>
        )}
      </g>
    </svg>
  );
});

export default ClaudieLogo;
