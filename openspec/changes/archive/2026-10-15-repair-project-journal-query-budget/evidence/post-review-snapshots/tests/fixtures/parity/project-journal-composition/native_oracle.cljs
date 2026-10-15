(ns native-oracle
  (:require [datascript.core :as d]
            [logseq.db.sqlite.build :as build]
            [logseq.db.test.helper :as helper]
            [logseq.outliner.core :as outliner]))

;; Independent fixture adapter using pinned public native semantic operations.
;; It contains no candidate behavior or copied upstream implementation.
(defn -main [& args]
  (let [fixture (js->clj (js/JSON.parse (.toString (js/Buffer.from (first args) "base64") "utf8")) :keywordize-keys true)
        conn (helper/create-conn)
        id (fn [key] (uuid (get-in fixture [key :uuid])))
        node (fn [key] {:block/uuid (id key) :block/title (get-in fixture [key :title])})
        keys [:source :target :root :child :sibling]
        snapshot (fn []
                   (mapv (fn [key]
                           (let [e (d/entity @conn [:block/uuid (id key)])
                                 page? (contains? #{:source :target} key)]
                             (cond-> {:uuid (str (:block/uuid e)) :kind (if page? "page" "block")
                                      :content (:block/title e)
                                      :children (mapv #(str (:block/uuid %)) (sort-by :block/order (:block/_parent e)))}
                               (not page?) (assoc :parent (str (:block/uuid (:block/parent e)))
                                                 :page (str (:block/uuid (:block/page e))))))) keys))]
    (build/create-blocks conn [{:page (node :source)
                               :blocks [(assoc (node :root) :build/children [(node :child)]) (node :sibling)]}
                              {:page (node :target) :blocks []}])
    (let [before (snapshot) reports (atom [])]
      (d/listen! conn :composition-observer #(swap! reports conj %))
      (outliner/move-blocks! conn [(d/entity @conn [:block/uuid (id :root)])]
                            (d/entity @conn [:block/uuid (id :target)]) {:sibling? false})
      (let [moved (snapshot) move-commits (count @reports)]
        (reset! reports [])
        (d/transact! conn [{:db/id [:block/uuid (id :root)] :block/title (get-in fixture [:root :edited])}
                          {:db/id [:block/uuid (id :child)] :block/title (get-in fixture [:child :edited])}])
        (println (js/JSON.stringify (clj->js {:before before :moved moved :edited (snapshot)
                                             :moveCommits move-commits :editCommits (count @reports)})))))))
