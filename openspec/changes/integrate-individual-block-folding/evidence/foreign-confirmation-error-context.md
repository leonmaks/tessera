# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: caret-activation-reset.spec.ts >> caret-reset: a foreign commit to the same block leaves the open pass alone
- Location: tests\e2e\caret-activation-reset.spec.ts:258:1

# Error details

```
Error: expect(received).toContain(expected) // indexOf

Expected substring: "FROM-THERE"
Received string:    "Hello world"

Call Log:
- Timeout 15000ms exceeded while waiting on the predicate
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
          - generic [ref=e91]: "82"
        - navigation "Страницы" [ref=e92]:
          - link "▤ Структура 1791842622627" [ref=e93] [cursor=pointer]:
            - /url: /pages/d0a85005-9f0e-4dbc-a124-cce8db6255a8
            - generic [ref=e94]: ▤
            - text: Структура 1791842622627
          - link "▤ Структура 1791842624792" [ref=e95] [cursor=pointer]:
            - /url: /pages/eaf60666-74f0-4fa5-9bf7-e5b5abf0a1a0
            - generic [ref=e96]: ▤
            - text: Структура 1791842624792
          - link "▤ Структура 1791842627400" [ref=e97] [cursor=pointer]:
            - /url: /pages/3e18b09f-63b7-4cf9-b057-9ac8ad36e73d
            - generic [ref=e98]: ▤
            - text: Структура 1791842627400
          - link "▤ Структура 1791842630120" [ref=e99] [cursor=pointer]:
            - /url: /pages/2c4d1674-deeb-4405-b0c2-5dde90918c83
            - generic [ref=e100]: ▤
            - text: Структура 1791842630120
          - link "▤ Структура 1791842632789" [ref=e101] [cursor=pointer]:
            - /url: /pages/b9149d9e-5bec-4081-9a92-f6c83785dd52
            - generic [ref=e102]: ▤
            - text: Структура 1791842632789
          - link "▤ Структура 1791842635253" [ref=e103] [cursor=pointer]:
            - /url: /pages/d6cfc5a1-b863-4e49-8546-12c130507b07
            - generic [ref=e104]: ▤
            - text: Структура 1791842635253
          - link "▤ Структура 1791842637155" [ref=e105] [cursor=pointer]:
            - /url: /pages/01589316-460f-4e91-8d79-f8f19993bfcb
            - generic [ref=e106]: ▤
            - text: Структура 1791842637155
          - link "▤ Структура 1791842640333" [ref=e107] [cursor=pointer]:
            - /url: /pages/8d960812-b502-4e98-9aca-757d5c6e2c58
            - generic [ref=e108]: ▤
            - text: Структура 1791842640333
          - link "▤ Структура 1791842642072" [ref=e109] [cursor=pointer]:
            - /url: /pages/e39c0fe6-7299-4517-967c-6dc75b8d4f2c
            - generic [ref=e110]: ▤
            - text: Структура 1791842642072
          - link "▤ Структура 1791842645357" [ref=e111] [cursor=pointer]:
            - /url: /pages/14fc79ae-7bee-452b-9d58-60297864c004
            - generic [ref=e112]: ▤
            - text: Структура 1791842645357
          - link "▤ Структура 1791842648399" [ref=e113] [cursor=pointer]:
            - /url: /pages/fb3d2827-9757-469f-b9b0-dde2e5a141f5
            - generic [ref=e114]: ▤
            - text: Структура 1791842648399
          - link "▤ Структура 1791842651636" [ref=e115] [cursor=pointer]:
            - /url: /pages/2362a5af-4ac6-43e2-9fcd-73118012a018
            - generic [ref=e116]: ▤
            - text: Структура 1791842651636
          - link "▤ Структура 1791842654302" [ref=e117] [cursor=pointer]:
            - /url: /pages/b486fa5f-fdba-4e6a-8c2c-e5e5f4c3a1a7
            - generic [ref=e118]: ▤
            - text: Структура 1791842654302
          - link "▤ Формат Ж 1791842656264" [ref=e119] [cursor=pointer]:
            - /url: /pages/99166062-9202-491a-a720-39d0793051aa
            - generic [ref=e120]: ▤
            - text: Формат Ж 1791842656264
          - link "▤ Формат Инъекция 1791842664972" [ref=e121] [cursor=pointer]:
            - /url: /pages/b295cf89-6236-4b10-989a-51a8dd7a8290
            - generic [ref=e122]: ▤
            - text: Формат Инъекция 1791842664972
          - link "▤ Формат К 1791842658440" [ref=e123] [cursor=pointer]:
            - /url: /pages/ab21694b-21b2-4ae8-bd29-a5a489979804
            - generic [ref=e124]: ▤
            - text: Формат К 1791842658440
          - link "▤ Формат Строки 1791842662737" [ref=e125] [cursor=pointer]:
            - /url: /pages/dc27084f-2788-4482-a937-96ef9821f330
            - generic [ref=e126]: ▤
            - text: Формат Строки 1791842662737
          - link "▤ Формат H1 1791842660853" [ref=e127] [cursor=pointer]:
            - /url: /pages/a5896390-c394-4c14-8b02-84f0e46449d2
            - generic [ref=e128]: ▤
            - text: Формат H1 1791842660853
          - link "▤ AutosaveCoalesce 1791842550822" [ref=e129] [cursor=pointer]:
            - /url: /pages/46bb358a-529f-4333-b0ee-a410599078e4
            - generic [ref=e130]: ▤
            - text: AutosaveCoalesce 1791842550822
          - link "▤ AutosavePause 1791842546624" [ref=e131] [cursor=pointer]:
            - /url: /pages/851d11b7-c1a1-4c1e-854e-4d8bdacdfba9
            - generic [ref=e132]: ▤
            - text: AutosavePause 1791842546624
          - link "▤ CaretAutosaveActivation 1791842678688" [ref=e133] [cursor=pointer]:
            - /url: /pages/010454d2-ae6f-4454-891f-a3b1a7ea6569
            - generic [ref=e134]: ▤
            - text: CaretAutosaveActivation 1791842678688
          - link "▤ CaretForeign 1791842702386" [ref=e135] [cursor=pointer]:
            - /url: /pages/efbeed18-c495-4d2a-8df5-93111492167c
            - generic [ref=e136]: ▤
            - text: CaretForeign 1791842702386
          - link "▤ CaretHardBreak 1791842683930" [ref=e137] [cursor=pointer]:
            - /url: /pages/e67ba1e3-ea40-4e4b-959c-deffb10d7131
            - generic [ref=e138]: ▤
            - text: CaretHardBreak 1791842683930
          - link "▤ CaretPoll 1791842670604" [ref=e139] [cursor=pointer]:
            - /url: /pages/0cefd6e3-a9c4-4344-ba27-325dbf34c150
            - generic [ref=e140]: ▤
            - text: CaretPoll 1791842670604
          - link "▤ Folding 0573765d-6817-4c2c-abaf-8bc9a92ed2eb" [ref=e141] [cursor=pointer]:
            - /url: /pages/350e8034-e621-4232-9761-d958b2646177
            - generic [ref=e142]: ▤
            - text: Folding 0573765d-6817-4c2c-abaf-8bc9a92ed2eb
          - link "▤ Folding 0797b3cb-42ee-4491-a25c-dfbdf60c20e2" [ref=e143] [cursor=pointer]:
            - /url: /pages/702eb038-b2c8-4723-aa4c-c39094f335bd
            - generic [ref=e144]: ▤
            - text: Folding 0797b3cb-42ee-4491-a25c-dfbdf60c20e2
          - link "▤ Folding 14a57429-634f-42ce-a19a-4f3c98cb3ade" [ref=e145] [cursor=pointer]:
            - /url: /pages/fccb5744-3c3f-4b48-9b0a-372b8b5b22bb
            - generic [ref=e146]: ▤
            - text: Folding 14a57429-634f-42ce-a19a-4f3c98cb3ade
          - link "▤ Folding 1d588285-acba-48aa-96be-79e0416de836" [ref=e147] [cursor=pointer]:
            - /url: /pages/4cdbc017-1efb-4ec3-b7a3-d1a69a9f956c
            - generic [ref=e148]: ▤
            - text: Folding 1d588285-acba-48aa-96be-79e0416de836
          - link "▤ Folding 27d4a7ae-6532-41f2-97f4-88a13583226d" [ref=e149] [cursor=pointer]:
            - /url: /pages/5b637cfa-109c-451b-a831-85f7a197c0ec
            - generic [ref=e150]: ▤
            - text: Folding 27d4a7ae-6532-41f2-97f4-88a13583226d
          - link "▤ Folding 2ac1b817-17af-45d2-860b-7de4605c9963" [ref=e151] [cursor=pointer]:
            - /url: /pages/da93311c-9c7a-46f4-9e6f-782344b1be91
            - generic [ref=e152]: ▤
            - text: Folding 2ac1b817-17af-45d2-860b-7de4605c9963
          - link "▤ Folding 3b567798-0659-465b-886c-46e89653026d" [ref=e153] [cursor=pointer]:
            - /url: /pages/e4f3c0d3-96df-4567-a7bb-015bc098e3f8
            - generic [ref=e154]: ▤
            - text: Folding 3b567798-0659-465b-886c-46e89653026d
          - link "▤ Folding 3b5ea422-fece-4468-85bf-3d5b99fc3488" [ref=e155] [cursor=pointer]:
            - /url: /pages/6f452f03-dc0a-4532-9790-d4345ab50cac
            - generic [ref=e156]: ▤
            - text: Folding 3b5ea422-fece-4468-85bf-3d5b99fc3488
          - link "▤ Folding 406284d5-be6e-498f-a6ea-c5ee077b934e" [ref=e157] [cursor=pointer]:
            - /url: /pages/ada28198-5426-4ca3-bd59-ea4234592371
            - generic [ref=e158]: ▤
            - text: Folding 406284d5-be6e-498f-a6ea-c5ee077b934e
          - link "▤ Folding 53f8176c-52fc-4747-8a3d-7b8ea49beb65" [ref=e159] [cursor=pointer]:
            - /url: /pages/686e182e-5f83-4583-82dd-d0974beec61d
            - generic [ref=e160]: ▤
            - text: Folding 53f8176c-52fc-4747-8a3d-7b8ea49beb65
          - link "▤ Folding 571d8546-a07c-44d9-bbb9-a23e6c30baac" [ref=e161] [cursor=pointer]:
            - /url: /pages/40961cf9-34e0-4f72-97fd-31c7af2f5839
            - generic [ref=e162]: ▤
            - text: Folding 571d8546-a07c-44d9-bbb9-a23e6c30baac
          - link "▤ Folding 59bfcf67-09ee-4b41-8137-57115f042586" [ref=e163] [cursor=pointer]:
            - /url: /pages/e6511561-7ae2-4d61-8af8-47916a595d7f
            - generic [ref=e164]: ▤
            - text: Folding 59bfcf67-09ee-4b41-8137-57115f042586
          - link "▤ Folding 682f5d45-7168-477d-9b3f-8b1469266eee" [ref=e165] [cursor=pointer]:
            - /url: /pages/01ed9139-500e-46a7-b5cc-5c106be0db20
            - generic [ref=e166]: ▤
            - text: Folding 682f5d45-7168-477d-9b3f-8b1469266eee
          - link "▤ Folding 82434733-cd0c-4e0b-bcfc-c01e830b7179" [ref=e167] [cursor=pointer]:
            - /url: /pages/c1a876f3-5a5d-4369-978e-f64f7b5d1d47
            - generic [ref=e168]: ▤
            - text: Folding 82434733-cd0c-4e0b-bcfc-c01e830b7179
          - link "▤ Folding 828653b9-912d-449b-8453-232b222fec29" [ref=e169] [cursor=pointer]:
            - /url: /pages/31f8e2bf-5d66-42ed-91b6-a01acf2404c5
            - generic [ref=e170]: ▤
            - text: Folding 828653b9-912d-449b-8453-232b222fec29
          - link "▤ Folding c332f1f6-e66c-4220-a544-ea11e22f2f28" [ref=e171] [cursor=pointer]:
            - /url: /pages/47c54e4b-d62d-4fef-8db5-f2438a515745
            - generic [ref=e172]: ▤
            - text: Folding c332f1f6-e66c-4220-a544-ea11e22f2f28
          - link "▤ Folding c34d90d5-76c2-4117-b2f0-73ecdebbf951" [ref=e173] [cursor=pointer]:
            - /url: /pages/59ebc634-5ad9-44ec-8066-ac3ebec3dded
            - generic [ref=e174]: ▤
            - text: Folding c34d90d5-76c2-4117-b2f0-73ecdebbf951
          - link "▤ Folding c817022c-d325-4ebe-b625-5dd876d6d745" [ref=e175] [cursor=pointer]:
            - /url: /pages/c5648182-bf2f-4f3a-8cf4-066ace70cd6e
            - generic [ref=e176]: ▤
            - text: Folding c817022c-d325-4ebe-b625-5dd876d6d745
          - link "▤ Folding ccfdbebd-3bbf-4538-a75d-32c7ecccff91" [ref=e177] [cursor=pointer]:
            - /url: /pages/a561dfec-3608-4742-a873-395d99e7b3f9
            - generic [ref=e178]: ▤
            - text: Folding ccfdbebd-3bbf-4538-a75d-32c7ecccff91
          - link "▤ Folding e0dc2090-d41c-41d5-9ae1-9aaa46a9535b" [ref=e179] [cursor=pointer]:
            - /url: /pages/64f7efef-41ad-4832-a468-fa4bcf3a2a6b
            - generic [ref=e180]: ▤
            - text: Folding e0dc2090-d41c-41d5-9ae1-9aaa46a9535b
          - link "▤ Folding eeb2d5eb-5e6e-44c6-b754-63feee71e6f6" [ref=e181] [cursor=pointer]:
            - /url: /pages/e4fc9e09-bb5c-4aa6-97bc-3f143e32f588
            - generic [ref=e182]: ▤
            - text: Folding eeb2d5eb-5e6e-44c6-b754-63feee71e6f6
          - link "▤ Folding f3b79b81-fdf7-4adf-bfa1-ba5cf3fc9200" [ref=e183] [cursor=pointer]:
            - /url: /pages/db03f187-57ef-43e5-9c25-2a8c6951c3f9
            - generic [ref=e184]: ▤
            - text: Folding f3b79b81-fdf7-4adf-bfa1-ba5cf3fc9200
          - link "▤ Folding fc91ff03-6be5-41da-92e9-4fa373d168c7" [ref=e185] [cursor=pointer]:
            - /url: /pages/a22bffe9-38d0-41f8-9fb1-e6f8ac7b4e05
            - generic [ref=e186]: ▤
            - text: Folding fc91ff03-6be5-41da-92e9-4fa373d168c7
          - link "▤ LayoutScroll 1791842614074" [ref=e187] [cursor=pointer]:
            - /url: /pages/dec8f0ef-4b0e-4d83-af05-26d828435103
            - generic [ref=e188]: ▤
            - text: LayoutScroll 1791842614074
          - link "▤ LayoutWidth 1791842619085" [ref=e189] [cursor=pointer]:
            - /url: /pages/fc9a68f6-79f8-4b2c-8a02-575852dbc865
            - generic [ref=e190]: ▤
            - text: LayoutWidth 1791842619085
          - link "▤ Portable Notes" [ref=e191] [cursor=pointer]:
            - /url: /pages/e0c3e5b8-66ad-4190-b811-8c2404e618aa
            - generic [ref=e192]: ▤
            - text: Portable Notes
          - link "▤ ShellBar 1791842518803" [ref=e193] [cursor=pointer]:
            - /url: /pages/9a298654-181a-43a9-98e3-b08ce14d9068
            - generic [ref=e194]: ▤
            - text: ShellBar 1791842518803
          - link "▤ ShellDay 1791842520886" [ref=e195] [cursor=pointer]:
            - /url: /pages/bf0bfbf8-9f42-48d7-ad19-b38f59181306
            - generic [ref=e196]: ▤
            - text: ShellDay 1791842520886
          - link "▤ ShellHistory 1791842528948" [ref=e197] [cursor=pointer]:
            - /url: /pages/ac78085d-b0ef-42f7-a5ae-a8ff14f5f24a
            - generic [ref=e198]: ▤
            - text: ShellHistory 1791842528948
          - link "▤ ShellMenu 1791842543425" [ref=e199] [cursor=pointer]:
            - /url: /pages/25b41184-818e-4233-a4f4-e8695d1dd0c4
            - generic [ref=e200]: ▤
            - text: ShellMenu 1791842543425
          - link "▤ ShellScroll 1791842530657" [ref=e201] [cursor=pointer]:
            - /url: /pages/618fa8fc-e209-4b9e-b8c9-b4b28be8814f
            - generic [ref=e202]: ▤
            - text: ShellScroll 1791842530657
          - link "▤ ShellScroll 1791842530657 nav 0" [ref=e203] [cursor=pointer]:
            - /url: /pages/22d7eada-54c5-4ce6-82c4-989cb23aec31
            - generic [ref=e204]: ▤
            - text: ShellScroll 1791842530657 nav 0
          - link "▤ ShellScroll 1791842530657 nav 1" [ref=e205] [cursor=pointer]:
            - /url: /pages/649906b9-e8e3-4dfa-b6e0-8e0c4dc12ac2
            - generic [ref=e206]: ▤
            - text: ShellScroll 1791842530657 nav 1
          - link "▤ ShellScroll 1791842530657 nav 10" [ref=e207] [cursor=pointer]:
            - /url: /pages/899b26c2-9d08-42f3-8de4-219035a9373c
            - generic [ref=e208]: ▤
            - text: ShellScroll 1791842530657 nav 10
          - link "▤ ShellScroll 1791842530657 nav 11" [ref=e209] [cursor=pointer]:
            - /url: /pages/c865f3eb-f291-4293-b78c-969a6e270e36
            - generic [ref=e210]: ▤
            - text: ShellScroll 1791842530657 nav 11
          - link "▤ ShellScroll 1791842530657 nav 12" [ref=e211] [cursor=pointer]:
            - /url: /pages/08882df2-0a7f-4f13-aed6-2917248dd341
            - generic [ref=e212]: ▤
            - text: ShellScroll 1791842530657 nav 12
          - link "▤ ShellScroll 1791842530657 nav 13" [ref=e213] [cursor=pointer]:
            - /url: /pages/1725cb54-fef6-47f2-9419-7f6b1c6d1ff0
            - generic [ref=e214]: ▤
            - text: ShellScroll 1791842530657 nav 13
          - link "▤ ShellScroll 1791842530657 nav 14" [ref=e215] [cursor=pointer]:
            - /url: /pages/fa1d5798-c48f-4bac-8c89-32af66957bdb
            - generic [ref=e216]: ▤
            - text: ShellScroll 1791842530657 nav 14
          - link "▤ ShellScroll 1791842530657 nav 15" [ref=e217] [cursor=pointer]:
            - /url: /pages/a2726ff6-493d-4bb2-8c65-ae79cfffa141
            - generic [ref=e218]: ▤
            - text: ShellScroll 1791842530657 nav 15
          - link "▤ ShellScroll 1791842530657 nav 16" [ref=e219] [cursor=pointer]:
            - /url: /pages/c2933367-de60-45a7-ad35-78b7c1281890
            - generic [ref=e220]: ▤
            - text: ShellScroll 1791842530657 nav 16
          - link "▤ ShellScroll 1791842530657 nav 17" [ref=e221] [cursor=pointer]:
            - /url: /pages/edf30ec4-446d-4393-8d36-a71d2f70b4eb
            - generic [ref=e222]: ▤
            - text: ShellScroll 1791842530657 nav 17
          - link "▤ ShellScroll 1791842530657 nav 18" [ref=e223] [cursor=pointer]:
            - /url: /pages/c477ea88-5fac-4f36-b910-5154d025b37c
            - generic [ref=e224]: ▤
            - text: ShellScroll 1791842530657 nav 18
          - link "▤ ShellScroll 1791842530657 nav 19" [ref=e225] [cursor=pointer]:
            - /url: /pages/1c70caa8-b741-42d6-9d47-5818b103cbe5
            - generic [ref=e226]: ▤
            - text: ShellScroll 1791842530657 nav 19
          - link "▤ ShellScroll 1791842530657 nav 2" [ref=e227] [cursor=pointer]:
            - /url: /pages/39d85eb2-85e7-4a10-8901-0159d918139c
            - generic [ref=e228]: ▤
            - text: ShellScroll 1791842530657 nav 2
          - link "▤ ShellScroll 1791842530657 nav 20" [ref=e229] [cursor=pointer]:
            - /url: /pages/b05740bd-fe89-48eb-8c6e-d8f211175b41
            - generic [ref=e230]: ▤
            - text: ShellScroll 1791842530657 nav 20
          - link "▤ ShellScroll 1791842530657 nav 21" [ref=e231] [cursor=pointer]:
            - /url: /pages/188a6f2e-9429-437d-9e8c-df908edd724e
            - generic [ref=e232]: ▤
            - text: ShellScroll 1791842530657 nav 21
          - link "▤ ShellScroll 1791842530657 nav 22" [ref=e233] [cursor=pointer]:
            - /url: /pages/24835efe-c3eb-4bf0-a42c-d7b8b7b3c0b4
            - generic [ref=e234]: ▤
            - text: ShellScroll 1791842530657 nav 22
          - link "▤ ShellScroll 1791842530657 nav 23" [ref=e235] [cursor=pointer]:
            - /url: /pages/220f1ebf-3484-4fce-8513-1b80ea38aa9a
            - generic [ref=e236]: ▤
            - text: ShellScroll 1791842530657 nav 23
          - link "▤ ShellScroll 1791842530657 nav 24" [ref=e237] [cursor=pointer]:
            - /url: /pages/f5588c5a-c066-4827-826c-e0b6651103e5
            - generic [ref=e238]: ▤
            - text: ShellScroll 1791842530657 nav 24
          - link "▤ ShellScroll 1791842530657 nav 3" [ref=e239] [cursor=pointer]:
            - /url: /pages/c849eb4e-1b72-425f-96fb-144c2e345fcf
            - generic [ref=e240]: ▤
            - text: ShellScroll 1791842530657 nav 3
          - link "▤ ShellScroll 1791842530657 nav 4" [ref=e241] [cursor=pointer]:
            - /url: /pages/c72df559-9fd3-42f1-84a9-078aaf426b41
            - generic [ref=e242]: ▤
            - text: ShellScroll 1791842530657 nav 4
          - link "▤ ShellScroll 1791842530657 nav 5" [ref=e243] [cursor=pointer]:
            - /url: /pages/31d1234a-1b9a-43dc-935c-2552ea21ad1f
            - generic [ref=e244]: ▤
            - text: ShellScroll 1791842530657 nav 5
          - link "▤ ShellScroll 1791842530657 nav 6" [ref=e245] [cursor=pointer]:
            - /url: /pages/7a270cf3-5869-424f-9d6b-2fe09ff0a70d
            - generic [ref=e246]: ▤
            - text: ShellScroll 1791842530657 nav 6
          - link "▤ ShellScroll 1791842530657 nav 7" [ref=e247] [cursor=pointer]:
            - /url: /pages/e34957bd-f86e-487e-ad38-170f5687eb1e
            - generic [ref=e248]: ▤
            - text: ShellScroll 1791842530657 nav 7
          - link "▤ ShellScroll 1791842530657 nav 8" [ref=e249] [cursor=pointer]:
            - /url: /pages/69f03c50-43cc-4dc1-ba89-581fcd48772f
            - generic [ref=e250]: ▤
            - text: ShellScroll 1791842530657 nav 8
          - link "▤ ShellScroll 1791842530657 nav 9" [ref=e251] [cursor=pointer]:
            - /url: /pages/a4302804-1061-4e71-b4e2-d43b8236d648
            - generic [ref=e252]: ▤
            - text: ShellScroll 1791842530657 nav 9
          - link "▤ ShellSearch 1791842526291" [ref=e253] [cursor=pointer]:
            - /url: /pages/57369066-dde2-47ad-b027-0b45b5d65180
            - generic [ref=e254]: ▤
            - text: ShellSearch 1791842526291
          - link "▤ ShellSlide 1791842522978" [ref=e255] [cursor=pointer]:
            - /url: /pages/636aab38-03a1-4406-98f9-b8e6bc1b11da
            - generic [ref=e256]: ▤
            - text: ShellSlide 1791842522978
        - generic [ref=e257]:
          - textbox "Название новой страницы" [ref=e258]:
            - /placeholder: Новая страница…
          - button "Создать страницу" [disabled] [ref=e259]: +
    - separator "Изменить ширину боковой панели" [ref=e260]
    - main [ref=e261]:
      - article [ref=e262]:
        - generic [ref=e263]:
          - link "Страницы" [ref=e264] [cursor=pointer]:
            - /url: /pages
          - text: / CaretForeign 1791842702386
        - textbox "Название страницы" [ref=e265]: CaretForeign 1791842702386
        - generic [ref=e266]:
          - button "↶ Отменить" [ref=e267] [cursor=pointer]
          - button "↷ Повторить" [disabled] [ref=e268]
        - generic "Блоки страницы" [ref=e269]:
          - generic [ref=e270]:
            - button "Свернуть блок" [disabled] [ref=e271]
            - button "Выбрать блок" [ref=e272]: •
            - generic [ref=e273]:
              - textbox "Текст блока" [ref=e274]
              - button "Развернуть блок на весь экран" [ref=e275] [cursor=pointer]: ⛶
          - generic [ref=e276]:
            - button "Свернуть блок" [disabled] [ref=e277]
            - button "Выбрать блок" [ref=e278]: •
            - generic [ref=e279]:
              - textbox "Текст блока" [ref=e280]
              - button "Развернуть блок на весь экран" [ref=e281] [cursor=pointer]: ⛶
        - button "+ Добавить блок" [ref=e282] [cursor=pointer]
        - generic [ref=e283]: Enter новая строка внутри блока · Ctrl+↵ готово · Shift ↵ мягкий переносНовые блоки — кнопка «+ Добавить блок». Выделение — точка слева. Перетаскивание — перемещение.
```

