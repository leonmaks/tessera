(ns native-oracle
  (:require [datascript.core :as d]
            [frontend.worker.a-test-env]
            [frontend.worker.state :as worker]
            [frontend.worker.sync :as sync]
            [frontend.worker.sync.apply-txs :as history]
            [frontend.worker.sync.client-op :as client-op]
            [frontend.worker.undo-redo :as undo]
            [logseq.db :as ldb]
            [logseq.db.sqlite.build :as build]
            [logseq.db.test.helper :as helper]
            [logseq.outliner.core :as outliner]))

;; Independently authored adapter. Semantic save and undo execute pinned native implementations.
;; The transaction hook supplies the same local-operation metadata that the native worker supplies.
(defn main [& args]
  (let [fixture (js->clj (js/JSON.parse (.toString (js/Buffer.from (first args) "base64") "utf8")) :keywordize-keys true)
        repo "section-parity-native"
        conn (helper/create-conn)
        Database (js/require "better-sqlite3")
        client (new Database ":memory:")
        ids [:page :root :child :sibling]
        id (fn [k] (uuid (get-in fixture [k :uuid])))
        seed (fn [k] {:block/uuid (id k) :block/title (get-in fixture [k :title])})
        reports (atom [])
        snapshot (fn [] (mapv (fn [k]
                               (let [e (d/entity @conn [:block/uuid (id k)])]
                                 (cond-> {:uuid (str (:block/uuid e)) :kind (if (= k :page) "page" "block") :content (:block/title e)
                                          :children (mapv #(str (:block/uuid %)) (sort-by :block/order (:block/_parent e)))}
                                   (not= k :page) (assoc :parent (str (:block/uuid (:block/parent e))) :page (str (:block/uuid (:block/page e))))))) ids))
        tokens (fn [] (mapv #(str (:block/order (d/entity @conn [:block/uuid (id %)]))) (rest ids)))
        old-dbs @worker/*datascript-conns old-clients @worker/*client-ops-conns
        old-apply @undo/*apply-history-action! old-transact @ldb/*transact-fn]
    (build/create-blocks conn [{:page (seed :page) :blocks [(assoc (seed :root) :build/children [(seed :child)]) (seed :sibling)]}])
    (client-op/ensure-sqlite-schema! client)
    (reset! worker/*datascript-conns {repo conn})
    (reset! worker/*client-ops-conns {repo client})
    (reset! undo/*apply-history-action! history/apply-history-action!)
    (reset! ldb/*transact-fn (fn [c tx meta] (ldb/transact-sync c tx (assoc meta :local-tx? true :db-sync/tx-id (or (:db-sync/tx-id meta) (random-uuid))))))
    (d/listen! conn ::observe (fn [report] (swap! reports conj report) (sync/enqueue-local-tx! repo report)))
    (undo/clear-history! repo)
    (try
      (let [before (snapshot) before-tokens (tokens)]
        (outliner/save-block! conn {:block/uuid (id :root) :block/title (get-in fixture [:root :edited])})
        (let [updated (snapshot) update-count (count @reports) updated-tokens (tokens)]
          (reset! reports [])
          (let [result (undo/undo repo)]
            (when-not (true? (:undo? result)) (throw (ex-info "Native undo did not execute" {:result result})))
            (println (js/JSON.stringify (clj->js {:before before :updated updated :undone (snapshot)
                                                 :updateCommits update-count :undoCommits (count @reports)
                                                 :tokensPreserved (and (= before-tokens updated-tokens) (= before-tokens (tokens)))}))))))
      (finally
        (d/unlisten! conn ::observe) (undo/clear-history! repo) (.close client)
        (reset! worker/*datascript-conns old-dbs) (reset! worker/*client-ops-conns old-clients)
        (reset! undo/*apply-history-action! old-apply) (reset! ldb/*transact-fn old-transact)))))
