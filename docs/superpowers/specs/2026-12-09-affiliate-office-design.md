# Affiliate Office: Design

*Petsa: 2026-12-09 · Status: approved*

## 1. Ano ito at bakit

Isang **hiwalay na AI agent system** para sa Shopee affiliate marketing sa Facebook. Hiwalay ito sa **Agent Office** (Converge) para hindi magkagulo ang posts, tokens, at data ng dalawa.

**Hatian ng trabaho:**
- **Ikaw (owner):** pumipili ng winning products sa Shopee at nag-a-upload ng affiliate link at product photos.
- **Ang agents:** gumagawa ng faceless Reels at photo posts, nagpo-post sa 2 Facebook page (isang niche kada page), at nagre-research kung paano lumalaki ang mga top creator sa bawat niche.

**Layunin:** Lumaki ang affiliate sales sa pamamagitan ng consistent at magandang content kada page, na kaunti lang ang manual na trabaho mo.

## 2. Goals, non-goals, anti-goals

**Goals**
1. Isang dashboard (ang "Affiliate Office") kung saan nag-a-upload ka ng products, nakikita mo ang drafts, at nag-a-approve.
2. Faceless Reels (Remotion) at photo posts na Taglish, isang style kada page.
3. Pagpo-post sa 2 existing FB page gamit ang libreng Meta Graph API.
4. Researcher na nag-aaral ng top creators kada niche at gumagawa ng "playbook" na sinusunod ng content agent.
5. Approval muna bago mag-post. May "auto mode" switch kada page para sa susunod.

**Non-goals (hindi muna ngayon)**
- Agent na naghahanap mismo ng products sa Shopee. Ikaw ang pipili.
- Pag-reply sa comments/Messenger.
- TikTok, Instagram, at YouTube Shorts.
- AI-generated realistic clips (Flow/Veo). Pwede itong idagdag sa susunod bilang optional upload.

**Anti-goals (bigo ang system kapag nangyari ito, kahit "gumagana")**
- May affiliate post na lumabas sa Converge page, o Converge post sa affiliate pages.
- Gawa-gawang reviews, maling claims, o lumang presyo sa post.
- Kinopya ang mismong video o caption ng ibang creator (pattern lang ang gagayahin).
- Na-ban o na-flag ang Shopee o Facebook account dahil sa scraping o bot behavior.
- Mukhang "generic template" ang videos.

## 3. Constraints

- **Libre hangga't maaari.** Walang Zapier. Meta Graph API, Remotion (libre sa individual), at libreng TTS ang gagamitin.
- **Walang scraping sa Shopee.** Galing sa iyo ang links at photos.
- **Ephemeral ang cloud computer.** Nabubura ang laman nito pagkatapos ng session. Ang **code** ay nasa isang private GitHub repo (`affiliate-office`), at ang **data** ay nasa database ng dashboard artifact.
- **Ligtas ang Facebook token.** Hindi ito ipa-paste sa chat. Ise-save ito sa secure na environment credential na naka-lock sa `graph.facebook.com`, at para lang ito sa 2 affiliate page.

## 4. Mga approach na pinagpilian

| | Approach | Trade-off |
|---|---|---|
| **A ✅ (napili)** | Dashboard + cloud agents (Remotion + Graph API) | Pinaka-automatic at pinakamaganda ang video; pinakamaraming setup |
| B | Dashboard lang, Canva ang video, manual upload | Mabilis gawin; manual ang pag-post at mas generic ang video |
| C | Sa chat lang, walang dashboard | Pinakamaliit ang ibu-build; magulo kapag dumami |

**Video engine:** Remotion ang napili. Mas kontrolado at mas "designed" ang output kaysa sa Canva auto-templates. Pang-dagdag sa susunod ang AI clips (Flow/Veo), hindi pangunahin, dahil sa risk na iba ang itsura ng product.

## 5. Paano gagana (overview)

```
 Ikaw ──upload link + photos──▶ [Affiliate Office dashboard]
                                     │  (database: pages, products, drafts, playbook)
                                     ▼
              ┌──── Content Agent (araw-araw, cloud) ────┐
              │ 1. Pili ng product na hindi pa na-post    │
              │ 2. Script (Taglish, hook→problem→demo→CTA)│
              │ 3. Voiceover (libreng Filipino TTS)       │
              │ 4. Render Reel sa Remotion (page style)   │
              │ 5. Caption + hashtags → draft             │
              └───────────────────────────────────────────┘
                                     │
                     Ikaw: Approve / Edit / Reject sa dashboard
                                     │
              ┌──── Poster Agent (naka-schedule) ─────────┐
              │ Post sa tamang page via Graph API         │
              │ Affiliate link sa unang comment           │
              └───────────────────────────────────────────┘

              ┌──── Researcher (lingguhan) ───────────────┐
              │ Aral sa top creators kada niche           │
              │ → "Playbook" (hooks, formats, timing)     │
              │ → ginagamit ng Content Agent              │
              └───────────────────────────────────────────┘
```

