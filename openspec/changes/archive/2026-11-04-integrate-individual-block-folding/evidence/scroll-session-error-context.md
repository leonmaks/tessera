# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: session-restore.spec.ts >> session: long list restores scroll position
- Location: tests\e2e\session-restore.spec.ts:192:1

# Error details

```
Error: the scroll offset is part of the session payload

expect(received).toBeGreaterThan(expected)

Expected: > 0
Received:   0
```

# Page snapshot

```yaml
- generic [ref=e3]:
  - banner [ref=e4]:
    - generic [ref=e5]:
      - button "Показать/скрыть левый сайдбар" [expanded] [ref=e6] [cursor=pointer]
      - button "Назад" [ref=e9] [cursor=pointer]
      - button "Вперёд" [ref=e12] [cursor=pointer]
      - button "Поиск на панели" [ref=e15] [cursor=pointer]
    - status
    - generic [ref=e19]:
      - button "Ещё" [ref=e21] [cursor=pointer]
      - button "Показать/скрыть правый сайдбар" [disabled] [ref=e26]
  - generic [ref=e29]:
    - complementary [ref=e30]:
      - generic [ref=e31]:
        - link "▧ Tessera" [ref=e32] [cursor=pointer]:
          - /url: /journal
          - generic [ref=e33]: ▧
          - text: Tessera
        - generic [ref=e34]:
          - text: ⌕
          - textbox "Поиск" [ref=e35]:
            - /placeholder: Найти страницу или текст…
        - generic [ref=e36]:
          - generic [ref=e37]:
            - link "ЖУРНАЛ" [ref=e38] [cursor=pointer]:
              - /url: /journal
            - button "Открыть сегодняшний день" [ref=e39] [cursor=pointer]: Сегодня
          - generic [ref=e40]:
            - button "Предыдущий месяц" [ref=e41] [cursor=pointer]: ◀
            - generic [ref=e42]: октябрь 2026 г.
            - button "Следующий месяц" [ref=e43] [cursor=pointer]: ▶
          - group "Календарь журнала" [ref=e45]:
            - generic [ref=e46]: октябрь 2026 г.
            - generic [ref=e47]:
              - generic [ref=e48]: Пн
              - generic [ref=e49]: Вт
              - generic [ref=e50]: Ср
              - generic [ref=e51]: Чт
              - generic [ref=e52]: Пт
              - generic [ref=e53]: Сб
              - generic [ref=e54]: Вс
              - button "Открыть журнал за 01.10.2026" [ref=e58] [cursor=pointer]: "1"
              - button "Открыть журнал за 02.10.2026" [ref=e59] [cursor=pointer]: "2"
              - button "Открыть журнал за 03.10.2026" [ref=e60] [cursor=pointer]: "3"
              - button "Открыть журнал за 04.10.2026" [ref=e61] [cursor=pointer]: "4"
              - button "Открыть журнал за 05.10.2026" [ref=e62] [cursor=pointer]: "5"
              - button "Открыть журнал за 06.10.2026" [ref=e63] [cursor=pointer]: "6"
              - button "Открыть журнал за 07.10.2026" [ref=e64] [cursor=pointer]: "7"
              - button "Открыть журнал за 08.10.2026" [ref=e65] [cursor=pointer]: "8"
              - button "Открыть журнал за 09.10.2026" [ref=e66] [cursor=pointer]: "9"
              - button "Открыть журнал за 10.10.2026" [ref=e67] [cursor=pointer]: "10"
              - button "Открыть журнал за 11.10.2026" [ref=e68] [cursor=pointer]: "11"
              - button "Открыть журнал за 12.10.2026" [ref=e69] [cursor=pointer]: "12"
              - button "Открыть журнал за 13.10.2026" [ref=e70] [cursor=pointer]: "13"
              - button "Открыть журнал за 14.10.2026" [ref=e71] [cursor=pointer]: "14"
              - button "Открыть журнал за 15.10.2026" [ref=e72] [cursor=pointer]: "15"
              - button "Открыть журнал за 16.10.2026" [ref=e73] [cursor=pointer]: "16"
              - button "Открыть журнал за 17.10.2026" [ref=e74] [cursor=pointer]: "17"
              - button "Открыть журнал за 18.10.2026" [ref=e75] [cursor=pointer]: "18"
              - button "Открыть журнал за 19.10.2026" [ref=e76] [cursor=pointer]: "19"
              - button "Открыть журнал за 20.10.2026" [ref=e77] [cursor=pointer]: "20"
              - button "Открыть журнал за 21.10.2026" [ref=e78] [cursor=pointer]: "21"
              - button "Открыть журнал за 22.10.2026" [ref=e79] [cursor=pointer]: "22"
              - button "Открыть журнал за 23.10.2026" [ref=e80] [cursor=pointer]: "23"
              - button "Открыть журнал за 24.10.2026" [ref=e81] [cursor=pointer]: "24"
              - button "Открыть журнал за 25.10.2026" [ref=e82] [cursor=pointer]: "25"
              - button "Открыть журнал за 26.10.2026" [ref=e83] [cursor=pointer]: "26"
              - button "Открыть журнал за 27.10.2026" [ref=e84] [cursor=pointer]: "27"
              - button "Открыть журнал за 28.10.2026" [ref=e85] [cursor=pointer]: "28"
              - button "Открыть журнал за 29.10.2026" [ref=e86] [cursor=pointer]: "29"
              - button "Открыть журнал за 30.10.2026" [ref=e87] [cursor=pointer]: "30"
              - button "Открыть журнал за 31.10.2026" [ref=e88] [cursor=pointer]: "31"
        - generic [ref=e89]:
          - link "СТРАНИЦЫ" [ref=e90] [cursor=pointer]:
            - /url: /pages
          - generic [ref=e91]: "133"
        - navigation "Страницы" [ref=e92]:
          - link "▤ 2026-11-26" [ref=e93] [cursor=pointer]:
            - /url: /pages/5f88e548-a4eb-4eef-a009-43954124665b
            - generic [ref=e94]: ▤
            - text: 2026-11-26
          - link "▤ Геометрия 1791844655538" [ref=e95] [cursor=pointer]:
            - /url: /pages/a92cb000-593e-4f5c-93d2-553e8bd8af3d
            - generic [ref=e96]: ▤
            - text: Геометрия 1791844655538
          - link "▤ Геометрия 1791844661979" [ref=e97] [cursor=pointer]:
            - /url: /pages/3ad4702b-d555-4e4c-a013-a82eed54498e
            - generic [ref=e98]: ▤
            - text: Геометрия 1791844661979
          - link "▤ Меню 1791844605308" [ref=e99] [cursor=pointer]:
            - /url: /pages/538d659b-7d28-46d1-bc2d-99aa8382d66e
            - generic [ref=e100]: ▤
            - text: Меню 1791844605308
          - link "▤ Меню 1791844607309" [ref=e101] [cursor=pointer]:
            - /url: /pages/0bf73a72-b800-473c-8e82-46b02ba13aa2
            - generic [ref=e102]: ▤
            - text: Меню 1791844607309
          - link "▤ Меню 1791844609284" [ref=e103] [cursor=pointer]:
            - /url: /pages/4316dd72-2294-4c8f-953a-79c46b52854b
            - generic [ref=e104]: ▤
            - text: Меню 1791844609284
          - link "▤ Меню 1791844611635" [ref=e105] [cursor=pointer]:
            - /url: /pages/87335ec2-3026-40f5-a772-f45e451d821e
            - generic [ref=e106]: ▤
            - text: Меню 1791844611635
          - link "▤ Меню 1791844613813" [ref=e107] [cursor=pointer]:
            - /url: /pages/1ff31565-51e2-426a-bab6-39a4bbe29462
            - generic [ref=e108]: ▤
            - text: Меню 1791844613813
          - link "▤ Меню 1791844615837" [ref=e109] [cursor=pointer]:
            - /url: /pages/123222f6-0f90-4dfb-ba20-2510ec4a1e0f
            - generic [ref=e110]: ▤
            - text: Меню 1791844615837
          - link "▤ Меню 1791844619189" [ref=e111] [cursor=pointer]:
            - /url: /pages/3b8837b6-b5ec-4e9f-88aa-285923f51575
            - generic [ref=e112]: ▤
            - text: Меню 1791844619189
          - link "▤ Меню 1791844626199" [ref=e113] [cursor=pointer]:
            - /url: /pages/2e2d2186-bc3c-409c-925e-1d9d1aef93d9
            - generic [ref=e114]: ▤
            - text: Меню 1791844626199
          - link "▤ Меню 1791844628475" [ref=e115] [cursor=pointer]:
            - /url: /pages/d104cba4-e406-47ff-bea5-39d7de33884f
            - generic [ref=e116]: ▤
            - text: Меню 1791844628475
          - link "▤ Меню 1791844630709" [ref=e117] [cursor=pointer]:
            - /url: /pages/18fbedce-f766-400c-8443-75e45ee1e884
            - generic [ref=e118]: ▤
            - text: Меню 1791844630709
          - link "▤ Меню 1791844632663" [ref=e119] [cursor=pointer]:
            - /url: /pages/2d7d1914-0724-486a-829e-def8ea9f67be
            - generic [ref=e120]: ▤
            - text: Меню 1791844632663
          - link "▤ Меню 1791844634764" [ref=e121] [cursor=pointer]:
            - /url: /pages/e442675f-7569-4360-99bb-ff9686bd4e16
            - generic [ref=e122]: ▤
            - text: Меню 1791844634764
          - link "▤ Меню 1791844637106" [ref=e123] [cursor=pointer]:
            - /url: /pages/df80fa73-412a-4621-93ef-62629fa98671
            - generic [ref=e124]: ▤
            - text: Меню 1791844637106
          - link "▤ Меню 1791844639238" [ref=e125] [cursor=pointer]:
            - /url: /pages/3eb9b3ba-5709-4ee9-971d-1147cb5b2601
            - generic [ref=e126]: ▤
            - text: Меню 1791844639238
          - link "▤ Меню 1791844641306" [ref=e127] [cursor=pointer]:
            - /url: /pages/40156a12-38a7-4b41-b1ec-853aae652d51
            - generic [ref=e128]: ▤
            - text: Меню 1791844641306
          - link "▤ Меню 1791844643606" [ref=e129] [cursor=pointer]:
            - /url: /pages/1a52222c-2d70-408f-9a54-e4264ea64c1e
            - generic [ref=e130]: ▤
            - text: Меню 1791844643606
          - link "▤ Меню 1791844645831" [ref=e131] [cursor=pointer]:
            - /url: /pages/9f56f0ad-0fdc-4e59-b81c-05ebdfa252f5
            - generic [ref=e132]: ▤
            - text: Меню 1791844645831
          - link "▤ Меню 1791844648468" [ref=e133] [cursor=pointer]:
            - /url: /pages/474cd764-5995-42cc-821c-ed4e679e24d4
            - generic [ref=e134]: ▤
            - text: Меню 1791844648468
          - link "▤ Меню 1791844650790" [ref=e135] [cursor=pointer]:
            - /url: /pages/d9e4e087-4696-4e8e-b7cf-e04eaf0b3b85
            - generic [ref=e136]: ▤
            - text: Меню 1791844650790
          - link "▤ Меню 1791844652931" [ref=e137] [cursor=pointer]:
            - /url: /pages/b444c6e0-6c87-4a1f-8fd6-53299acb2500
            - generic [ref=e138]: ▤
            - text: Меню 1791844652931
          - link "▤ Меню 1791844659560" [ref=e139] [cursor=pointer]:
            - /url: /pages/f6754e15-e7c3-46dd-aca5-932d675ab841
            - generic [ref=e140]: ▤
            - text: Меню 1791844659560
          - link "▤ Меню 1791844666760" [ref=e141] [cursor=pointer]:
            - /url: /pages/9bcd55ad-edf7-4b88-89b4-f7f4314399d4
            - generic [ref=e142]: ▤
            - text: Меню 1791844666760
          - link "▤ Обычная для ленты 1791844789177" [ref=e143] [cursor=pointer]:
            - /url: /pages/cb34a7bb-c60c-4964-8a18-a28380fc86be
            - generic [ref=e144]: ▤
            - text: Обычная для ленты 1791844789177
          - link "▤ Пустая обычная 1791844775110" [ref=e145] [cursor=pointer]:
            - /url: /pages/18aec591-9d67-4b42-bd1b-16e6a096426c
            - generic [ref=e146]: ▤
            - text: Пустая обычная 1791844775110
          - link "▤ Резерв не нужен 1791844807048" [ref=e147] [cursor=pointer]:
            - /url: /pages/57838c66-1a1b-48ab-b172-930880d71e95
            - generic [ref=e148]: ▤
            - text: Резерв не нужен 1791844807048
          - link "▤ Страница для истории 1791844799564" [ref=e149] [cursor=pointer]:
            - /url: /pages/ae78fc28-5749-42aa-b894-dced30be8077
            - generic [ref=e150]: ▤
            - text: Страница для истории 1791844799564
          - link "▤ Структура 1791844492936" [ref=e151] [cursor=pointer]:
            - /url: /pages/ce6bce8f-baff-40f6-a84e-3afade3e8f5b
            - generic [ref=e152]: ▤
            - text: Структура 1791844492936
          - link "▤ Структура 1791844495062" [ref=e153] [cursor=pointer]:
            - /url: /pages/e3c597e8-3897-4c46-8632-47950e4f1601
            - generic [ref=e154]: ▤
            - text: Структура 1791844495062
          - link "▤ Структура 1791844497691" [ref=e155] [cursor=pointer]:
            - /url: /pages/4d56d0de-590f-4f27-8278-d1beef64cd57
            - generic [ref=e156]: ▤
            - text: Структура 1791844497691
          - link "▤ Структура 1791844499721" [ref=e157] [cursor=pointer]:
            - /url: /pages/2a716490-4293-4512-80d8-72584c1db86a
            - generic [ref=e158]: ▤
            - text: Структура 1791844499721
          - link "▤ Структура 1791844502147" [ref=e159] [cursor=pointer]:
            - /url: /pages/bdb4fd2c-102c-4d19-bdeb-f8b3e7f0430b
            - generic [ref=e160]: ▤
            - text: Структура 1791844502147
          - link "▤ Структура 1791844503923" [ref=e161] [cursor=pointer]:
            - /url: /pages/8eaeb81a-ace3-4644-83c4-784b5c1c2fec
            - generic [ref=e162]: ▤
            - text: Структура 1791844503923
          - link "▤ Структура 1791844505648" [ref=e163] [cursor=pointer]:
            - /url: /pages/3d74ddb2-5a4c-4ceb-a6b6-9b10ca98021c
            - generic [ref=e164]: ▤
            - text: Структура 1791844505648
          - link "▤ Структура 1791844508223" [ref=e165] [cursor=pointer]:
            - /url: /pages/292086c4-86a5-4e7f-92c6-5e00c92e1004
            - generic [ref=e166]: ▤
            - text: Структура 1791844508223
          - link "▤ Структура 1791844509786" [ref=e167] [cursor=pointer]:
            - /url: /pages/9aa4cc2a-2abd-4c35-bb8e-49e39856f6f4
            - generic [ref=e168]: ▤
            - text: Структура 1791844509786
          - link "▤ Структура 1791844512092" [ref=e169] [cursor=pointer]:
            - /url: /pages/051cb170-e110-43b4-83ae-75e38980ee94
            - generic [ref=e170]: ▤
            - text: Структура 1791844512092
          - link "▤ Структура 1791844514513" [ref=e171] [cursor=pointer]:
            - /url: /pages/c59e66ef-5d71-40d5-b160-1f28c047a69b
            - generic [ref=e172]: ▤
            - text: Структура 1791844514513
          - link "▤ Структура 1791844517712" [ref=e173] [cursor=pointer]:
            - /url: /pages/a38394a4-659c-4619-a17c-2dd2a6799402
            - generic [ref=e174]: ▤
            - text: Структура 1791844517712
          - link "▤ Структура 1791844520220" [ref=e175] [cursor=pointer]:
            - /url: /pages/974f1bbd-9e6e-41e8-835a-e7295442a9f0
            - generic [ref=e176]: ▤
            - text: Структура 1791844520220
          - link "▤ Фоновая правка 1791844726368" [ref=e177] [cursor=pointer]:
            - /url: /pages/967e1dd3-5f86-48ea-9c24-63041dcea3e0
            - generic [ref=e178]: ▤
            - text: Фоновая правка 1791844726368
          - link "▤ Формат Ж 1791844522094" [ref=e179] [cursor=pointer]:
            - /url: /pages/58c0d5bc-795a-4646-9399-f8d40d42a08c
            - generic [ref=e180]: ▤
            - text: Формат Ж 1791844522094
          - link "▤ Формат Инъекция 1791844529483" [ref=e181] [cursor=pointer]:
            - /url: /pages/a1abd2c0-3a82-4de0-9dc9-0c8bad63ba1d
            - generic [ref=e182]: ▤
            - text: Формат Инъекция 1791844529483
          - link "▤ Формат К 1791844523876" [ref=e183] [cursor=pointer]:
            - /url: /pages/9546c442-ba27-41d7-925a-721d6f4162c2
            - generic [ref=e184]: ▤
            - text: Формат К 1791844523876
          - link "▤ Формат Строки 1791844527643" [ref=e185] [cursor=pointer]:
            - /url: /pages/fa11c21f-8f55-45d0-9d62-107d595e0e5e
            - generic [ref=e186]: ▤
            - text: Формат Строки 1791844527643
          - link "▤ Формат H1 1791844525725" [ref=e187] [cursor=pointer]:
            - /url: /pages/934695c9-b090-4f05-9ae5-6afce368e062
            - generic [ref=e188]: ▤
            - text: Формат H1 1791844525725
          - link "▤ AutosaveCoalesce 1791844411285" [ref=e189] [cursor=pointer]:
            - /url: /pages/ee87afd6-cb14-4009-861d-2b1cdf184ed5
            - generic [ref=e190]: ▤
            - text: AutosaveCoalesce 1791844411285
          - link "▤ AutosavePause 1791844406817" [ref=e191] [cursor=pointer]:
            - /url: /pages/100514e5-0e22-4515-9ecd-4562f9886766
            - generic [ref=e192]: ▤
            - text: AutosavePause 1791844406817
          - link "▤ CaretAutosave 1791844588036" [ref=e193] [cursor=pointer]:
            - /url: /pages/cd1ec3fc-2264-4e40-944f-e7f26dd7b3bc
            - generic [ref=e194]: ▤
            - text: CaretAutosave 1791844588036
          - link "▤ CaretAutosaveActivation 1791844541479" [ref=e195] [cursor=pointer]:
            - /url: /pages/b97087f2-ccc3-4bf4-8b2e-ccc2a85535bd
            - generic [ref=e196]: ▤
            - text: CaretAutosaveActivation 1791844541479
          - link "▤ CaretClick 1791844595107" [ref=e197] [cursor=pointer]:
            - /url: /pages/db79cb92-9d83-4641-98a3-bf037484c51a
            - generic [ref=e198]: ▤
            - text: CaretClick 1791844595107
          - link "▤ CaretForeign 1791844563918" [ref=e199] [cursor=pointer]:
            - /url: /pages/58e58f6f-e3a5-4ce9-8915-362ad9151d2b
            - generic [ref=e200]: ▤
            - text: CaretForeign 1791844563918
          - link "▤ CaretHardBreak 1791844546364" [ref=e201] [cursor=pointer]:
            - /url: /pages/1e7b558d-e85a-43df-8276-e6c117d851c2
            - generic [ref=e202]: ▤
            - text: CaretHardBreak 1791844546364
          - link "▤ CaretHeels 1791844574074" [ref=e203] [cursor=pointer]:
            - /url: /pages/3430e4b1-1494-4184-b71b-465d4d81ee29
            - generic [ref=e204]: ▤
            - text: CaretHeels 1791844574074
          - link "▤ CaretJump 1791844597042" [ref=e205] [cursor=pointer]:
            - /url: /pages/7eafe23c-475e-4ee2-b52d-cbd422e9fbce
            - generic [ref=e206]: ▤
            - text: CaretJump 1791844597042
          - link "▤ CaretPoll 1791844534185" [ref=e207] [cursor=pointer]:
            - /url: /pages/35c4f3ad-00c6-43b6-8209-06052594b5d7
            - generic [ref=e208]: ▤
            - text: CaretPoll 1791844534185
          - link "▤ CaretRapid 1791844581211" [ref=e209] [cursor=pointer]:
            - /url: /pages/9d9fb18b-186d-4a1a-8d1c-ee14511b094d
            - generic [ref=e210]: ▤
            - text: CaretRapid 1791844581211
          - link "▤ Collapse 1791844671910" [ref=e211] [cursor=pointer]:
            - /url: /pages/0cca5069-e314-4695-bcae-6c737829c726
            - generic [ref=e212]: ▤
            - text: Collapse 1791844671910
          - link "▤ Folding 16edfdf4-7098-4d6b-929b-15a69851ed7f" [ref=e213] [cursor=pointer]:
            - /url: /pages/f1e978da-d686-4423-8bf7-46734622e003
            - generic [ref=e214]: ▤
            - text: Folding 16edfdf4-7098-4d6b-929b-15a69851ed7f
          - link "▤ Folding 2741ea97-a448-4b4e-af21-41e408832d04" [ref=e215] [cursor=pointer]:
            - /url: /pages/58b85ee0-dcec-46fc-b8b1-e62cfbd64b56
            - generic [ref=e216]: ▤
            - text: Folding 2741ea97-a448-4b4e-af21-41e408832d04
          - link "▤ Folding 2a2cfc4c-542d-493d-8587-acb1c737edc0" [ref=e217] [cursor=pointer]:
            - /url: /pages/94b7eefa-3cda-453c-8f7e-8e48a9b59396
            - generic [ref=e218]: ▤
            - text: Folding 2a2cfc4c-542d-493d-8587-acb1c737edc0
          - link "▤ Folding 2b6ef706-2929-4800-8086-2544c961e002" [ref=e219] [cursor=pointer]:
            - /url: /pages/0546f9bb-e618-45c0-abfa-d9fc69b32c6e
            - generic [ref=e220]: ▤
            - text: Folding 2b6ef706-2929-4800-8086-2544c961e002
          - link "▤ Folding 35f01317-6ba5-4e73-a446-6dd3c40f881b" [ref=e221] [cursor=pointer]:
            - /url: /pages/0f9caa01-99f6-4eaa-8042-00c50892cc4d
            - generic [ref=e222]: ▤
            - text: Folding 35f01317-6ba5-4e73-a446-6dd3c40f881b
          - link "▤ Folding 3fcc808c-7992-46d2-9bbd-7d180d0632c2" [ref=e223] [cursor=pointer]:
            - /url: /pages/c04c4679-ac2e-4ade-aea7-006bf3ee491f
            - generic [ref=e224]: ▤
            - text: Folding 3fcc808c-7992-46d2-9bbd-7d180d0632c2
          - link "▤ Folding 4da88fa1-ad12-419c-b564-8638f5af2350" [ref=e225] [cursor=pointer]:
            - /url: /pages/9e86a554-5137-448a-b7d7-94a75366c490
            - generic [ref=e226]: ▤
            - text: Folding 4da88fa1-ad12-419c-b564-8638f5af2350
          - link "▤ Folding 537a85e5-4692-4f95-a1e5-8a8b7bcda1df" [ref=e227] [cursor=pointer]:
            - /url: /pages/01b5ffa9-4756-4a40-bd54-4b7f43a9dc39
            - generic [ref=e228]: ▤
            - text: Folding 537a85e5-4692-4f95-a1e5-8a8b7bcda1df
          - link "▤ Folding 611e19b7-f544-4def-a5bf-14beb6e61d16" [ref=e229] [cursor=pointer]:
            - /url: /pages/d3c81cd6-752f-4643-afe2-0ba322c55e7f
            - generic [ref=e230]: ▤
            - text: Folding 611e19b7-f544-4def-a5bf-14beb6e61d16
          - link "▤ Folding 613ba814-978f-4ce6-917f-9484fbff4f40" [ref=e231] [cursor=pointer]:
            - /url: /pages/1cd8fd26-dce5-408b-85db-21d49dec38dd
            - generic [ref=e232]: ▤
            - text: Folding 613ba814-978f-4ce6-917f-9484fbff4f40
          - link "▤ Folding 636ca574-d436-4d63-8d79-db4f17b61223" [ref=e233] [cursor=pointer]:
            - /url: /pages/b2b817db-712b-4e4f-95da-4e495767d66d
            - generic [ref=e234]: ▤
            - text: Folding 636ca574-d436-4d63-8d79-db4f17b61223
          - link "▤ Folding 66bbd633-97e4-4c58-b099-f3d9b0c49dd6" [ref=e235] [cursor=pointer]:
            - /url: /pages/9265054b-b4d4-4cf0-a801-933d5866db2e
            - generic [ref=e236]: ▤
            - text: Folding 66bbd633-97e4-4c58-b099-f3d9b0c49dd6
          - link "▤ Folding 66efb2eb-911b-4da5-8fc3-dc0dcf6be380" [ref=e237] [cursor=pointer]:
            - /url: /pages/fe367cfa-a0b2-4199-a291-8ef9632d597e
            - generic [ref=e238]: ▤
            - text: Folding 66efb2eb-911b-4da5-8fc3-dc0dcf6be380
          - link "▤ Folding 706b17ed-e492-4d76-93b4-f5b075499c27" [ref=e239] [cursor=pointer]:
            - /url: /pages/be07c7be-a502-4677-9132-64b154027fba
            - generic [ref=e240]: ▤
            - text: Folding 706b17ed-e492-4d76-93b4-f5b075499c27
          - link "▤ Folding 75fbeac2-1d90-44ee-b806-274034b4314b" [ref=e241] [cursor=pointer]:
            - /url: /pages/fcddfd13-55f8-4417-8bbf-860622ab8916
            - generic [ref=e242]: ▤
            - text: Folding 75fbeac2-1d90-44ee-b806-274034b4314b
          - link "▤ Folding 8c8d7868-9109-46b7-947e-c6f24e8865cb" [ref=e243] [cursor=pointer]:
            - /url: /pages/7838c94b-a47f-4eca-a2dd-c6e4f0bb4cf4
            - generic [ref=e244]: ▤
            - text: Folding 8c8d7868-9109-46b7-947e-c6f24e8865cb
          - link "▤ Folding 9264e234-03bf-4e2d-a9d4-3226f9c7ae4b" [ref=e245] [cursor=pointer]:
            - /url: /pages/dbf44f05-e001-44ff-b5b0-8741f5c8ba60
            - generic [ref=e246]: ▤
            - text: Folding 9264e234-03bf-4e2d-a9d4-3226f9c7ae4b
          - link "▤ Folding 9e9ce3c6-9a55-4d6d-82cc-a44caaae8c2e" [ref=e247] [cursor=pointer]:
            - /url: /pages/7594717c-3741-4a03-89b7-a3dbfc123d19
            - generic [ref=e248]: ▤
            - text: Folding 9e9ce3c6-9a55-4d6d-82cc-a44caaae8c2e
          - link "▤ Folding afce5b63-9df4-41b1-bf9c-544368ce2757" [ref=e249] [cursor=pointer]:
            - /url: /pages/7bb8aa57-dd9c-4776-8e57-ee17dd3592df
            - generic [ref=e250]: ▤
            - text: Folding afce5b63-9df4-41b1-bf9c-544368ce2757
          - link "▤ Folding c6df34c9-abf6-40e9-abab-42b0df2c3e2b" [ref=e251] [cursor=pointer]:
            - /url: /pages/e7d40cce-f49a-42a9-876f-0b7c977baf4e
            - generic [ref=e252]: ▤
            - text: Folding c6df34c9-abf6-40e9-abab-42b0df2c3e2b
          - link "▤ Folding d9b930ed-1e0c-4253-ae61-b7b8df92b433" [ref=e253] [cursor=pointer]:
            - /url: /pages/859e839c-096f-4c14-bce9-b07fad1ebfc6
            - generic [ref=e254]: ▤
            - text: Folding d9b930ed-1e0c-4253-ae61-b7b8df92b433
          - link "▤ Folding de256bc5-ff9f-4735-a749-058e6fb763a9" [ref=e255] [cursor=pointer]:
            - /url: /pages/69f11e53-a6e1-4e7a-b37e-b75dd0b6428d
            - generic [ref=e256]: ▤
            - text: Folding de256bc5-ff9f-4735-a749-058e6fb763a9
          - link "▤ Folding e71bd774-db00-4308-b5d5-7b6cfe5f85cb" [ref=e257] [cursor=pointer]:
            - /url: /pages/aa2c466f-a983-4ad8-bab8-446bfc45e2aa
            - generic [ref=e258]: ▤
            - text: Folding e71bd774-db00-4308-b5d5-7b6cfe5f85cb
          - link "▤ Folding fcc89f6a-ecab-4add-8ec8-2c46a1d6eef6" [ref=e259] [cursor=pointer]:
            - /url: /pages/1886784d-a91e-41a2-86dd-4f5161611c16
            - generic [ref=e260]: ▤
            - text: Folding fcc89f6a-ecab-4add-8ec8-2c46a1d6eef6
          - link "▤ HeadingSave 1791844820797" [ref=e261] [cursor=pointer]:
            - /url: /pages/c7d25946-671b-4d69-aab9-9a56e94bf6f9
            - generic [ref=e262]: ▤
            - text: HeadingSave 1791844820797
          - link "▤ InteriorBackspace 1791844684190" [ref=e263] [cursor=pointer]:
            - /url: /pages/f1c2c8e7-cd71-459e-896c-36934c79ed0d
            - generic [ref=e264]: ▤
            - text: InteriorBackspace 1791844684190
          - link "▤ InteriorDelete 1791844680916" [ref=e265] [cursor=pointer]:
            - /url: /pages/7337a3bd-c135-4dec-9a3e-55eea11eca89
            - generic [ref=e266]: ▤
            - text: InteriorDelete 1791844680916
          - link "▤ InteriorInsert 1791844687279" [ref=e267] [cursor=pointer]:
            - /url: /pages/7f40496a-f58d-4898-9e50-a2ea241ba39a
            - generic [ref=e268]: ▤
            - text: InteriorInsert 1791844687279
          - link "▤ KeepWhileEditing 1791844677828" [ref=e269] [cursor=pointer]:
            - /url: /pages/d30be79c-297d-4983-a8cf-4e77e7a08139
            - generic [ref=e270]: ▤
            - text: KeepWhileEditing 1791844677828
          - link "▤ LayoutScroll 1791844483683" [ref=e271] [cursor=pointer]:
            - /url: /pages/da484977-d4d1-4ec5-bdc0-9063c1f7b8e6
            - generic [ref=e272]: ▤
            - text: LayoutScroll 1791844483683
          - link "▤ LayoutWidth 1791844489285" [ref=e273] [cursor=pointer]:
            - /url: /pages/776609ea-ab99-4a70-af04-926caa9e1a64
            - generic [ref=e274]: ▤
            - text: LayoutWidth 1791844489285
          - link "▤ OpaqueView 1791844817916" [ref=e275] [cursor=pointer]:
            - /url: /pages/3d709a23-2123-4233-ba94-24f5b12b8557
            - generic [ref=e276]: ▤
            - text: OpaqueView 1791844817916
          - link "▤ Portable Notes" [ref=e277] [cursor=pointer]:
            - /url: /pages/a2eb8c26-ab08-4d06-9606-49b751cc5467
            - generic [ref=e278]: ▤
            - text: Portable Notes
          - link "▤ RejectedSave 1791844815548" [ref=e279] [cursor=pointer]:
            - /url: /pages/48f1227e-3802-4792-8f5b-22172381d7c9
            - generic [ref=e280]: ▤
            - text: RejectedSave 1791844815548
          - link "▤ Reopen 1791844690390" [ref=e281] [cursor=pointer]:
            - /url: /pages/c6d64d15-de15-42d2-ae4c-643728ced602
            - generic [ref=e282]: ▤
            - text: Reopen 1791844690390
          - link "▤ SessionDraft 1791844828373" [ref=e283] [cursor=pointer]:
            - /url: /pages/cd9bf158-2e88-45f0-8f59-b20064dfb4ef
            - generic [ref=e284]: ▤
            - text: SessionDraft 1791844828373
          - link "▤ SessionScroll 1791844832202" [ref=e285] [cursor=pointer]:
            - /url: /pages/6a3fa598-e98e-48f2-ade8-82d4d94113bf
            - generic [ref=e286]: ▤
            - text: SessionScroll 1791844832202
          - link "▤ SessionView 1791844824215" [ref=e287] [cursor=pointer]:
            - /url: /pages/149881e3-9ac7-4e5c-ab4a-56ff9f9707d9
            - generic [ref=e288]: ▤
            - text: SessionView 1791844824215
          - link "▤ SettleOnActivate 1791844674830" [ref=e289] [cursor=pointer]:
            - /url: /pages/897bed4b-ddf9-4179-a5fa-b22c0ab7e3b1
            - generic [ref=e290]: ▤
            - text: SettleOnActivate 1791844674830
          - link "▤ ShellBar 1791844372925" [ref=e291] [cursor=pointer]:
            - /url: /pages/4b77ff40-4cc0-44b8-8796-65fad46a6fe7
            - generic [ref=e292]: ▤
            - text: ShellBar 1791844372925
          - link "▤ ShellDay 1791844375377" [ref=e293] [cursor=pointer]:
            - /url: /pages/14408821-8916-4152-8b72-eb0dcf4b16c0
            - generic [ref=e294]: ▤
            - text: ShellDay 1791844375377
          - link "▤ ShellHistory 1791844386071" [ref=e295] [cursor=pointer]:
            - /url: /pages/6ec18a8e-1156-40fb-b0a4-2e6017b84181
            - generic [ref=e296]: ▤
            - text: ShellHistory 1791844386071
          - link "▤ ShellMenu 1791844402901" [ref=e297] [cursor=pointer]:
            - /url: /pages/26dc52d4-d34b-42eb-ad9b-c9fa29d4edf0
            - generic [ref=e298]: ▤
            - text: ShellMenu 1791844402901
          - link "▤ ShellScroll 1791844388138" [ref=e299] [cursor=pointer]:
            - /url: /pages/89f82d02-23b6-4cfb-9650-66c4f1ea85a2
            - generic [ref=e300]: ▤
            - text: ShellScroll 1791844388138
          - link "▤ ShellScroll 1791844388138 nav 0" [ref=e301] [cursor=pointer]:
            - /url: /pages/e93362bb-1e7a-4ee0-b33f-8be0055c6d23
            - generic [ref=e302]: ▤
            - text: ShellScroll 1791844388138 nav 0
          - link "▤ ShellScroll 1791844388138 nav 1" [ref=e303] [cursor=pointer]:
            - /url: /pages/47be5cf9-b674-40af-9686-de38fd1e8c25
            - generic [ref=e304]: ▤
            - text: ShellScroll 1791844388138 nav 1
          - link "▤ ShellScroll 1791844388138 nav 10" [ref=e305] [cursor=pointer]:
            - /url: /pages/96e43c4c-4eaa-469b-80b7-172cf33eccf1
            - generic [ref=e306]: ▤
            - text: ShellScroll 1791844388138 nav 10
          - link "▤ ShellScroll 1791844388138 nav 11" [ref=e307] [cursor=pointer]:
            - /url: /pages/6c05b40e-793d-45e2-93e8-c9c9c335b4ee
            - generic [ref=e308]: ▤
            - text: ShellScroll 1791844388138 nav 11
          - link "▤ ShellScroll 1791844388138 nav 12" [ref=e309] [cursor=pointer]:
            - /url: /pages/62db76be-fdf8-43c3-969a-94adf2c8056f
            - generic [ref=e310]: ▤
            - text: ShellScroll 1791844388138 nav 12
          - link "▤ ShellScroll 1791844388138 nav 13" [ref=e311] [cursor=pointer]:
            - /url: /pages/c8cf3989-16f1-441c-a1a8-cfb2f6334a46
            - generic [ref=e312]: ▤
            - text: ShellScroll 1791844388138 nav 13
          - link "▤ ShellScroll 1791844388138 nav 14" [ref=e313] [cursor=pointer]:
            - /url: /pages/85cd8455-6e25-4fd3-9faf-8353889adb46
            - generic [ref=e314]: ▤
            - text: ShellScroll 1791844388138 nav 14
          - link "▤ ShellScroll 1791844388138 nav 15" [ref=e315] [cursor=pointer]:
            - /url: /pages/ef2ec67c-77c9-4c0a-b492-bf9179bb566a
            - generic [ref=e316]: ▤
            - text: ShellScroll 1791844388138 nav 15
          - link "▤ ShellScroll 1791844388138 nav 16" [ref=e317] [cursor=pointer]:
            - /url: /pages/f3e913cd-4e59-4939-9797-71ec1cb823ee
            - generic [ref=e318]: ▤
            - text: ShellScroll 1791844388138 nav 16
          - link "▤ ShellScroll 1791844388138 nav 17" [ref=e319] [cursor=pointer]:
            - /url: /pages/4100e768-b5be-41b2-b52c-9eb371818426
            - generic [ref=e320]: ▤
            - text: ShellScroll 1791844388138 nav 17
          - link "▤ ShellScroll 1791844388138 nav 18" [ref=e321] [cursor=pointer]:
            - /url: /pages/40e19fbc-471b-4448-9c11-c8b6bdb9839a
            - generic [ref=e322]: ▤
            - text: ShellScroll 1791844388138 nav 18
          - link "▤ ShellScroll 1791844388138 nav 19" [ref=e323] [cursor=pointer]:
            - /url: /pages/9e458c03-2566-48f3-bed5-a7010c50add8
            - generic [ref=e324]: ▤
            - text: ShellScroll 1791844388138 nav 19
          - link "▤ ShellScroll 1791844388138 nav 2" [ref=e325] [cursor=pointer]:
            - /url: /pages/1684b1d6-c5f5-4dcb-a62b-ea74db89ad25
            - generic [ref=e326]: ▤
            - text: ShellScroll 1791844388138 nav 2
          - link "▤ ShellScroll 1791844388138 nav 20" [ref=e327] [cursor=pointer]:
            - /url: /pages/69958b74-895a-4fee-bb80-2dd0d20678d7
            - generic [ref=e328]: ▤
            - text: ShellScroll 1791844388138 nav 20
          - link "▤ ShellScroll 1791844388138 nav 21" [ref=e329] [cursor=pointer]:
            - /url: /pages/bf797967-4a47-4f5a-be6e-52e264fa38f1
            - generic [ref=e330]: ▤
            - text: ShellScroll 1791844388138 nav 21
          - link "▤ ShellScroll 1791844388138 nav 22" [ref=e331] [cursor=pointer]:
            - /url: /pages/9d5d02f1-fecf-463f-8d87-12c0f2b2e4b7
            - generic [ref=e332]: ▤
            - text: ShellScroll 1791844388138 nav 22
          - link "▤ ShellScroll 1791844388138 nav 23" [ref=e333] [cursor=pointer]:
            - /url: /pages/c88936f0-afc0-42ff-bd6a-a9dc1bfd9035
            - generic [ref=e334]: ▤
            - text: ShellScroll 1791844388138 nav 23
          - link "▤ ShellScroll 1791844388138 nav 24" [ref=e335] [cursor=pointer]:
            - /url: /pages/77126b17-dd4e-43e4-918c-d1e422f7cb03
            - generic [ref=e336]: ▤
            - text: ShellScroll 1791844388138 nav 24
          - link "▤ ShellScroll 1791844388138 nav 3" [ref=e337] [cursor=pointer]:
            - /url: /pages/c7b3b95f-5bb3-41cd-816a-973b45484e7c
            - generic [ref=e338]: ▤
            - text: ShellScroll 1791844388138 nav 3
          - link "▤ ShellScroll 1791844388138 nav 4" [ref=e339] [cursor=pointer]:
            - /url: /pages/f8f616dc-330a-46de-9a91-c5385d5ccd93
            - generic [ref=e340]: ▤
            - text: ShellScroll 1791844388138 nav 4
          - link "▤ ShellScroll 1791844388138 nav 5" [ref=e341] [cursor=pointer]:
            - /url: /pages/ec2aad5b-5319-4223-9c19-22d00f316825
            - generic [ref=e342]: ▤
            - text: ShellScroll 1791844388138 nav 5
          - link "▤ ShellScroll 1791844388138 nav 6" [ref=e343] [cursor=pointer]:
            - /url: /pages/72219496-d343-4e9a-954f-40bde0fe8156
            - generic [ref=e344]: ▤
            - text: ShellScroll 1791844388138 nav 6
          - link "▤ ShellScroll 1791844388138 nav 7" [ref=e345] [cursor=pointer]:
            - /url: /pages/d7121e66-331d-4af5-8213-b96325c79610
            - generic [ref=e346]: ▤
            - text: ShellScroll 1791844388138 nav 7
          - link "▤ ShellScroll 1791844388138 nav 8" [ref=e347] [cursor=pointer]:
            - /url: /pages/a271064e-0751-4c9b-b7a2-f5e7dba73c56
            - generic [ref=e348]: ▤
            - text: ShellScroll 1791844388138 nav 8
          - link "▤ ShellScroll 1791844388138 nav 9" [ref=e349] [cursor=pointer]:
            - /url: /pages/43a5a8d0-aef9-4e60-b038-3c296463b027
            - generic [ref=e350]: ▤
            - text: ShellScroll 1791844388138 nav 9
          - link "▤ ShellSearch 1791844381063" [ref=e351] [cursor=pointer]:
            - /url: /pages/5ad9ea8f-bc05-4075-9135-310b8965dffd
            - generic [ref=e352]: ▤
            - text: ShellSearch 1791844381063
          - link "▤ ShellSlide 1791844377402" [ref=e353] [cursor=pointer]:
            - /url: /pages/4d264bce-3b43-4ab4-b073-e25001e717f3
            - generic [ref=e354]: ▤
            - text: ShellSlide 1791844377402
          - link "▤ ShortcutGuard 1791844812705" [ref=e355] [cursor=pointer]:
            - /url: /pages/a1d42256-edc7-4feb-ae27-40195a81eef5
            - generic [ref=e356]: ▤
            - text: ShortcutGuard 1791844812705
          - link "▤ Split 1791844669193" [ref=e357] [cursor=pointer]:
            - /url: /pages/d9ad43e1-9802-446b-bdb1-aa88cdd416f9
            - generic [ref=e358]: ▤
            - text: Split 1791844669193
        - generic [ref=e359]:
          - textbox "Название новой страницы" [ref=e360]:
            - /placeholder: Новая страница…
          - button "Создать страницу" [disabled] [ref=e361]: +
    - separator "Изменить ширину боковой панели" [ref=e362]
    - main [ref=e363]:
      - article [ref=e364]:
        - generic [ref=e365]:
          - link "Страницы" [ref=e366] [cursor=pointer]:
            - /url: /pages
          - text: / SessionScroll 1791844832202
        - textbox "Название страницы" [ref=e367]: SessionScroll 1791844832202
        - generic [ref=e368]:
          - button "↶ Отменить" [ref=e369] [cursor=pointer]
          - button "↷ Повторить" [disabled] [ref=e370]
        - generic "Блоки страницы" [ref=e371]:
          - generic [ref=e372]:
            - button "Свернуть блок" [disabled] [ref=e373]
            - button "Выбрать блок" [ref=e374]: •
            - generic [ref=e375]:
              - textbox "Текст блока" [ref=e376]
              - button "Развернуть блок на весь экран" [ref=e377] [cursor=pointer]: ⛶
          - generic [ref=e378]:
            - button "Свернуть блок" [disabled] [ref=e379]
            - button "Выбрать блок" [ref=e380]: •
            - generic [ref=e381]:
              - textbox "Текст блока" [ref=e382]
              - button "Развернуть блок на весь экран" [ref=e383] [cursor=pointer]: ⛶
          - generic [ref=e384]:
            - button "Свернуть блок" [disabled] [ref=e385]
            - button "Выбрать блок" [ref=e386]: •
            - generic [ref=e387]:
              - textbox "Текст блока" [ref=e388]
              - button "Развернуть блок на весь экран" [ref=e389] [cursor=pointer]: ⛶
          - generic [ref=e390]:
            - button "Свернуть блок" [disabled] [ref=e391]
            - button "Выбрать блок" [ref=e392]: •
            - generic [ref=e393]:
              - textbox "Текст блока" [ref=e394]
              - button "Развернуть блок на весь экран" [ref=e395] [cursor=pointer]: ⛶
          - generic [ref=e396]:
            - button "Свернуть блок" [disabled] [ref=e397]
            - button "Выбрать блок" [ref=e398]: •
            - generic [ref=e399]:
              - textbox "Текст блока" [ref=e400]
              - button "Развернуть блок на весь экран" [ref=e401] [cursor=pointer]: ⛶
          - generic [ref=e402]:
            - button "Свернуть блок" [disabled] [ref=e403]
            - button "Выбрать блок" [ref=e404]: •
            - generic [ref=e405]:
              - textbox "Текст блока" [ref=e406]
              - button "Развернуть блок на весь экран" [ref=e407] [cursor=pointer]: ⛶
          - generic [ref=e408]:
            - button "Свернуть блок" [disabled] [ref=e409]
            - button "Выбрать блок" [ref=e410]: •
            - generic [ref=e411]:
              - textbox "Текст блока" [ref=e412]
              - button "Развернуть блок на весь экран" [ref=e413] [cursor=pointer]: ⛶
          - generic [ref=e414]:
            - button "Свернуть блок" [disabled] [ref=e415]
            - button "Выбрать блок" [ref=e416]: •
            - generic [ref=e417]:
              - textbox "Текст блока" [ref=e418]
              - button "Развернуть блок на весь экран" [ref=e419] [cursor=pointer]: ⛶
          - generic [ref=e420]:
            - button "Свернуть блок" [disabled] [ref=e421]
            - button "Выбрать блок" [ref=e422]: •
            - generic [ref=e423]:
              - textbox "Текст блока" [ref=e424]
              - button "Развернуть блок на весь экран" [ref=e425] [cursor=pointer]: ⛶
          - generic [ref=e426]:
            - button "Свернуть блок" [disabled] [ref=e427]
            - button "Выбрать блок" [ref=e428]: •
            - generic [ref=e429]:
              - textbox "Текст блока" [ref=e430]
              - button "Развернуть блок на весь экран" [ref=e431] [cursor=pointer]: ⛶
          - generic [ref=e432]:
            - button "Свернуть блок" [disabled] [ref=e433]
            - button "Выбрать блок" [ref=e434]: •
            - generic [ref=e435]:
              - textbox "Текст блока" [ref=e436]
              - button "Развернуть блок на весь экран" [ref=e437] [cursor=pointer]: ⛶
          - generic [ref=e438]:
            - button "Свернуть блок" [disabled] [ref=e439]
            - button "Выбрать блок" [ref=e440]: •
            - generic [ref=e441]:
              - textbox "Текст блока" [ref=e442]
              - button "Развернуть блок на весь экран" [ref=e443] [cursor=pointer]: ⛶
          - generic [ref=e444]:
            - button "Свернуть блок" [disabled] [ref=e445]
            - button "Выбрать блок" [ref=e446]: •
            - generic [ref=e447]:
              - textbox "Текст блока" [ref=e448]
              - button "Развернуть блок на весь экран" [ref=e449] [cursor=pointer]: ⛶
          - generic [ref=e450]:
            - button "Свернуть блок" [disabled] [ref=e451]
            - button "Выбрать блок" [ref=e452]: •
            - generic [ref=e453]:
              - textbox "Текст блока" [ref=e454]
              - button "Развернуть блок на весь экран" [ref=e455] [cursor=pointer]: ⛶
          - generic [ref=e456]:
            - button "Свернуть блок" [disabled] [ref=e457]
            - button "Выбрать блок" [ref=e458]: •
            - generic [ref=e459]:
              - textbox "Текст блока" [ref=e460]
              - button "Развернуть блок на весь экран" [ref=e461] [cursor=pointer]: ⛶
          - generic [ref=e462]:
            - button "Свернуть блок" [disabled] [ref=e463]
            - button "Выбрать блок" [ref=e464]: •
            - generic [ref=e465]:
              - textbox "Текст блока" [ref=e466]
              - button "Развернуть блок на весь экран" [ref=e467] [cursor=pointer]: ⛶
          - generic [ref=e468]:
            - button "Свернуть блок" [disabled] [ref=e469]
            - button "Выбрать блок" [ref=e470]: •
            - generic [ref=e471]:
              - textbox "Текст блока" [ref=e472]
              - button "Развернуть блок на весь экран" [ref=e473] [cursor=pointer]: ⛶
          - generic [ref=e474]:
            - button "Свернуть блок" [disabled] [ref=e475]
            - button "Выбрать блок" [ref=e476]: •
            - generic [ref=e477]:
              - textbox "Текст блока" [ref=e478]
              - button "Развернуть блок на весь экран" [ref=e479] [cursor=pointer]: ⛶
          - generic [ref=e480]:
            - button "Свернуть блок" [disabled] [ref=e481]
            - button "Выбрать блок" [ref=e482]: •
            - generic [ref=e483]:
              - textbox "Текст блока" [ref=e484]
              - button "Развернуть блок на весь экран" [ref=e485] [cursor=pointer]: ⛶
          - generic [ref=e486]:
            - button "Свернуть блок" [disabled] [ref=e487]
            - button "Выбрать блок" [ref=e488]: •
            - generic [ref=e489]:
              - textbox "Текст блока" [ref=e490]
              - button "Развернуть блок на весь экран" [ref=e491] [cursor=pointer]: ⛶
          - generic [ref=e492]:
            - button "Свернуть блок" [disabled] [ref=e493]
            - button "Выбрать блок" [ref=e494]: •
            - generic [ref=e495]:
              - textbox "Текст блока" [ref=e496]
              - button "Развернуть блок на весь экран" [ref=e497] [cursor=pointer]: ⛶
          - generic [ref=e498]:
            - button "Свернуть блок" [disabled] [ref=e499]
            - button "Выбрать блок" [ref=e500]: •
            - generic [ref=e501]:
              - textbox "Текст блока" [ref=e502]
              - button "Развернуть блок на весь экран" [ref=e503] [cursor=pointer]: ⛶
          - generic [ref=e504]:
            - button "Свернуть блок" [disabled] [ref=e505]
            - button "Выбрать блок" [ref=e506]: •
            - generic [ref=e507]:
              - textbox "Текст блока" [ref=e508]
              - button "Развернуть блок на весь экран" [ref=e509] [cursor=pointer]: ⛶
          - generic [ref=e510]:
            - button "Свернуть блок" [disabled] [ref=e511]
            - button "Выбрать блок" [ref=e512]: •
            - generic [ref=e513]:
              - textbox "Текст блока" [ref=e514]
              - button "Развернуть блок на весь экран" [ref=e515] [cursor=pointer]: ⛶
          - generic [ref=e516]:
            - button "Свернуть блок" [disabled] [ref=e517]
            - button "Выбрать блок" [ref=e518]: •
            - generic [ref=e519]:
              - textbox "Текст блока" [ref=e520]
              - button "Развернуть блок на весь экран" [ref=e521] [cursor=pointer]: ⛶
          - generic [ref=e522]:
            - button "Свернуть блок" [disabled] [ref=e523]
            - button "Выбрать блок" [ref=e524]: •
            - generic [ref=e525]:
              - textbox "Текст блока" [ref=e526]
              - button "Развернуть блок на весь экран" [ref=e527] [cursor=pointer]: ⛶
          - generic [ref=e528]:
            - button "Свернуть блок" [disabled] [ref=e529]
            - button "Выбрать блок" [ref=e530]: •
            - generic [ref=e531]:
              - textbox "Текст блока" [ref=e532]
              - button "Развернуть блок на весь экран" [ref=e533] [cursor=pointer]: ⛶
          - generic [ref=e534]:
            - button "Свернуть блок" [disabled] [ref=e535]
            - button "Выбрать блок" [ref=e536]: •
            - generic [ref=e537]:
              - textbox "Текст блока" [ref=e538]
              - button "Развернуть блок на весь экран" [ref=e539] [cursor=pointer]: ⛶
          - generic [ref=e540]:
            - button "Свернуть блок" [disabled] [ref=e541]
            - button "Выбрать блок" [ref=e542]: •
            - generic [ref=e543]:
              - textbox "Текст блока" [ref=e544]
              - button "Развернуть блок на весь экран" [ref=e545] [cursor=pointer]: ⛶
          - generic [ref=e546]:
            - button "Свернуть блок" [disabled] [ref=e547]
            - button "Выбрать блок" [ref=e548]: •
            - generic [ref=e549]:
              - textbox "Текст блока" [ref=e550]
              - button "Развернуть блок на весь экран" [ref=e551] [cursor=pointer]: ⛶
          - generic [ref=e552]:
            - button "Свернуть блок" [disabled] [ref=e553]
            - button "Выбрать блок" [ref=e554]: •
            - textbox "Rich текст блока" [active] [ref=e557]:
              - paragraph [ref=e558]: Row 30
        - button "+ Добавить блок" [ref=e559] [cursor=pointer]
        - generic [ref=e560]: Enter новая строка внутри блока · Ctrl+↵ готово · Shift ↵ мягкий переносНовые блоки — кнопка «+ Добавить блок». Выделение — точка слева. Перетаскивание — перемещение.
```