# Test source

```ts
  243 |   await page.keyboard.type('!');
  244 |   await page.waitForTimeout(2_500);
  245 | 
  246 |   expect(await mountEpoch(page), 'the autosave commit remounted the open editor on a day page').toBe(before + 1);
  247 |   expect(await caretOffset(page), 'the autosave commit relocated the caret on a day page').toBe(12);
  248 |   await page.keyboard.type('?');
  249 |   expect(await blockText(page, uuid)).toBe('Hello world!?');
  250 | });
  251 | 
  252 | // The case that reproduced the report in measurement rather than in theory: a SECOND tab over the same
  253 | // graph commits this very block while the first tab is inside a pass. The 2 s reload then delivers a
  254 | // block whose content differs from everything this renderer wrote, which used to raise the mount epoch
  255 | // under the open pass — measured on the pre-fix surface as `epoch 2 → 1` (the element was replaced) and
  256 | // the caret back at the offset the pass was entered at (`16 → 5`). An editing pass must survive it with
  257 | // the caret exactly where the person left it; what the other tab wrote reaches them when the pass ends.
  258 | test('caret-reset: a foreign commit to the same block leaves the open pass alone', async ({ page, context }) => {
  259 |   test.setTimeout(240_000);
  260 |   await openPage(page, `CaretForeign ${Date.now()}`);
  261 |   const uuid = await enterAtCharacter(page, 5);
  262 | 
  263 |   // A second, idle block serves as the delivery signal: when the other tab commits to it, the first
  264 |   // tab renders its new text the moment the poll delivers the revision — proof that the foreign data
  265 |   // reached THIS renderer, so the pass-survival assertions below can never pass vacuously.
  266 |   const blockCount = await page.locator('[data-block]').count();
  267 |   await page.getByRole('button', { name: 'Добавить блок' }).click();
  268 |   // `[data-block]` resolves against whatever is in the DOM right now, so addressing "the last one"
  269 |   // races the creation roundtrip and silently grabs the previous block. Wait for the NEXT index.
  270 |   const anchorRow = page.locator('[data-block]').nth(blockCount);
  271 |   await anchorRow.waitFor({ state: 'attached', timeout: 15_000 });
  272 |   const anchor = await anchorRow.getAttribute('data-block');
  273 |   if (!anchor) throw new Error('the anchor block has no uuid');
  274 |   // The fresh editor mounts with the pass open; pressSequentially focuses it itself, so no
  275 |   // focus-state assertion is needed here — only that the surface exists.
  276 |   const anchorLive = page.locator(`[data-block="${anchor}"][aria-label="Rich текст блока"]`);
  277 |   await anchorLive.waitFor({ state: 'visible', timeout: 15_000 });
  278 |   await anchorLive.pressSequentially('signal');
  279 |   await anchorLive.press('Control+Enter');
  280 |   await awaitSaved(page);
  281 | 
  282 |   await page.locator(`[data-block="${uuid}"][aria-label="Текст блока"]`).waitFor({ state: 'visible', timeout: 15_000 });
  283 |   await activateAtCharacter(page, uuid, 5);
  284 |   await settledEditor(page, uuid);
  285 | 
  286 |   await page.keyboard.press('End');
  287 |   const moved = await caretOffset(page);
  288 |   expect(moved, 'End did not move the caret to the end').toBe(11);
  289 |   await page.evaluate((uuid) => {
  290 |     const dom = document.querySelector(`[data-block="${uuid}"][aria-label="Rich текст блока"]`);
  291 |     if (!dom) throw new Error('no mounted block editor to measure');
  292 |     (dom as Element & { __foreignProbe?: number }).__foreignProbe = 1;
  293 |   }, uuid);
  294 | 
  295 |   // Another tab addresses the same page by the same URL and commits to BOTH blocks: the idle one
  296 |   // first (the delivery signal), then the one whose editing pass is open in the first tab. Opening a
  297 |   // second renderer over one graph is the slowest thing this harness does, so the wait is generous and
  298 |   // the failure says what the second tab actually drew.
  299 |   const other = await context.newPage();
  300 |   await other.goto(page.url());
  301 |   const appeared = await other.locator(`[data-block="${anchor}"]`)
  302 |     .waitFor({ state: 'attached', timeout: 30_000 })
  303 |     .then(() => true, () => false);
  304 |   if (!appeared) {
  305 |     throw new Error(`the second tab never showed the anchor block; it drew: ${(await other.locator('body').innerText()).slice(0, 300)}`);
  306 |   }
  307 |   await activateAtCharacter(other, anchor, 0);
  308 |   const foreignAnchor = await settledEditor(other, anchor);
  309 |   await foreignAnchor.press('End');
  310 |   await foreignAnchor.pressSequentially(' SIGNAL');
  311 |   await foreignAnchor.press('Control+Enter');
  312 |   // Positive proof that a commit really went out — the save badge alone is vacuous, it reads the same
  313 |   // when nothing was dirty. The committing tab re-reads its own snapshot and shows the new text.
  314 |   await expect.poll(() => blockText(other, anchor), { timeout: 15_000 }).toContain('SIGNAL');
  315 |   // The publish reaches the screen a beat before this tab's own commit bookkeeping finishes; that
  316 |   // trailing bookkeeping must not kill a pass opened afterwards, but here its survival is the next
  317 |   // scenario's subject — this one measures the OTHER tab's remount, so let the tail settle first.
  318 |   await other.waitForTimeout(600);
  319 | 
  320 |   await activateAtCharacter(other, uuid, 0);
  321 |   const foreign = await settledEditor(other, uuid);
  322 |   await foreign.press('End');
  323 |   await foreign.pressSequentially(' FROM-THERE');
  324 |   await foreign.press('Control+Enter');
  325 |   await expect.poll(() => blockText(other, uuid), { timeout: 15_000 }).toContain('FROM-THERE');
  326 |   // Back in the first tab, the delivery of the ANCHOR commit is the clock: the moment this tab shows
  327 |   // the other writer's idle-block text, its graph view contains the whole foreign batch — including
  328 |   // the commit aimed at the open pass. Two extra cycles pass before anything is asserted.
  329 |   await page.bringToFront();
  330 |   await expect.poll(() => page.evaluate(() => document.body.innerText), { timeout: 20_000 }).toContain('SIGNAL');
  331 |   await page.waitForTimeout(4_000);
  332 |   const sameElement = await page.evaluate((uuid) => {
  333 |     const dom = document.querySelector(`[data-block="${uuid}"][aria-label="Rich текст блока"]`);
  334 |     return (dom as Element & { __foreignProbe?: number } | null)?.__foreignProbe === 1;
  335 |   }, uuid);
  336 |   expect(sameElement, 'a foreign commit replaced the editor of the open pass').toBe(true);
  337 |   expect(await caretOffset(page), 'a foreign commit sent the caret back to where the pass was entered').toBe(moved);
  338 | 
  339 |   // And the other writer's text really had arrived in this tab during that wait — it reaches the screen
  340 |   // the moment the pass ends rather than under it. Without that, the two assertions above would only
  341 |   // prove nothing ever came in.
  342 |   await page.keyboard.press('Control+Enter');
> 343 |   await expect.poll(() => blockText(page, uuid), { timeout: 15_000 }).toContain('FROM-THERE');
      |                                                                       ^ Error: expect(received).toContain(expected) // indexOf
  344 | });
  345 | 
  346 | // The tail of a commit is deferred through the save queue, and for a moment it still remembers the
  347 | // gesture that queued it. If a pass is opened in that window — on ANY block — the tail's unconditional
  348 | // "editing is over" used to tear the new pass down: the editor under the fresh caret unmounted with no
  349 | // visible cause, and the person's next keystrokes went nowhere (this is the "caret several actions
  350 | // back" report's second channel; the first is measured by the scenario above). Here the pass opens
  351 | // within one beat of the publish that confirmed the previous commit, exactly when that tail lands.
  352 | test('caret-reset: a pass opened on the heels of a commit outlives that commit', async ({ page, context }) => {
  353 |   test.setTimeout(180_000);
  354 |   await openPage(page, `CaretHeels ${Date.now()}`);
  355 |   // The first block mounts through the page-creation roundtrip; a count taken earlier races it and
  356 |   // makes nth(before) name the FIRST block — the exact mis-addressing this helper set exists to avoid.
  357 |   await page.locator('[data-block]').first().waitFor({ state: 'attached', timeout: 15_000 });
  358 |   // The neighbour is created and committed FIRST, so that the later activation has an idle target
  359 |   // whose surface swap is long over.
  360 |   const before = await page.locator('[data-block]').count();
  361 |   await page.getByRole('button', { name: 'Добавить блок' }).click();
  362 |   const anchorRow = page.locator('[data-block]').nth(before);
  363 |   await anchorRow.waitFor({ state: 'attached', timeout: 15_000 });
  364 |   const anchor = await anchorRow.getAttribute('data-block');
  365 |   if (!anchor) throw new Error('the anchor block has no uuid');
  366 |   const anchorLive = page.locator(`[data-block="${anchor}"][aria-label="Rich текст блока"]`);
  367 |   await anchorLive.waitFor({ state: 'visible', timeout: 15_000 });
  368 |   await anchorLive.pressSequentially('anchor');
  369 |   await anchorLive.press('Control+Enter');
  370 |   await awaitSaved(page);
  371 | 
  372 |   const uuid = await enterAtCharacter(page, 5);
  373 | 
  374 |   // The second tab commits to the anchor and immediately opens a pass on the first block.
  375 |   const other = await context.newPage();
  376 |   await other.goto(page.url());
  377 |   await other.locator(`[data-block="${uuid}"][aria-label="Текст блока"]`).waitFor({ state: 'visible', timeout: 30_000 });
  378 |   await activateAtCharacter(other, anchor, 0);
  379 |   const editorAnchor = await settledEditor(other, anchor);
  380 |   await editorAnchor.press('End');
  381 |   await editorAnchor.pressSequentially(' SIGNAL');
  382 |   await editorAnchor.press('Control+Enter');
  383 |   await expect.poll(() => blockText(other, anchor), { timeout: 15_000 }).toContain('SIGNAL');
  384 | 
  385 |   await activateAtCharacter(other, uuid, 0);
  386 |   const reopened = await settledEditor(other, uuid);
  387 |   // No further input here: if the previous commit's tail tears this pass down, the element count is
  388 |   // what moves, seconds before any key would notice. On the pre-guard build the tail lands inside
  389 |   // this window and drops the editor; with the guard the pass holds and stays usable.
  390 |   await other.waitForTimeout(2_500);
  391 |   expect(await other.locator(`[data-block="${uuid}"][aria-label="Rich текст блока"]`).count(), 'the previous commit tore down the pass opened right after it').toBe(1);
  392 |   await reopened.press('End');
  393 |   await reopened.pressSequentially('!');
  394 |   expect(await blockText(other, uuid)).toBe('Hello world!');
  395 | });
  396 | 
  397 | // The operator pins a stronger rule than "the caret stays": while a pass is open the renderer must not
  398 | // repaint anything OUTSIDE the edited block (measured in the live UI as the "+ Добавить блок" button
  399 | // below the block flickering on every save/repaint cycle), unless the block itself changes height. The
  400 | // typed text is deliberately Cyrillic — that is the IME-shaped input path the report comes from — and
  401 | // each keystroke is followed by an exact caret check, because the reported jump lands a few actions
  402 | // back, not at the activation point.
  403 | test('caret-reset: rapid cyrillic typing across autosave commits moves neither the caret nor the page around it', async ({ page }) => {
  404 |   test.setTimeout(240_000);
  405 |   await openPage(page, `CaretRapid ${Date.now()}`);
  406 |   // A second read-only block below, so the "outside the block" surface exists to watch. Its creation
  407 |   // takes the pass and briefly replaces the first block's surface (editor↔read-only swap), so the
  408 |   // first block is entered only once its own surface is stably back on screen.
  409 |   await page.getByRole('button', { name: 'Добавить блок' }).click();
  410 |   const first = await page.locator('[data-block]').first().getAttribute('data-block');
  411 |   if (!first) throw new Error('the first block has no uuid');
  412 |   await expect(page.locator(`[data-block="${first}"][aria-label="Текст блока"]`)).toBeVisible({ timeout: 15_000 });
  413 |   await enterAtCharacter(page, 3);
  414 |   await expect(page.locator(`[data-block="${first}"][aria-label="Rich текст блока"]`)).toBeVisible({ timeout: 15_000 });
  415 |   const mountedOnce = await mountEpoch(page);
  416 |   // 'Hello world' is on screen; End pins the caret to its end regardless of where the entry landed.
  417 |   await page.keyboard.press('End');
  418 |   const base = await caretOffset(page);
  419 |   expect(base, 'End did not move the caret to the end').toBe(11);
  420 | 
  421 |   // Nodes outside the edited block that must survive the whole pass untouched: the read-only
  422 |   // neighbour below and the add-block control under the list. They are marked through their own
  423 |   // element handles once Playwright sees them, so the marking cannot race a re-render.
  424 |   const neighbour = page.locator('[data-block][aria-label="Текст блока"]').first();
  425 |   const addButton = page.getByRole('button', { name: 'Добавить блок' });
  426 |   await expect(neighbour).toHaveCount(1);
  427 |   await expect(addButton).toHaveCount(1);
  428 |   await neighbour.evaluate(element => { (element as Element & { __caretSentinel?: number }).__caretSentinel = 1; });
  429 |   await addButton.evaluate(element => { (element as Element & { __caretSentinel?: number }).__caretSentinel = 2; });
  430 |   const sentinelIds = [1, 2];
  431 |   const sentinelState = () => page.evaluate(() => [...document.querySelectorAll('[data-block], button')]
  432 |     .filter(node => (node as Element & { __caretSentinel?: number }).__caretSentinel)
  433 |     .map(node => ({
  434 |       id: (node as Element & { __caretSentinel?: number }).__caretSentinel,
  435 |       rect: (({ width, height, top }) => ({ width, height, top }))(node.getBoundingClientRect())
  436 |     })));
  437 |   const before = await sentinelState();
  438 | 
  439 |   // Ten Cyrillic characters, one at a time, straight through two autosave windows. After every
  440 |   // keystroke the caret must sit exactly one further — never a few actions back.
  441 |   let typed = 0;
  442 |   for (const character of 'доброеутро') {
  443 |     await page.keyboard.insertText(character);
```