import React, { forwardRef } from 'react';

/**
 * A die-cut sticker that can peel from its bottom-right-most point.
 * Driven entirely by the registered CSS property --peel (0 → flat).
 *   front: the sticker, clipped along the fold line  u + v = k - peel
 *   flap:  the cut-off piece, reflected across the fold and drawn as the
 *          sticker's paper back.
 */
const Peel = forwardRef(function Peel({ sticker, className = '', style, ...rest }, ref) {
  return (
    <div ref={ref} className={`peel ${className}`} style={{ '--k': sticker.k, ...style }} {...rest}>
      <img className="peel-front" src={sticker.url} alt="" draggable={false} decoding="async" loading="lazy" />
      <div className="peel-flap" aria-hidden="true">
        <img className="peel-flap-img" src={sticker.url} alt="" draggable={false} decoding="async" loading="lazy" />
      </div>
    </div>
  );
});

export default Peel;
