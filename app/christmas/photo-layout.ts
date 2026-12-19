export type Point = { x: number; y: number };
export type Crop = Point & { zoom: number };
export type PhotoLayout = { position?: Point; crop: Crop };
export const centered: Crop = { x: 50, y: 50, zoom: 1 };

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

export function framePosition(point: Point, round: boolean): Point {
  // Keep the rotated print and the ornament's hanging loop inside the board.
  const margin = round ? 12 : 20;
  return {
    x: clamp(Math.round(point.x), margin, 100 - margin),
    y: clamp(Math.round(point.y), round ? 15 : 22, round ? 88 : 78),
  };
}

// Object position and transform origin share the same percentage. Each axis
// can travel only by the amount of image extending beyond the square window.
export function panPhoto(start: Crop, dx: number, dy: number, size: number, ratio: number): Crop {
  function pan(value: number, delta: number, aspect: number) {
    const overflow = size * (Math.max(1, aspect) * start.zoom - 1);
    return overflow > 0 ? clamp(value - 100 * delta / overflow, 0, 100) : value;
  }
  return { x: pan(start.x, dx, ratio), y: pan(start.y, dy, 1 / ratio), zoom: start.zoom };
}

export function readPhotoLayout(value: string | undefined, round: boolean): PhotoLayout {
  if (value) {
    try {
      const { position, crop } = JSON.parse(value);
      if ([crop.x, crop.y, crop.zoom].every(Number.isFinite) &&
          (!position || [position.x, position.y].every(Number.isFinite))) {
        return {
          position: position ? framePosition(position, round) : undefined,
          crop: { x: clamp(crop.x, 0, 100), y: clamp(crop.y, 0, 100), zoom: clamp(crop.zoom, 1, 4) },
        };
      }
    } catch {
      // Older gifts have no frame settings.
    }
  }
  return { crop: centered };
}
