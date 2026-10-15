(ns native-oracle
  (:require [datascript.core :as d]
            [logseq.db.sqlite.build :as build]
            [logseq.db.test.helper :as helper]
            [logseq.outliner.property :as property]))

;; Independent public-operation adapter. Tessera classes/field containers are not
;; native contracts. Compare mapped user identities, typed refs and owned text.
(defn -main [& args]
  (let [f (js->clj (js/JSON.parse (.toString (js/Buffer.from (first args) "base64") "utf8")) :keywordize-keys true)
        conn (helper/create-conn)
        uid (fn [key] (uuid (get-in f [key :uuid])))
        node (fn [key] {:block/uuid (uid key) :block/title (get-in f [key :title])})
        eid (fn [key] (:db/id (d/entity @conn [:block/uuid (uid key)])))
        snap (fn []
               {:nodes (mapv (fn [key]
                               (let [e (d/entity @conn [:block/uuid (uid key)])]
                                 (cond-> {:uuid (str (:block/uuid e)) :content (:block/title e)}
                                   (= key :body) (assoc :page (str (:block/uuid (:block/page e)))))))
                             [:event :a :b :body])
                :projects (vec (sort (map #(str (:block/uuid %))
                                          (:user.property/tessera-projects (d/entity @conn [:block/uuid (uid :event)])))) )})]
    (build/create-blocks conn
                        {:properties {:user.property/tessera-projects {:logseq.property/type :node
                                                                      :db/cardinality :db.cardinality/many
                                                                      :logseq.property/public? true}}
                         :pages-and-blocks [{:page (node :event) :blocks [(node :body)]}
                                           {:page (node :a) :blocks []}
                                           {:page (node :b) :blocks []}]})
    (let [before (snap)]
      (property/batch-set-property! conn [(uid :event)] :user.property/tessera-projects [(eid :a) (eid :b) (eid :a)])
      (let [linked (snap)]
        (property/batch-set-property! conn [(uid :event)] :user.property/tessera-projects [(eid :b) (eid :a)])
        (let [repeated (snap)]
          (property/batch-set-property! conn [(uid :event)] :user.property/tessera-projects [(eid :b)])
          (let [unlinked (snap)]
            (property/remove-block-property! conn [:block/uuid (uid :event)] :user.property/tessera-projects)
            (println (js/JSON.stringify (clj->js {:before before :linked linked :repeated repeated
                                                :unlinked unlinked :cleared (snap)})))))))))
