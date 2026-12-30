# AI Geek хаягуудын бүртгэл

aigeek.mn-ий бүх хаягийн нэг бүртгэл. Шинэ хаяг нэмэх, хаяг өөрчлөх бүрд энэ файлыг хамт засна.
Сүүлд шинэчилсэн: 2026-12-30.

## Хаягууд

| Хаяг | Үүрэг | Төлөв | Эх код | Нийтлэх арга | Cloudflare |
| --- | --- | --- | --- | --- | --- |
| aigeek.mn | Брэндийн төв хаалга, байгууллагад зориулсан үйлчилгээ | Нээгдээгүй (DNS бичлэггүй). Хуудас `public/aigeek/` дотор, хостын зохицуулалт `functions/_middleware.js` дотор бэлэн | Энэ репо | main руу нэгтгэхэд автоматаар | Pages төсөл `bolor-aigeek` |
| bolor.aigeek.mn | Үүсгэн байгуулагчийн танилцуулга, нийтлэл | Ажиллаж байна | Энэ репо, `public/` | main руу нэгтгэхэд автоматаар | Pages төсөл `bolor-aigeek` |
| club.aigeek.mn | AI Geek Club-ийн урилга, өргөдөл | Хуудас https://bolor.aigeek.mn/club/ хаягаар ажиллаж байна. club.aigeek.mn өөрөө холбогдоогүй (DNS бичлэггүй) | Энэ репо, `public/club/` | main руу нэгтгэхэд автоматаар | Pages төсөл `bolor-aigeek` |
| news.aigeek.mn | Өдөр тутмын мэдээ, AI товчоо | Ажиллаж байна | GitHub-ын хувийн репо `aigeek-news-code` (2026-12-25-ны байдлаар; `public/share.png` дутуу). Нийтлэлт одоогоор компьютерын хавтаснаас | Гараар `wrangler deploy` | Worker `tsonkh` |

aigeek.mn-ий DNS одоогоор Gerbolz Cloudflare бүртгэлд байгаа. Аль бүртгэлд байлгахыг 2027-01-05-аас хойш шийднэ.

## Дүрэм

1. Өөрчлөлт бүр PR-аар орно. Урьдчилсан холбоос: `<branch-нэр-зураасаар>.bolor-aigeek.pages.dev`.
2. Амьд сайтад Болорын зөвшөөрлөөр л нийтэлнэ.
3. Брэндийн нэрийг бүх газар "AI Geek" гэж бичнэ.
4. Шинэ хаяг нэмэхдээ доорх жагсаалтыг дагана.

## Нэг ижил цэсний зурвас

`public/shared/aigeek-bar.js` нь хуудас бүрийн дээд талд нарийн зурвас, доод талд хөл нэмдэг. Хаягуудын жагсаалт зөвхөн тэр файлын `SITES` хэсэгт байна.

- Хуудсанд нэмэх: `<script src="https://bolor.aigeek.mn/shared/aigeek-bar.js" defer></script>` (энэ репо дотор бол `/shared/aigeek-bar.js`).
- `live: false` гэсэн хаяг харагдахгүй. Хаяг нээгдсэний дараа `true` болгоно.
- Бүх хаягийг урьдчилан харах: хуудасны хаягийн ард `?aigeek-preview=1` нэмнэ.

## Хаяг нээх үеийн жагсаалт

### aigeek.mn
- [ ] Pages төсөл `bolor-aigeek`-д `aigeek.mn` домэйн нэмэх, DNS бичлэг нэмэх.
- [x] `functions/_middleware.js`-д `aigeek.mn` хостод `public/aigeek/`-ийг үндсэн хуудас болгож үзүүлэх (`www.aigeek.mn` нь `aigeek.mn` руу шилжинэ).
- [ ] `public/aigeek/index.html`-ээс `noindex` мөрийг авах.
- [ ] `aigeek-bar.js`-д `home`-ийг `live: true` болгох.
- [ ] bolor.aigeek.mn-ий schema дахь AI Geek байгууллагыг `https://aigeek.mn/#org` руу заалгах, llms.txt-д хаягийг нэмэх.
- [ ] aigeek.mn-д sitemap.xml, robots.txt, llms.txt нэмэх. Search Console, Bing-д бүртгэх.

### club.aigeek.mn
- [x] PR #4-ийг нэгтгэх.
- [ ] Pages төсөлд `club.aigeek.mn` домэйн, DNS-д CNAME нэмэх.
- [x] Клубийн хуудсанд зурвасын script нэмэх, `aigeek-bar.js`-д `club`-ийг `live: true` болгох.
- [ ] club.aigeek.mn холбогдсоны дараа `aigeek-bar.js` болон `public/aigeek/index.html` дахь клубийн холбоосыг `https://club.aigeek.mn/` болгох, клубийн хуудасны canonical-ийг шинэчлэх.

### news.aigeek.mn
- [x] Кодыг GitHub-ын хувийн репод оруулах.
- [ ] Репод `public/share.png` нэмэх (үүнгүйгээр репооос нийтэлж болохгүй).
- [ ] Репооос автоматаар нийтэлдэг болгох.
- [ ] Зурвасын script нэмэх.
- [ ] sitemap.xml, schema (WebSite, нийтлэгч нь AI Geek), robots.txt-д AI роботын зөвшөөрөл нэмэх.
- [ ] Нэрийг "AI Geek News" болгох.

## Сар бүрийн шалгалт

Дөрвөн хаяг нээгдэж байгаа эсэх, зурвасын холбоосууд, sitemap, schema, canonical. Эхний шалгалт 2027-01-19-ний дахин хэмжилттэй хамт.