## 6. Mga bahagi

### 6.1 Affiliate Office dashboard (artifact)
- **Pages:** 2 page; bawat isa may niche, style (kulay, font), posting schedule, at auto-mode switch.
  - **TechTifeed.ph:** gadgets, phone at tech accessories.
  - **Boodle Bahay.ph:** home at kitchen finds (gamit sa bahay at kusina).
  - *Ang niche ay batay sa pangalan ng page; napapalitan sa settings.*
- **Products:** form para sa Shopee affiliate link, pangalan, presyo (optional), 3–5 photos, at kung aling page. May score at anggulo na galing sa agent.
- **Drafts:** preview ng Reel o photo post, caption, at buttons na Approve / Edit caption / Reject.
- **Posted:** listahan ng na-post, may link sa FB post.
- **Playbook:** findings ng researcher kada niche.
- Data ay nasa database ng artifact. Mababasa at masusulatan ito ng cloud agents.

### 6.2 Content Agent
- Ginagamit ang **script formula mula sa lumang Shopee Affiliate Agent**: hook sa unang 3 segundo, problema, demo/benefits, CTA; [VISUAL] cues; walang gawa-gawang reviews; placeholder kapag hindi sigurado sa presyo o rating.
- **Product scoring** (mula rin sa lumang agent): maganda sa video, nilulutas ang malinaw na problema, impulse buy, mababang return risk. Ginagamit ito para i-rank ang mga uploaded link at piliin ang anggulo.
- **Remotion templates kada page** (3–4 scene types): Hook, Product showcase (zoom/pan sa photos), Benefits list, Price/CTA end card. Word-timed Taglish subtitles. 1080×1920, 15–30 seg.
- **Voiceover:** libreng Filipino neural TTS. Kapag hindi available, text + music lang.
- **Music:** royalty-free tracks lang.

### 6.3 Poster Agent
- Meta Graph API: Reels publishing at photo posts sa page.
- **Affiliate link sa unang comment.** Sa caption: "Link sa comments 👇". Mas maganda ito sa reach kaysa link sa caption.
- **Disclosure** sa bawat post (hal. "#ShopeeAffiliate" o "may commission ako dito") para malinaw sa audience.
- **Safety:** ang token at listahan ng pinapayagang Page ID ay para lang sa 2 affiliate page. Tatanggi ang agent na mag-post sa ibang Page ID.

### 6.4 Researcher
- Lingguhan. Gumagamit ng web search para pag-aralan ang top Shopee affiliate at faceless creators, pati AI content creators, sa bawat niche.
- Output: playbook na may hooks na gumagana, format at haba, dalas ng post, oras ng post, at trends. **Patterns lang, hindi kinokopya ang content.**
- Sinusunod ng Content Agent ang pinakabagong playbook.

## 7. Phases (pagkakasunod ng build)

1. **Office foundation:** dashboard, pages at settings, product upload. *Makikita mo agad at makakapag-upload ka na.*
2. **Video:** Remotion templates, script, voiceover, at draft na lumalabas sa dashboard. *Dito natin susubukan ang quality gamit ang totoong product mo.*
3. **Facebook connect:** Meta Developer app (sasamahan kita), secure token, test post, approval → post.
4. **Researcher + playbook.**
5. **Schedule + auto mode:** araw-araw na takbo; auto-post switch kada page.

## 8. Mga desisyon na ako ang pumili (pwede mong baguhin)

- Niche batay sa pangalan: TechTifeed.ph = gadgets/tech; Boodle Bahay.ph = home at kitchen.
- Dalas: **1 Reel kada araw kada page** sa simula. Napapalitan sa settings.
- Affiliate link sa unang comment, hindi sa caption.
- May disclosure line sa bawat post.
- Taglish, friendly ang default na tono.
- Approval muna bago mag-post. Naka-off ang auto mode sa simula.
- Ikaw ang mag-a-upload ng product photos (walang pagkuha mula sa Shopee).

## 9. Bukas para sa builder

- Eksaktong itsura at kulay ng dashboard at ng video style ng bawat page.
- Aling libreng TTS voice ang pinaka-natural (susubukan pa).
- Paano hahatiin ang token para sa 2 page (user token → page tokens), na iche-check sa Phase 3.
- Saan naka-store ang rendered videos (artifact assets kung kasya, kung hindi ay ibang storage).
