import { getPinPath } from '../pinPath';

// path의 숫자를 순서대로 꺼내요: 왼쪽 접점, 원호(반지름 2개, 플래그 3개, 오른쪽 접점), 꼬리
const parse = (size: number, height: number) => {
  const n = (getPinPath(size, height, 1).match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
  return {
    left: { x: n[0], y: n[1] },
    radius: n[2],
    right: { x: n[7], y: n[8] },
    tailRight: { x: n[9], y: n[10] },
    tip: { x: n[11], y: n[12] },
    tailLeft: { x: n[13], y: n[14] },
  };
};

describe.each([
  [40, 47],
  [46, 55],
])('getPinPath(%d, %d)', (size, height) => {
  const center = size / 2;
  const pin = parse(size, height);

  it('동그라미와 꼬리가 꺾이지 않고 이어져요 (꼬리 선이 반지름과 수직)', () => {
    const radiusVector = { x: pin.right.x - center, y: pin.right.y - center };
    const tail = { x: pin.tailRight.x - pin.right.x, y: pin.tailRight.y - pin.right.y };
    const cos =
      (radiusVector.x * tail.x + radiusVector.y * tail.y) /
      (Math.hypot(radiusVector.x, radiusVector.y) * Math.hypot(tail.x, tail.y));

    expect(Math.hypot(radiusVector.x, radiusVector.y)).toBeCloseTo(pin.radius, 1);
    expect(cos).toBeCloseTo(0, 2);
  });

  it('좌우가 같고, 둥근 끝이 정한 높이 안에 들어와요', () => {
    expect(pin.left.x + pin.right.x).toBeCloseTo(size, 1);
    expect(pin.tailLeft.x + pin.tailRight.x).toBeCloseTo(size, 1);
    // 곡선의 가장 아래는 깎은 곳과 꼭짓점의 가운데예요. 윤곽선 절반(0.5)까지 더하면 height예요
    expect((pin.tailRight.y + pin.tip.y) / 2 + 0.5).toBeCloseTo(height, 1);
  });
});
