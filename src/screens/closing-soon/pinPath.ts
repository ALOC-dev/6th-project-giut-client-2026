// 뾰족한 끝을 이 길이만큼 깎아서 둥글려요
const TIP_CUT = 4;

// 핀 모양을 선 하나로 그려요 (SVG path). 동그라미에서 끝으로 가는 선이 동그라미에 스치듯 닿아서
// (접선) 만나는 곳이 꺾이지 않아요
// size: 동그라미 지름, height: 끝까지의 높이, border: 윤곽선 두께 (선이 밖으로 잘리지 않게 안쪽에 그려요)
export function getPinPath(size: number, height: number, border: number) {
  const center = size / 2;
  const radius = (size - border) / 2;
  // 둥글리면 끝이 깎인 길이의 절반쯤 올라가서, 그만큼 더 아래를 향해 그려요
  const bottom = height - border / 2;
  let tip = bottom;
  let cos = 0;
  let sin = 0;
  // 끝을 내리면 선의 기울기도 조금 바뀌어서 몇 번 되풀이해 맞춰요
  for (let i = 0; i < 8; i += 1) {
    cos = radius / (tip - center);
    sin = Math.sqrt(1 - cos * cos);
    tip = bottom + (TIP_CUT * sin) / 2;
  }

  const f = (value: number) => value.toFixed(2);
  const touchX = radius * sin;
  const touchY = center + radius * cos;
  const cutX = TIP_CUT * cos;
  const cutY = tip - TIP_CUT * sin;

  return [
    `M${f(center - touchX)} ${f(touchY)}`,
    `A${f(radius)} ${f(radius)} 0 1 1 ${f(center + touchX)} ${f(touchY)}`,
    `L${f(center + cutX)} ${f(cutY)}`,
    `Q${f(center)} ${f(tip)} ${f(center - cutX)} ${f(cutY)}`,
    'Z',
  ].join('');
}
