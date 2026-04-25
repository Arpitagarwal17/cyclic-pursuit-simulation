export interface Vector2 {
  readonly x: number;
  readonly y: number;
}

export interface Bounds2 {
  readonly minX: number;
  readonly minY: number;
  readonly maxX: number;
  readonly maxY: number;
}

export const vector = (x: number, y: number): Vector2 => ({ x, y });

export const add = (a: Vector2, b: Vector2): Vector2 => ({
  x: a.x + b.x,
  y: a.y + b.y,
});

export const subtract = (a: Vector2, b: Vector2): Vector2 => ({
  x: a.x - b.x,
  y: a.y - b.y,
});

export const scale = (value: Vector2, scalar: number): Vector2 => ({
  x: value.x * scalar,
  y: value.y * scalar,
});

export const length = (value: Vector2): number => Math.hypot(value.x, value.y);

export const distance = (a: Vector2, b: Vector2): number => length(subtract(a, b));

export const normalize = (value: Vector2): Vector2 => {
  const magnitude = length(value);

  if (magnitude === 0) {
    return vector(0, 0);
  }

  return scale(value, 1 / magnitude);
};

export const average = (points: readonly Vector2[]): Vector2 => {
  if (points.length === 0) {
    return vector(0, 0);
  }

  const total = points.reduce(
    (sum, point) => vector(sum.x + point.x, sum.y + point.y),
    vector(0, 0),
  );

  return scale(total, 1 / points.length);
};

export const boundsOf = (points: readonly Vector2[]): Bounds2 => {
  if (points.length === 0) {
    return { minX: -1, minY: -1, maxX: 1, maxY: 1 };
  }

  return points.reduce<Bounds2>(
    (bounds, point) => ({
      minX: Math.min(bounds.minX, point.x),
      minY: Math.min(bounds.minY, point.y),
      maxX: Math.max(bounds.maxX, point.x),
      maxY: Math.max(bounds.maxY, point.y),
    }),
    {
      minX: points[0].x,
      minY: points[0].y,
      maxX: points[0].x,
      maxY: points[0].y,
    },
  );
};
