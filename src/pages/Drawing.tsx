import SampleDrawing from '../components/SampleDrawing';
import { t } from '../i18n';

export default function Drawing() {
  return (
    <div className="wrap" style={{ paddingBottom: 48 }}>
      <div className="page-head">
        <h1>{t('Sample drawing', 'サンプル図面')}</h1>
        <p className="lead">{t("The part every lesson builds. It comes from Nakamura-Tome's Protona introduction. All lengths are measured from the right-hand face.", 'すべてのレッスンで作る製品です。中村留のProtona紹介資料の製品をもとにしています。長さは右端面から測っています。')}</p>
      </div>
      <div className="card drawing-card">
        <SampleDrawing />
      </div>
      <p className="muted small" style={{ marginTop: 12 }}>
        {t(
          'Redrawn for this course. Dimensions in mm. Stock: Ø100 × 102 bar (dash-dot line). The 25 at the back is measured from the back face, where lesson 9 turns it.',
          'このトレーニング用に作図しています。寸法の単位はmmです。素材：Ø100×102の棒材（一点鎖線）。背面側の25は、レッスン9で加工する背面の端面から測っています。',
        )}
      </p>
    </div>
  );
}
