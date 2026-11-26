// Where a mage's sprite sits relative to its 40px defender box (x, y), and the
// points effects attach to. Change MAGE_FRAME to resize mages; the rest follows.
export const MAGE_FRAME = 50; // on-screen size of the 80px sprite frame
export const MAGE_SCALE = MAGE_FRAME / 80;
export const MAGE_FRAME_LEFT = 20 - MAGE_FRAME / 2; // frame centred on the box
const FEET_Y = 33; // the feet stay on this row whatever the size
export const MAGE_FRAME_TOP = FEET_Y - MAGE_FRAME;

/** A point in the 80px sprite frame, as an offset from the defender box. */
const at = (fx: number, fy: number) => ({
  x: MAGE_FRAME_LEFT + fx * MAGE_SCALE,
  y: MAGE_FRAME_TOP + fy * MAGE_SCALE,
});

// The body sits left of the frame's centre: the staff fills its right side.
export const MAGE_BODY = at(28, 50);
export const MAGE_FEET = at(24, 80);
export const MAGE_STAFF_HEAD = at(71, 29); // in the casting frame