# Test source

```ts
  118 |   const { pageUuid, blockUuid: second } = await blockUuid(page, title, 'Second beta');
  119 | 
  120 |   // Produce the view state through the real controls first: bullet click selects, clicking the
  121 |   // read-only surface activates/focuses, ⛶ sets maxBlock ("expanded").
  122 |   await page.getByRole('button', { name: 'Выбрать блок' }).nth(1).click();
  123 |   await expect(page.getByText('Выбрано: 1')).toBeVisible();
  124 |   await blockSurface(page, 1).click();
  125 |   await expect(activeEditor(page)).toHaveCount(1);
  126 |   // Scoped to the mounted editor's own toolbar: every *other* read-only row carries an equally
  127 |   // named ⛶ control, so a role query here would be a strict-mode violation, not a product defect.
  128 |   // add-editor-menu: панель форматирования теперь скрыта по умолчанию — раскрываем её шорткатом.
  129 |   await page.keyboard.press('Control+Shift+p');
  130 |   await expect(page.locator('.rich-block-wrap .rich-toolbar')).toHaveCount(1);
  131 |   await page.locator('.rich-block-wrap .rich-toolbar button[aria-label="Развернуть блок на весь экран"]').click();
  132 |   await expect(page.locator('.block-row.max')).toBeAttached();
  133 | 
  134 |   // The write must have happened without any navigation (debounced persistence). The store is
  135 |   // rewritten by the pinned ~300 ms debounce, so "the key exists" can still observe an older
  136 |   // snapshot — measured at the routing integration: pageId+selection landed together ~500 ms after
  137 |   // the control. The wait is therefore expressed as the very values asserted below; the expectations
  138 |   // themselves are unchanged.
  139 |   await expect
  140 |     .poll(
  141 |       async () => {
  142 |         const value = await readSession(page);
  143 |         return value?.version === 1 && value.pageId === pageUuid
  144 |           && idList(value.selected).includes(second) && value.maxBlock === second;
  145 |       },
  146 |       { timeout: 5_000, message: `${SESSION_KEY} must hold the debounced view state without navigation` },
  147 |     )
  148 |     .toBe(true);
  149 |   const stored = await readSession(page);
  150 |   expect(stored?.version, 'session payload is versioned').toBe(1);
  151 |   expect(stored?.pageId, 'the open page is remembered').toBe(pageUuid);
  152 |   expect(idList(stored?.selected), 'the selected block is remembered').toContain(second);
  153 |   expect(stored?.maxBlock, 'the expanded block is remembered').toBe(second);
  154 | 
  155 |   await page.reload();
  156 | 
  157 |   // Still the same page, both rows rendered, and the persisted selection still names the very
  158 |   // same block uuid (restored against the live graph, not replayed as a write).
  159 |   await expect(pageTitle(page)).toHaveValue(title);
  160 |   await expect(blockSurface(page, 0)).toContainText('First alpha');
  161 |   await expect(blockSurface(page, 1)).toContainText('Second beta');
  162 |   const restored = await readSession(page);
  163 |   expect(idList(restored?.selected), 'selection survives the reload').toContain(second);
  164 |   expect(restored?.maxBlock, 'the expanded block survives the reload').toBe(second);
  165 | });
  166 | 
  167 | test('session: uncommitted draft returns after reload and commits itself', async ({ page }) => {
  168 |   test.setTimeout(180_000);
  169 |   const marker = `Draft ${Date.now()}`;
  170 |   const title = `SessionDraft ${Date.now()}`;
  171 |   await openPage(page, title);
  172 |   const editor = await activate(page);
  173 |   await editor.pressSequentially(marker);
  174 |   // No Ctrl+Enter anywhere below. The draft exists only in the renderer's `pending` map today.
  175 |   await expect(activeEditor(page)).toContainText(marker);
  176 |   await expect(saveStatus(page)).toHaveText(PENDING);
  177 | 
  178 |   await expect.poll(() => readSessionRaw(page), { timeout: 8_000, message: 'the draft must reach the session store' })
  179 |     .toContain(marker);
  180 |   const stored = await readSession(page);
  181 |   expect(draftCount(stored?.drafts), 'the pending document is stored as a draft').toBeGreaterThanOrEqual(1);
  182 | 
  183 |   await page.reload();
  184 | 
  185 |   // Restore puts the draft back into the editing pipeline and D1 commits it without any click.
  186 |   await expect(blockSurface(page)).toContainText(marker, { timeout: 15_000 });
  187 |   await awaitSaved(page, { timeout: 15_000 });
  188 |   const { pageUuid } = await blockUuid(page, title, marker);
  189 |   expect(pageUuid).not.toBe('');
  190 | });
  191 | 
  192 | test('session: long list restores scroll position', async ({ page }) => {
  193 |   test.setTimeout(180_000);
  194 |   const rows = 30;
  195 |   await openPage(page, `SessionScroll ${Date.now()}`);
  196 |   for (let row = 1; row <= rows; row++) {
  197 |     await page.getByRole('button', { name: 'Добавить блок' }).click();
  198 |     const editor = activeEditor(page);
  199 |     await expect(editor).toBeFocused();
  200 |     await editor.pressSequentially(`Row ${row}`);
  201 |     await editor.press('Control+Enter');
  202 |     await expect(activeEditor(page)).toHaveCount(0);
  203 |   }
  204 |   await awaitSaved(page);
  205 | 
  206 |   const lastRow = blockRowByText(page, `Row ${rows}`);
  207 |   await expect(lastRow).toHaveCount(1);
  208 |   await lastRow.click(); // activation scrolls the tail of the list into view
  209 |   await expect(activeEditor(page)).toHaveCount(1);
  210 |   await awaitSaved(page);
  211 |   // add-app-shell-nav-bar D1: the shell locks itself to the viewport and the MAIN pane owns scrolling,
  212 |   // so the offset this scenario measures and the session stores is the pane's, not the window's.
  213 |   const scrolled = await page.evaluate(() => document.querySelector('main')?.scrollTop ?? -1);
  214 |   expect(scrolled, 'precondition: the list really overflows the viewport and is scrolled down').toBeGreaterThan(0);
  215 | 
  216 |   await expect.poll(() => readSessionRaw(page), { timeout: 5_000, message: `${SESSION_KEY} must be written` }).not.toBeNull();
  217 |   const stored = await readSession(page);
> 218 |   expect(scrollValue(stored?.scrollY), 'the scroll offset is part of the session payload').toBeGreaterThan(0);
      |                                                                                            ^ Error: the scroll offset is part of the session payload
  219 | 
  220 |   await page.reload();
  221 | 
  222 |   // After restore the tail row must be visible again without the user scrolling anywhere.
  223 |   const restored = blockRowByText(page, `Row ${rows}`);
  224 |   await expect(restored).toBeVisible();
  225 |   const height = page.viewportSize()?.height ?? 720;
  226 |   const box = await restored.boundingBox();
  227 |   expect(box, 'the restored row is laid out').not.toBeNull();
  228 |   expect(box !== null && box.y >= -4 && box.y <= height - 8, 'the stored scroll offset is re-applied').toBe(true);
  229 | });
  230 | 
  231 | // add-active-day-marking-and-empty-cleanup (tasks 1.6): filterSession must degrade a stored session
  232 | // against the live graph after an empty journal day has been removed on leave. Red today for the same
  233 | // reason as every other removal pin in this change — `page.delete` does not exist yet, so the day (and
  234 | // its draft) stays alive and nothing has to be filtered; the reload leg is a guard for D3.
  235 | 
  236 | const graphSnapshot = async (request: APIRequestContext) =>
  237 |   editorReplySchema.parse(
  238 |     await (await request.post('/local/editor', { headers: { 'Content-Type': 'application/json' }, data: 'null' })).json(),
  239 |   ).snapshot;
  240 | 
  241 | async function graphCommand(request: APIRequestContext, command: Record<string, unknown>): Promise<void> {
  242 |   const current = await graphSnapshot(request);
  243 |   const reply = await request.post('/local/editor', {
  244 |     headers: { 'Content-Type': 'application/json' },
  245 |     data: JSON.stringify({ operationId: randomUUID(), revision: current.revision, command }),
  246 |   });
  247 |   if (!reply.ok()) throw new Error(`${String(command.kind)} отклонена: ${await reply.text()}`);
  248 |   editorReplySchema.parse(await reply.json());
  249 | }
  250 | 
  251 | test('session: a removed empty journal day is not restored on reload', async ({ page, request }) => {
  252 |   test.setTimeout(180_000);
  253 |   const iso = '2032-05-08';
  254 |   await graphCommand(request, { kind: 'journal.open', date: iso });
  255 |   let snap = await graphSnapshot(request);
  256 |   const day = snap.pages.find((entry) => entry.journalDate === iso);
  257 |   expect(day, 'journal.open создал день').toBeTruthy();
  258 |   const leftovers = snap.blocks.filter((block) => block.page === day!.uuid).map((block) => block.uuid);
  259 |   if (leftovers.length > 0) await graphCommand(request, { kind: 'block.delete', uuids: leftovers });
  260 | 
  261 |   await page.goto(`/journal/${iso}`);
  262 |   await expect(dayHeading(page)).toHaveAttribute('data-journal-date', iso);
  263 |   await page.getByRole('button', { name: 'Добавить блок' }).click();
  264 |   const editor = activeEditor(page);
  265 |   await expect(editor).toBeFocused();
  266 |   await editor.pressSequentially('Временная строка дня');
  267 |   await editor.press('Control+A');
  268 |   await editor.press('Backspace');
  269 |   await expect(editor).toHaveText('');
  270 | 
  271 |   await expect.poll(() => readSessionRaw(page), { timeout: 8_000, message: 'черновик и страница должны попасть в сессию' })
  272 |     .toContain(day!.uuid);
  273 |   const stored = await readSession(page);
  274 |   expect(stored?.pageId, 'уход ещё не выполнен — открыт именно день').toBe(day!.uuid);
  275 |   const leaf = (await graphSnapshot(request)).blocks.find((block) => block.page === day!.uuid)!.uuid;
  276 | 
  277 |   // Уход со страницы: любая другая живая страница по ссылке навигатора — то есть тем же маршрутным
  278 |   // переходом внутри приложения (add-journal-and-pages-navigation), которым пользуется сам рендерер,
  279 |   // а не перезагрузкой документа: очистка пустого дня привязана к уходу, а не к загрузке.
  280 |   const other = (await graphSnapshot(request)).pages.find((entry) => entry.journalDate === undefined);
  281 |   expect(other, 'в графе есть обычная страница').toBeTruthy();
  282 |   await page.locator(`nav[aria-label="Страницы"] a[href="/pages/${other!.uuid}"]`).click();
  283 |   await expect(page).toHaveURL(new RegExp(`/pages/${other!.uuid}$`));
  284 |   await expect(dayHeading(page)).toHaveCount(0);
  285 |   await expect.poll(async () => (await graphSnapshot(request)).pages.find((entry) => entry.journalDate === iso), {
  286 |     message: 'пустой день удаляется при уходе, иначе filterSession нечего отфильтровать',
  287 |   }).toBeUndefined();
  288 | 
  289 |   await page.reload();
  290 |   // D3 writes the degraded payload only after the store has been compared with the live graph, and
  291 |   // localStorage still carries the pre-reload snapshot until then — so the pin waits for the rewrite
  292 |   // instead of reading whatever happens to be stored at mount time.
  293 |   await expect.poll(async () => (await readSession(page))?.pageId, { timeout: 8_000, message: 'несуществующая страница не восстанавливается' })
  294 |     .not.toBe(day!.uuid);
  295 |   await expect.poll(() => readSessionRaw(page) ?? '', { timeout: 8_000, message: 'удалённый блок не остаётся в сессии' })
  296 |     .not.toContain(leaf);
  297 |   await expect(page.getByRole('alert')).toHaveCount(0);
  298 | });
  299 | 
```