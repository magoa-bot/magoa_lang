# magoa_lang

Mágoa botunun ve web panelinin (sitenin) dil dosyaları. Bot ve site bu depoyu birkaç dakikada bir okur; buradaki bir düzeltme deploy gerekmeden canlıya geçer.

*Language files of the Mágoa Discord bot and its website. Both read this repo every few minutes, so a fix here goes live without a deploy. To help translate, edit `bot/<language>.json` or `site/<language>.json` and open a pull request.*

## Yapı

| Yol | İçerik |
|-----|--------|
| `bot/<dil>.json` | Botun mesajları. `en-US.json` referanstır; her dosya tamdır. |
| `site/<dil>.json` | Web panelinin metinleri. Referans `en-US.json` + `tr-TR.json`. Dosyalar eksik olabilir: olmayan metin önce İngilizce, sonra Türkçe gösterilir (az-AZ için doğrudan Türkçe). |
| `scripts/validate.mjs` | Her dosyayı referansa göre denetler ve dosyaların ne kadarının çevrildiğini yazar. |
| `scripts/manifest.mjs` | `stable` dalı için dosya listesi ve hash'leri üretir. |

Desteklenen diller: `tr-TR`, `az-AZ`, `en-US`, `de-DE`, `es-ES`, `fr-FR`, `it-IT`, `pl-PL`, `pt-BR`, `ru-RU`, `ar-SA`, `hi-IN`, `ja-JP`, `ko-KR`, `zh-CN`, `zh-TW`.

## Çeviri kuralları

- Yalnızca metni değiştir; anahtar adlarına dokunma.
- `{{reason}}` gibi yer tutucular aynen kalmalı. Referansta olmayan bir yer tutucu eklenemez.
- Sitede eksik bir metni çevirmek için anahtarını `en-US.json`'dan kopyalayıp dosyaya ekle.
- `<:isim:123>` emoji kodları, `**kalın**`, `` ` `` ve `\n` gibi Discord biçimleri korunmalı.
- Dosyada olmayan bir anahtar o dil için kodda bulunan metinle gösterilir.
- Bağlantılar (`url` anahtarları) botun ayarından gelir, burada yer almaz.

PR açıldığında **Validate** iş akışı dosyaları denetler; hata varsa birleştirme.

## Yayına alma

Bot `main` dalını değil, **`stable`** dalını okur. Yarım bir çeviri böylece canlıya düşmez.

1. Değişiklikler PR ile `main`'e birleşir.
2. Hazır olunca GitHub'da **Actions → Publish → Run workflow**.
3. İş akışı denetler, `manifest.json` üretir ve `stable` dalını günceller.
4. Bot ve site ~10 dakika içinde değişen dosyaları indirir. Doğrulamayı geçemeyen bir metin bota yüklenmez, onun yerine koddaki metin kalır.

## Bot tarafı

`magoa_repo` içinde:

- Kodda yeni metin eklenince buraya aktarmak için: `node scripts/lang-export.mjs ../magoa_lang` (burada değiştirilmiş metinler korunur).
- Bot ve site ayarları (`.env`, ikisinde de aynı): `LANG_REMOTE=off` uzaktan okumayı kapatır, `LANG_REMOTE_REF` dalı/tag'i, `LANG_REMOTE_INTERVAL_MIN` kontrol aralığını değiştirir.
