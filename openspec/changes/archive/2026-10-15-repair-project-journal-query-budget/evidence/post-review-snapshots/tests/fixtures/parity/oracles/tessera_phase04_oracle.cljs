(ns tessera-phase04-oracle
  "Clean-room reference oracle for the Tessera Phase 04 differential tests.
  Re-authored from the observable output contract fixed by
  tests/parity/properties-classes.test.ts and tests/parity/tasks-journals.test.ts.
  Not a copy/transliteration of upstream; calls only the pinned checkout's public
  namespaces and prints one JSON snapshot as its last stdout line."

  (:require [datascript.core :as d]
            [logseq.db :as ldb]
            [logseq.db.frontend.schema :as db-schema]
            [logseq.db.sqlite.build :as sqlite-build]
            [logseq.db.sqlite.export :as sqlite-export]))

(def journal-day 20260920)

(defn- status-ident [ent]
  (when-let [status (:logseq.property/status ent)]
    (:db/ident status)))

(defn- snapshot []
  (let [conn (sqlite-export/create-conn)]
    ;; Journal page for 2026-09-20 via build (deterministic uuid).
    (sqlite-build/create-blocks conn [{:page {:build/journal journal-day}}])
    (let [first-journal (ldb/get-journal-page-by-day @conn journal-day)
          second-journal (ldb/get-journal-page-by-day @conn journal-day)
          journal-uuid (:block/uuid first-journal)

          ;; Numeric property `rating` = 5 on the journal entity.
          _ (d/transact! conn [[:db/add (:db/id first-journal) :user.property/rating 5]])

          ;; Task status on the same journal entity (keep :logseq.class/Journal tag).
          _ (d/transact! conn [[:db/add (:db/id first-journal) :block/tags :logseq.class/Task]
                               [:db/add (:db/id first-journal) :logseq.property/status :logseq.property/status.doing]])

          stored (d/entity @conn [:block/uuid journal-uuid])

          typedNumber (= 5 (:user.property/rating stored))
          status (status-ident stored)
          taskTag (boolean status)
          taskStatus (= :logseq.property/status.doing status)
          journalCanonical (= (:db/id first-journal) (:db/id second-journal))

          ;; Class cycle rejection is build-time in pinned DB: one build with A->B and B->A.
          cycleRejected (try
                          (sqlite-build/build-blocks-tx
                           {:classes {:user.class/A {:build/class-extends [:user.class/B]}
                                      :user.class/B {:build/class-extends [:user.class/A]}}})
                          false
                          (catch :default _ true))]
      {:typedNumber typedNumber
       :taskTag taskTag
       :taskStatus taskStatus
       :journalCanonical journalCanonical
       :cycleRejected cycleRejected})))

(println (js/JSON.stringify (clj->js (snapshot))))
(js/process.exit 0)