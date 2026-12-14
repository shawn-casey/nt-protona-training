import { L, type T } from '../i18n';

export const PART_NAMES: Record<1 | 2 | 3, T> = {
  1: L('Part 1: The front side', 'パート1：正面側'),
  2: L('Part 2: Holes and the back side', 'パート2：穴と背面'),
  3: L('Part 3: Balance the turrets', 'パート3：上下タレットの振り分け'),
};

export const PART_BLURBS: Record<1 | 2 | 3, T> = {
  1: L('Start Protona, describe the stock, draw the turned profile and simulate it.', 'Protonaを起動し、素材を設定して、旋削形状を作り、シミュレーションします。'),
  2: L('Drill the side and face holes, hand the part to the right spindle and turn the back.', '外周と端面に穴をあけ、R側主軸へワークを受け渡して、背面を加工します。'),
  3: L('Move a process to the other turret and add wait codes.', '工程をもう一方のタレットへ移し、待ち合わせを入れます。'),
};
