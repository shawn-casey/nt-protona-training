import { t } from '../i18n';

const SITE = 'https://www.nakamura-tome.com/software/protona/';

export default function About() {
  return (
    <div className="wrap" style={{ paddingBottom: 48 }}>
      <div className="page-head">
        <h1>{t('About Protona', 'Protonaについて')}</h1>
        <p className="lead">
          {t(
            "Protona is Nakamura-Tome's conversational NC programming software for multitasking machines. You enter the values from your drawing, guided step by step, and Protona writes the NC program for both turrets.",
            'Protonaは、中村留の複合加工機向け対話型NCプログラミングソフトウェアです。ガイドに沿って図面の値を順に入力すると、上下タレットのNCプログラムを作成します。',
          )}
        </p>
      </div>
      <div className="facts">
        <div className="card fact">
          <h3>{t('Which machines have it', '搭載機種')}</h3>
          <p>
            {t(
              'As of July 2026, all current models except the NTJ-100, Super NTJ and NEW TW-30. The AS and SC series use the PC version. Existing machines can be upgraded for a fee.',
              '2026年7月時点で、NTJ-100、Super NTJ、NEW TW-30を除く現行の全機種に対応しています。ASシリーズとSCシリーズはPC版です。既存の機械にも有償で導入できます。',
            )}
          </p>
          <p className="src">
            {t('Source: ', '出典：')}
            <a className="text-link" href={SITE} target="_blank" rel="noreferrer">nakamura-tome.com</a>
            {t('. Check with your Nakamura-Tome representative for your machine.', '。お使いの機械への対応は、中村留の担当者にご確認ください。')}
          </p>
        </div>
        <div className="card fact">
          <h3>{t('What it does for you', 'できること')}</h3>
          <p>
            {t(
              'No G-code to memorise. Approach points and cutting conditions are filled in from the material. Lengths you do not know are worked out. You see the shape and the toolpath straight away, and you can move processes between turrets by drag and drop.',
              'Gコードを覚える必要はありません。アプローチ点と切削条件は材質から自動で入力され、図面にない長さは自動で計算されます。形状と加工パスをその場で確認でき、工程はドラッグ＆ドロップで上下タレット間を移せます。',
            )}
          </p>
        </div>
        <div className="card fact">
          <h3>{t('Faster to program', 'プログラム作成が速い')}</h3>
          <p>{t('Nakamura-Tome timed two engineers programming the same part.', '中村留は、同じ製品のプログラム作成時間を2人の技術者で計測しました。')}</p>
          <table>
            <tbody>
              <tr>
                <th>{t('Second-year engineer', '入社2年目の技術者')}</th>
                <td>{t('30 min by hand · 14 min older software · 10 min Protona', '手作業30分／従来ソフト14分／Protona 10分')}</td>
              </tr>
              <tr>
                <th>{t('Beginner, with support', '初心者（サポートあり）')}</th>
                <td>{t('Not possible by hand · 28 min · 14 min', '手作業では不可／28分／14分')}</td>
              </tr>
            </tbody>
          </table>
          <p className="src">{t('Source: Nakamura-Tome Protona presentation.', '出典：中村留 Protona紹介資料')}</p>
        </div>
        <div className="card fact">
          <h3>{t('Faster to machine', 'タレットごとの加工時間')}</h3>
          <p>
            {t(
              "Protona shows each turret's machining time. In lesson 10, moving the finishing pass to the lower turret takes the upper turret's total from 16:29 to 13:46. That is programming for balance, separate from the programming time above.",
              'Protonaは、タレットごとの加工時間を表示します。レッスン10では、仕上げ加工を下タレットへ移すと、上タレットの合計が16:29から13:46になります。これは上下タレットの振り分けの話で、上記のプログラム作成時間とは別のものです。',
            )}
          </p>
        </div>
      </div>
    </div>
  );
}
